from fastapi import APIRouter, Depends

from ..config import settings
from ..core.face_engine import FaceEngine
from ..core.face_selection import bbox_longer_side, pick_primary_face
from ..core.image_utils import decode_base64_image
from ..dependencies import get_face_engine, verify_internal_token
from ..schemas import RegisterRequest, RegisterResponse

router = APIRouter(prefix="/internal/faces", tags=["faces"])


@router.post("/register", response_model=RegisterResponse, dependencies=[Depends(verify_internal_token)])
def register_face(payload: RegisterRequest, engine: FaceEngine = Depends(get_face_engine)) -> RegisterResponse:
    image = decode_base64_image(payload.image)
    if image is None:
        return RegisterResponse(faceDetected=False, reason="invalid_image")

    faces = engine.detect_and_embed(image)
    face = pick_primary_face(faces)
    if face is None:
        return RegisterResponse(faceDetected=False, reason="no_face_detected")

    if bbox_longer_side(face) < settings.min_face_pixels:
        return RegisterResponse(faceDetected=False, reason="face_too_small")

    return RegisterResponse(
        faceDetected=True,
        embedding=face.normed_embedding.tolist(),
        bbox=[float(v) for v in face.bbox],
        detScore=float(face.det_score),
    )
