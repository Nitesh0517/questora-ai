import json
import time
import uuid
from typing import Any

import httpx

from .config import get_gemini_key, get_gemini_model, get_tavily_key
from .db import (
    calculate_match,
    compute_skill_gaps,
    ensure_default_applications,
    ensure_default_tasks_for_user,
    evaluate_eligibility,
    get_conn,
    now_iso,
    row_to_event,
)
from .tavily_service import tavily_search

TOOL_DECLARATIONS = [
    {
        "name": "search_events",
        "description": "Search verified and sample events stored in the EventPilot database (PlayByte, Lobby, LearnByte).",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "query": {"type": "STRING", "description": "Keyword or domain filter"},
                "category": {"type": "STRING", "description": "hackathon | game_jam | workshop | all"},
            },
        },
    },
    {
        "name": "tavily_web_search",
        "description": "Perform a live web search via Tavily API to verify current events, rules, prizes, or technical guides.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "query": {"type": "STRING", "description": "Focused web search query"},
                "max_results": {"type": "INTEGER", "description": "Number of sources (1-8)"},
            },
            "required": ["query"],
        },
    },
    {
        "name": "calculate_event_match",
        "description": "Calculate configurable weighted match scores using real participant profile attributes.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "event_id": {"type": "STRING"},
                "user_skills": {"type": "ARRAY", "items": {"type": "STRING"}},
                "user_domains": {"type": "ARRAY", "items": {"type": "STRING"}},
            },
            "required": ["event_id"],
        },
    },
    {
        "name": "check_eligibility",
        "description": "Evaluate eligibility rules for an event against the participant profile and cite the source.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "event_id": {"type": "STRING"},
                "team_size": {"type": "INTEGER"},
            },
            "required": ["event_id"],
        },
    },
    {
        "name": "identify_skill_gaps",
        "description": "Compare participant skills against an event's required skills to identify missing areas.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "event_id": {"type": "STRING"},
                "user_skills": {"type": "ARRAY", "items": {"type": "STRING"}},
            },
            "required": ["event_id"],
        },
    },
    {
        "name": "generate_readiness_plan",
        "description": "Create persistent preparation tasks in the user's Readiness dashboard targeting identified skill gaps.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "event_id": {"type": "STRING"},
            },
            "required": ["event_id"],
        },
    },
    {
        "name": "recommend_teammates",
        "description": "Retrieve open teams and consent-visible complementary teammate candidates.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "event_id": {"type": "STRING"},
            },
        },
    },
    {
        "name": "create_application_checklist",
        "description": "Create or ensure an application checklist entry exists for an event.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "event_id": {"type": "STRING"},
            },
            "required": ["event_id"],
        },
    },
    {
        "name": "create_reminder",
        "description": "Create an in-app deadline or preparation reminder for the participant.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "title": {"type": "STRING"},
                "body": {"type": "STRING"},
            },
            "required": ["title", "body"],
        },
    },
]


def _preview(obj: Any, limit: int = 380) -> str:
    try:
        txt = json.dumps(obj, ensure_ascii=False)
    except Exception:
        txt = str(obj)
    return txt[:limit] + ("..." if len(txt) > limit else "")


