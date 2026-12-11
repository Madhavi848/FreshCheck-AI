"""Traditional ML prediction service for FreshCheck AI."""

import logging

import cv2
import joblib
import numpy as np
from skimage.feature import hog

from backend.config import RANDOM_FOREST_MODEL_PATH
from backend.schemas import (
    ImageMetadata,
    ModelStatusResponse,
    PredictionItem,
    PredictionResponse,
)

logger = logging.getLogger(__name__)


class RandomForestService:
    def __init__(self):
        self.model_path = RANDOM_FOREST_MODEL_PATH
        self.model = joblib.load(self.model_path)
        self.class_names = list(self.model.classes_)

    def get_status(self):
        return ModelStatusResponse(
            status="ready",
            service_name="RandomForestService",
            model_loaded=True,
            is_placeholder=False,
            message="FreshCheck Random Forest model is ready.",
            expected_model_path=str(self.model_path),
            expected_labels_path="Class names stored in the trained model.",
            model_file_exists=self.model_path.exists(),
            labels_file_exists=True,
            input_size=[128, 128, 3],
            class_names=self.class_names,
            missing_artifacts=[],
        )

    @staticmethod
    def extract_features(rgb_image):
        image = cv2.resize(rgb_image, (128, 128))

        gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)

        hog_features = hog(
            gray,
            orientations=9,
            pixels_per_cell=(8, 8),
            cells_per_block=(2, 2),
            block_norm="L2-Hys",
        )

        color_features = []

        for channel in range(3):
            hist = cv2.calcHist(
                [image], [channel], None, [32], [0, 256]
            )
            color_features.extend(hist.flatten())

        return np.concatenate(
            [hog_features, color_features]
        ).reshape(1, -1)

    def predict(self, rgb_image, image_metadata):
        features = self.extract_features(rgb_image)

        probabilities = self.model.predict_proba(features)[0]

        ranked = sorted(
            [
                PredictionItem(
                    label=label,
                    confidence=round(float(probability), 6),
                )
                for label, probability in zip(
                    self.class_names, probabilities
                )
            ],
            key=lambda item: item.confidence,
            reverse=True,
        )

        predictions = [item.to_dict() for item in ranked]

        response = PredictionResponse(
            status="success",
            model_loaded=True,
            is_placeholder=False,
            message="Prediction completed using the Random Forest model.",
            predictions=predictions,
            top_prediction=predictions[0],
            image_metadata=image_metadata.to_dict(),
            missing_artifacts=[],
        )

        return 200, response