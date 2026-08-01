from fastapi import APIRouter, Depends

from ..config import settings
from ..core.face_engine import FaceEngine
from ..core.face_selection import bbox_longer_side, pick_primary_face
from ..core.image_utils import decode_base64_image
from ..core.matcher import find_best_match
from ..dependencies import get_face_engine, verify_internal_token
from ..schemas import RecognizeRequest, RecognizeResponse

router = APIRouter(prefix="/internal/faces", tags=["faces"])


@router.post("/recognize", response_model=RecognizeResponse, dependencies=[Depends(verify_internal_token)])
def recognize_face(payload: RecognizeRequest, engine: FaceEngine = Depends(get_face_engine)) -> RecognizeResponse:
    image = decode_base64_image(payload.image)
    if image is None:
        return RecognizeResponse(matched=False, reason="invalid_image")

    faces = engine.detect_and_embed(image)
    face = pick_primary_face(faces)
    if face is None:
        return RecognizeResponse(matched=False, reason="no_face_detected")

    bbox = [float(v) for v in face.bbox]

    if bbox_longer_side(face) < settings.min_face_pixels:
        return RecognizeResponse(matched=False, bbox=bbox, reason="face_too_small")

    if not payload.candidates:
        return RecognizeResponse(matched=False, bbox=bbox, reason="no_candidates")

    matched, student_id, confidence = find_best_match(face.normed_embedding, payload.candidates, settings.match_threshold)

    return RecognizeResponse(
        matched=matched,
        studentId=student_id,
        confidence=confidence,
        bbox=bbox,
        reason=None if matched else "below_threshold",
    )
