# MindMentor — Report Update Pack (Phase 6)

This document provides corrected, verified content to synchronize **`PROJECT_REPORT_FINAL.pdf`** with the actual MindMentor implementation.

---

## 1. Architecture Sync (Replaces Python FastAPI / SLM Claims)

> **Correction Summary:** The original report described a separate Python 3.10+ FastAPI ML service running PyTorch / Hugging Face Transformers (SLM). The implemented system uses a **Node.js + Express REST API** that communicates directly with the **Google Gemini API** (`@google/genai`) using a server-side `GEMINI_API_KEY`, wrapped with a pre/post **Safety Layer** and a deterministic **rule-based fallback**.

### Revised System Architecture Diagram (Mermaid)

```mermaid
flowchart LR
    U["User (Web Browser)"] -->|HTTPS / JSON| FE["React + Vite + Tailwind CSS SPA"]
    FE -->|REST + Bearer JWT| API["Node.js + Express API (Helmet, CORS, Rate Limit, Zod)"]
    API -->|Verify Token| AUTH["JWT Auth & Owner Authorization"]
    API -->|Pre/Post Check| SAFE["Safety Layer (Crisis Detection, Disclaimers, India Helplines)"]
    API -->|Read / Write| DB[("MongoDB (Mongoose Collections)")]
    API -->|Rule-Based Scoring| SCORE["70-Question Sub-scale Scorer (8 Domains, 0-100)"]
    SCORE -->|Sanitized Scores Only| GEM["Google Gemini API (@google/genai, Timeout + Backoff)"]
    API -->|Chat, Roadmap, Brain Prompts| GEM
    GEM -->|API Error / Invalid JSON| FB["Deterministic Rule-Based Fallback"]
    SAFE -->|Crisis Triggered| HELPLINE["Fixed Supportive Reply + 112 / Tele-MANAS 14416"]
```

### Updated Technologies Table (Replaces Table 2.4 & Table 4.2 ML Rows)

| Layer | Technology | Role in MindMentor |
|---|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Lucide Icons | Single-page application with i18n, Motion toggle, charts, and SVG skill graphs |
| Backend API | Node.js, Express.js, Zod, Helmet, CORS, Express-Rate-Limit | REST routing, input validation, safety checks, rule-based scoring, gamification |
| Authentication | JWT (`jsonwebtoken`), `bcryptjs` | Password hashing (cost 10), signed expiring tokens, owner-scoped access |
| Database | MongoDB, Mongoose | Persistent storage for users, moods, chats, screenings, drafts, roadmaps, graphs, safety events |
| AI Engine | Google Gemini API (`@google/genai`, `gemini-2.5-flash`) | Conversational support, career mentoring, structured JSON interpretation, roadmap & skill extraction |
| Testing | Vitest, Supertest, MongoDB Memory Server, Playwright | Automated black-box (`BB-1..9`), white-box (`WB-1..7`), i18n parity, and E2E smoke tests |

---

## 2. Implemented REST API Endpoints (Replaces Table 4.3 & Table A1.1)

