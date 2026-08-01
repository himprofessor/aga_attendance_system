import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .config import settings
from .core.face_engine import FaceEngine
from .routers import recognize, register
from .schemas import HealthResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ai-service")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Loading face model '%s'...", settings.model_name)
    app.state.face_engine = FaceEngine(model_name=settings.model_name, det_size=settings.det_size)
    logger.info("Face model loaded.")
    yield
    app.state.face_engine = None


app = FastAPI(
    title="Attendance System - AI Face Recognition Service",
    description="Internal-only microservice: face detection, embedding, and matching. Not publicly routed.",
    version="0.1.0",
    lifespan=lifespan,
)

app.include_router(register.router)
app.include_router(recognize.router)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    engine: FaceEngine | None = getattr(app.state, "face_engine", None)
    return HealthResponse(status="ok", modelLoaded=engine is not None, modelName=settings.model_name)
