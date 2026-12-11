"""REST API endpoints for health checks, model status, and image prediction."""

from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

from backend.config import settings
from backend.schemas import PredictionResponse
from backend.services.image_preprocessing import (
    ImageValidationError,
    validate_and_load_rgb_image,
)
from backend.services.traditional_ml_service import RandomForestService


async def health_check(request: Request) -> JSONResponse:
    """Basic server liveness endpoint."""
    ml_service = request.app.state.ml_service
    model_status = ml_service.get_status()
    return JSONResponse(
        {
            "status": "ok",
            "app": settings.app_name,
            "version": settings.app_version,
            "model_loaded": model_status.model_loaded,
            "ml_status": model_status.status,
        }
    )


async def get_model_status(request: Request) -> JSONResponse:
    """Return detailed readiness status of the ML model service."""
    ml_service = request.app.state.ml_service
    return JSONResponse(ml_service.get_status().to_dict())


async def reload_model(request: Request) -> JSONResponse:
    """Re-check model artifact paths and reload the ML service without restarting."""
    ml_service = RandomForestService()
    request.app.state.ml_service = ml_service
    status_payload = ml_service.get_status().to_dict()
    return JSONResponse(status_payload)


async def predict_image(request: Request) -> JSONResponse:
    """Accept an uploaded image, preprocess it, and forward to the ML service.

    When the placeholder service is active, returns HTTP 503 with explicit
    'model_not_ready' details and zero fake predictions.
    """
    content_type = request.headers.get("content-type", "")
    if "multipart/form-data" not in content_type.lower():
        return JSONResponse(
            PredictionResponse(
                status="error",
                model_loaded=request.app.state.ml_service.get_status().model_loaded,
                is_placeholder=request.app.state.ml_service.get_status().is_placeholder,
                message="Request must be multipart/form-data with an 'image' file field.",
                predictions=None,
                top_prediction=None,
                image_metadata=None,
                missing_artifacts=[],
            ).to_dict(),
            status_code=400,
        )

    form = await request.form()
    upload = form.get("image") or form.get("file")

    if upload is None or not hasattr(upload, "read"):
        status_obj = request.app.state.ml_service.get_status()
        return JSONResponse(
            PredictionResponse(
                status="error",
                model_loaded=status_obj.model_loaded,
                is_placeholder=status_obj.is_placeholder,
                message="Missing image upload. Provide an image in the 'image' form field.",
                predictions=None,
                top_prediction=None,
                image_metadata=None,
                missing_artifacts=status_obj.missing_artifacts,
            ).to_dict(),
            status_code=400,
        )

    raw_bytes = await upload.read()
    filename = getattr(upload, "filename", "") or "uploaded_image"
    file_content_type = getattr(upload, "content_type", "") or ""

    try:
        rgb_image, metadata = validate_and_load_rgb_image(
            raw_bytes=raw_bytes,
            filename=filename,
            content_type=file_content_type,
            settings=settings,
        )
    except ImageValidationError as exc:
        status_obj = request.app.state.ml_service.get_status()
        return JSONResponse(
            PredictionResponse(
                status="error",
                model_loaded=status_obj.model_loaded,
                is_placeholder=status_obj.is_placeholder,
                message=str(exc),
                predictions=None,
                top_prediction=None,
                image_metadata=None,
                missing_artifacts=status_obj.missing_artifacts,
            ).to_dict(),
            status_code=400,
        )

    ml_service = request.app.state.ml_service
    try:
        http_status, payload = ml_service.predict(rgb_image, metadata)
        return JSONResponse(payload.to_dict(), status_code=http_status)
    except Exception as exc:  # noqa: BLE001
        status_obj = ml_service.get_status()
        return JSONResponse(
            PredictionResponse(
                status="error",
                model_loaded=status_obj.model_loaded,
                is_placeholder=status_obj.is_placeholder,
                message=f"Inference failed: {exc}",
                predictions=None,
                top_prediction=None,
                image_metadata=metadata.to_dict(),
                missing_artifacts=status_obj.missing_artifacts,
            ).to_dict(),
            status_code=500,
        )


api_routes = [
    Route("/api/health", endpoint=health_check, methods=["GET"]),
    Route("/api/model/status", endpoint=get_model_status, methods=["GET"]),
    Route("/api/model/reload", endpoint=reload_model, methods=["POST"]),
    Route("/api/predict", endpoint=predict_image, methods=["POST"]),
]
