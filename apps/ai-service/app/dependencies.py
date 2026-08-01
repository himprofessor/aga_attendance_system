from fastapi import Header, HTTPException, Request, status

from .config import settings
from .core.face_engine import FaceEngine


def verify_internal_token(x_internal_token: str = Header(default="")) -> None:
    """
    This service is never routed to by Nginx (see Phase 2 architecture) -
    it should only be reachable from the NestJS API on the internal Docker
    network. This header check is defense in depth in case that network
    boundary is ever misconfigured.
    """
    if not settings.internal_token or x_internal_token != settings.internal_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid internal token")


def get_face_engine(request: Request) -> FaceEngine:
    engine = getattr(request.app.state, "face_engine", None)
    if engine is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Face model not loaded")
    return engine
