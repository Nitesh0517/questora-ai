<div align="center">

<h1>EventPilot AI</h1>

<p><strong>Discover. Verify. Prepare. Collaborate.</strong></p>

<p>
  An autonomous, tool-executing EventTech agent built for the <strong>Cosmicraft Labs (PlayByte + Lobby)</strong> ecosystem.<br />
  Powered by real <strong>Google Gemini function calling</strong>, live <strong>Tavily web grounding</strong>, and page-cited <strong>PDF rulebook analysis</strong>.
</p>

<p>
  <img src="https://img.shields.io/badge/Cosmicraft_Labs-AI_Agent_Hackathon_2026-DE4A24?style=for-the-badge" alt="AI Agent Hackathon 2026" />
  <img src="https://img.shields.io/badge/Track-Open_Innovation-171512?style=for-the-badge" alt="Open Innovation" />
  <img src="https://img.shields.io/badge/Team-Ghostecho-1D6A50?style=for-the-badge" alt="Team Ghostecho" />
</p>

<p>
  <img src="https://img.shields.io/badge/React_19-Vite-171512?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/FastAPI-Python_3.12-1D6A50?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Gemini_API-Tool_Calling-DE4A24?style=flat-square" alt="Gemini API" />
  <img src="https://img.shields.io/badge/Tavily-Live_Search-0E7490?style=flat-square" alt="Tavily API" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0F172A?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

<p>
  <a href="#-the-problem">Problem</a> &nbsp;·&nbsp;
  <a href="#-why-eventpilot-is-a-real-agent">Why It's a Real Agent</a> &nbsp;·&nbsp;
  <a href="#-architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#-key-capabilities">Capabilities</a> &nbsp;·&nbsp;
  <a href="#-registered-agent-tools">Tools</a> &nbsp;·&nbsp;
  <a href="#-quick-start">Quick Start</a> &nbsp;·&nbsp;
  <a href="#-deployment">Deploy</a>
</p>

</div>

---

## 🎯 The Problem

> *“How can AI agents solve problems that existing solutions have overlooked?”* — **AI Agent Hackathon 2026 Theme**

Builders looking to join hackathons, game jams, and workshops constantly juggle scattered announcements, dense rulebook PDFs, unclear eligibility conditions, unfocused preparation, and ad-hoc teammate searches.

**EventPilot AI** turns that fragmented journey into one cohesive, grounded, agent-driven workspace — tailored for **Cosmicraft Labs' PlayByte** (*Level 0 Game Jams*, *Level 1 Hackathons*), **Lobby**, and **LearnByte** tracks.

---

## ⚡ Why EventPilot Is a Real Agent (Not a Chatbot)

| Typical AI Wrapper | EventPilot AI |
| --- | --- |
| Replies with generic text from memory | Plans and calls **9 real backend tools** autonomously via Gemini function calling |
| Guesses dates, rules, or eligibility | Grounds answers in **live Tavily web search** + **page-cited PDF extraction** (`pypdf`) |
| Hides how it reached an answer | Displays a **Three-Panel Activity Timeline** with step order, latency (`ms`), args, and output previews |
| Resets after every message | **Persists state in DB** — readiness tasks, application checklists, team invites, reminders, and run logs |
| Blindly executes bulk actions | Enforces a **human-in-the-loop approval gate** before dispatching organiser announcements |
| Hardcodes static dashboard numbers | Renders **100% live DB-aggregated** metrics, tool usage frequency, and official rubric checks |

### Example Autonomous Workflow (`/assistant`)

> **User:** *"Check my eligibility for AI Agent Hackathon 2026, compute my match score, identify skill gaps, and add prep tasks."*

