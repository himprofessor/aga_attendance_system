import logging
from typing import Any

import numpy as np

logger = logging.getLogger("ai-service.face_engine")


class FaceEngine:
    """
    Thin wrapper around InsightFace's FaceAnalysis app. Loaded once at
    process startup (see app/main.py lifespan) - model loading takes a
    couple of seconds and must not happen per-request.
    """

    def __init__(self, model_name: str, det_size: int):
        # Imported lazily so unit tests that don't need the real model
        # (see tests/) don't pay the import cost / require the model files.
        from insightface.app import FaceAnalysis

        self.model_name = model_name
        self._app = FaceAnalysis(name=model_name, providers=["CPUExecutionProvider"])
        self._app.prepare(ctx_id=0, det_size=(det_size, det_size))
        logger.info("FaceEngine ready: model=%s det_size=%s", model_name, det_size)

    def detect_and_embed(self, image: np.ndarray) -> list[Any]:
        return self._app.get(image)