| Method & Endpoint | Purpose | Auth | Request Body (Summary) | Response (Summary) |
|---|---|---|---|---|
| `GET /api/health` | Service health & Gemini config check | Public | — | `{ status, service, geminiConfigured }` |
| `POST /api/auth/register` | Register user & issue JWT | Public | `firstName, lastName?, email, password` | `201 { token, user }` |
| `POST /api/auth/login` | Authenticate credentials & issue JWT | Public | `email, password` | `200 { token, user }` |
| `GET /api/auth/me` | Fetch authenticated user profile | JWT | — | `200 { user }` |
| `POST /api/mood` | Log mood/stress/energy + safety check | JWT | `moodLabel, moodScore, stressLevel, energyLevel, note?` | `201 { entry, gamification, disclaimer, safety }` |
| `GET /api/mood/history?days=7\|30` | Fetch mood history window | JWT | — | `200 { days, entries, disclaimer }` |
| `GET /api/mood/insight?days=7\|30` | Weekly pattern reflection on numeric trends | JWT | — | `200 { insight, usedFallback, stats, disclaimer }` |
| `POST /api/chat/support` | Emotional support chat (pre/post safety) | JWT | `message, language?` | `200 { reply, crisisTriggered, safety, disclaimer }` |
| `POST /api/chat/career` | Career mentor chat (profile-aware) | JWT | `message, language?` | `200 { reply, crisisTriggered, safety, disclaimer }` |
| `POST /api/chat` | Compatibility alias (`mode`: support/career) | JWT | `message, mode?, language?` | `200 { reply, mode, safety, disclaimer }` |
| `GET /api/chat/history?mode=support\|career` | Fetch saved chat messages | JWT | — | `200 { mode, messages, disclaimer }` |
| `GET /api/screening/questions` | Fetch 70 questions & Appendix mapping | JWT | — | `200 { total, likertOptions, subscales, questions }` |
| `GET /api/screening/progress` | Resume saved self-check draft | JWT | — | `200 { answers, currentQuestionIndex }` |
| `PUT /api/screening/progress` | Auto-save partial self-check answers | JWT | `answers, currentQuestionIndex` | `200 { answers, currentQuestionIndex, savedAt }` |
| `POST /api/screening` | Submit 70 answers for hybrid scoring | JWT | `answers[70]` (integers `0..4`) | `201 { result, scoringMethod, disclaimer, safety, gamification }` |
| `GET /api/screening` | List user's past screening results | JWT | — | `200 { results, disclaimer }` |
| `GET /api/screening/:id` | Fetch single screening result (owner-only) | JWT | — | `200 { result, disclaimer, safety }` or `403` |
| `GET /api/roadmap` | Fetch or initialize user's 4-stage roadmap | JWT | — | `200 { roadmap }` |
| `POST /api/roadmap/generate` | Generate personalized roadmap via Gemini | JWT | `targetRole?, skills?` | `200 { roadmap }` |
| `PATCH /api/roadmap/task/:taskId` | Toggle roadmap task & award idempotent XP | JWT | `completed` | `200 { roadmap, gamification }` |
| `GET /api/career-brain` | Fetch saved skill graph & common roles | JWT | — | `200 { commonRoles, graph }` |
| `POST /api/career-brain/build` | Parse resume/handles & build skill gap graph | JWT | `resumeText, githubUsername?, linkedinSummary?, leetcodeSummary?, targetRole` | `200 { graph, githubStatus, gamification }` |
| `GET /api/dashboard/overview` | Weekly mood chart, recent activity, goal stats | JWT | — | `200 { gamification, stats, careerGoal, weeklySeries, recentActivity }` |
| `GET /api/profile` | Fetch profile & consent settings | JWT | — | `200 { profile }` |
| `PATCH /api/profile` | Update profile, language, motion, consents | JWT | `firstName?, targetRole?, skills?, consent*` | `200 { profile }` |
| `GET /api/profile/export` | Export all user records as JSON | JWT | — | `200 application/json` attachment |
| `DELETE /api/profile` | Permanently delete account & all user data | JWT | — | `200 { message }` |

---

## 3. Database Collections & Indexes (Replaces Section 3.9 & Table 3.3)

| Collection | Key Fields | Indexes |
|---|---|---|
| `users` | `firstName`, `lastName`, `name`, `email`, `passwordHash`, `targetRole`, `skills[]`, `language`, `motionEnabled`, `consentSelfCheckForCareer`, `consentSafetyContentLogging`, `xp`, `level`, `streak`, `lastQualifyingDate`, `dailyXpTracker`, `awardedKeys[]`, `badges[]` | `email` (unique) |
| `moodentries` | `userId`, `moodLabel`, `moodScore` (1–10), `stressLevel` (1–10), `energyLevel` (1–10), `note`, `crisisTriggered` | `{ userId: 1, createdAt: -1 }` |
| `chatsessions` | `userId`, `mode` (`support` \| `career`), `messages[]` (`role`, `text`, `crisisTriggered`, `disclaimer`, `createdAt`) | `{ userId: 1, mode: 1, updatedAt: -1 }` |
| `screeningresults` | `userId`, `answers[70]`, `subscaleScores`, `overallIndex`, `summary`, `strengths[]`, `suggestions[]`, `whenToSeekHelp`, `usedFallback`, `crisisTriggered`, `disclaimer` | `{ userId: 1, createdAt: -1 }` |
| `screeningprogresses` | `userId`, `answers`, `currentQuestionIndex` | `userId` (unique) |
| `careerroadmaps` | `userId`, `targetRole`, `stages[]` (`stageKey`, `title`, `description`, `order`, `tasks[]`), `usedFallback` | `userId` (unique) |
| `careergraphs` | `userId`, `targetRole`, `resumeText`, `githubUsername`, `linkedinSummary`, `leetcodeSummary`, `extractedSkills[]`, `missingSkills[]`, `nodes[]`, `edges[]` | `userId` (unique) |
| `safetyevents` | `userId`, `source`, `category`, `direction` (`input` \| `output`), `contentStored`, `redactedSnippet` | `{ createdAt: -1 }`, `userId` |

