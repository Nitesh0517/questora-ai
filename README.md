# PlayByte EventPilot AI

> **Discover. Prepare. Collaborate. Win.**  
> Built by **Team Ghostecho** (`3/4`) for **Cosmicraft Labs — AI Agent Hackathon 2026**  
> **Dates:** 26–27 December 2026 · **Track:** Open Innovation · **Format:** Online (30-hour sprint)  
> **Repository:** [github.com/Nitesh0517/questora-ai](https://github.com/Nitesh0517/questora-ai)

---

## Live Links & Submission

| Resource | URL |
| --- | --- |
| **GitHub Repository** | https://github.com/Nitesh0517/questora-ai |
| **Frontend (Vercel)** | *Add after Vercel deploy* |
| **Backend API (Render / Railway)** | *Add after Render deploy (`/api/health`)* |
| **Demo Video (≤ 3 min)** | *Add public video link before deadline* |

---

## Problem Statement

Participants interested in hackathons, game jams, and technology events lack a unified intelligent system that helps them discover relevant opportunities, verify eligibility rules, prepare effectively, form complementary teams, and manage their participation journey.

### Why It Matters
This project directly answers the official **AI Agent Hackathon 2026** theme:
> *“How can AI agents solve problems that existing solutions have overlooked?”*

Rather than building another passive chatbot, **EventPilot AI** is an autonomous, tool-executing workflow platform for the **Cosmicraft Labs (PlayByte + Lobby + LearnByte)** ecosystem.

---

## Official Criteria Alignment (AI Agent Hackathon 2026)

| Required Agent Capability | How EventPilot AI Implements It |
| --- | --- |
| **Intelligent, context-aware decisions** | Profile-weighted event matching (`Skills 30%`, `Domain 25%`, `Eligibility 20%`, `Experience 15%`, `Availability 10%` — configurable), eligibility verdicts, and live skill-gap computation. |
| **Automate complex tasks and workflows** | Central Orchestrator coordinates discovery, eligibility checking, gap planning, checklists, reminders, and human-approved organiser announcements. |
| **Interact with tools, APIs & external systems** | Real server-side **Tavily Search API** (live web grounding + citations), **Google Gemini API** (function calling), `pypdf` rulebook parsing, and persistent database storage. |
| **Execute multi-step tasks autonomously** | **Three-Panel Agent Studio (`/assistant`)** records every real backend tool call, argument payload, output preview, and millisecond latency in `agent_execution_logs`. |
| **Solve meaningful real-world problems** | Unifies PlayByte/Lobby event discovery, PDF rule verification, adaptive readiness plans, consent-first team matching, and organiser analytics. |

---

## Core Features

- **Overview (`/`)** — Editorial hero, live telemetry strip (`events`, `open teams`, `agent runs`, `live AI keys`), personalised ranked recommendations, and configurable match weight sliders.
- **Explore Events (`/events`)** — Weighted match scores, match reasons, structured eligibility verdict pills (`Eligible` / `Potentially Eligible` / `Check Rules`), one-click **Track** to Applications, bookmarking, and a **live Tavily web discovery bar**.
- **Three-Panel AI Agent Studio (`/assistant`)**
  - **Left:** persistent run history + 9 registered real backend tools.
  - **Center:** multi-step goal composer, synthesized answer, clickable grounded citations, and integrated **PDF Rules** tab.
  - **Right:** vertical activity timeline with latency bars and expandable JSON args / `outputPreview`.
- **Evidence-Grounded PDF Rulebook Analyzer** — Upload any event guideline PDF (`pypdf`), automatically extract eligibility, deadlines, team limits & submission rules, and ask questions with exact `[Page X]` citations (never guesses missing facts).
- **Readiness & Skill-Gap Dashboard (`/readiness`)** — Live backend skill-gap chart comparing your profile against event requirements, one-click **Generate Gap Tasks**, checklist persistence, and live 5-pillar hackathon rubric status.
- **Consent-First Team Finder (`/teams`)** — Complementary skill matching (`+added skills`), open team creation (featuring **Team Ghostecho**), and persisted invitation tracking (`Send` / `Accept` / `Reject`).
- **Live Applications (`/applications`) & Inbox (`/notifications`)** — Full DB-backed submission checklists, status filters, manual reminders, mark-read/mark-all-read.
- **Organiser & Analytics (`/organiser`)** — Real DB `recharts` analytics (events by category, agent tool usage frequency, team fill rate, prep progress), PDF Guidelines panel, and human-in-the-loop approval modal for bulk announcements.
- **API Health & Masked Keys (`/settings`)** — Live backend/Tavily/Gemini/DB health indicators, test buttons with latency reporting, masked key storage, and production edit lock (`ALLOW_RUNTIME_KEY_EDIT=false`).

---

## Registered Agent Tools (Backend-Executed)

| Tool | Purpose |
| --- | --- |
| `search_events()` | Query verified Cosmicraft Labs ecosystem & sample events |
| `tavily_web_search()` | Live web search + synthesized answer + citations via Tavily API |
| `calculate_event_match()` | Compute weighted match scores from real participant profile data |
| `check_eligibility()` | Evaluate event rules against profile & team size with source citation |
| `identify_skill_gaps()` | Diff user skills against selected event `requiredSkills` |
| `generate_readiness_plan()` | Persist gap-targeted preparation tasks into Readiness DB |
| `recommend_teammates()` | List open teams & consent-visible complementary builders |
| `create_application_checklist()` | Create a persisted submission checklist in Applications |
| `create_reminder()` | Schedule an in-app deadline or task reminder in Inbox |

---

## System Architecture

```mermaid
flowchart TB
    subgraph FE["Frontend — React + Vite + TypeScript + Tailwind CSS (Vercel)"]
        UI["Editorial SaaS UI + 3-Panel Agent Studio + PDF Panel"]
    end
    subgraph BE["Backend — FastAPI + Python 3.12 (Render / Railway)"]
        API["REST API + PBKDF2/JWT Auth + pypdf Analyzer"]
        ORCH["Orchestrator Agent (9 Real Backend Tools)"]
    end
    subgraph EXT["External APIs (Server-Side Env Vars Only)"]
        GEMINI["Google Gemini API (Function Calling)"]
        TAVILY["Tavily Search API (Live Web Grounding)"]
    end
    subgraph DB["Persistence"]
        SQL["SQLite (default local) · MONGODB_URI ready for Atlas"]
    end

    UI -->|"HTTPS + VITE_API_URL"| API
    API --> ORCH
    ORCH --> GEMINI
    ORCH --> TAVILY
    ORCH --> SQL
    API --> SQL
```

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Recharts, Lucide Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, HTTPX, Pydantic, PyJWT, `pypdf`, `python-dotenv`
- **AI & Retrieval:** Google Gemini API (`gemini-2.5-flash`), Tavily Search API, page-cited PDF retrieval
- **Database:** SQLite (`backend/data/eventpilot.db`) with `MONGODB_URI` config ready for MongoDB Atlas
- **Hosting:** Vercel (Frontend) + Render Blueprint / Railway (Backend)

---

## Key API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health`, `/api/status` | Backend health & masked API integration status |
| `POST` / `DELETE` | `/api/config/keys`, `/api/config/keys/{name}` | Masked local key management *(locked when `ALLOW_RUNTIME_KEY_EDIT=false`)* |
| `POST` | `/api/config/test/tavily`, `/api/config/test/gemini` | Live API connectivity & latency tests |
| `POST` | `/api/auth/signup`, `/api/auth/login`, `GET /api/auth/me` | PBKDF2 + JWT authentication |
| `GET` | `/api/events`, `POST /api/events/{id}/eligibility` | Personalised matching & structured eligibility checks |
| `POST` | `/api/tavily/search` | Live grounded web search via Tavily |
| `POST` / `GET` | `/api/assistant/run`, `/api/assistant/logs` | Autonomous multi-step orchestrator & persisted logs |
| `GET` / `POST` | `/api/readiness`, `/api/readiness/generate` | Real skill-gap analysis & gap-targeted task generation |
| `GET` / `POST` / `PATCH` | `/api/teams`, `/api/teams/recommendations`, `/api/teams/invitations` | Complementary matching & invite lifecycle |
| `GET` / `POST` / `PATCH` | `/api/applications`, `/api/applications/{id}/checklist` | Live application tracker & checklists |
| `POST` / `GET` | `/api/documents/upload`, `/api/documents`, `/api/documents/{id}/ask` | Page-cited PDF extraction & Q&A |
| `GET` | `/api/analytics`, `/api/hackathon/rubric` | Live DB analytics & official criteria status |

---

## Local Setup

### 1. Clone
```bash
git clone https://github.com/Nitesh0517/questora-ai.git
cd questora-ai
```

### 2. Backend
```bash
cd backend
uv venv .venv --python 3.12   # or: python -m venv .venv
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
cp .env.example .env          # set TAVILY_API_KEY, GEMINI_API_KEY, GEMINI_MODEL=gemini-2.5-flash
.venv/Scripts/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`**.

---

## Deployment Guide (Render + Vercel)

### Backend — Render (`render.yaml`)
1. Go to [render.com](https://render.com) → **New +** → **Blueprint** → select `Nitesh0517/questora-ai`.
2. Add Environment Variables:
   - `TAVILY_API_KEY` — your Tavily key (`tvly-...`)
   - `GEMINI_API_KEY` — your Google AI Studio key (`AIza...`)
   - `GEMINI_MODEL` — `gemini-2.5-flash`
   - `CORS_ORIGINS` — your Vercel frontend URL (update after frontend deploy)
   - `ALLOW_RUNTIME_KEY_EDIT` — `false` *(locks public runtime key modification)*
3. Copy your public Render backend URL. *(Railway also works via `backend/Procfile` & `backend/runtime.txt`.)*

### Frontend — Vercel (`frontend/vercel.json`)
1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `Nitesh0517/questora-ai`.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_URL` = your public Render URL *(no trailing slash)*
4. Deploy, then add your Vercel URL to `CORS_ORIGINS` on Render and redeploy/save.

---

## Security & Transparency Notes
- `backend/.env` and `*.db` files are strictly git-ignored and **never** exposed to frontend bundles.
- Production deploys enforce `ALLOW_RUNTIME_KEY_EDIT=false` (`403` on runtime key mutation endpoints).
- Self-reported skill profiles and readiness scores are clearly labeled as **estimated/indicative metrics**, not objective evaluations or selection predictions.
- Sample records are clearly distinguished from verified **Cosmicraft Labs** ecosystem references.

---

## 3-Minute Demo Script
1. **0:00–0:25 — Problem & Overview:** Walk through `/`, the AI Agent Hackathon 2026 card, and live telemetry strip.
2. **0:25–1:05 — Discovery + Tavily:** Open `/events`, inspect weighted match & eligibility verdict, and run a live **Tavily** web search returning cited sources.
3. **1:05–2:00 — 3-Panel Agent Studio:** Open `/assistant`, run *"Check my eligibility for AI Agent Hackathon 2026, compute match score, identify skill gaps, and add prep tasks."* Expand the real **Activity Timeline** JSON args/outputs & citations.
4. **2:00–2:30 — PDF Analyzer & Readiness:** Upload a guideline PDF, show `[Page X]` citations, then open `/readiness` for dynamic skill-gap bars and green criteria checks.
5. **2:30–3:00 — Teams & Organiser Analytics:** Show `/teams` complementary matches and `/organiser` live `recharts` analytics + human-approval announcement modal.

---

## Limitations & Future Scope
- Render's free tier uses ephemeral disk for SQLite; set `MONGODB_URI` to connect MongoDB Atlas for durable persistence across container restarts.
- Add OCR support for scanned image-only PDFs and opt-in email notifications (SMTP/Resend).

---

*Built with care for **Cosmicraft Labs AI Agent Hackathon 2026** — Build Smart. Think Different. Make It Work!*
