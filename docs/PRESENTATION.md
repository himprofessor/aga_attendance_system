# Presentation Guide — Face Recognition Attendance System

Companion notes for [`slides.html`](./slides.html). Open the deck in a browser and drive it with **→ / ←** (or Space). Press **F** for fullscreen before you start.

**Before you present:** put your team members' names on slide 1 (edit the `.presenters` line in `slides.html`), and start the stack so the live demo is ready (see [Run sheet](#0-run-sheet-do-this-before-you-walk-in)).

---

## 0. Run sheet (do this before you walk in)

```bash
cd final-project/aga_attendance_system
docker compose up -d                                    # MySQL
cd apps/api        && node dist/main.js &               # API  :3001
cd apps/ai-service && .venv/bin/python -m uvicorn app.main:app --port 8000 &
cd apps/web        && NUXT_PUBLIC_API_BASE=/api/v1 PORT=3000 node .output/server/index.mjs &
```

Check all three respond before you present:

```bash
curl -s localhost:3001/health && curl -s localhost:8000/health && curl -sI localhost:3000 | head -1
```

The AI service takes ~10 seconds to load the model on first start. **Warm it up with one scan** before the class — the first inference is always the slowest and you don't want that pause on stage.

| Login | Username | Password |
|-------|----------|----------|
| Admin | `admin` | `Admin@12345` |
| Professor | `kosoma` | `Teacher@12345` |

> **Camera note:** browsers only allow webcam access on `https://` or `localhost`. Present from `http://localhost:3000` — not from the LAN IP, or the camera silently fails.

---

## 1. Timing (10 minutes)

| Section | Slides | Time |
|---------|--------|------|
| Problem & solution | 1–4 | 1.5 min |
| **Live demo** | — | **3 min** |
| Architecture & data model | 5–7 | 2 min |
| ML pipeline & calibration | 8–10 | 2 min |
| Engineering & limits | 11–14 | 1.5 min |

The demo is the part they'll remember. If you're running short, cut architecture detail, never the demo.

---

## 2. Talking points per slide

**1 · Title.** Name the team and the one-line pitch: *"Attendance taken by looking at the camera, not by calling names."*

**2 · The problem.** Roll call in a 40-student class costs 5+ minutes of every session — roughly 10 hours across a semester. Worse, spoken roll call is trivially gamed: someone answers for an absent friend. Paper registers can't be queried later.

**3 · What we built.** Three things: students enroll a face once; the professor runs a live scan and the roster fills itself; every record is queryable, exportable, and correctable by an admin.

**4 · Demo bookmark.** Say what they're about to see, then switch to the browser. Don't read the slide.

**5 · Architecture.** Three services, each chosen for a reason:
- **Nuxt 3 (Vue) SPA** — talks only to the API, never to the AI service.
- **NestJS + Prisma + MySQL** — all business rules, auth, and data live here.
- **FastAPI + InsightFace** — pure face maths, internal-only, no database access.

The point to make: **the AI service is isolated**. It's reachable only from the API with a shared internal token, never exposed to the internet. If it goes down, the rest of the app still works.

**6 · Data model.** 10 tables. Highlight the join that makes the whole thing work: `AttendanceRecord` is unique on `(student, course, date)` — that constraint is *why* a student can't be double-marked, no matter how many times they're scanned.

**7 · Face enrollment.** One reference image per student → a 512-number vector stored in MySQL. **We never compare images — we compare vectors.** Say this out loud; it's the conceptual leap most audiences need.

**8 · The pipeline.** Detect → pick the largest face → embed → compare against *only this class's* roster. Scoping the comparison to the class is both a speed win and an accuracy win: fewer candidates means fewer chances to confuse two people.

**9 · Threshold calibration.** *This is your strongest slide for an ML audience.* We didn't guess the threshold — we measured it on 35 real scan frames of 6 people, captured through this system in classroom lighting:
- Same person: **0.444 – 1.000** (median 0.714)
- Different people: **0.132 – 0.385**

There is a clean gap between those ranges, and **0.42** sits inside it. Then make the asymmetry argument: a false accept (wrong student marked present) is a *worse* failure than a false reject (an unrecognized scan the professor simply retries). So when in doubt we bias toward rejecting.