```text
1. check_eligibility(event_id="evt-ai-agent-hackathon")   → Evaluates rules & team size, cites source
2. calculate_event_match(...)                             → Weighted score using real profile attributes
3. identify_skill_gaps(...)                               → Diffs user skills vs. required track skills
4. generate_readiness_plan(...)                           → Persists gap-targeted tasks to Readiness DB
────────────────────────────────────────────────────────────────────────────────────────────────────
✓ Synthesizes a grounded summary with clickable citations & logs every step + duration (ms) to DB
```

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend · React 19 + Vite + TypeScript + Tailwind v4"]
        UI["Editorial SaaS Workspace\n(Warm Paper & Obsidian Themes)"]
        STUDIO["3-Panel Agent Studio\n(History · Workspace · Live Timeline)"]
        PDFUI["Evidence-Grounded PDF Analyzer"]
    end

    subgraph Server["Backend · FastAPI + Python 3.12"]
        API["REST API · PBKDF2/JWT Auth · CORS"]
        ORCH["Orchestrator Agent\n(Multi-Step Gemini Function Calling)"]
        PDF["pypdf Page Extractor\n& Cited Chunk Retriever"]
    end

    subgraph External["External APIs (Server-Side Only)"]
        GEMINI["Google Gemini API\n(Reasoning & Tool Selection)"]
        TAVILY["Tavily Search API\n(Live Web Grounding & Citations)"]
    end

    subgraph Data["Persistence Layer"]
        DB["SQLite (local / single-node)\nMONGODB_URI slot ready for Atlas"]
    end

    Client -->|"HTTPS · VITE_API_URL"| API
    API --> ORCH
    API --> PDF
    ORCH --> GEMINI
    ORCH --> TAVILY
    ORCH --> DB
    PDF --> GEMINI
    PDF --> DB
    API --> DB
```

### Multi-Step Tool-Calling Sequence

```mermaid
sequenceDiagram
    participant U as User
    participant UI as 3-Panel Agent Studio
    participant BE as FastAPI Orchestrator
    participant G as Gemini API
    participant T as Tavily / DB Tools

    U->>UI: Submit multi-step goal
    UI->>BE: POST /api/assistant/run
    loop Autonomous Reasoning Loop
        BE->>G: Goal + profile context + tool schemas + prior results
        G-->>BE: functionCall(tool_name, args)
        BE->>T: Execute real backend tool
        T-->>BE: Structured JSON + source URLs
        BE->>BE: Measure latencyMs & record outputPreview
    end
    BE->>BE: Persist run in agent_execution_logs
    BE-->>UI: Synthesized answer + citations + expandable timeline
