export interface RegisterFaceResult {
  faceDetected: boolean;
  embedding?: number[];
  bbox?: number[];
  detScore?: number;
  reason?: 'invalid_image' | 'no_face_detected' | 'face_too_small';
}

export interface RecognizeCandidate {
  studentId: string;
  embeddings: number[][];
}

export interface RecognizeFaceResult {
  matched: boolean;
  studentId?: string;
  confidence: number;
  bbox?: number[];
  reason?: 'invalid_image' | 'no_face_detected' | 'face_too_small' | 'below_threshold' | 'no_candidates';
}
