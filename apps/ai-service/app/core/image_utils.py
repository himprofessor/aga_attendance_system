import base64
import binascii

import cv2
import numpy as np


def decode_base64_image(data: str) -> np.ndarray | None:
    """
    Decodes a base64 image (optionally with a "data:image/...;base64," prefix)
    into a BGR numpy array as OpenCV/InsightFace expect. Returns None if the
    payload is not valid base64 or not a decodable image - callers treat this
    as an "invalid_image" response rather than raising, since malformed
    client input is expected traffic, not a server error.
    """
    try:
        if "," in data and data.strip().lower().startswith("data:"):
            data = data.split(",", 1)[1]
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError):
        return None

    buffer = np.frombuffer(raw, dtype=np.uint8)
    image = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    return image
