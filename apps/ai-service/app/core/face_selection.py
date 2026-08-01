from typing import Any


def _bbox_area(face: Any) -> float:
    x1, y1, x2, y2 = face.bbox
    return max(0.0, x2 - x1) * max(0.0, y2 - y1)


def pick_primary_face(faces: list[Any]) -> Any | None:
    """
    Enforces the single-face-per-frame rule: if a captured frame contains
    more than one face (e.g. someone walks behind the person scanning), the
    largest face is used and the rest are silently ignored - see Phase 1
    FR17. Returns None if the frame has no faces at all.
    """
    if not faces:
        return None
    return max(faces, key=_bbox_area)


def bbox_longer_side(face: Any) -> float:
    x1, y1, x2, y2 = face.bbox
    return max(x2 - x1, y2 - y1)
