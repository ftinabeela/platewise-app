"""PlateWise API. Endpoints follow docs/api-contract.md v0.2: GET /health, POST /analyze.

Run:  uvicorn app.main:app --host 0.0.0.0 --port 8000
"""
import io
import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import Depends, FastAPI, File, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from PIL import Image, ImageOps
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import Settings, load_settings
from app.errors import ApiError, error_response
from app.schemas import AnalyzeResponse, HealthResponse
from app.services.analyze import analyze_detections
from app.services.detector import build_detector
from app.services.foods import load_foods
from app.services.portion import load_rules

log = logging.getLogger("platewise")

INVALID_IMAGE = "Could not read the uploaded image."


def decode_image(data: bytes) -> Image.Image:
    """JPEG or PNG only. Applies the EXIF rotation so boxes line up with the upright photo."""
    try:
        probe = Image.open(io.BytesIO(data))
        if probe.format not in ("JPEG", "PNG"):
            raise ValueError(f"unsupported format {probe.format}")
        probe.verify()
        image = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
        image.load()
        return image.convert("RGB")
    except Exception as exc:
        raise ApiError(400, "invalid_image", INVALID_IMAGE) from exc


async def require_user(request: Request):
    """Decision 2: token check is off until AUTH_REQUIRED=true. The app always sends the token."""
    if not request.app.state.settings.auth_required:
        return None
    header = request.headers.get("authorization", "")
    if not header.lower().startswith("bearer "):
        raise ApiError(401, "unauthorized", "Missing or invalid sign-in token.")
    try:
        import firebase_admin
        from firebase_admin import auth

        if not firebase_admin._apps:
            firebase_admin.initialize_app()
        return auth.verify_id_token(header[7:].strip())
    except Exception as exc:
        raise ApiError(401, "unauthorized", "Missing or invalid sign-in token.") from exc


def create_app(settings: Optional[Settings] = None, detector=None, foods=None, rules=None) -> FastAPI:
    """Arguments exist so tests can inject fakes; in normal runs everything comes from the environment."""
    settings = settings or load_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.settings = settings
        app.state.foods = foods or load_foods(settings.foods_source, settings.data_dir)
        app.state.rules = rules or load_rules(Path(settings.data_dir) / "portion_rules.json")
        app.state.detector = detector if detector is not None else build_detector(settings)
        yield

    app = FastAPI(title="PlateWise API", version="0.2", lifespan=lifespan)

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError):
        return error_response(exc.status, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_: Request, exc: RequestValidationError):
        return error_response(400, "invalid_image", INVALID_IMAGE)

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(_: Request, exc: StarletteHTTPException):
        return error_response(exc.status_code, "http_error", str(exc.detail))

    @app.exception_handler(Exception)
    async def _unexpected(_: Request, exc: Exception):
        log.exception("unhandled error")
        return error_response(500, "analysis_failed", "The meal could not be analysed.")

    @app.get("/health", response_model=HealthResponse)
    async def health(request: Request):
        det = request.app.state.detector
        return HealthResponse(status="ok", model_version=det.version if det else "unloaded")

    @app.post("/analyze", response_model=AnalyzeResponse)
    async def analyze(
        request: Request,
        image: Optional[UploadFile] = File(default=None),
        _user=Depends(require_user),
    ):
        state = request.app.state
        cfg: Settings = state.settings
        if state.detector is None:
            raise ApiError(503, "model_unavailable", "The model is not loaded yet.")
        if image is None:
            raise ApiError(400, "invalid_image", INVALID_IMAGE)

        data = await image.read(cfg.max_image_bytes + 1)
        if len(data) > cfg.max_image_bytes:
            raise ApiError(413, "image_too_large", "The image is larger than 8 MB.")
        if not data:
            raise ApiError(400, "invalid_image", INVALID_IMAGE)
        pil = decode_image(data)
        scenario = request.headers.get("x-mock-scenario")   # only the mock detector reads this

        def work() -> AnalyzeResponse:
            detections = state.detector.detect(pil, scenario)
            return analyze_detections(
                detections, pil.size,
                foods=state.foods, rules=state.rules,
                min_confidence=cfg.min_confidence, check_below=cfg.check_below,
                model_version=state.detector.version)

        try:
            return await run_in_threadpool(work)
        except ApiError:
            raise
        except Exception as exc:
            log.exception("analysis failed")
            raise ApiError(500, "analysis_failed", "The meal could not be analysed.") from exc

    return app


app = create_app()
