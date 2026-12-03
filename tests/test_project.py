"""Automated verification suite for FreshCheck AI (dataset, training pipeline, backend API)."""

from __future__ import annotations

import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
from PIL import Image
from starlette.testclient import TestClient

from backend.config import Settings
from backend.main import create_app
from backend.schemas import ImageMetadata
from backend.services.ml_service import PlaceholderMLService, TensorFlowCNNService
from training.train_cnn import (
    EXPECTED_CLASSES,
    compute_balanced_class_weights,
    verify_dataset_structure,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def _make_png_bytes(width: int = 300, height: int = 240, mode: str = "RGB") -> bytes:
    color = (180, 40, 40, 255) if mode == "RGBA" else (180, 40, 40)
    img = Image.new(mode, (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


class FreshCheckAITests(unittest.TestCase):
    def test_dataset_structure_and_counts(self) -> None:
        dataset_dir = PROJECT_ROOT / "dataset"
        counts = verify_dataset_structure(
            dataset_dir=dataset_dir,
            expected_classes=EXPECTED_CLASSES,
            validate_images=False,
        )
        self.assertEqual(list(counts["train"].keys()), EXPECTED_CLASSES)
        self.assertEqual(list(counts["test"].keys()), EXPECTED_CLASSES)
        self.assertEqual(sum(counts["train"].values()), 10901)
        self.assertEqual(sum(counts["test"].values()), 2698)

        weights = compute_balanced_class_weights(counts["train"], EXPECTED_CLASSES)
        self.assertEqual(set(weights.keys()), set(range(6)))
        self.assertTrue(all(w > 0 for w in weights.values()))

    def test_colab_notebook_is_valid_nbformat(self) -> None:
        nb_path = PROJECT_ROOT / "training" / "FreshCheck_Colab.ipynb"
        self.assertTrue(nb_path.exists())
        data = json.loads(nb_path.read_text(encoding="utf-8"))
        self.assertEqual(data["nbformat"], 4)
        self.assertGreaterEqual(len(data["cells"]), 20)
        full_text = "\n".join(
            "".join(cell.get("source", [])) for cell in data["cells"]
        )
        for cls_name in EXPECTED_CLASSES:
            self.assertIn(cls_name, full_text)
        self.assertIn("cnn_model.keras", full_text)
        self.assertIn("class_names.json", full_text)

    def test_backend_api_placeholder_behavior_and_validation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir_str:
            tmp_path = Path(tmp_dir_str)
            test_settings = Settings(
                model_path=tmp_path / "cnn_model.keras",
                class_names_path=tmp_path / "class_names.json",
            )
            app = create_app()
            app.state.ml_service = PlaceholderMLService(test_settings)

            with TestClient(app) as client:
                app.state.ml_service = PlaceholderMLService(test_settings)

                health = client.get("/api/health")
                self.assertEqual(health.status_code, 200)
                self.assertEqual(health.json()["status"], "ok")
                self.assertFalse(health.json()["model_loaded"])

                status = client.get("/api/model/status")
                self.assertEqual(status.status_code, 200)
                status_json = status.json()
                self.assertEqual(status_json["status"], "not_trained")
                self.assertFalse(status_json["model_loaded"])
                self.assertTrue(status_json["is_placeholder"])
                self.assertEqual(status_json["input_size"], [224, 224, 3])

                # Reload endpoint preserves untrained state cleanly when files are absent
                with patch("backend.routes.api.settings", test_settings):
                    reload_resp = client.post("/api/model/reload")
                self.assertEqual(reload_resp.status_code, 200)
                self.assertFalse(reload_resp.json()["model_loaded"])

                # Valid RGBA PNG upload -> 503 model_not_ready, zero fake predictions
                rgba_bytes = _make_png_bytes(mode="RGBA")
                pred = client.post(
                    "/api/predict",
                    files={"image": ("sample.png", rgba_bytes, "image/png")},
                )
                self.assertEqual(pred.status_code, 503)
                pred_json = pred.json()
                self.assertEqual(pred_json["status"], "model_not_ready")
                self.assertFalse(pred_json["model_loaded"])
                self.assertIsNone(pred_json["predictions"])
                self.assertIsNone(pred_json["top_prediction"])
                self.assertEqual(pred_json["image_metadata"]["original_mode"], "RGBA")
                self.assertEqual(
                    pred_json["image_metadata"]["preprocessed_shape"], [1, 224, 224, 3]
                )

                # Invalid image bytes -> 400 error
                bad_pred = client.post(
                    "/api/predict",
                    files={"image": ("bad.png", b"not-an-image", "image/png")},
                )
                self.assertEqual(bad_pred.status_code, 400)
                self.assertEqual(bad_pred.json()["status"], "error")

    def test_tensorflow_service_contract_with_mock_model(self) -> None:
        """Unit test verifying TensorFlowCNNService shape validation and probability sorting."""
        with tempfile.TemporaryDirectory() as tmp_dir_str:
            tmp_path = Path(tmp_dir_str)
            labels_path = tmp_path / "class_names.json"
            model_path = tmp_path / "cnn_model.keras"
            labels_path.write_text(json.dumps(EXPECTED_CLASSES), encoding="utf-8")
            model_path.write_bytes(b"placeholder-for-mocked-load")

            class DummyKerasModel:
                input_shape = (None, 224, 224, 3)
                output_shape = (None, 6)

                def predict(self, tensor, verbose=0):
                    assert tensor.shape == (1, 224, 224, 3)
                    assert tensor.dtype == np.float32
                    assert 0.0 <= float(tensor.min()) and float(tensor.max()) <= 1.0
                    return np.array([[0.05, 0.72, 0.03, 0.10, 0.06, 0.04]], dtype=np.float32)

            test_settings = Settings(model_path=model_path, class_names_path=labels_path)

            with patch.object(
                TensorFlowCNNService, "_load_keras_model", return_value=DummyKerasModel()
            ):
                service = TensorFlowCNNService(test_settings)
                status = service.get_status()
                self.assertTrue(status.model_loaded)
                self.assertEqual(status.class_names, EXPECTED_CLASSES)

                dummy_tensor = np.zeros((1, 224, 224, 3), dtype=np.float32)
                metadata = ImageMetadata(
                    filename="banana.png",
                    content_type="image/png",
                    file_size_bytes=1024,
                    original_width=400,
                    original_height=400,
                    original_mode="RGB",
                    preprocessed_shape=[1, 224, 224, 3],
                )
                http_code, response = service.predict(dummy_tensor, metadata)
                self.assertEqual(http_code, 200)
                self.assertEqual(response.status, "success")
                self.assertEqual(response.top_prediction["label"], "freshbanana")
                self.assertAlmostEqual(response.top_prediction["confidence"], 0.72, places=4)
                self.assertEqual(len(response.predictions), 6)
                confidences = [item["confidence"] for item in response.predictions]
                self.assertEqual(confidences, sorted(confidences, reverse=True))

    def test_tensorflow_service_rejects_mismatched_model_shapes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir_str:
            tmp_path = Path(tmp_dir_str)
            labels_path = tmp_path / "class_names.json"
            model_path = tmp_path / "cnn_model.keras"
            labels_path.write_text(json.dumps(EXPECTED_CLASSES), encoding="utf-8")
            model_path.write_bytes(b"placeholder-for-mocked-load")

            class BadOutputModel:
                input_shape = (None, 224, 224, 3)
                output_shape = (None, 3)

            test_settings = Settings(model_path=model_path, class_names_path=labels_path)
            with patch.object(
                TensorFlowCNNService, "_load_keras_model", return_value=BadOutputModel()
            ):
                with self.assertRaises(ValueError):
                    TensorFlowCNNService(test_settings)


if __name__ == "__main__":
    unittest.main()