```

---

## ✨ Key Capabilities

- **Three-Panel AI Agent Studio (`/assistant`)** — Persistent run history & registered tool list on the left; goal composer, grounded output, citations, and PDF Analyzer tab in the center; vertical stepper timeline with latency bars and expandable JSON args/outputs on the right. Responsive tab switching on mobile/tablet.
- **Personalised Event Discovery (`/events`)** — Profile-weighted ranking (`Skills 30%`, `Domain 25%`, `Eligibility 20%`, `Experience 15%`, `Availability 10%` — adjustable live), structured eligibility verdict pills (`Eligible` / `Potentially Eligible` / `Check Rules`), one-click application tracking, and a **live Tavily web discovery bar**.
- **Evidence-Grounded PDF Rulebook Analyzer** — Upload guideline PDFs (`≤ 10 MB`), extract eligibility, deadlines, team limits, and submission requirements automatically, and ask follow-up questions with exact **`[Page X]`** citations — never guessing missing facts.
- **Readiness & Dynamic Skill-Gap Dashboard (`/readiness`)** — Live skill-gap analysis comparing user skills against event requirements, one-click **Generate Gap Tasks**, checklist persistence, and a live 5-pillar **AI Agent Hackathon 2026** rubric status checker.
- **Consent-First Team Finder (`/teams`)** — Complementary role coverage matching (`+added skills`), open team creation (featuring **Team Ghostecho**), and persisted invitation tracking (`Send` / `Accept` / `Reject`). Private contacts stay hidden without consent.
- **Live Applications (`/applications`) & Inbox (`/notifications`)** — DB-backed submission checklists, status transitions (`saved` → `in_progress` → `submitted`), manual reminders, and mark-read/mark-all-read controls.
- **Organiser Console & Live Analytics (`/organiser`)** — Real DB `recharts` charts (events by category, agent tool usage frequency, team fill rate, prep progress), PDF upload manager, and a **human-approval gate** for bulk announcements.
- **API Health & Masked Key Management (`/settings`)** — Live status indicators for Backend, Tavily, Gemini, and DB; connectivity tests with latency reporting; masked secret updates; and production lockdown (`ALLOW_RUNTIME_KEY_EDIT=false`).

---

## 🧰 Registered Agent Tools

| # | Tool Name | Action Executed |
| :-: | --- | --- |
| 1 | `search_events()` | Queries verified Cosmicraft Labs ecosystem & sample event records |
| 2 | `tavily_web_search()` | Runs live web search + answer synthesis + citations via Tavily API |
| 3 | `calculate_event_match()` | Scores events using real participant skills, domains, experience & availability |
| 4 | `check_eligibility()` | Evaluates rules & team size limits against the user's profile with citations |
| 5 | `identify_skill_gaps()` | Diffs user skills against an event's `requiredSkills` |
| 6 | `generate_readiness_plan()` | Persists gap-targeted preparation tasks in the Readiness database |
| 7 | `recommend_teammates()` | Returns open teams & consent-visible complementary builders |
| 8 | `create_application_checklist()` | Creates a persisted submission checklist in Applications |
| 9 | `create_reminder()` | Writes an in-app deadline or preparation reminder to Inbox |

---

## ✅ Official Hackathon Criteria Alignment

| AI Agent Hackathon 2026 Criterion | Status | Implementation |
| --- | :---: | --- |
| Make intelligent, context-aware decisions | **Built** | Weighted matching, eligibility checks & dynamic skill-gap diffs |
| Automate complex tasks and workflows | **Built** | Multi-tool orchestrator, PDF rulebook extraction & gap-task creation |
| Interact with tools, APIs & external systems | **Built** | Live **Tavily Search API** + **Gemini API** + DB persistence |
| Execute multi-step tasks autonomously | **Built** | Function-calling loop with persisted **Activity Timeline** |
| Solve meaningful real-world problems | **Built** | Unified PlayByte + Lobby discovery, prep, rules & team platform |

---

## 📂 Project Structure

```text
questora-ai/
├── frontend/                   # React 19 + Vite + TypeScript + Tailwind CSS v4
│   ├── src/
│   │   ├── components/         # AppLayout, BrandLogo, Feedback, PdfAnalyzerPanel, Modal
│   │   ├── context/            # AuthContext (JWT), ThemeContext (Light/Dark)
│   │   ├── pages/              # Overview, Events, Agent Studio, Readiness, Teams,
│   │   │                       # Applications, Inbox, Profile, Organiser, API Keys, Auth
│   │   ├── services/api.ts     # Typed API client (VITE_API_URL ready)
│   │   └── types/index.ts      # Shared TypeScript interfaces
│   ├── vercel.json             # SPA routing config for Vercel
│   └── .env.example
├── backend/                    # Python 3.12 + FastAPI + SQLite/Atlas-ready
│   ├── app/
│   │   ├── main.py             # REST routes & production key-edit guard
│   │   ├── agent_service.py    # Gemini multi-step tool-calling orchestrator
│   │   ├── tavily_service.py   # Live Tavily Search API integration
│   │   ├── pdf_service.py      # pypdf page extraction & cited Q&A
│   │   ├── db.py               # Schema, seed data, match/eligibility/gap logic
│   │   ├── security.py         # PBKDF2 hashing & JWT auth middleware
│   │   └── config.py           # Environment config & secret masking
│   ├── Procfile                # Railway / Render start command
│   ├── runtime.txt             # Python 3.12.10 pin
│   └── .env.example
├── render.yaml                 # One-click Render Blueprint
└── .gitignore                  # Protects .env, *.db, .venv, node_modules, dist
```

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.12** (or `uv`)
- **Node.js 20+**
- **Tavily API Key** — [app.tavily.com](https://app.tavily.com)
- **Google Gemini API Key** — [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### 1. Run the Backend
```bash
git clone https://github.com/Nitesh0517/questora-ai.git
cd questora-ai/backend

uv venv .venv --python 3.12       # or: python -m venv .venv
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
cp .env.example .env              # add TAVILY_API_KEY, GEMINI_API_KEY, GEMINI_MODEL=gemini-2.5-flash

