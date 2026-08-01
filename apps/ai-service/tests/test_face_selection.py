from types import SimpleNamespace

from app.core.face_selection import bbox_longer_side, pick_primary_face


def make_face(bbox, det_score=0.9):
    return SimpleNamespace(bbox=bbox, det_score=det_score)


def test_pick_primary_face_returns_none_for_empty_list():
    assert pick_primary_face([]) is None


def test_pick_primary_face_returns_the_only_face():
    face = make_face([10, 10, 50, 50])
    assert pick_primary_face([face]) is face


def test_pick_primary_face_picks_largest_bbox_area():
    small = make_face([0, 0, 20, 20])  # area 400
    large = make_face([0, 0, 100, 100])  # area 10000
    medium = make_face([0, 0, 60, 60])  # area 3600

    assert pick_primary_face([small, large, medium]) is large


def test_bbox_longer_side_uses_the_larger_dimension():
    face = make_face([0, 0, 30, 90])
    assert bbox_longer_side(face) == 90
