"""Modular ML Prediction Service.

Provides:
- BaseMLService: Common interface so the rest of the app stays decoupled from TensorFlow.
- PlaceholderMLService: Honest placeholder used until a real trained CNN model exists.
  Never generates fake predictions.
- TensorFlowCNNService: Ready-to-use service that loads a saved TensorFlow/Keras CNN
  model and class label mapping once you train and save them.
"""

from abc import ABC, abstractmethod
import json
import logging
from pathlib import Path
import numpy as np

from backend.config import Settings
from backend.schemas import (
    ImageMetadata,
    ModelStatusResponse,
    PredictionItem,
    PredictionResponse,
)

logger = logging.getLogger(__name__)


class BaseMLService(ABC):
    """Abstract contract for ML prediction backends."""

    @abstractmethod
    def get_status(self) -> ModelStatusResponse:
        """Return current model connection and readiness status."""

    @abstractmethod
    def predict(
        self, image_tensor: np.ndarray, image_metadata: ImageMetadata
    ) -> tuple[int, PredictionResponse]:
        """Run inference (or report untrained state) and return (http_status, payload)."""


class PlaceholderMLService(BaseMLService):
    """Explicit placeholder service when no trained CNN model is connected.

    Important: This service NEVER fabricates predictions or confidence scores.
    """

    def __init__(self, settings: Settings, load_error: str | None = None) -> None:
        self.settings = settings
        self.load_error = load_error

    def _inspect_artifacts(self) -> tuple[bool, bool, list[str]]:
        model_exists = self.settings.model_path.exists()
        labels_exists = self.settings.class_names_path.exists()
        missing: list[str] = []
        if not model_exists:
            missing.append(str(self.settings.model_path))
        if not labels_exists:
            missing.append(str(self.settings.class_names_path))
        return model_exists, labels_exists, missing

    def get_status(self) -> ModelStatusResponse:
        model_exists, labels_exists, missing = self._inspect_artifacts()

        if self.load_error:
            status = "error"
            message = f"Trained model could not be loaded: {self.load_error}"
        elif self.settings.force_placeholder_ml:
            status = "not_trained"
            message = (
                "Placeholder ML service is active (FORCE_PLACEHOLDER_ML=true). "
                "No live model predictions are enabled."
            )
        else:
            status = "not_trained"
            message = (
                "No trained TensorFlow CNN model is connected yet. "
                "Train your model and save the artifacts to enable real predictions."
            )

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

    def predict(
        self, image_tensor: np.ndarray, image_metadata: ImageMetadata
    ) -> tuple[int, PredictionResponse]:
        del image_tensor  # Image is validated & preprocessed, but not scored without a model.
        _, _, missing = self._inspect_artifacts()

        if self.load_error:
            message = (
                "Prediction unavailable: the model artifact failed to load. "
                f"Details: {self.load_error}"
            )
        else:
            message = (
                "Model not trained or connected yet. Your image was validated and "
                "preprocessed successfully, but no prediction can be generated until "
                "a trained TensorFlow CNN model is connected."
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


class TensorFlowCNNService(BaseMLService):
    """Production ML service backed by a saved TensorFlow/Keras CNN model."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.class_names = self._load_class_names(settings.class_names_path)
        self.model = self._load_keras_model(settings.model_path)
        self._validate_model_contract()

    def _validate_model_contract(self) -> None:
        """Ensure loaded Keras model input/output shapes match backend expectations."""
        expected_input = (
            self.settings.image_height,
            self.settings.image_width,
            self.settings.image_channels,
        )
        input_shape = getattr(self.model, "input_shape", None)
        if isinstance(input_shape, tuple) and len(input_shape) == 4:
            actual_input = input_shape[1:]
            if actual_input != expected_input:
                raise ValueError(
                    f"Model input shape {actual_input} does not match expected {expected_input}."
                )

        output_shape = getattr(self.model, "output_shape", None)
        if isinstance(output_shape, tuple) and len(output_shape) >= 2:
            actual_classes = output_shape[-1]
            if actual_classes != len(self.class_names):
                raise ValueError(
                    f"Model output dimension ({actual_classes}) does not match "
                    f"class_names length ({len(self.class_names)})."
                )

    @staticmethod
    def _load_class_names(path: Path) -> list[str]:
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, list) or not all(isinstance(x, str) for x in data) or not data:
            raise ValueError(
                f"'{path}' must be a non-empty JSON list of class names, e.g. [\"cat\", \"dog\"]."
            )
        return data

    @staticmethod
    def _load_keras_model(path: Path):
        # Imported lazily so backend starts fast even before TensorFlow is needed.
        import tensorflow as tf

        return tf.keras.models.load_model(path)

    def get_status(self) -> ModelStatusResponse:
        return ModelStatusResponse(
            status="ready",
            service_name="TensorFlowCNNService",
            model_loaded=True,
            is_placeholder=False,
            message="TensorFlow CNN model is loaded and ready for inference.",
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

    @staticmethod
    def _to_probabilities(raw_output: np.ndarray) -> np.ndarray:
        """Convert model output vector into normalized probabilities if needed."""
        scores = np.squeeze(raw_output).astype(np.float64)
        if scores.ndim == 0:
            # Binary sigmoid output -> [1 - p, p]
            p = float(np.clip(scores, 0.0, 1.0))
            return np.array([1.0 - p, p], dtype=np.float64)

        total = float(np.sum(scores))
        if np.all(scores >= 0.0) and np.all(scores <= 1.0) and abs(total - 1.0) < 1e-3:
            return scores

        # Apply numerically stable softmax if model outputs raw logits
        shifted = scores - np.max(scores)
        exp_scores = np.exp(shifted)
        return exp_scores / np.sum(exp_scores)

    def predict(
        self, image_tensor: np.ndarray, image_metadata: ImageMetadata
    ) -> tuple[int, PredictionResponse]:
        raw_preds = self.model.predict(image_tensor, verbose=0)
        probs = self._to_probabilities(raw_preds)

        if len(probs) != len(self.class_names):
            raise ValueError(
                f"Model output size ({len(probs)}) does not match "
                f"class_names length ({len(self.class_names)})."
            )

        ranked = sorted(
            (
                PredictionItem(label=label, confidence=round(float(prob), 6))
                for label, prob in zip(self.class_names, probs)
            ),
            key=lambda item: item.confidence,
            reverse=True,
        )
        serialized = [item.to_dict() for item in ranked]

        response = PredictionResponse(
            status="success",
            model_loaded=True,
            is_placeholder=False,
            message="Prediction completed using TensorFlow CNN model.",
            predictions=serialized,
            top_prediction=serialized[0] if serialized else None,
            image_metadata=image_metadata.to_dict(),
            missing_artifacts=[],
        )
        return 200, response


def create_ml_service(settings: Settings) -> BaseMLService:
    """Factory that activates TensorFlowCNNService only when valid artifacts exist."""
    if settings.force_placeholder_ml:
        logger.info("FORCE_PLACEHOLDER_ML is enabled; using PlaceholderMLService.")
        return PlaceholderMLService(settings)

    if settings.model_path.exists() and settings.class_names_path.exists():
        try:
            service = TensorFlowCNNService(settings)
            logger.info("Loaded TensorFlowCNNService from %s", settings.model_path)
            return service
        except Exception as exc:  # noqa: BLE001
            logger.exception("Failed to load trained model; falling back to placeholder.")
            return PlaceholderMLService(settings, load_error=str(exc))

    logger.info(
        "Model artifacts not found (%s, %s); using PlaceholderMLService.",
        settings.model_path,
        settings.class_names_path,
    )
    return PlaceholderMLService(settings)
