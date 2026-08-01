import numpy as np
import pytest

from app.core.matcher import cosine_similarity, find_best_match
from app.schemas import CandidateStudent


def test_cosine_similarity_identical_vectors_is_one():
    v = np.array([1.0, 2.0, 3.0])
    assert cosine_similarity(v, v) == pytest.approx(1.0)


def test_cosine_similarity_orthogonal_vectors_is_zero():
    a = np.array([1.0, 0.0])
    b = np.array([0.0, 1.0])
    assert cosine_similarity(a, b) == pytest.approx(0.0)


def test_cosine_similarity_handles_zero_vector():
    a = np.array([0.0, 0.0])
    b = np.array([1.0, 1.0])
    assert cosine_similarity(a, b) == 0.0


def test_find_best_match_picks_highest_scoring_candidate_across_embeddings():
    query = np.array([1.0, 0.0, 0.0], dtype=np.float32)
    candidates = [
        CandidateStudent(studentId="student-far", embeddings=[[0.0, 1.0, 0.0]]),
        CandidateStudent(studentId="student-close", embeddings=[[0.1, 0.9, 0.0], [0.99, 0.01, 0.0]]),
    ]

    matched, student_id, confidence = find_best_match(query, candidates, threshold=0.9)

    assert matched is True
    assert student_id == "student-close"
    assert confidence > 0.9


def test_find_best_match_returns_unmatched_below_threshold():
    query = np.array([1.0, 0.0, 0.0], dtype=np.float32)
    candidates = [CandidateStudent(studentId="student-a", embeddings=[[0.0, 1.0, 0.0]])]

    matched, student_id, confidence = find_best_match(query, candidates, threshold=0.45)

    assert matched is False
    assert student_id is None
    assert confidence == pytest.approx(0.0)


def test_find_best_match_with_no_candidates():
    query = np.array([1.0, 0.0, 0.0], dtype=np.float32)

    matched, student_id, confidence = find_best_match(query, [], threshold=0.45)

    assert matched is False
    assert student_id is None
    assert confidence == 0.0
