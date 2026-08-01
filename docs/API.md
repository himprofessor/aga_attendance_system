# Attendance System — REST API Reference

Base URL: `http://<host>/api/v1` · Interactive docs: `GET /api/docs` (Swagger UI) · Machine spec: [`openapi.json`](./openapi.json)

## Conventions

**Authentication.** Every endpoint requires `Authorization: Bearer <accessToken>` unless marked **Public**. Access tokens come from `POST /auth/login` (15 min TTL); a rotating refresh token is kept in an httpOnly cookie scoped to `/api/v1/auth`.

**Roles.** `ADMIN`, `PROFESSOR`, `STUDENT`. Role requirements listed per endpoint. Beyond role checks, row-level scoping applies: professors only manage/see courses they teach; students only see their own data.

**Success envelope.** Every 2xx response is wrapped:

```json
{ "success": true, "data": { } }
```

**Error shape.** Every error (4xx/5xx) has:

```json
{
  "statusCode": 400,
  "path": "/api/v1/users",
  "timestamp": "2026-08-01T04:00:00.000Z",
  "message": "Username is already taken",
  "error": "Conflict"
}
```

`message` is a string, or an array of strings for field-validation failures.

**Pagination.** List endpoints accept `page` (default 1), `limit` (default 10, max 100), `search`, and return:

```json
{ "items": [], "meta": { "total": 42, "page": 1, "limit": 10, "totalPages": 5 } }
```

**Rate limits.** Global 100 req/min per client. `POST /auth/login`, password-reset endpoints: 5/min. `POST /auth/refresh`: 20/min. Exceeding returns `429`.

---

## Auth

### POST /auth/login — Public, 5/min
Body: `{ "username": "admin", "password": "Admin@12345" }` (both required strings).
`200` → `data: { accessToken, user: { id, username, email, firstName, lastName, role } }` + sets refresh cookie.
`401` — invalid credentials or inactive account (deliberately indistinguishable).

### POST /auth/refresh — Public (cookie), 20/min
No body; requires the `refreshToken` cookie. Rotates it (old token becomes invalid immediately — reuse is detected and rejected).
`200` → `data: { accessToken }`. `400` missing cookie · `401` invalid/expired/reused token.

### POST /auth/logout — Public (cookie)
Revokes the refresh token server-side and clears the cookie. `204`, no body.

### POST /auth/password-reset/request — Public, 5/min
Body: `{ "email": "user@example.com" }`. Always `200` with a generic message (no account-existence leak). Token delivery is currently logged server-side pending an SMTP provider.

### POST /auth/password-reset/confirm — Public, 5/min
Body: `{ "token": "<hex token>", "newPassword": "NewPass@123" }`. Password policy: ≥8 chars, ≥1 digit, ≥1 special.
`200` on success (also revokes all existing sessions). `400` invalid/expired/used token or weak password.

---

## Users

### GET /users/me — any role
`200` → the caller's full profile (id, username, email, names, dob, gender, nationality, school, department, province, description, role, status, avatarUrl, classId, createdAt, updatedAt, lastSeenAt).

### PATCH /users/me — any role
Body (all optional): `firstName`, `lastName`, `email`, `dob` (ISO date). `409` if email taken.

### PATCH /users/me/password — any role
Body: `{ "currentPassword": "...", "newPassword": "..." }`. `401` wrong current password · `400` weak new password.

### GET /users — ADMIN
Query: pagination + `role` (`ADMIN|PROFESSOR|STUDENT`) + `status` (`ACTIVE|INACTIVE`). Search matches username/email/first/last name.

### POST /users — ADMIN
Body (required): `username`, `password` (policy above), `email`, `firstName`, `lastName`, `role`.
Optional: `dob`, `gender` (`MALE|FEMALE|OTHER`), `nationality`, `school`, `department`, `province`, `description`, `classId` (students only).
`201` → created profile · `409` duplicate username/email · `400` validation.

### GET /users/{id} — ADMIN
`200` profile · `404` not found.

### PATCH /users/{id} — ADMIN
Same fields as create minus `password`, plus `status`. `409` duplicate email.

### DELETE /users/{id} — ADMIN
Soft delete: sets status `INACTIVE` (history is preserved; FK constraints intentionally block hard deletes). `200` → updated profile.

---

## Classes

A class is a cohort/section (e.g. `A01`) with a recurring daily time slot; times are `"HH:mm"` 24h strings.

| Method/Path | Roles | Notes |
|---|---|---|
| GET /classes | ADMIN, PROFESSOR | paginated; `_count.students` / `_count.courses` included |
| GET /classes/{id} | ADMIN, PROFESSOR | `404` if missing |
| POST /classes | ADMIN | body: `name` (unique), `startTime`, `endTime`, `roomText?` · `400` if `endTime <= startTime` · `409` duplicate name |
| PATCH /classes/{id} | ADMIN | partial body, same validation |
| DELETE /classes/{id} | ADMIN | `409` if courses still reference it |

Sample class object:

```json
{
  "id": "cms9...", "name": "A01", "startTime": "08:00", "endTime": "09:00",
  "roomText": "Room 101", "createdAt": "...", "updatedAt": "...",
  "_count": { "students": 3, "courses": 1 }
}
```

---

## Courses