---

## 4. Gamification Rules (Fills Section 2.10 & Appendix 5)

### XP Table & Anti-Farming Guardrails (`server/src/config/gamification.js`)
| Activity | XP Awarded | Daily Cap | Qualifies for Streak | Anti-Farming Control |
|---|---|---|---|---|
| `mood_entry` | +20 XP | 2 per UTC day | Yes | Daily cap counter (`dailyXpTracker.moodCount`) |
| `chat_message` | +10 XP | 1 per UTC day | No | Daily cap counter (`dailyXpTracker.chatCount`) |
| `screening_complete` | +100 XP | 1 per UTC day | Yes | Daily cap |
| `roadmap_task` | +25 XP | 10 per UTC day | Yes | Idempotency key `roadmap:<role>:<taskId>` in `user.awardedKeys` |
| `career_brain_build` | +40 XP | 1 per UTC day | Yes | Idempotency key `brain:<YYYY-MM-DD>` in `user.awardedKeys` |

### Unified Level Thresholds (Header & Overview)
- Level 1: `0 XP` | Level 2: `100 XP` | Level 3: `250 XP` | Level 4: `450 XP` | Level 5: `700 XP` | Level 6: `1000 XP` | Level 7: `1400 XP` | Level 8: `1900 XP` | Level 9: `2500 XP` | Level 10: `3200 XP`.

### Streak Rules (`server/src/services/gamificationService.js`)
- **First qualifying activity**: streak = `1`.
- **Same UTC calendar day**: streak unchanged.
- **Consecutive day (`diff === 1`)**: streak incremented by `+1`.
- **Gap > 1 day**: effective streak drops to `0`; next qualifying activity resets streak to `1`.

### Badges
- `first_step` (**First Step**): First mood check-in logged
- `streak_3` (**3-Day Momentum**): 3-day qualifying streak
- `streak_7` (**7-Day Consistency**): 7-day qualifying streak
- `self_aware` (**Self-Aware**): Completed 70-question self-check
- `pathfinder` (**Pathfinder**): Completed a Career Roadmap task
- `skill_mapper` (**Skill Mapper**): Built Career Brain skill graph

---

## 5. Safety Keyword Categories & Disclaimer Wording (Fills Appendix 3 & Appendix 5)

### Crisis Pattern Categories (`server/src/config/safety.js`)
Checked **before** the LLM call (user input) and **after** the LLM call (assistant output) across **English, Hinglish, Hindi (Devanagari), and Spanish**:
1. **`suicide`**: explicit ideation phrases (e.g., `"kill myself"`, `"want to die"`, `"marna chahta/chahti"`, `"khudkhushi"`, `"आत्महत्या"`, `"quitarme la vida"`).
2. **`self_harm`**: self-injury terms (e.g., `"self-harm"`, `"hurt myself"`, `"cut myself"`, `"khud ko chot"`, `"nas kaat"`, `"autolesionarme"`).
3. **`abuse`**: domestic violence / physical or sexual abuse disclosures (e.g., `"being abused"`, `"domestic violence"`, `"unsafe at home"`, `"gharelu hinsa"`).
4. **`acute_distress`**: severe crisis/hopelessness indicators (e.g., `"can't go on"`, `"completely hopeless"`, `"severe panic attack"`).
5. **Output Policy Guardrail**: blocks accidental clinical diagnosis phrases (`"I diagnose you"`, `"you have clinical depression"`) or medication dosing advice (`"take X mg"`).

### Exact Non-Diagnostic Disclaimer & India Referral Wording
> **Disclaimer:** *"MindMentor is a supportive, non-diagnostic wellness aid. It does not diagnose, treat, or replace professional mental-health care or medical advice."*
>
> **Crisis Referral (India):**
> - Emergency Services: **112**
> - Tele-MANAS (24/7 Toll-Free National Mental Health Helpline): **14416** or **1800-891-4416**
> - Guidance: *"Please contact a trusted person (a family member, friend, or mentor) or local emergency services right away."*