.venv/Scripts/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Run the Frontend
```bash
cd ../frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** → visit **`/settings`** to verify live Tavily & Gemini latency badges.

---

## ☁️ Deployment

<details>
<summary><strong>Click to expand Render (Backend) + Vercel (Frontend) deployment steps</strong></summary>

### Backend on Render (`render.yaml`)
1. Open [render.com](https://render.com) → **New +** → **Blueprint** → select `Nitesh0517/questora-ai`.
2. Configure Environment Variables:
   - `TAVILY_API_KEY` — your Tavily API key
   - `GEMINI_API_KEY` — your Google AI Studio Gemini API key
   - `GEMINI_MODEL` — `gemini-2.5-flash`
   - `CORS_ORIGINS` — your deployed Vercel URL
   - `ALLOW_RUNTIME_KEY_EDIT` — `false` *(already set in `render.yaml`)*
3. Copy your public backend URL (health check: `/api/health`). *(Railway also works directly via `backend/Procfile`.)*

### Frontend on Vercel (`frontend/vercel.json`)
1. Open [vercel.com](https://vercel.com) → **Add New Project** → import `Nitesh0517/questora-ai`.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable: `VITE_API_URL` = your Render backend URL *(no trailing slash)*.
4. Deploy, then add the live Vercel URL to `CORS_ORIGINS` on Render and redeploy.

</details>

<details>
<summary><strong>Click to expand REST API endpoint reference</strong></summary>

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health`, `/api/status` | Backend health & masked API integration status |
| `POST` / `DELETE` | `/api/config/keys`, `/api/config/keys/{name}` | Masked key management *(locked in production)* |
| `POST` | `/api/config/test/tavily`, `/api/config/test/gemini` | Live API connectivity & latency checks |
| `POST` / `GET` | `/api/auth/signup`, `/api/auth/login`, `/api/auth/me` | PBKDF2 + JWT authentication |
| `GET` / `POST` | `/api/events`, `/api/events/{id}/eligibility` | Ranked recommendations & structured eligibility checks |
| `POST` | `/api/tavily/search` | Live grounded web search via Tavily |
| `POST` / `GET` | `/api/assistant/run`, `/api/assistant/logs` | Multi-step orchestrator & persisted execution logs |
| `GET` / `POST` | `/api/readiness`, `/api/readiness/generate` | Skill-gap analysis & gap-targeted task generation |
| `GET` / `POST` / `PATCH` | `/api/teams`, `/api/teams/recommendations`, `/api/teams/invitations` | Complementary matching & invite lifecycle |
| `GET` / `POST` / `PATCH` | `/api/applications`, `/api/applications/{id}/checklist` | Live application tracker & checklists |
| `POST` / `GET` | `/api/documents/upload`, `/api/documents`, `/api/documents/{id}/ask` | Page-cited PDF extraction & Q&A |
| `GET` | `/api/analytics`, `/api/hackathon/rubric` | Live DB aggregates & official criteria status |

</details>

<details>
<summary><strong>Click to expand 3-minute demo script</strong></summary>

1. **0:00–0:25 · Problem & Overview (`/`):** Introduce EventPilot AI, the AI Agent Hackathon 2026 card, and the live telemetry strip.
2. **0:25–1:05 · Discovery & Tavily (`/events`):** Inspect weighted match scores, check eligibility verdict rules, and run a live Tavily search returning cited web sources.
3. **1:05–2:00 · 3-Panel Agent Studio (`/assistant`):** Run *"Check my eligibility for AI Agent Hackathon 2026, compute match score, identify skill gaps, and add prep tasks."* Expand the **Activity Timeline** JSON args/outputs and citations.
4. **2:00–2:30 · PDF Analyzer & Readiness (`/readiness`):** Upload a rulebook PDF to show `[Page X]` citations, then show dynamic skill-gap bars and live criteria status.
5. **2:30–3:00 · Teams & Organiser Analytics (`/teams`, `/organiser`):** Show complementary team matches, live `recharts` analytics, and the human-approval announcement modal.

</details>

---

## 🔒 Security, Honesty & Limitations

- **Secret Protection:** `backend/.env` and `*.db` are git-ignored and never bundled in frontend code. Production deploys enforce `ALLOW_RUNTIME_KEY_EDIT=false` (`403` on runtime key mutation endpoints).
- **Transparent Metrics:** Skill profiles and readiness scores are explicitly labeled as self-reported/indicative product metrics — never objective assessments or selection predictions.
- **Honest Grounding:** Sample entries are clearly distinguished from verified Cosmicraft Labs ecosystem links. Missing rulebook details are reported as missing rather than guessed.
- **Known Limitations & Roadmap:** Render's free tier uses ephemeral disk for SQLite — configure `MONGODB_URI` for durable MongoDB Atlas persistence across restarts. Planned next: OCR for scanned image-only PDFs and opt-in email notifications (SMTP/Resend).

---

<div align="center">

**Built with focus by Team Ghostecho (`NK · RS · YP`)**  
*Cosmicraft Labs — AI Agent Hackathon 2026 · Build Smart. Think Different. Make It Work!*

</div>
