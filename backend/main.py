"""Application entrypoint for the FreshCheck AI backend and frontend."""

from contextlib import asynccontextmanager
import logging

from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.responses import FileResponse
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from backend.config import FRONTEND_DIR, settings
from backend.routes.api import api_routes
from backend.services.traditional_ml_service import RandomForestService

BUILD_DIR = FRONTEND_DIR

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

@asynccontextmanager
async def lifespan(app: Starlette):
    app.state.ml_service = RandomForestService()
    yield
async def serve_index(_request):
    return FileResponse(BUILD_DIR / "index.html")

def create_app() -> Starlette:
    middleware = [
        Middleware(
            CORSMiddleware,
            allow_origins=["*"],
            allow_methods=["GET", "POST", "OPTIONS"],
            allow_headers=["*"],
        )
    ]

    routes = [
        *api_routes,
        Route("/", endpoint=serve_index, methods=["GET"]),
        Mount("/assets", app=StaticFiles(directory=str(BUILD_DIR / "assets")), name="assets"),
        Mount("/images", app=StaticFiles(directory=str(BUILD_DIR / "images")), name="images"),
    ]

    app = Starlette(debug=False, routes=routes, middleware=middleware, lifespan=lifespan)
    app.state.ml_service = RandomForestService()
    return app

app = create_app()

