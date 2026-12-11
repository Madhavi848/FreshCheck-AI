"""Image validation and preprocessing utilities for CNN inference."""

import io
import cv2
from pathlib import Path
import numpy as np
from PIL import Image, UnidentifiedImageError

from backend.config import Settings
from backend.schemas import ImageMetadata


class ImageValidationError(ValueError):
    """Raised when an uploaded file fails image validation."""


def validate_and_preprocess_image(
    raw_bytes: bytes,
    filename: str,
    content_type: str,
    settings: Settings,
) -> tuple[np.ndarray, ImageMetadata]:
    """Validate uploaded image bytes and convert them into a CNN-ready tensor.

    Returns:
        tuple:
            - numpy.ndarray of shape (1, height, width, 3), dtype float32 in [0.0, 1.0]
            - ImageMetadata describing original and preprocessed image properties
    """
    if not raw_bytes:
        raise ImageValidationError("Uploaded file is empty.")

    if len(raw_bytes) > settings.max_file_size_bytes:
        raise ImageValidationError(
            f"File exceeds maximum allowed size of {settings.max_file_size_mb} MB."
        )

    suffix = Path(filename or "").suffix.lower()
    if suffix and suffix not in settings.allowed_extensions:
        allowed = ", ".join(settings.allowed_extensions)
        raise ImageValidationError(
            f"Unsupported file extension '{suffix}'. Allowed: {allowed}."
        )

    if content_type and content_type not in settings.allowed_mime_types:
        # Allow generic octet-stream only if extension was valid, otherwise reject
        if content_type != "application/octet-stream" or not suffix:
            raise ImageValidationError(
                f"Unsupported content type '{content_type}'. Please upload a valid image."
            )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            original_width, original_height = img.size
            original_mode = img.mode
            rgb_image = img.convert("RGB")
            resized_image = rgb_image.resize(
                settings.target_size, Image.Resampling.BILINEAR
            )
    except (UnidentifiedImageError, OSError) as exc:
        raise ImageValidationError("Uploaded file is not a valid, readable image.") from exc

    # Normalize pixel values to [0.0, 1.0] and add batch dimension -> (1, H, W, 3)
    image_array = np.asarray(resized_image, dtype=np.float32) / 255.0
    batched_tensor = np.expand_dims(image_array, axis=0)

    metadata = ImageMetadata(
        filename=filename or "uploaded_image",
        content_type=content_type or "unknown",
        file_size_bytes=len(raw_bytes),
        original_width=original_width,
        original_height=original_height,
        original_mode=original_mode,
        preprocessed_shape=list(batched_tensor.shape),
    )
    return batched_tensor, metadata

def validate_and_load_rgb_image(
    raw_bytes: bytes,
    filename: str,
    content_type: str,
    settings: Settings,
) -> tuple[np.ndarray, ImageMetadata]:

    if not raw_bytes:
        raise ImageValidationError("Uploaded file is empty.")

    if len(raw_bytes) > settings.max_file_size_bytes:
        raise ImageValidationError("Uploaded file exceeds the size limit.")

    suffix = Path(filename or "").suffix.lower()

    if suffix and suffix not in settings.allowed_extensions:
        raise ImageValidationError("Unsupported image extension.")

    if content_type and content_type not in settings.allowed_mime_types:
        if content_type != "application/octet-stream" or not suffix:
            raise ImageValidationError("Unsupported image content type.")

    image_buffer = np.frombuffer(raw_bytes, dtype=np.uint8)
    bgr_image = cv2.imdecode(image_buffer, cv2.IMREAD_COLOR)

    if bgr_image is None:
        raise ImageValidationError("Uploaded file is not a valid image.")

    original_height, original_width = bgr_image.shape[:2]
    rgb_image = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB)
    rgb_image = cv2.resize(rgb_image, (128, 128))

    metadata = ImageMetadata(
        filename=filename or "uploaded_image",
        content_type=content_type or "unknown",
        file_size_bytes=len(raw_bytes),
        original_width=original_width,
        original_height=original_height,
        original_mode="RGB",
        preprocessed_shape=list(rgb_image.shape),
    )

    return rgb_image, metadata