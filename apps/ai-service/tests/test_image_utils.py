import base64

import cv2
import numpy as np

from app.core.image_utils import decode_base64_image


def _make_base64_png(width=20, height=20) -> str:
    image = np.zeros((height, width, 3), dtype=np.uint8)
    ok, buffer = cv2.imencode(".png", image)
    assert ok
    return base64.b64encode(buffer.tobytes()).decode("ascii")


def test_decode_base64_image_valid_png():
    encoded = _make_base64_png()
    image = decode_base64_image(encoded)
    assert image is not None
    assert image.shape[0] == 20
    assert image.shape[1] == 20


def test_decode_base64_image_with_data_url_prefix():
    encoded = _make_base64_png()
    image = decode_base64_image(f"data:image/png;base64,{encoded}")
    assert image is not None


def test_decode_base64_image_rejects_invalid_base64():
    assert decode_base64_image("not-valid-base64!!!") is None


def test_decode_base64_image_rejects_valid_base64_that_is_not_an_image():
    garbage = base64.b64encode(b"this is not an image").decode("ascii")
    assert decode_base64_image(garbage) is None
