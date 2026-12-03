"""PyTorch prediction service for FreshCheck CNN."""

from abc import ABC, abstractmethod
import json
import logging
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn

from backend.config import Settings
from backend.schemas import (
    ImageMetadata,
    ModelStatusResponse,
    PredictionItem,
    PredictionResponse,
)

logger = logging.getLogger(__name__)


class FreshCheckCNN(nn.Module):
    """Must match the architecture used during training."""

    def __init__(self, num_classes):
        super().__init__()

        self.features = nn.Sequential(
            nn.Conv2d(3, 16, 3, padding=1),
            nn.BatchNorm2d(16),
            nn.ReLU(),
            nn.MaxPool2d(2),

            nn.Conv2d(16, 32, 3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2),

            nn.Conv2d(32, 64, 3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2),

            nn.Conv2d(64, 128, 3, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(),
            nn.MaxPool2d(2),

            nn.AdaptiveAvgPool2d((1, 1)),
        )

        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes),
        )

    def forward(self, x):
        x = self.features(x)
        return self.classifier(x)


class BaseMLService(ABC):

    @abstractmethod
    def get_status(self) -> ModelStatusResponse:
        pass

    @abstractmethod
    def predict(self, image_tensor, image_metadata):
        pass


class PlaceholderMLService(BaseMLService):

    def __init__(self, settings, load_error=None):
        self.settings = settings
        self.load_error = load_error

    def _inspect_artifacts(self):
        model_exists = self.settings.model_path.exists()
        labels_exists = self.settings.class_names_path.exists()
        missing = []

        if not model_exists:
            missing.append(str(self.settings.model_path))
        if not labels_exists:
            missing.append(str(self.settings.class_names_path))

        return model_exists, labels_exists, missing

    def get_status(self):
        model_exists, labels_exists, missing = self._inspect_artifacts()

        if self.load_error:
            status = "error"
            message = f"Trained model could not be loaded: {self.load_error}"
        elif self.settings.force_placeholder_ml:
            status = "not_trained"
            message = "Placeholder mode is enabled. Live predictions are disabled."
        else:
            status = "not_trained"
            message = "No trained PyTorch CNN model is connected."

        return ModelStatusResponse(
            status=status,
            service_name="PlaceholderMLService",
            model_loaded=False,
            is_placeholder=True,
            message=message,
            expected_model_path=str(self.settings.model_path),
            expected_labels_path=str(self.settings.class_names_path),
            model_file_exists=model_exists,
            labels_file_exists=labels_exists,
            input_size=[
                self.settings.image_height,
                self.settings.image_width,
                self.settings.image_channels,
            ],
            class_names=[],
            missing_artifacts=missing,
        )

    def predict(self, image_tensor, image_metadata):
        _, _, missing = self._inspect_artifacts()

        message = (
            f"Model could not be loaded: {self.load_error}"
            if self.load_error
            else "The trained model is not connected yet."
        )

        response = PredictionResponse(
            status="model_not_ready",
            model_loaded=False,
            is_placeholder=True,
            message=message,
            predictions=None,
            top_prediction=None,
            image_metadata=image_metadata.to_dict(),
            missing_artifacts=missing,
        )

        return 503, response


class PyTorchCNNService(BaseMLService):

    def __init__(self, settings):
        self.settings = settings
        self.device = torch.device("cpu")

        with settings.class_names_path.open("r", encoding="utf-8") as f:
            self.class_names = json.load(f)

        if not isinstance(self.class_names, list) or not self.class_names:
            raise ValueError("class_names.json must contain a non-empty list.")

        if not all(isinstance(name, str) for name in self.class_names):
            raise ValueError("Every class name must be a string.")

        self.model = FreshCheckCNN(len(self.class_names))

        state_dict = torch.load(
            settings.model_path,
            map_location=self.device,
        )

        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

    def get_status(self):
        return ModelStatusResponse(
            status="ready",
            service_name="PyTorchCNNService",
            model_loaded=True,
            is_placeholder=False,
            message="FreshCheck PyTorch CNN model is loaded and ready.",
            expected_model_path=str(self.settings.model_path),
            expected_labels_path=str(self.settings.class_names_path),
            model_file_exists=True,
            labels_file_exists=True,
            input_size=[
                self.settings.image_height,
                self.settings.image_width,
                self.settings.image_channels,
            ],
            class_names=self.class_names,
            missing_artifacts=[],
        )

    def predict(self, image_tensor, image_metadata):
        # Backend preprocessing produces NHWC; PyTorch requires NCHW.
        tensor = torch.from_numpy(
            np.asarray(image_tensor, dtype=np.float32)
        ).permute(0, 3, 1, 2).contiguous()

        with torch.no_grad():
            logits = self.model(tensor.to(self.device))
            probabilities = torch.softmax(logits, dim=1)[0].cpu().numpy()

        if len(probabilities) != len(self.class_names):
            raise ValueError("Model output does not match class_names.json.")

        ranked = sorted(
            (
                PredictionItem(
                    label=label,
                    confidence=round(float(probability), 6),
                )
                for label, probability in zip(
                    self.class_names, probabilities
                )
            ),
            key=lambda item: item.confidence,
            reverse=True,
        )

        serialized = [item.to_dict() for item in ranked]

        response = PredictionResponse(
            status="success",
            model_loaded=True,
            is_placeholder=False,
            message="Prediction completed using FreshCheck PyTorch CNN.",
            predictions=serialized,
            top_prediction=serialized[0],
            image_metadata=image_metadata.to_dict(),
            missing_artifacts=[],
        )

        return 200, response


def create_ml_service(settings: Settings) -> BaseMLService:
    """Load the trained PyTorch model or safely use the placeholder."""

    if settings.force_placeholder_ml:
        logger.info("Placeholder mode is enabled.")
        return PlaceholderMLService(settings)

    if settings.model_path.exists() and settings.class_names_path.exists():
        try:
            service = PyTorchCNNService(settings)
            logger.info("Loaded PyTorchCNNService from %s", settings.model_path)
            return service
        except Exception as exc:
            logger.exception("Could not load the PyTorch model.")
            return PlaceholderMLService(settings, load_error=str(exc))

    logger.warning("PyTorch model or class labels are missing.")
    return PlaceholderMLService(settings)
