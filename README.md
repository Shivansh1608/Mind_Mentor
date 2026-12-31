<<<<<<< HEAD
# MindMentor — Think · Heal · Grow

MindMentor is a full-stack, non-diagnostic AI-powered mental wellness and career mentorship web application built with **React + Vite + Tailwind CSS**, **Node.js + Express**, **MongoDB**, **JWT authentication**, and the **Google Gemini API**.

> **Important Non-Diagnostic Disclaimer:** MindMentor is a supportive, non-diagnostic wellness aid. It does not diagnose, treat, or replace professional mental-health care or medical advice. For urgent support in India, call **112** (Emergency) or **Tele-MANAS** at **14416** / **1800-891-4416**.

---

## Key Features
- **Safety-First Layer (`server/src/services/safetyService.js`)**:
  - Pre-LLM and post-LLM multilingual crisis detection (English, Hinglish, Hindi, Spanish) across Emotional Support chat, Career Mentor chat, Mood Journal notes, and Self-Check results.
  - Crisis triggers return a fixed supportive message with India helplines (`112`, Tele-MANAS `14416` / `1800-891-4416`) and display a visible `CrisisBanner`.
  - Safety events are logged without storing raw message text unless the user explicitly opts in.
- **Hybrid 70-Question Wellness Self-Check (`server/src/config/questionnaire.js`)**:
  - 70 structured Likert items (`0–4`) mapped to 8 sub-scales (`mood`, `anxiety`, `stress`, `burnout`, `sleep`, `social`, `motivation`, `workLifeBalance`) with reverse-scoring and `0–100` normalization.
  - Progress auto-saves and resumes across sessions.
  - Sends only sanitized numeric sub-scale scores (zero PII/raw text) to Gemini for structured JSON interpretation (`summary`, `strengths[]`, `suggestions[]`, `whenToSeekHelp`), validated via Zod with deterministic rule-based fallback.
- **Emotional Support & Career Mentor Chats**:
  - Powered by server-side `@google/genai` with safety settings, timeouts, exponential-backoff retries, and deterministic fallback.
- **Mood Journal & Overview Dashboard**:
  - Track mood label, mood/stress/energy sliders (`1–10`), reflection notes, 7/30-day trend charts, and sanitized weekly reflections.
  - Real weekly dashboard summary, chronological recent activity, and career goal progress.
- **Career Roadmap & Career Brain**:
  - 4-stage personalized Career Roadmap (`Foundation`, `Development`, `Professional`, `Expert`) with task completion tracking and XP rewards.
  - Career Brain parses user-provided resume/bio text via Gemini (plus optional public GitHub API lookup—never scrapes LinkedIn), builds interactive `Simple` and `Force` skill graphs, and highlights skill gaps vs. target role.
- **Unified Gamification & Privacy Controls**:
  - Unified Level 1+ progression (`LEVEL_THRESHOLDS`), calendar-day streak rules, daily XP caps, idempotent task awards, and automatic badge unlocks.
  - Profile settings for AI consent toggles, **Export My Data (JSON)**, and **Delete My Account & Data**.
  - Multilingual UI (`English`, `हिन्दी`, `Hinglish`, `Español`), Motion toggle + `prefers-reduced-motion`, mobile responsive drawer, and keyboard/ARIA accessibility.

---

## Setup & Installation

### 1. Prerequisites
- Node.js `v20+` (verified on `v24.12.0`)
- MongoDB running locally (`mongodb://127.0.0.1:27017/mindmentor`) **or** set `USE_IN_MEMORY_DB=true` for ephemeral local testing

### 2. Environment Variables
Copy `.env.example` to `.env` in the repository root and configure:
```bash
cp .env.example .env
```
| Variable | Description | Default / Example |
|---|---|---|
| `PORT` | Express API port | `5000` |
| `NODE_ENV` | Environment (`development`, `production`, `test`) | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/mindmentor` |
| `USE_IN_MEMORY_DB` | Use ephemeral in-memory MongoDB for demos | `false` |
| `JWT_SECRET` | Secret key for signing JWTs (32+ chars in prod) | `replace_with_a_long_random_secret` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `CLIENT_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:5173` |
| `GEMINI_API_KEY` | **Server-only** Google Gemini API key | `your_gemini_api_key_here` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |
| `GEMINI_TIMEOUT_MS` | Request timeout in milliseconds | `12000` |

> **Security Note:** Never expose `GEMINI_API_KEY` in `client/` or commit `.env` to git.

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### 5. Available Scripts
| Script | Purpose |
|---|---|
| `npm run dev` | Start both Express API and Vite frontend |
| `npm run build` | Production build of React frontend |
| `npm test` | Run backend Vitest + Supertest suite (`BB-1`..`BB-9`, `WB-1`..`WB-7`) |
| `npm --prefix client test` | Run frontend i18n translation parity test |
| `npm run test:e2e` | Run Playwright end-to-end smoke test |
=======
# Mind_Mentor
Depresion Detection
>>>>>>> 27977dddba08037ee21441b48f40874859c065d1
