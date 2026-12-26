# PlayByte EventPilot AI

> **Discover. Prepare. Collaborate. Win.**  
> Built by **Team Ghostecho** for **Cosmicraft Labs — AI Agent Hackathon 2026** (26–27 Dec 2026, Open Innovation, 30-hour sprint).

---

## Problem Statement

Participants interested in hackathons, game jams, and technology events lack a unified intelligent system that helps them discover relevant opportunities, verify eligibility rules, prepare effectively, form complementary teams, and manage their participation journey.

### Why It Matters
Rather than a passive chatbot, **EventPilot AI** directly answers the hackathon theme:  
*“How can AI agents solve problems that existing solutions have overlooked?”*

---

## Key Features

- **Three-Panel AI Agent Studio (`/assistant`):**
  - Left: persistent run history & 9 registered real backend tools.
  - Center: multi-step goal composer, synthesized answer, grounded citations, and integrated **PDF Rules** tab.
  - Right: vertical activity timeline with millisecond latency bars and expandable JSON args / `outputPreview`.
- **Real Backend Tool Calling (Gemini + Tavily):**
  - `search_events()`, `tavily_web_search()`, `calculate_event_match()`, `check_eligibility()`, `identify_skill_gaps()`, `generate_readiness_plan()`, `recommend_teammates()`, `create_application_checklist()`, `create_reminder()`.
- **Evidence-Grounded PDF Rulebook Analyzer (`pypdf`):**
  - Extracts eligibility, deadlines, team limits & submission rules with exact `[Page X]` citations — never guessing missing facts.
- **Personalised Event Discovery (`/events`):**
  - Profile-weighted matching scores (Skills 30%, Domain 25%, Eligibility 20%, Experience 15%, Availability 10% — configurable), eligibility verdict pills, and live **Tavily** web discovery bar.
- **Readiness & Dynamic Skill-Gap Dashboard (`/readiness`):**
  - Computes real skill gaps against event requirements, generates gap-targeted tasks, and tracks the 5 live Cosmicraft Labs AI Agent Hackathon criteria.
- **Consent-First Team Finder (`/teams`):**
  - Complementary role coverage matching (`+added skills`), open team creation, and persisted invitations (`Send` / `Accept` / `Reject`).
- **Live Applications (`/applications`), Inbox (`/notifications`), Organiser Analytics (`/organiser`), and API Health (`/settings`):**
  - Real SQLite-backed CRUD & `recharts` analytics, human-approval gate on bulk announcements, and masked server-side key management.

---

## System Architecture

```mermaid
flowchart TB
    subgraph FE["Frontend — React + Vite + TypeScript + Tailwind CSS (Vercel)"]
        UI["Editorial SaaS UI + 3-Panel Agent Studio + PDF Panel"]
    end
    subgraph BE["Backend — FastAPI + Python 3.12 (Render / Railway)"]
        API["REST API + JWT Auth + RBAC + pypdf"]
        ORCH["Orchestrator Agent (9 Real Tools)"]
    end
    subgraph EXT["External APIs (Keys Kept Server-Side Only)"]
        GEMINI["Google Gemini API (Function Calling)"]
        TAVILY["Tavily Search API (Live Web Grounding)"]
    end
    subgraph DB["Persistence"]
        SQL["SQLite (local/single-node) · MONGODB_URI ready for Atlas"]
    end

    UI -->|"HTTPS + VITE_API_URL"| API
    API --> ORCH
    ORCH --> GEMINI
    ORCH --> TAVILY
    ORCH --> SQL
    API --> SQL
```

---

## Local Setup

### 1. Backend
```bash
cd backend
uv venv .venv --python 3.12   # or: python -m venv .venv
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
cp .env.example .env          # add TAVILY_API_KEY, GEMINI_API_KEY, GEMINI_MODEL=gemini-2.5-flash
.venv/Scripts/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Public Deployment (GitHub → Render + Vercel)

### Step 1: Push to a Public GitHub Repository
Ensure `.env` is ignored (protected by root `.gitignore`):
```bash
git init
git add .
git status     # confirm backend/.env is NOT listed!
git commit -m "Initial deploy: EventPilot AI"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/eventpilot-ai.git
git push -u origin main
```

### Step 2: Deploy Backend on **Render** (Blueprint via `render.yaml`)
1. Go to [render.com](https://render.com) → **New +** → **Blueprint** → select your GitHub repo.
2. Render auto-detects `render.yaml` (`rootDir: backend`, `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
3. Set these Environment Variables in Render:
   - `TAVILY_API_KEY` — your Tavily key (`tvly-...`)
   - `GEMINI_API_KEY` — your Google AI Studio Gemini key (`AIza...`)
   - `GEMINI_MODEL` — `gemini-2.5-flash`
   - `CORS_ORIGINS` — your Vercel URL (update after Step 3, e.g. `https://eventpilot-ai.vercel.app`)
   - `ALLOW_RUNTIME_KEY_EDIT` — `false` (already set in `render.yaml` to protect your live keys!)
4. Note your public backend URL (e.g., `https://eventpilot-api.onrender.com`).

*(Alternative: **Railway** works identically using `backend/Procfile` & `backend/runtime.txt`.)*

### Step 3: Deploy Frontend on **Vercel**
1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the same GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_URL` = `https://eventpilot-api.onrender.com` *(no trailing slash)*
4. Deploy! Copy the public Vercel URL and add it to `CORS_ORIGINS` on Render (redeploy/save).

---

## Security & Honesty Notes
- API keys (`TAVILY_API_KEY`, `GEMINI_API_KEY`) are **never** placed in frontend code or committed to Git.
- Public production deploys disable runtime key editing via `ALLOW_RUNTIME_KEY_EDIT=false`.
- Estimated skill profiles and readiness scores are clearly labeled as indicative product metrics, not objective assessments or selection predictions.
- Sample records are labeled distinctly from verified Cosmicraft Labs ecosystem links.

---

## 3-Minute Demo Script (For Submission Video)
1. **0:00–0:25 — Problem & Value:** Open `/` showing EventPilot's clean overview, AI Agent Hackathon 2026 card, and live telemetry strip.
2. **0:25–1:05 — Discovery + Eligibility + Tavily:** Open `/events`, inspect match score & eligibility rules, run a live **Tavily** search query returning cited web results.
3. **1:05–2:00 — Autonomous 3-Panel Agent Studio:** Open `/assistant`, run *"Check my eligibility for AI Agent Hackathon 2026, compute match score, identify skill gaps, and add prep tasks."* Show the real **Activity Timeline** (latency bars + expandable JSON args/outputs) and grounded citations.
4. **2:00–2:30 — PDF Analyzer & Readiness:** Upload a sample rulebook PDF, ask an eligibility question to show `[Page X]` citations, then jump to `/readiness` to show live green criteria & dynamic skill-gap bars.
5. **2:30–3:00 — Teams, Organiser Analytics & Approval Gate:** Show `/teams` complementary matches and `/organiser` live `recharts` analytics + human-approval announcement modal.

---

## Limitations & Future Scope
- Render's free tier uses ephemeral disk for SQLite (`backend/data/eventpilot.db`); wire `MONGODB_URI` to MongoDB Atlas for durable multi-region persistence across restarts.
- Add OCR support for scanned image-only PDFs and opt-in email delivery (SMTP/Resend) for deadline reminders.
