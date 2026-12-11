"""Centralized application configuration for the backend and ML service."""

from dataclasses import dataclass
from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
FRONTEND_DIR = BASE_DIR / "frontend" / "dist"

RANDOM_FOREST_MODEL_PATH = MODELS_DIR / "random_forest.joblib"
SVM_MODEL_PATH = MODELS_DIR / "svm.joblib"

@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings, overridable via environment variables."""

    app_name: str = "VisionLab CNN Studio"
    app_version: str = "1.0.0"

    # Model artifact locations (drop your trained model & labels here later)
    model_path: Path = Path(os.getenv("CNN_MODEL_PATH", str(MODELS_DIR / "cnn_model.pth")))
    class_names_path: Path = Path(
        os.getenv("CNN_CLASS_NAMES_PATH", str(MODELS_DIR / "class_names.json"))
    )

    # Expected CNN input preprocessing settings
    image_width: int = int(os.getenv("CNN_IMAGE_WIDTH", "128"))
    image_height: int = int(os.getenv("CNN_IMAGE_HEIGHT", "128"))
    image_channels: int = 3

    # Upload validation limits
    max_file_size_mb: int = int(os.getenv("MAX_FILE_SIZE_MB", "10"))
    allowed_extensions: tuple[str, ...] = (".jpg", ".jpeg", ".png", ".webp", ".bmp")
    allowed_mime_types: tuple[str, ...] = (
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/bmp",
    )

    # Set FORCE_PLACEHOLDER_ML=true to keep placeholder mode even if files exist
    force_placeholder_ml: bool = os.getenv("FORCE_PLACEHOLDER_ML", "false").lower() == "true"

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024

    @property
    def target_size(self) -> tuple[int, int]:
        return (self.image_width, self.image_height)


settings = Settings()

