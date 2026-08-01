from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Runtime configuration. All values are overridable via environment
    variables (see .env.example). This service is internal-only - it is
    never routed to by Nginx and is only reachable from the NestJS API on
    the Docker network (see Phase 2 architecture).
    """

    internal_token: str = "dev_internal_token_change_me"

    # ArcFace cosine similarity. Measured on 35 real scan frames of 6 people
    # captured through this system (classroom lighting, handheld webcam):
    # same person scored 0.444-1.000 (median 0.714), different people
    # 0.132-0.385. 0.42 sits inside that gap - it accepts every same-person
    # pair observed while staying clear of the highest impostor score.
    # Raise it if false accepts ever appear; a wrong student marked present is
    # a worse failure than an unrecognised scan the operator can simply retry.
    match_threshold: float = 0.42

    # buffalo_s is the small InsightFace model pack (~16MB): fast, CPU-only,
    # no GPU dependency. Swap to "buffalo_l" for higher accuracy at the cost
    # of a much larger model download and slower inference.
    model_name: str = "buffalo_s"
    det_size: int = 640

    min_face_pixels: int = 60  # reject detections smaller than this on the longer bbox side

    host: str = "0.0.0.0"
    port: int = 8000

    class Config:
        env_prefix = "AI_"
        env_file = ".env"


settings = Settings()