async def execute_tool(
    name: str,
    args: dict[str, Any],
    user: dict[str, Any] | None,
    user_skills: list[str],
    user_domains: list[str],
    citations_out: list[dict[str, Any]],
) -> dict[str, Any]:
    user_id = user["id"] if user else None
    uid_or_guest = user_id or "guest"
    education = user.get("educationLevel", "") if user else ""
    experience = user.get("hackathonExperience", "") if user else ""
    availability = user.get("availability", "") if user else ""

    if name == "search_events":
        q = (args.get("query") or "").lower()
        cat = (args.get("category") or "all").lower()
        conn = get_conn()
        rows = conn.execute("SELECT * FROM events").fetchall()
        conn.close()
        events = [row_to_event(r) for r in rows]
        results = []
        for e in events:
            if cat not in ("all", "") and e["category"] != cat:
                continue
            blob = f"{e['title']} {e['description']} {' '.join(e['domains'])} {' '.join(e['requiredSkills'])}".lower()
            if q and not any(tok in blob for tok in q.split()):
                continue
            results.append({
                "id": e["id"], "title": e["title"], "level": e["playbyteLevel"],
                "mode": e["mode"], "skills": e["requiredSkills"],
                "sourceUrl": e["sourceUrl"], "isVerified": e["isVerified"],
            })
            if e["sourceUrl"]:
                citations_out.append({"title": e["title"], "url": e["sourceUrl"], "source": "event-db"})
        return {"count": len(results), "events": results}

    if name == "tavily_web_search":
        query = args.get("query", "")
        max_results = int(args.get("max_results", 5))
        try:
            data = await tavily_search(query=query, max_results=max_results)
            for r in data["results"]:
                citations_out.append({"title": r["title"], "url": r["url"], "source": "tavily-live"})
            return data
        except Exception as exc:
            return {"error": str(exc), "source": "tavily-unavailable"}

    if name == "calculate_event_match":
        event_id = args.get("event_id", "")
        conn = get_conn()
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        conn.close()
        if not row:
            return {"error": f"Event '{event_id}' not found."}
        ev = row_to_event(row)
        skills = args.get("user_skills") or user_skills
        domains = args.get("user_domains") or user_domains
        b = calculate_match(skills, domains, ev, experience=experience, availability=availability)
        total = round(b["skills"] * 0.3 + b["domain"] * 0.25 + b["eligibility"] * 0.2 + b["experience"] * 0.15 + b["availability"] * 0.1)
        return {"event": ev["title"], "overallMatchPct": total, "breakdown": b, "note": "Configurable product weights, not official judging criteria."}

    if name == "check_eligibility":
        event_id = args.get("event_id", "")
        team_size = int(args.get("team_size", user.get("preferredTeamSize", 3) if user else 3))
        conn = get_conn()
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        conn.close()
        if not row:
            return {"error": f"Event '{event_id}' not found."}
        ev = row_to_event(row)
        verdict = evaluate_eligibility(ev, education_level=education, experience=experience, team_size=team_size)
        if ev["sourceUrl"]:
            citations_out.append({"title": f"{ev['title']} (Eligibility)", "url": ev["sourceUrl"], "source": "event-db"})
        return verdict

    if name == "identify_skill_gaps":
        event_id = args.get("event_id", "")
        conn = get_conn()
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        conn.close()
        if not row:
            return {"error": f"Event '{event_id}' not found."}
        ev = row_to_event(row)
        skills = args.get("user_skills") or user_skills
        gaps = compute_skill_gaps(skills, ev)
        return {"event": ev["title"], "skills": gaps, "missingCount": sum(1 for g in gaps if g["status"] == "gap")}

    if name == "generate_readiness_plan":
        event_id = args.get("event_id", "")
        conn = get_conn()
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not row:
            conn.close()
            return {"error": f"Event '{event_id}' not found."}
        ev = row_to_event(row)
        gaps = compute_skill_gaps(user_skills, ev)
        created = []
        ts = now_iso()
        for idx, g in enumerate([x for x in gaps if x["status"] != "covered"][:3], start=1):
            tid = str(uuid.uuid4())
            title = f"Close {g['skill']} gap for {ev['title']}"
            exists = conn.execute("SELECT 1 FROM readiness_tasks WHERE user_id = ? AND title = ?", (uid_or_guest, title)).fetchone()
            if not exists:
                conn.execute(
                    "INSERT INTO readiness_tasks (id, user_id, event_id, day, title, category, est_minutes, priority, completed, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
                    (tid, uid_or_guest, event_id, f"Day {idx}", title, g["skill"], 45, "high" if g["status"] == "gap" else "medium", 0, ts),
                )
                created.append(title)
        conn.commit()
        conn.close()
        return {"event": ev["title"], "tasksCreated": len(created), "tasks": created}

    if name == "recommend_teammates":
        event_id = args.get("event_id")
        conn = get_conn()
        if event_id:
            t_rows = conn.execute("SELECT name, leader_name, member_count, max_size, desired_roles, covered_roles FROM teams WHERE event_id = ?", (event_id,)).fetchall()
        else:
            t_rows = conn.execute("SELECT name, leader_name, member_count, max_size, desired_roles, covered_roles FROM teams").fetchall()
        c_rows = conn.execute("SELECT display_name, primary_roles, skills FROM team_candidates WHERE visibility_consent = 1 LIMIT 4").fetchall()
        conn.close()
        return {
            "openTeams": [
                {"name": r["name"], "leader": r["leader_name"], "slots": f"{r['member_count']}/{r['max_size']}", "neededRoles": json.loads(r["desired_roles"] or "[]")}
                for r in t_rows
            ],
            "consentVisibleCandidates": [
                {"name": r["display_name"], "roles": json.loads(r["primary_roles"] or "[]"), "skills": json.loads(r["skills"] or "[]")}
                for r in c_rows
            ],
        }

    if name == "create_application_checklist":
        event_id = args.get("event_id", "")
        conn = get_conn()
        ev_row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not ev_row:
            conn.close()
            return {"error": f"Event '{event_id}' not found."}
        ev = row_to_event(ev_row)
        exists = conn.execute("SELECT id FROM applications WHERE user_id = ? AND event_id = ?", (uid_or_guest, event_id)).fetchone()
        if exists:
            conn.close()
            return {"alreadyExists": True, "event": ev["title"]}
        checklist = [
            {"id": str(uuid.uuid4())[:8], "label": f"Verify eligibility for {ev['title']}", "done": False},
            {"id": str(uuid.uuid4())[:8], "label": "Confirm team size & roles", "done": False},
            {"id": str(uuid.uuid4())[:8], "label": "Ensure all repository & demo links are public", "done": False},
            {"id": str(uuid.uuid4())[:8], "label": f"Submit before deadline ({ev['submissionDeadline'] or 'see official page'})", "done": False},
        ]
        conn.execute(
            "INSERT INTO applications (id, user_id, event_id, status, team_name, checklist, updated_at) VALUES (?,?,?,?,?,?,?)",
            (str(uuid.uuid4()), uid_or_guest, event_id, "in_progress", None, json.dumps(checklist), now_iso()),
        )
        conn.commit()
        conn.close()
        return {"created": True, "event": ev["title"], "items": len(checklist)}

    if name == "create_reminder":
        conn = get_conn()
        nid = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO notifications (id, user_id, type, title, body, is_read, channel, dedupe_key, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
            (nid, uid_or_guest, "task", args.get("title", "EventPilot Reminder"), args.get("body", ""), 0, "in_app", f"agent-{nid}", now_iso()),
        )
        conn.commit()
        conn.close()
        return {"created": True, "notificationId": nid, "channel": "in_app"}

    return {"error": f"Unknown tool: {name}"}


