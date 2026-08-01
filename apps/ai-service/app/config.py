from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Runtime configuration. All values are overridable via environment
    variables (see .env.example). This service is internal-only - it is
    never routed to by Nginx and is only reachable from the NestJS API on
    the Docker network (see Phase 2 architecture).
    """

    internal_token: str = "dev_internal_token_change_me"

    # ArcFace cosine similarity: same person typically scores > 0.5-0.6 with
    # buffalo_s, different people < 0.3. 0.45 is a conservative middle ground
    # that favors rejecting uncertain matches (logged as "unknown") over
    # false-accepting a proxy - tune per Phase 8 hardening once real usage
    # data is available.
    match_threshold: float = 0.45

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
