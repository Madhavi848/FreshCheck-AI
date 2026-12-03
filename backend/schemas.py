"""Structured API response schemas."""

from dataclasses import asdict, dataclass
from typing import Any


@dataclass
class ImageMetadata:
    filename: str
    content_type: str
    file_size_bytes: int
    original_width: int
    original_height: int
    original_mode: str
    preprocessed_shape: list[int]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class ModelStatusResponse:
    status: str  # "not_trained" | "ready" | "error"
    service_name: str
    model_loaded: bool
    is_placeholder: bool
    message: str
    expected_model_path: str
    expected_labels_path: str
    model_file_exists: bool
    labels_file_exists: bool
    input_size: list[int]
    class_names: list[str]
    missing_artifacts: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class PredictionItem:
    label: str
    confidence: float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class PredictionResponse:
    status: str  # "success" | "model_not_ready" | "error"
    model_loaded: bool
    is_placeholder: bool
    message: str
    predictions: list[dict[str, Any]] | None
    top_prediction: dict[str, Any] | None
    image_metadata: dict[str, Any] | None
    missing_artifacts: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)
