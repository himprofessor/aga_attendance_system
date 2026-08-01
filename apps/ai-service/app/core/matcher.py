import numpy as np

from ..schemas import CandidateStudent


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


def find_best_match(
    query_embedding: np.ndarray,
    candidates: list[CandidateStudent],
    threshold: float,
) -> tuple[bool, str | None, float]:
    """
    Scans every embedding of every candidate student and returns the single
    best match, matching the "at most one match per scan" contract from
    Phase 2 (the roster is scoped per-request by the caller, not held here).
    """
    best_student_id: str | None = None
    best_score = -1.0

    for candidate in candidates:
        for raw_embedding in candidate.embeddings:
            score = cosine_similarity(query_embedding, np.array(raw_embedding, dtype=np.float32))
            if score > best_score:
                best_score = score
                best_student_id = candidate.studentId

    if best_student_id is None:
        return False, None, 0.0

    matched = best_score >= threshold
    return matched, (best_student_id if matched else None), best_score