async def run_orchestrator(goal: str, mode: str, user: dict[str, Any] | None) -> dict[str, Any]:
    gemini_key = get_gemini_key()
    tavily_key = get_tavily_key()
    user_id = user["id"] if user else None
    user_skills = user.get("technicalSkills", ["React", "Python", "API Integration"]) if user else ["React", "Python", "API Integration"]
    user_domains = user.get("preferredDomains", ["AI Agents", "Workflow Automation"]) if user else ["AI Agents", "Workflow Automation"]

    steps: list[dict[str, Any]] = []
    citations: list[dict[str, Any]] = []
    run_id = str(uuid.uuid4())

    ensure_default_tasks_for_user(user_id or "guest")
    ensure_default_applications(user_id or "guest")

    if not gemini_key:
        if tavily_key:
            t0 = time.perf_counter()
            res = await execute_tool("tavily_web_search", {"query": goal, "max_results": 5}, user, user_skills, user_domains, citations)
            steps.append({
                "step": 1, "tool": "tavily_web_search", "args": {"query": goal, "max_results": 5},
                "status": "error" if "error" in res else "done",
                "summary": res.get("error") or f"Retrieved {len(res.get('results', []))} live sources via Tavily.",
                "outputPreview": _preview(res),
                "durationMs": int((time.perf_counter() - t0) * 1000),
            })
            t1 = time.perf_counter()
            db_res = await execute_tool("search_events", {"query": goal}, user, user_skills, user_domains, citations)
            steps.append({
                "step": 2, "tool": "search_events", "args": {"query": goal},
                "status": "done",
                "summary": f"Matched {db_res['count']} event records in local DB.",
                "outputPreview": _preview(db_res),
                "durationMs": int((time.perf_counter() - t1) * 1000),
            })
            final_text = res.get("answer") or (
                f"Live Tavily search returned {len(res.get('results', []))} grounded sources. "
                "Add GEMINI_API_KEY in API Keys to enable full multi-step Gemini synthesis & planning."
            )
            provider = "tavily-live"
            status = "completed"
        else:
            final_text = (
                "No live AI keys are configured yet. Open API Keys (/settings) to add TAVILY_API_KEY "
                "and GEMINI_API_KEY. EventPilot never simulates or fabricates AI responses."
            )
            provider = "unconfigured"
            status = "needs_keys"
    else:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{get_gemini_model()}:generateContent?key={gemini_key}"
        system_instruction = (
            "You are EventPilot, the autonomous AI agent for the Cosmicraft Labs PlayByte + Lobby ecosystem. "
            "Use your tools to search events, run Tavily live web searches when verifying external details, check eligibility, "
            "compute match scores, identify skill gaps, create readiness tasks, recommend teams, create checklists, and set reminders. "
            "Never fabricate dates, prizes, or eligibility rules. Cite retrieved URLs clearly. "
            f"User skills: {', '.join(user_skills)}. Domains: {', '.join(user_domains)}. Mode: {mode}."
        )
        contents: list[dict[str, Any]] = [{"role": "user", "parts": [{"text": goal}]}]
        final_text = ""
        provider = f"gemini:{get_gemini_model()}" + ("+tavily" if tavily_key else "")
        status = "completed"

        async with httpx.AsyncClient(timeout=45.0) as client:
            for _ in range(7):
                payload = {
                    "systemInstruction": {"parts": [{"text": system_instruction}]},
                    "contents": contents,
                    "tools": [{"functionDeclarations": TOOL_DECLARATIONS}],
                }
                resp = await client.post(url, json=payload)
                if resp.status_code >= 400:
                    final_text = f"Gemini API returned HTTP {resp.status_code}: {resp.text[:240]}"
                    status = "error"
                    break
                data = resp.json()
                cands = data.get("candidates") or []
                if not cands:
                    final_text = "Gemini returned no candidates."
                    status = "error"
                    break
                parts = cands[0].get("content", {}).get("parts", [])
                contents.append({"role": "model", "parts": parts})
                fn_calls = [p["functionCall"] for p in parts if "functionCall" in p]
                if not fn_calls:
                    final_text = "\n".join(p.get("text", "") for p in parts if "text" in p).strip()
                    break
                fn_responses = []
                for call in fn_calls:
                    fn_name = call.get("name", "")
                    fn_args = call.get("args") or {}
                    t0 = time.perf_counter()
                    tool_out = await execute_tool(fn_name, fn_args, user, user_skills, user_domains, citations)
                    duration = int((time.perf_counter() - t0) * 1000)
                    summary = (
                        tool_out.get("error")
                        if isinstance(tool_out, dict) and tool_out.get("error")
                        else f"Executed {fn_name} successfully"
                    )
                    steps.append({
                        "step": len(steps) + 1, "tool": fn_name, "args": fn_args,
                        "status": "error" if (isinstance(tool_out, dict) and "error" in tool_out) else "done",
                        "summary": summary, "outputPreview": _preview(tool_out), "durationMs": duration,
                    })
                    fn_responses.append({"functionResponse": {"name": fn_name, "response": {"result": tool_out}}})
                contents.append({"role": "user", "parts": fn_responses})

            if not final_text and status == "completed":
                final_text = "Completed autonomous tool steps. Inspect the timeline and sources."

    seen: set[str] = set()
    unique_citations = []
    for c in citations:
        u = c.get("url", "")
        if u and u not in seen:
            seen.add(u)
            unique_citations.append(c)

    created_at = now_iso()
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO agent_execution_logs (id, user_id, goal, mode, provider, steps, citations, final_response, status, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)
        """,
        (run_id, user_id or "guest", goal, mode, provider, json.dumps(steps), json.dumps(unique_citations), final_text, status, created_at),
    )
    conn.commit()
    conn.close()

    return {
        "id": run_id, "goal": goal, "mode": mode, "provider": provider, "status": status,
        "steps": steps, "citations": unique_citations, "finalResponse": final_text, "createdAt": created_at,
    }