**10 · Attendance rules.** PRESENT inside the grace period, LATE after it, and a scheduler that runs every minute closes the session at the class end time — marking anyone never seen as ABSENT and auto-checking-out anyone still open. An unknown face gets logged with its image and notifies admins.

**11 · Security & privacy.** Face data is biometric, so: images validated by magic bytes (not the client's content-type header, which is forgeable), JWT with short-lived access tokens plus rotating refresh cookies, bcrypt at 12 rounds, rate limits, role guards plus row-level scoping, and an audit log on every manual override.

**12 · Engineering quality.** 78 automated tests, environment validation that refuses to boot with default secrets in production, and Docker images with the model weights baked in so deployment needs no internet.

**13 · Limits.** Own these before the teacher raises them — see [§4](#4-limitations-own-these-first).

**14 · Q&A.**

---

## 3. Live demo script (3 minutes)

Do it in this exact order — each step sets up the next.

1. **Log in as `admin`.** Land on the dashboard: real counts, attendance by month, attendance by class.
2. **Class → ML01 → click the class name.** Show the roster and the **Faces Registered** counter. Point at a student showing *Not registered* — "this student cannot be matched yet, and the system tells us before class starts."
3. **Register a face.** Users → pick a student → capture from webcam. Show that it rejects a bad frame (cover the camera, or stand too far away) before accepting a good one. *The rejection is the interesting part — it proves quality control.*
4. **Log in as `kosoma` → Scan Attendant → select the course.** Look at the camera. The student is matched and marked, with the confidence score visible.
5. **Scan the same face again.** It says *already marked* — no duplicate row. This answers the "can students scan twice?" question before it's asked.
6. **Attendant Report.** Filter by class, then **Export to Excel**. Land the closing line: *"the register is now data, not paper."*

**If the camera fails:** don't debug on stage. Switch to the class detail page and the report — the seeded data already contains PRESENT, LATE, and ABSENT records, so you can tell the whole story from existing data. Have this fallback in mind before you start.

---

## 4. Limitations (own these first)

Saying these yourself reads as rigour; being caught by them reads as an oversight.

- **One reference image per student.** More angles and lighting conditions per person would make matching more robust. The schema already supports many embeddings per student — it's enrollment UX we didn't build.
- **No liveness detection.** A printed photo or a phone screen held to the camera could pass. This is *the* known gap in the system and the first thing we'd build next (blink/motion challenge, or depth).
- **Threshold tuned on 6 people.** The gap between genuine and impostor scores is clean, but 6 people is a small sample; a full class would tighten the estimate.
- **CPU-only inference** using the small `buffalo_s` model — fine for one classroom camera, but a campus-wide rollout would want GPU inference or the larger `buffalo_l` model.
- **Accuracy varies with conditions.** Poor lighting, motion blur, and masks all reduce match quality. The system rejects a low-quality frame rather than guessing — which is the right trade, but it means the operator sometimes retries.

---

## 5. Likely questions

**"What if two students look alike — twins?"**
Cosine similarity between different people topped out at 0.385 in our measurements, well below the 0.42 threshold, but identical twins are the genuine worst case and we have not tested them. The honest answer: the professor can override any record, and every override is written to the audit log.

**"Can a student cheat with a photo of their friend?"**
Yes — that's our known liveness gap, and we'd add a motion or blink challenge next. Note that the scan happens on the professor's device in front of the class, which limits the opportunity in practice.

**"Why store vectors instead of photos?"**
Speed and privacy. Comparing 512 numbers is far cheaper than comparing images, and a vector can't be viewed as a face the way a photo can. We do keep one reference image for admin verification, in object storage rather than the database.

**"Why a separate Python service instead of doing it all in one language?"**
The mature face-recognition libraries are Python. Splitting it lets each side use its best tool, keeps the model isolated from user-facing traffic, and means the AI service can be scaled or swapped independently.

**"How do you know it actually works?"**
78 automated tests plus end-to-end verification: registering a face, matching it at a measured confidence, rejecting an image with no face, and correctly refusing to create a duplicate record on re-scan.

**"What happens if the AI service crashes mid-class?"**
Scans return an error and nothing is written, but the rest of the app — reports, rosters, manual marking — keeps working. Attendance can still be recorded by admin override.

---

## 6. One-sentence summary

> A student looks at a camera, a 512-dimension face vector is compared against that class's roster with a threshold we calibrated from measured data, and the attendance register fills itself — with every record auditable and correctable.