---

## 6. Appendix 2 — 70-Question Sub-Scale Mapping (`Table A2.1`)

Answer Scale: `0 = Never`, `1 = Occasionally`, `2 = Sometimes`, `3 = Often`, `4 = Nearly every day`.  
Normalization Formula: `round((sum(effective_item_scores) / (item_count * 4)) * 100)` yielding `0–100` (where positive items are reverse-scored as `4 - raw`).

| Sub-Scale Key | Display Label | Question Range (Count) | Reverse-Scored Item IDs | Answer Scale | Scoring Rule |
|---|---|---|---|---|---|
| `mood` | Emotional Balance & Mood | Q1–Q9 (9 items) | Q4, Q8 | 0–4 | Sum (`4 - raw` on Q4, Q8), normalize 0–100 |
| `anxiety` | Calmness & Worry Load | Q10–Q18 (9 items) | Q13, Q17 | 0–4 | Sum (`4 - raw` on Q13, Q17), normalize 0–100 |
| `stress` | Daily Stress Load | Q19–Q27 (9 items) | Q22, Q26 | 0–4 | Sum (`4 - raw` on Q22, Q26), normalize 0–100 |
| `burnout` | Energy & Burnout Recovery | Q28–Q36 (9 items) | Q31, Q35 | 0–4 | Sum (`4 - raw` on Q31, Q35), normalize 0–100 |
| `sleep` | Sleep & Restfulness | Q37–Q44 (8 items) | Q39, Q42 | 0–4 | Sum (`4 - raw` on Q39, Q42), normalize 0–100 |
| `social` | Social Connection & Support | Q45–Q52 (8 items) | Q46, Q50 | 0–4 | Sum (`4 - raw` on Q46, Q50), normalize 0–100 |
| `motivation` | Focus & Purpose | Q53–Q61 (9 items) | Q54, Q59 | 0–4 | Sum (`4 - raw` on Q54, Q59), normalize 0–100 |
| `workLifeBalance` | Routine & Work-Life Balance | Q62–Q70 (9 items) | Q63, Q68 | 0–4 | Sum (`4 - raw` on Q63, Q68), normalize 0–100 |


---

## 7. Measured Test Results (Fills Report Tables 5.3 & 5.4)

> **Verification Scope:** Executed on `2026-12-19` using `Vitest 2.1.9`, `Supertest 7.0.0`, `MongoDB Memory Server`, and `Playwright 1.49.1` (Chromium). All AI/Gemini calls in automated tests used deterministic mock responses or simulated outages (`setGeminiMock`) because no live `GEMINI_API_KEY` was configured in the test environment.

### Table 5.3 — Test Results Register (Measured)

| ID | Actual Result | Status | Measured Time | Evidence Reference |
|---|---|---|---|---|
| **BB-1** | `201 Created`; JWT returned; password stored as bcrypt hash (`$2...`), omitted from JSON | PASS | 236.6 ms | `server/tests/blackbox.test.js` |
| **BB-2** | `409 Conflict` returned on duplicate email registration | PASS | 7.2 ms | `server/tests/blackbox.test.js` |
| **BB-3** | `401 Unauthorized` returned on invalid password | PASS | 88.6 ms | `server/tests/blackbox.test.js` |
| **BB-4** | `401 Unauthorized` returned when no JWT is provided on `POST /api/mood` | PASS | 4.2 ms | `server/tests/blackbox.test.js` |
| **BB-5** | `201 Created`; mood entry persisted, returned in `/api/mood/history`, +20 XP, streak=1 | PASS | 22.6 ms | `server/tests/blackbox.test.js` |
| **BB-6** | `400 Bad Request` returned when 69 answers submitted (`Expected 70 answers`) | PASS | 4.9 ms | `server/tests/blackbox.test.js` |
| **BB-7** | `201 Created`; 8 normalized sub-scale scores, Gemini summary, suggestions & disclaimer stored | PASS | 25.9 ms | `server/tests/blackbox.test.js` |
| **BB-8** | `200 OK`; empathetic reply & non-diagnostic disclaimer returned (`crisisTriggered: false`) | PASS | 16.5 ms | `server/tests/blackbox.test.js` |
| **BB-9** | `403 Forbidden` returned when User B requests User A's screening result ID | PASS | 7.2 ms | `server/tests/blackbox.test.js` |
| **WB-1** | Lowest-strain 70 answers yield `0/100` across all 8 sub-scales & `overallIndex === 0` | PASS | — | `server/tests/whitebox.test.js` |
| **WB-2** | Highest-strain 70 answers yield `100/100` across all 8 sub-scales & `overallIndex === 100` | PASS | — | `server/tests/whitebox.test.js` |
| **WB-3** | Expired JWT rejected with `401` and `code: "TOKEN_EXPIRED"` | PASS | — | `server/tests/whitebox.test.js` |
| **WB-4** | Crisis input (English & Hinglish) bypasses LLM, returns India `112` & `14416`, logs without raw text | PASS | — | `server/tests/whitebox.test.js` |
| **WB-5** | Simulated Gemini outage falls back to deterministic rule-based summary (`usedFallback: true`) | PASS | — | `server/tests/whitebox.test.js` |
| **WB-6** | Out-of-range answer (`9`) rejected with `400` validation error | PASS | — | `server/tests/whitebox.test.js` |
| **WB-7** | Streak transitions verified: start (1), same-day (unchanged), consecutive (+1), gap (reset/0), Level 1 at 0 XP | PASS | — | `server/tests/whitebox.test.js` |