| Method/Path | Roles | Notes |
|---|---|---|
| GET /courses | ADMIN, PROFESSOR | filters: `classId`, `status` (`ACTIVE|COMPLETED|ARCHIVED`); includes `class {id,name}` and `teacher {id,firstName,lastName,username}` |
| GET /courses/{id} | ADMIN, PROFESSOR | |
| POST /courses | ADMIN, PROFESSOR | body: `name`, `classId`, `teacherId?`, `status?`. A professor omitting `teacherId` becomes the teacher. `400` bad classId, or teacherId not a PROFESSOR |
| PATCH /courses/{id} | ADMIN, or the teaching PROFESSOR | `403` if a professor edits someone else's course |
| DELETE /courses/{id} | ADMIN, or the teaching PROFESSOR | `409` if attendance records exist |

---

## Face registration

### POST /students/{studentId}/face — ADMIN
`multipart/form-data`, field `image`: JPEG/PNG/WEBP, ≤5MB, containing exactly one clear face.
`201` → `data: { id, imageKey, createdAt }` (embedding stored server-side, never returned).
`400` — not an image / no face detected / face too small · `404` — id is not a STUDENT · `503` — AI service down.

### GET /students/{studentId}/face — ADMIN, PROFESSOR, or the student themself
`200` → array of `{ id, imageKey, createdAt }`. `403` if a student queries another student.

### DELETE /students/{studentId}/face/{embeddingId} — ADMIN
Removes the embedding row and stored image. `404` if the embedding doesn't belong to that student.

---

## Attendance

### POST /attendance/scan — ADMIN, or the teaching PROFESSOR
`multipart/form-data`: `courseId` (string) + `image` (camera frame, ≤5MB).
`201` → `data`:

```json
{
  "outcome": "marked_present",
  "studentId": "cms9...",
  "studentName": "Vatey Student",
  "confidence": 0.87,
  "message": "Vatey Student marked present"
}
```

`outcome` values: `marked_present` (within grace period, default 10 min after class start) · `marked_late` (after grace, before end) · `already_marked` (re-scan; updates check-out time) · `unknown_face` (real face, below match threshold — logged + admins notified) · `no_face` (nothing usable in frame, or no roster faces registered).
`403` professor scanning a course they don't teach · `404` unknown course · `503` AI service down.

### GET /attendance/records — ADMIN, or the teaching PROFESSOR
Query: `courseId` (required), `date` (optional, defaults today). `200` → the day's records, newest check-in first, each with `student {id,username,firstName,lastName,role}`, `status`, `checkInAt`, `checkOutAt`.

### PATCH /attendance/records/{id} — ADMIN
Body: `{ "status": "LEAVE", "reason": "Approved medical leave" }` (`status` ∈ `PRESENT|LATE|ABSENT|LEAVE`, `reason` required ≤500 chars).
`200` → updated record with `overriddenById`/`overrideReason` set. Writes an `ATTENDANCE_OVERRIDE` audit-log entry. `404` unknown record.

**Session close (automatic).** A scheduler runs every minute; when a class's `endTime` passes, students seen during the session get `checkOutAt` stamped and roster students never seen are inserted as `ABSENT`. Idempotent.

---

## Notifications

| Method/Path | Roles | Notes |
|---|---|---|
| GET /notifications | any | own notifications, newest 50; `?unreadOnly=true` filters |
| PATCH /notifications/{id}/read | any | own notifications only; `404` otherwise |

Currently emitted: `UNKNOWN_FACE` (to all admins, on below-threshold scans, linked to the unknown-face log entry).

---

## Reports

### GET /reports/attendance — any role (scoped)
Query: pagination + `from`, `to` (ISO dates, inclusive), `classId`, `courseId`.
Scoping: ADMIN sees all · PROFESSOR only their courses · STUDENT only themself.
`200` → rows of:

```json
{
  "studentId": "...", "studentName": "Vatey Student", "username": "vatey",
  "className": "A01", "courseId": "...", "courseName": "Python",
  "actualAttendance": 12, "late": 2, "leave": 1, "absence": 3
}
```

### GET /reports/attendance/export — any role (same scoping)
Same query params; returns `text/csv` with `Content-Disposition: attachment` (opens in Excel). Columns: No, Name, Username, Class, Course, Actual Attendance, Late, Leave, Absence.

---

## Dashboard — ADMIN, PROFESSOR

| Method/Path | Response |
|---|---|
| GET /dashboard/stats | `{ totalStudents, totalClasses, totalCourses, absenceToday }` |
| GET /dashboard/attendance-by-month?year=2026 | `{ year, points: [{ month: "January", male, female, other }, ...12] }` (PRESENT+LATE counts) |
| GET /dashboard/attendance-by-class?from&to | `{ from, to, bars: [{ className, count }] }` (defaults to current month) |

---

## Health

`GET /health` — Public, unversioned (no `/api/v1` prefix). `200` → `{ status: "ok", timestamp }`. Used by Docker health checks.

---

## Internal AI service (not publicly routed)

The Python FastAPI service is reachable only on the internal Docker network and authenticated via the `X-Internal-Token` header. Contract (for operators; browsers never call it):

- `POST /internal/faces/register` — `{ image: <base64> }` → `{ faceDetected, embedding[512], bbox, detScore, reason? }`
- `POST /internal/faces/recognize` — `{ image, candidates: [{ studentId, embeddings[][] }] }` → `{ matched, studentId?, confidence, bbox?, reason? }` (at most one match; largest face wins if several are in frame)
- `GET /health` → `{ status, modelLoaded, modelName }`
