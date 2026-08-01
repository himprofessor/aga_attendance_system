# AGA Attendance System

Face-recognition attendance system for classrooms. A professor opens the scan page, students look at the camera, and the system matches each face against the enrolled roster and marks them **PRESENT**, **LATE**, or (after the session closes) **ABSENT** — with manual override, reporting, and notifications on top.

## Architecture

| App | Stack | Port | Purpose |
|-----|-------|------|---------|
| [apps/api](apps/api/) | NestJS 11 + Prisma 5 + MySQL 8 | 3001 | REST API: auth (JWT + rotating refresh cookie), users, classes, courses, attendance, reports, dashboard, notifications |
| [apps/web](apps/web/) | Nuxt 3 (SPA) + Pinia + Tailwind | 3000 | Admin/professor dashboard, face registration, live scan page |
| [apps/ai-service](apps/ai-service/) | FastAPI + InsightFace (`buffalo_s`, ONNX CPU) | 8000 | Internal-only face embedding + matching service |

The web app talks only to the API. The API talks to the AI service over an internal token-authenticated channel (`AI_INTERNAL_TOKEN`); face embeddings are stored in MySQL and matching happens per-roster at scan time. Full endpoint reference: [docs/API.md](docs/API.md) · OpenAPI spec: [docs/openapi.json](docs/openapi.json) · Swagger UI at `/api/docs` when the API is running.

## Prerequisites

- Node.js ≥ 20
- Python 3.11 or 3.12 (⚠️ not 3.10 — on recent macOS, scipy wheels for 3.10 fail to load)
- Docker (for MySQL + phpMyAdmin)

## Quick start

```bash
# 1. Environment files
cp .env.example .env
cp apps/api/.env.example apps/api/.env          # set AI_SERVICE_URL=http://localhost:8000 for local dev
cp apps/ai-service/.env.example apps/ai-service/.env

# 2. Database (MySQL 8 + phpMyAdmin on :8081)
docker compose up -d

# 3. API
cd apps/api
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev                                # http://localhost:3001

# 4. AI service (new terminal)
cd apps/ai-service
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --port 8000   # downloads buffalo_s weights on first run

# 5. Web (new terminal)
cd apps/web
npm install
npm run dev                                      # http://localhost:3000
```

### Seeded logins

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `Admin@12345` |
| Professor | `kosoma` | `Teacher@12345` |
| Students | `vatey`, `sovan`, `odom`, `many`, `bopha` | `Student@12345` |

Seed data includes 2 classes and 2 courses (Python, C Programming).

## Tests

```bash
cd apps/api && npm test              # 60 unit tests (services, guards, time utils)
cd apps/ai-service && .venv/bin/python -m pytest   # 14 tests (matcher, face selection, image utils)
```

## Typical flow

1. Log in as **admin** → create students and a class, assign students, create a course with a schedule and grace period.
2. Open a student's page → **Register face** (webcam capture; the AI service rejects blurry/multi-face/too-small captures).
3. Log in as the **professor** → open **Scan attendant** for the running course → camera frames are matched against the roster; each student is marked PRESENT/LATE on first sight and check-out time is updated on re-scan.
4. The scheduler closes the session after the course end time: unscanned students become ABSENT and admins are notified of unknown faces.
5. **Attendant report** page: filter by class/course/date, override any record (with audit note), export what you need.

## Deployment notes

- [docker/ai-service.Dockerfile](docker/ai-service.Dockerfile) builds a self-contained AI-service image with the model weights baked in (no internet needed at runtime).
- The API validates its env at boot ([apps/api/src/config/env.validation.ts](apps/api/src/config/env.validation.ts)) — it fails fast if secrets are missing or default-valued in production.
- `NUXT_PUBLIC_API_BASE` overrides the API URL for the web build at runtime.