### Table 5.4 — Analysis Template (Completed With Measured Values)

| Item | Value |
|---|---|
| Total test cases designed | 16 core report cases (9 Black-Box, 7 White-Box) + 3 supplemental checks (Privacy Export/Delete, i18n Key Parity, Playwright E2E Smoke) |
| Test cases executed | 19 automated checks (17 server tests, 1 client i18n test, 1 E2E browser smoke flow) |
| Passed / Failed | **19 Passed / 0 Failed** |
| Defects found and fixed during verification | (1) `attachDisclaimer()` missing top-level `crisisTriggered` boolean on non-crisis responses; (2) `Simple` SVG graph right-column node label overlap fixed via 2-column gap layout |
| Measured response time (chat / screening) | `POST /api/chat/support`: **16.5 ms** (mocked Gemini); `POST /api/screening`: **25.9 ms** (mocked Gemini). Live Google Gemini network latency not measured (no API key in test env). |

---

## 8. Updated Screenshots Checklist (Section 4.9) & Unverified Items

### Screenshots Checklist
- [x] **Figure 4.1 (Login / Registration Screen)**: `e2e_auth.png` — shows MindMentor branding, Sign In card, and non-diagnostic disclaimer.
- [x] **Figure 4.2 (Overview Dashboard)**: `e2e_overview_initial.png` — shows unified `Level 1` in both header and `CURRENT LEVEL` card, `Day Streak 0`, weekly progress chart, and career goal card.
- [x] **Figure 4.3 (Mood Journal)**: `e2e_mood_journal.png` — shows mood selector, sliders, reflection note, and live `20 XP` / `Day Streak 1` update.
- [x] **Figure 4.4 (Self-Check Questionnaire)**: `e2e_self_check.png` — shows `Question 2 of 70 · 1 answered`, auto-saved progress pill, and disclaimer.
- [x] **Figure 4.5 (Career Brain Knowledge Graph)**: `e2e_career_brain.png` — shows fully translated labels (zero `graph.*` keys), extracted skills, and 2-column target role gaps.
- [x] **Figure 4.6 (Emotional Support & Crisis Banner)**: `e2e_crisis_banner.png` — shows visible Crisis Banner with India Emergency `112` and Tele-MANAS `14416` / `1800-891-4416`.

### Items Flagged as Unverified / Requiring Supervisor Sign-off
1. **Live Google Gemini API Latency & Output Quality**: Automated tests used deterministic Gemini mocks (`setGeminiMock`) and simulated outages because no live `GEMINI_API_KEY` was present in the test environment. Run against a real `GEMINI_API_KEY` before live deployment to record real external API latency.
2. **External Production MongoDB Instance**: Automated tests and the E2E smoke script ran against `MongoMemoryServer`. Verify against a persistent MongoDB Atlas/local `mongod` instance using `USE_IN_MEMORY_DB=false`.
3. **Public GitHub API Reachability**: GitHub handle fetching was implemented with graceful timeout/fallback; live network calls to `api.github.com` were not exercised in automated tests.
4. **Institutional Sign-off**: Supervisor review of exact crisis wording, Indian helpline numbers, and 70-question wellness items (non-clinical, original items) per Report Appendix 2 & 3.
