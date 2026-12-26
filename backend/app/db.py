import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any

from .config import DB_PATH


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'participant',
            college TEXT DEFAULT '',
            education_level TEXT DEFAULT '',
            technical_skills TEXT DEFAULT '[]',
            languages TEXT DEFAULT '[]',
            interests TEXT DEFAULT '[]',
            hackathon_experience TEXT DEFAULT '',
            preferred_domains TEXT DEFAULT '[]',
            availability TEXT DEFAULT 'Weekends',
            preferred_team_size INTEGER DEFAULT 4,
            career_interests TEXT DEFAULT '[]',
            visibility_consent INTEGER DEFAULT 1,
            contact_consent INTEGER DEFAULT 0,
            timezone TEXT DEFAULT 'Asia/Kolkata',
            notification_prefs TEXT DEFAULT '{"deadlines":true,"teamInvites":true,"taskReminders":true,"announcements":true,"emailOptIn":false}',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS events (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            playbyte_level TEXT,
            poster_theme TEXT DEFAULT 'ember',
            description TEXT NOT NULL,
            domains TEXT DEFAULT '[]',
            required_skills TEXT DEFAULT '[]',
            eligibility_summary TEXT DEFAULT '',
            mode TEXT NOT NULL,
            location TEXT DEFAULT '',
            registration_url TEXT DEFAULT '',
            registration_deadline TEXT DEFAULT '',
            submission_deadline TEXT DEFAULT '',
            team_size_min INTEGER DEFAULT 1,
            team_size_max INTEGER DEFAULT 4,
            prize_info TEXT DEFAULT '',
            source_url TEXT DEFAULT '',
            is_verified INTEGER DEFAULT 0,
            is_demo INTEGER DEFAULT 1,
            status TEXT DEFAULT 'open',
            created_by TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS saved_events (
            user_id TEXT NOT NULL,
            event_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            PRIMARY KEY (user_id, event_id)
        );

        CREATE TABLE IF NOT EXISTS readiness_tasks (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            event_id TEXT NOT NULL,
            day TEXT NOT NULL,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            est_minutes INTEGER DEFAULT 45,
            priority TEXT DEFAULT 'medium',
            completed INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS teams (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            event_id TEXT NOT NULL,
            leader_id TEXT,
            leader_name TEXT NOT NULL,
            member_count INTEGER DEFAULT 1,
            max_size INTEGER DEFAULT 4,
            desired_roles TEXT DEFAULT '[]',
            covered_roles TEXT DEFAULT '[]',
            status TEXT DEFAULT 'recruiting',
            description TEXT DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS team_invitations (
            id TEXT PRIMARY KEY,
            team_id TEXT,
            from_user_id TEXT,
            to_name TEXT NOT NULL,
            role_offered TEXT DEFAULT 'Collaborator',
            status TEXT DEFAULT 'pending',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            event_id TEXT NOT NULL,
            status TEXT DEFAULT 'saved',
            team_name TEXT,
            checklist TEXT DEFAULT '[]',
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, event_id)
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            type TEXT NOT NULL,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            channel TEXT DEFAULT 'in_app',
            dedupe_key TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS agent_execution_logs (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            goal TEXT NOT NULL,
            mode TEXT NOT NULL,
            provider TEXT NOT NULL,
            steps TEXT DEFAULT '[]',
            citations TEXT DEFAULT '[]',
            final_response TEXT DEFAULT '',
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS announcements (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            status TEXT NOT NULL,
            approved_by TEXT,
            recipient_count INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS uploaded_documents (
            id TEXT PRIMARY KEY,
            event_id TEXT,
            uploaded_by TEXT,
            filename TEXT NOT NULL,
            page_count INTEGER DEFAULT 0,
            pages_json TEXT DEFAULT '[]',
            summary_json TEXT DEFAULT '{}',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS team_candidates (
            id TEXT PRIMARY KEY,
            display_name TEXT NOT NULL,
            college TEXT DEFAULT '',
            education_level TEXT DEFAULT '',
            primary_roles TEXT DEFAULT '[]',
            skills TEXT DEFAULT '[]',
            domains TEXT DEFAULT '[]',
            availability TEXT DEFAULT '',
            experience TEXT DEFAULT '',
            visibility_consent INTEGER DEFAULT 1,
            contact_consent INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        );
        """
    )

    cand_count = cur.execute("SELECT COUNT(*) FROM team_candidates").fetchone()[0]
    if cand_count == 0:
        ts = now_iso()
        seed_cands = [
            (
                "cand-meera", "Meera K.", "Partner Engineering College", "3rd Year CSE",
                json.dumps(["AI/ML Engineer", "Backend"]),
                json.dumps(["Python", "PyTorch", "RAG", "Tavily API", "FastAPI"]),
                json.dumps(["AI Agents", "Workflow Automation"]),
                "Weekends + 12 hrs/week", "3 hackathons", 1, 0, ts,
            ),
            (
                "cand-kabir", "Kabir R.", "Design & Tech Institute", "2nd Year B.Des",
                json.dumps(["UI/UX Designer", "Frontend"]),
                json.dumps(["Figma", "Design Systems", "Prototyping", "CSS", "React"]),
                json.dumps(["Web Platforms", "Game Dev"]),
                "Weekends + 8 hrs/week", "2 game jams", 1, 1, ts,
            ),
            (
                "cand-ananya", "Ananya S.", "State University", "4th Year IT",
                json.dumps(["Backend", "DevOps"]),
                json.dumps(["Node.js", "MongoDB", "Docker", "CI/CD", "Security"]),
                json.dumps(["Web Platforms", "Cloud", "Open Innovation"]),
                "Evenings + Weekends", "4 hackathons", 1, 0, ts,
            ),
            (
                "cand-rohan", "Rohan V.", "Tech Campus", "2nd Year ECE",
                json.dumps(["Hardware/IoT", "Gameplay Programmer"]),
                json.dumps(["C++", "Godot", "Unity", "Prototyping", "Python"]),
                json.dumps(["Game Dev", "Robotics", "Hardware/IoT"]),
                "Weekends", "1 game jam", 1, 0, ts,
            ),
        ]
        cur.executemany(
            """
            INSERT INTO team_candidates (
                id, display_name, college, education_level, primary_roles, skills, domains,
                availability, experience, visibility_consent, contact_consent, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            seed_cands,
        )

    # Seed initial events only if empty
    count = cur.execute("SELECT COUNT(*) FROM events").fetchone()[0]
    if count == 0:
        seed_events = [
            {
                "id": "evt-ai-agent-hackathon",
                "title": "AI Agent Hackathon 2026",
                "category": "hackathon",
                "playbyte_level": "Level 1: Hackathon",
                "poster_theme": "ember",
                "description": "Two-day online Open Innovation hackathon by Cosmicraft Labs (26–27 Dec 2026, 30-hour build window). Theme: How can AI agents solve problems that existing solutions have overlooked? Build autonomous agents that make context-aware decisions, automate workflows, call real APIs/tools, and execute multi-step tasks.",
                "domains": ["AI Agents", "Workflow Automation", "Open Innovation"],
                "required_skills": ["LLM Tool Calling", "Tavily API", "Autonomous Workflows", "API Integration", "React", "Python"],
                "eligibility_summary": "Online · 26–27 December 2026 · 30-hour submission deadline · Actual AI Agent functionality required · Publicly accessible links · Team up to 4 (Team Ghostecho: 3/4).",
                "mode": "online",
                "location": "Online — Cosmicraft Labs × Unstop",
                "registration_url": "https://www.cosmicraftlabs.com/lobby",
                "registration_deadline": "2026-12-26",
                "submission_deadline": "2026-12-27 (30-hr sprint)",
                "team_size_min": 1,
                "team_size_max": 4,
                "prize_info": "See official Unstop Prizes tab",
                "source_url": "https://www.cosmicraftlabs.com/lobby",
                "is_verified": 1,
                "is_demo": 0,
                "status": "open",
            },
            {
                "id": "evt-playbyte-game-jam",
                "title": "PlayByte Game Jam — Level 0 Mini Wars",
                "category": "game_jam",
                "playbyte_level": "Level 0: Game Jam",
                "poster_theme": "ink",
                "description": "PlayByte Level 0 Game Jam format hosted every 3 months (Mini Wars) and 6 months (Versioned editions with prize pools). Create, play, and submit playable prototypes.",
                "domains": ["Game Dev", "Interactive Design", "Storytelling"],
                "required_skills": ["Unity or Godot", "Game Design", "C# or GDScript", "UI/UX"],
                "eligibility_summary": "Refer to PlayByte's official Level 0 guidelines for the active edition.",
                "mode": "online",
                "location": "Online — PlayByte Hub",
                "registration_url": "https://www.cosmicraftlabs.com/playbyte",
                "registration_deadline": "Recurring (Quarterly)",
                "submission_deadline": "Edition-specific",
                "team_size_min": 1,
                "team_size_max": 4,
                "prize_info": "Mini Wars: community; V1/V2: prize pool",
                "source_url": "https://www.cosmicraftlabs.com/playbyte",
                "is_verified": 1,
                "is_demo": 0,
                "status": "upcoming",
            },
            {
                "id": "evt-learnbyte-maker-lab",
                "title": "LearnByte Hands-On Maker Track",
                "category": "workshop",
                "playbyte_level": "LearnByte Lab",
                "poster_theme": "sage",
                "description": "Guided educational labs and interactive workshops in hardware engineering, robotics, and practical prototyping from Cosmicraft Labs' LearnByte pillar.",
                "domains": ["Robotics", "Hardware/IoT", "Hands-On Learning"],
                "required_skills": ["Python", "C++", "Prototyping", "Git"],
                "eligibility_summary": "Open to curious builders and learners; see LearnByte for track schedules.",
                "mode": "hybrid",
                "location": "Cosmicraft LearnByte Labs",
                "registration_url": "https://www.cosmicraftlabs.com/learnbyte",
                "registration_deadline": "Rolling tracks",
                "submission_deadline": "Track-based",
                "team_size_min": 1,
                "team_size_max": 2,
                "prize_info": "Hands-on lab progression",
                "source_url": "https://www.cosmicraftlabs.com/learnbyte",
                "is_verified": 1,
                "is_demo": 0,
                "status": "open",
            },
            {
                "id": "evt-sample-civic-sprint",
                "title": "Full-Stack Campus Coordination Sprint",
                "category": "hackathon",
                "playbyte_level": "Level 1: Hackathon",
                "poster_theme": "ochre",
                "description": "Illustrative sample event entry for testing filters, team formation, and readiness checklists inside your workspace.",
                "domains": ["Web Platforms", "Accessibility", "Cloud"],
                "required_skills": ["React", "TypeScript", "REST APIs", "Database"],
                "eligibility_summary": "Sample rule: open to teams of 2–4 students.",
                "mode": "offline",
                "location": "Innovation Auditorium (Sample)",
                "registration_url": "https://www.cosmicraftlabs.com/lobby",
                "registration_deadline": "2027-02-10",
                "submission_deadline": "2027-02-22",
                "team_size_min": 2,
                "team_size_max": 4,
                "prize_info": "Sample listing",
                "source_url": "https://www.cosmicraftlabs.com/playbyte",
                "is_verified": 0,
                "is_demo": 1,
                "status": "upcoming",
            },
        ]
        ts = now_iso()
        for e in seed_events:
            cur.execute(
                """
                INSERT INTO events (
                    id, title, category, playbyte_level, poster_theme, description,
                    domains, required_skills, eligibility_summary, mode, location,
                    registration_url, registration_deadline, submission_deadline,
                    team_size_min, team_size_max, prize_info, source_url,
                    is_verified, is_demo, status, created_by, created_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """,
                (
                    e["id"], e["title"], e["category"], e["playbyte_level"], e["poster_theme"],
                    e["description"], json.dumps(e["domains"]), json.dumps(e["required_skills"]),
                    e["eligibility_summary"], e["mode"], e["location"], e["registration_url"],
                    e["registration_deadline"], e["submission_deadline"], e["team_size_min"],
                    e["team_size_max"], e["prize_info"], e["source_url"], e["is_verified"],
                    e["is_demo"], e["status"], "system", ts,
                ),
            )

    team_count = cur.execute("SELECT COUNT(*) FROM teams").fetchone()[0]
    if team_count == 0:
        ts = now_iso()
        seed_teams = [
            (
                str(uuid.uuid4()),
                "Ghostecho",
                "evt-ai-agent-hackathon",
                "system",
                "Team Ghostecho (NK, RS, YP)",
                3,
                4,
                json.dumps(["1 Open Slot (UI/Pitch/ML)"]),
                json.dumps(["AI Agents", "Full-Stack", "Workflow Automation"]),
                "recruiting",
                "Official AI Agent Hackathon 2026 squad (3/4 registered on Unstop) building EventPilot.",
                ts,
            ),
            (
                str(uuid.uuid4()),
                "FrameZero Crew",
                "evt-playbyte-game-jam",
                "system",
                "Kabir R.",
                2,
                3,
                json.dumps(["Gameplay Programmer"]),
                json.dumps(["Game Design", "Art/UI"]),
                "recruiting",
                "Rapid-prototyping an interactive sci-fi narrative puzzle for PlayByte Level 0.",
                ts,
            ),
        ]
        cur.executemany(
            """
            INSERT INTO teams (
                id, name, event_id, leader_id, leader_name, member_count, max_size,
                desired_roles, covered_roles, status, description, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            seed_teams,
        )

    # Keep flagship hackathon row synced with verified Unstop details on existing DBs
    cur.execute(
        """
        UPDATE events
        SET title = ?,
            description = ?,
            domains = ?,
            required_skills = ?,
            eligibility_summary = ?,
            location = ?,
            registration_deadline = ?,
            submission_deadline = ?,
            prize_info = ?
        WHERE id = 'evt-ai-agent-hackathon'
        """,
        (
            "AI Agent Hackathon 2026",
            "Two-day online Open Innovation hackathon by Cosmicraft Labs (26–27 Dec 2026, 30-hour build window). Theme: How can AI agents solve problems that existing solutions have overlooked? Build autonomous agents that make context-aware decisions, automate workflows, call real APIs/tools, and execute multi-step tasks.",
            json.dumps(["AI Agents", "Workflow Automation", "Open Innovation"]),
            json.dumps(["LLM Tool Calling", "Tavily API", "Autonomous Workflows", "API Integration", "React", "Python"]),
            "Online · 26–27 December 2026 · 30-hour submission deadline · Actual AI Agent functionality required · Publicly accessible links · Team up to 4 (Team Ghostecho: 3/4).",
            "Online — Cosmicraft Labs × Unstop",
            "2026-12-26",
            "2026-12-27 (30-hr sprint)",
            "See official Unstop Prizes tab",
        ),
    )
    cur.execute(
        """
        UPDATE teams
        SET name = 'Ghostecho',
            leader_name = 'Team Ghostecho (NK, RS, YP)',
            member_count = 3,
            max_size = 4,
            desired_roles = ?,
            covered_roles = ?,
            description = 'Official AI Agent Hackathon 2026 squad (3/4 registered on Unstop) building EventPilot.'
        WHERE name = 'Signal & Spark'
        """,
        (json.dumps(["1 Open Slot (UI/Pitch/ML)"]), json.dumps(["AI Agents", "Full-Stack", "Workflow Automation"])),
    )

    conn.commit()
    conn.close()


def row_to_event(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "category": row["category"],
        "playbyteLevel": row["playbyte_level"],
        "posterTheme": row["poster_theme"] or "ember",
        "description": row["description"],
        "domains": json.loads(row["domains"] or "[]"),
        "requiredSkills": json.loads(row["required_skills"] or "[]"),
        "eligibilitySummary": row["eligibility_summary"] or "",
        "mode": row["mode"],
        "location": row["location"] or "",
        "registrationUrl": row["registration_url"] or "",
        "registrationDeadline": row["registration_deadline"] or "",
        "submissionDeadline": row["submission_deadline"] or "",
        "teamSizeMin": row["team_size_min"],
        "teamSizeMax": row["team_size_max"],
        "prizeInfo": row["prize_info"] or "",
        "sourceUrl": row["source_url"] or "",
        "isVerified": bool(row["is_verified"]),
        "isDemo": bool(row["is_demo"]),
        "status": row["status"],
    }


def row_to_user(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "fullName": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "college": row["college"] or "",
        "educationLevel": row["education_level"] or "",
        "technicalSkills": json.loads(row["technical_skills"] or "[]"),
        "languages": json.loads(row["languages"] or "[]"),
        "interests": json.loads(row["interests"] or "[]"),
        "hackathonExperience": row["hackathon_experience"] or "",
        "preferredDomains": json.loads(row["preferred_domains"] or "[]"),
        "availability": row["availability"] or "",
        "preferredTeamSize": row["preferred_team_size"] or 4,
        "careerInterests": json.loads(row["career_interests"] or "[]"),
        "visibilityConsent": bool(row["visibility_consent"]),
        "contactConsent": bool(row["contact_consent"]),
        "timezone": row["timezone"] or "Asia/Kolkata",
        "notificationPrefs": json.loads(row["notification_prefs"] or "{}"),
    }


def estimate_skills(skills: list[str], languages: list[str]) -> list[dict[str, Any]]:
    normalized = [s.lower() for s in (skills + languages)]
    buckets = [
        ("Frontend Development", ["react", "next", "vue", "tailwind", "html", "css", "javascript", "typescript"]),
        ("Backend Development", ["python", "fastapi", "node", "express", "django", "flask", "java", "go", "api"]),
        ("Database & Storage", ["mongo", "sql", "postgres", "redis", "firebase", "sqlite"]),
        ("AI / ML & Agents", ["ai", "ml", "pytorch", "gemini", "llm", "rag", "tavily", "agent", "nlp"]),
        ("Game Development", ["unity", "godot", "unreal", "c#", "gdscript", "blender", "game"]),
        ("Hardware / IoT", ["arduino", "esp32", "pcb", "robotics", "c++", "sensor", "iot"]),
    ]
    out = []
    for category, keys in buckets:
        matched = [k for k in keys if any(k in n for n in normalized)]
        c = len(matched)
        level = "Strong" if c >= 3 else "Intermediate" if c >= 1 else "Beginner"
        score = min(95, 22 if c == 0 else 48 if c == 1 else 68 if c == 2 else 78 + min(17, (c - 3) * 6))
        out.append({"category": category, "level": level, "score": score, "evidenceSkills": matched})
    return out


def ensure_default_tasks_for_user(user_id: str) -> None:
    conn = get_conn()
    count = conn.execute("SELECT COUNT(*) FROM readiness_tasks WHERE user_id = ?", (user_id,)).fetchone()[0]
    if count == 0:
        ts = now_iso()
        defaults = [
            ("Day 1", "Connect TAVILY_API_KEY & test live external web search", "External API Tool", 15, "high", 0),
            ("Day 1", "Connect GEMINI_API_KEY & run a multi-step Agent Studio workflow", "Autonomous Agent", 25, "high", 0),
            ("Day 1", "Confirm Cosmicraft Labs Discord & Inauguration check-in", "Event Requirement", 10, "medium", 1),
            ("Day 2", "Deploy public frontend, backend API & public GitHub repo", "Public Links", 40, "high", 0),
            ("Day 2", "Record max 3-minute live demo & submit before 30-hr deadline", "Final Submission", 45, "high", 0),
        ]
        for day, title, cat, mins, prio, done in defaults:
            conn.execute(
                """
                INSERT INTO readiness_tasks (id, user_id, event_id, day, title, category, est_minutes, priority, completed, created_at)
                VALUES (?,?,?,?,?,?,?,?,?,?)
                """,
                (str(uuid.uuid4()), user_id, "evt-ai-agent-hackathon", day, title, cat, mins, prio, done, ts),
            )
        conn.commit()
    conn.close()


def _experience_score(exp_text: str) -> int:
    low = (exp_text or "").lower()
    if any(k in low for k in ["4", "5", "senior", "lead", "winner", "experienced"]):
        return 92
    if any(k in low for k in ["2", "3", "intermediate"]):
        return 80
    if any(k in low for k in ["1", "beginner", "first"]):
        return 66
    return 60


def _availability_score(avail_text: str, mode: str) -> int:
    low = (avail_text or "").lower()
    if "full" in low or "12" in low or "15" in low or "evenings" in low:
        return 92
    if "weekend" in low:
        return 86 if mode in ("online", "hybrid") else 70
    if not low:
        return 65
    return 78


def calculate_match(
    user_skills: list[str],
    user_domains: list[str],
    event: dict[str, Any],
    experience: str = "",
    availability: str = "",
) -> dict[str, int]:
    u_skills = {s.lower() for s in user_skills}
    req = [r.lower() for r in event.get("requiredSkills", [])]
    if req:
        hits = sum(1 for r in req if any(u in r or r in u for u in u_skills))
        skill_score = min(100, int(30 + (hits / len(req)) * 70))
    else:
        skill_score = 70

    u_dom = {d.lower() for d in user_domains}
    ev_dom = [d.lower() for d in event.get("domains", [])]
    if ev_dom:
        dhits = sum(1 for d in ev_dom if any(u in d or d in u for u in u_dom))
        domain_score = min(100, int(40 + (dhits / len(ev_dom)) * 60))
    else:
        domain_score = 70

    elig = evaluate_eligibility(event, "", experience)
    elig_score = 96 if elig["status"] == "eligible" else 78 if elig["status"] == "potentially_eligible" else 60

    return {
        "skills": skill_score,
        "domain": domain_score,
        "eligibility": elig_score,
        "experience": _experience_score(experience),
        "availability": _availability_score(availability, event.get("mode", "online")),
    }


def match_reasons(user_skills: list[str], user_domains: list[str], event: dict[str, Any]) -> list[str]:
    reasons: list[str] = []
    u_skills = [s for s in user_skills]
    matched_skills = [
        r for r in event.get("requiredSkills", [])
        if any(s.lower() in r.lower() or r.lower() in s.lower() for s in u_skills)
    ]
    if matched_skills:
        reasons.append(f"Skill overlap: {', '.join(matched_skills[:3])}")
    matched_domains = [
        d for d in event.get("domains", [])
        if any(u.lower() in d.lower() or d.lower() in u.lower() for u in user_domains)
    ]
    if matched_domains:
        reasons.append(f"Matches interest: {', '.join(matched_domains[:2])}")
    if event.get("isVerified"):
        reasons.append("Official Cosmicraft Labs ecosystem event")
    if not reasons:
        reasons.append("Explore to expand into a new domain")
    return reasons


def evaluate_eligibility(
    event: dict[str, Any],
    education_level: str = "",
    experience: str = "",
    team_size: int = 1,
) -> dict[str, Any]:
    checks: list[dict[str, Any]] = []
    min_sz = int(event.get("teamSizeMin") or 1)
    max_sz = int(event.get("teamSizeMax") or 4)
    team_ok = min_sz <= team_size <= max_sz
    checks.append({
        "rule": f"Team size ({min_sz}–{max_sz} members)",
        "passed": team_ok,
        "note": f"Checked against team size {team_size}." if team_ok else f"Needs {min_sz}–{max_sz} members (current: {team_size}).",
    })
    summary = (event.get("eligibilitySummary") or "").lower()
    open_students = any(w in summary for w in ["open", "student", "all", "online", "curious", "refer"])
    checks.append({
        "rule": "Participant profile alignment",
        "passed": open_students,
        "note": (f"Education: {education_level}" if education_level else "Profile education not provided yet; verify official listing."),
    })
    verified = bool(event.get("isVerified"))
    checks.append({
        "rule": "Source verification",
        "passed": verified,
        "note": "Linked to verified Cosmicraft Labs ecosystem page." if verified else "Sample listing — verify dates on official portal.",
    })
    if not verified:
        status = "check_rules"
        label = "Check Rules"
    elif team_ok and open_students and education_level:
        status = "eligible"
        label = "Eligible"
    else:
        status = "potentially_eligible"
        label = "Potentially Eligible"
    return {
        "eventId": event.get("id"),
        "eventTitle": event.get("title"),
        "status": status,
        "label": label,
        "summary": event.get("eligibilitySummary") or "No eligibility text stored.",
        "sourceUrl": event.get("sourceUrl") or "",
        "checks": checks,
    }


def compute_skill_gaps(user_skills: list[str], event: dict[str, Any]) -> list[dict[str, Any]]:
    u_low = [s.lower() for s in user_skills]
    rows = []
    for req in event.get("requiredSkills", []):
        rl = req.lower()
        exact = any(rl == u for u in u_low)
        partial = any((u in rl or rl in u) and u != rl for u in u_low)
        current = 88 if exact else 62 if partial else 28
        target = 85
        rows.append({
            "skill": req,
            "current": current,
            "target": target,
            "status": "covered" if current >= target else "partial" if current >= 55 else "gap",
        })
    return rows


def ensure_default_applications(user_id: str) -> None:
    conn = get_conn()
    cnt = conn.execute("SELECT COUNT(*) FROM applications WHERE user_id = ?", (user_id,)).fetchone()[0]
    if cnt == 0:
        ts = now_iso()
        checklist_1 = [
            {"id": "c1", "label": "Connect TAVILY_API_KEY & verify live web search", "done": False},
            {"id": "c2", "label": "Connect GEMINI_API_KEY & execute multi-step Agent run", "done": False},
            {"id": "c3", "label": "Complete official Discord Inauguration check-in", "done": True},
            {"id": "c4", "label": "Ensure frontend, backend API & GitHub links are public", "done": False},
            {"id": "c5", "label": "Submit before 30-hour Unstop deadline", "done": False},
        ]
        checklist_2 = [
            {"id": "c6", "label": "Pick game engine & assign roles (1–4 members)", "done": False},
            {"id": "c7", "label": "Monitor PlayByte hub for next Mini Wars theme", "done": False},
        ]
        conn.execute(
            "INSERT INTO applications (id, user_id, event_id, status, team_name, checklist, updated_at) VALUES (?,?,?,?,?,?,?)",
            (str(uuid.uuid4()), user_id, "evt-ai-agent-hackathon", "in_progress", "Ghostecho (3/4)", json.dumps(checklist_1), ts),
        )
        conn.execute(
            "INSERT INTO applications (id, user_id, event_id, status, team_name, checklist, updated_at) VALUES (?,?,?,?,?,?,?)",
            (str(uuid.uuid4()), user_id, "evt-playbyte-game-jam", "saved", None, json.dumps(checklist_2), ts),
        )
        conn.commit()
    conn.close()
