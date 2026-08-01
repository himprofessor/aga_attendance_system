from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    image: str = Field(..., description="Base64-encoded JPEG/PNG image")


class RegisterResponse(BaseModel):
    faceDetected: bool
    embedding: list[float] | None = None
    bbox: list[float] | None = None
    detScore: float | None = None
    reason: str | None = Field(
        default=None,
        description='One of: invalid_image, no_face_detected, face_too_small (set only when faceDetected is false)',
    )


class CandidateStudent(BaseModel):
    studentId: str
    embeddings: list[list[float]]


class RecognizeRequest(BaseModel):
    image: str = Field(..., description="Base64-encoded JPEG/PNG image")
    candidates: list[CandidateStudent] = Field(
        default_factory=list,
        description="Class roster to match against - scoped per request, this service holds no state.",
    )


class RecognizeResponse(BaseModel):
    matched: bool
    studentId: str | None = None
    confidence: float = 0.0
    bbox: list[float] | None = None
    reason: str | None = Field(
        default=None,
        description='One of: invalid_image, no_face_detected, face_too_small, below_threshold, no_candidates',
    )


class HealthResponse(BaseModel):
    status: str
    modelLoaded: bool
    modelName: str
