import json
import time
import uuid
from typing import Any

import httpx
from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .agent_service import run_orchestrator
from .config import (
    allow_runtime_key_edit,
    get_cors_origins,
    get_gemini_key,
    get_gemini_model,
    get_mongodb_uri,
    get_tavily_key,
    mask_key,
    persist_env_updates,
    remove_env_key,
)
from .db import (
    calculate_match,
    compute_skill_gaps,
    ensure_default_applications,
    ensure_default_tasks_for_user,
    estimate_skills,
    evaluate_eligibility,
    get_conn,
    init_db,
    match_reasons,
    now_iso,
    row_to_event,
    row_to_user,
)
from .pdf_service import answer_pdf_question, build_extracted_summary, extract_pdf_pages
from .security import (
    create_access_token,
    get_optional_user,
    hash_password,
    require_user,
    verify_password,
)
from .tavily_service import tavily_search

app = FastAPI(title="EventPilot API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


# ---------- Helper ----------
def _user_context(claims: dict[str, Any] | None) -> tuple[str, dict[str, Any] | None, list[str], list[str], str, str, str]:
    uid = claims["sub"] if claims else "guest"
    user = None
    if claims:
        conn = get_conn()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
        conn.close()
        if row:
            user = row_to_user(row)
    skills = user.get("technicalSkills", []) if user else ["React", "Python", "API Integration"]
    domains = user.get("preferredDomains", []) if user else ["AI Agents", "Workflow Automation"]
    if not skills:
        skills = ["React", "Python"]
    if not domains:
        domains = ["AI Agents"]
    exp = user.get("hackathonExperience", "") if user else "1 hackathon"
    avail = user.get("availability", "") if user else "Weekends"
    edu = user.get("educationLevel", "") if user else ""
    return uid, user, skills, domains, exp, avail, edu


# ---------- Schemas ----------
class KeysPayload(BaseModel):
    tavilyApiKey: str | None = None
    geminiApiKey: str | None = None
    geminiModel: str | None = None
    mongodbUri: str | None = None


class SignupPayload(BaseModel):
    fullName: str = Field(min_length=2)
    email: str = Field(min_length=5)
    password: str = Field(min_length=6)
    college: str = ""
    educationLevel: str = ""
    technicalSkills: list[str] = []
    languages: list[str] = []
    interests: list[str] = []
    hackathonExperience: str = ""
    preferredDomains: list[str] = []
    availability: str = "Weekends"
    preferredTeamSize: int = 4
    careerInterests: list[str] = []


class LoginPayload(BaseModel):
    email: str
    password: str


class ProfilePatch(BaseModel):
    fullName: str | None = None
    college: str | None = None
    educationLevel: str | None = None
    technicalSkills: list[str] | None = None
    languages: list[str] | None = None
    availability: str | None = None
    visibilityConsent: bool | None = None
    contactConsent: bool | None = None
    timezone: str | None = None
    notificationPrefs: dict[str, Any] | None = None


class TavilyQueryPayload(BaseModel):
    query: str = Field(min_length=2)
    maxResults: int = Field(default=6, ge=1, le=10)
    searchDepth: str = "basic"


class AssistantPayload(BaseModel):
    goal: str = Field(min_length=2)
    mode: str = "orchestrator"


class EligibilityPayload(BaseModel):
    teamSize: int = Field(default=3, ge=1, le=8)


class GenerateReadinessPayload(BaseModel):
    eventId: str


class CreateTeamPayload(BaseModel):
    name: str = Field(min_length=2)
    eventId: str
    maxSize: int = Field(default=4, ge=2, le=6)
    desiredRoles: list[str] = []
    description: str = ""


class InvitePayload(BaseModel):
    toName: str
    teamId: str | None = None
    roleOffered: str = "Collaborator"


class InviteStatusPatch(BaseModel):
    status: str


class CreateApplicationPayload(BaseModel):
    eventId: str
    status: str = "saved"
    teamName: str | None = None


class ChecklistTogglePayload(BaseModel):
    itemId: str


class ReminderPayload(BaseModel):
    title: str = Field(min_length=2)
    body: str = Field(min_length=2)


class AnnouncementPayload(BaseModel):
    title: str = Field(min_length=2)
    body: str = Field(min_length=4)
    confirmed: bool = False


class PdfAskPayload(BaseModel):
    question: str = Field(min_length=2)


# ---------- Health & API Key Management ----------
@app.get("/api/health")
def health():
    return {"ok": True, "service": "eventpilot-api", "ts": now_iso()}


@app.get("/api/status")
def integration_status():
    t0 = time.perf_counter()
    tavily_key = get_tavily_key()
    gemini_key = get_gemini_key()
    mongo_uri = get_mongodb_uri()
    return {
        "backend": {"ok": True, "latencyMs": int((time.perf_counter() - t0) * 1000)},
        "tavily": {"configured": bool(tavily_key), "masked": mask_key(tavily_key)},
        "gemini": {"configured": bool(gemini_key), "masked": mask_key(gemini_key), "model": get_gemini_model()},
        "database": {"mode": "mongodb-atlas-configured" if mongo_uri else "sqlite-local", "mongodbConfigured": bool(mongo_uri)},
    }


@app.post("/api/config/keys")
def save_keys(payload: KeysPayload):
    if not allow_runtime_key_edit():
        raise HTTPException(
            status_code=403,
            detail="Runtime key editing is disabled in production. Update keys in your host's Environment Variables dashboard.",
        )
    updates: dict[str, str] = {}
    if payload.tavilyApiKey is not None and payload.tavilyApiKey.strip():
        updates["TAVILY_API_KEY"] = payload.tavilyApiKey.strip()
    if payload.geminiApiKey is not None and payload.geminiApiKey.strip():
        updates["GEMINI_API_KEY"] = payload.geminiApiKey.strip()
    if payload.geminiModel is not None and payload.geminiModel.strip():
        updates["GEMINI_MODEL"] = payload.geminiModel.strip()
    if payload.mongodbUri is not None and payload.mongodbUri.strip():
        updates["MONGODB_URI"] = payload.mongodbUri.strip()
    if not updates:
        raise HTTPException(status_code=400, detail="Provide at least one non-empty value.")
    persist_env_updates(updates)
    return {"saved": list(updates.keys()), "status": integration_status()}


@app.delete("/api/config/keys/{key_name}")
def clear_key(key_name: str):
    if not allow_runtime_key_edit():
        raise HTTPException(
            status_code=403,
            detail="Runtime key deletion is disabled in production. Update keys in your host's Environment Variables dashboard.",
        )
    allowed = {"TAVILY_API_KEY", "GEMINI_API_KEY", "MONGODB_URI"}
    upper = key_name.upper()
    if upper not in allowed:
        raise HTTPException(status_code=400, detail="Key cannot be deleted via API.")
    remove_env_key(upper)
    return {"removed": upper, "status": integration_status()}


@app.post("/api/config/test/tavily")
async def test_tavily():
    t0 = time.perf_counter()
    try:
        res = await tavily_search("Cosmicraft Labs PlayByte Lobby", max_results=2)
        return {
            "ok": True,
            "resultCount": len(res["results"]),
            "latencyMs": int((time.perf_counter() - t0) * 1000),
            "sampleTitle": res["results"][0]["title"] if res["results"] else "",
        }
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/config/test/gemini")
async def test_gemini():
    key = get_gemini_key()
    if not key:
        raise HTTPException(status_code=400, detail="GEMINI_API_KEY is not configured.")
    t0 = time.perf_counter()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{get_gemini_model()}:generateContent?key={key}"
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(url, json={"contents": [{"parts": [{"text": "Reply with OK only."}]}]})
    if resp.status_code >= 400:
        raise HTTPException(status_code=400, detail=f"Gemini API error (HTTP {resp.status_code}): {resp.text[:220]}")
    return {"ok": True, "model": get_gemini_model(), "latencyMs": int((time.perf_counter() - t0) * 1000)}


# ---------- Auth & Profile ----------
@app.post("/api/auth/signup")
def signup(payload: SignupPayload):
    email = payload.email.strip().lower()
    conn = get_conn()
    if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
        conn.close()
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    uid = str(uuid.uuid4())
    conn.execute(
        """
        INSERT INTO users (
            id, full_name, email, password_hash, role, college, education_level,
            technical_skills, languages, interests, hackathon_experience,
            preferred_domains, availability, preferred_team_size, career_interests, created_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """,
        (
            uid, payload.fullName.strip(), email, hash_password(payload.password), "participant",
            payload.college, payload.educationLevel, json.dumps(payload.technicalSkills),
            json.dumps(payload.languages), json.dumps(payload.interests), payload.hackathonExperience,
            json.dumps(payload.preferredDomains), payload.availability, payload.preferredTeamSize,
            json.dumps(payload.careerInterests), now_iso(),
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    conn.close()
    ensure_default_tasks_for_user(uid)
    ensure_default_applications(uid)
    user = row_to_user(row)
    return {"token": create_access_token(uid, email, "participant"), "user": user, "estimatedSkills": estimate_skills(user["technicalSkills"], user["languages"])}


@app.post("/api/auth/login")
def login(payload: LoginPayload):
    email = payload.email.strip().lower()
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    if not row or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    user = row_to_user(row)
    ensure_default_tasks_for_user(user["id"])
    ensure_default_applications(user["id"])
    return {"token": create_access_token(user["id"], user["email"], user["role"]), "user": user, "estimatedSkills": estimate_skills(user["technicalSkills"], user["languages"])}


@app.get("/api/auth/me")
def me(claims: dict[str, Any] = Depends(require_user)):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (claims["sub"],)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="User not found.")
    user = row_to_user(row)
    return {"user": user, "estimatedSkills": estimate_skills(user["technicalSkills"], user["languages"])}


@app.patch("/api/profile")
def update_profile(patch: ProfilePatch, claims: dict[str, Any] = Depends(require_user)):
    uid = claims["sub"]
    conn = get_conn()
    mapping = {
        "fullName": ("full_name", patch.fullName),
        "college": ("college", patch.college),
        "educationLevel": ("education_level", patch.educationLevel),
        "technicalSkills": ("technical_skills", json.dumps(patch.technicalSkills) if patch.technicalSkills is not None else None),
        "languages": ("languages", json.dumps(patch.languages) if patch.languages is not None else None),
        "availability": ("availability", patch.availability),
        "visibilityConsent": ("visibility_consent", int(patch.visibilityConsent) if patch.visibilityConsent is not None else None),
        "contactConsent": ("contact_consent", int(patch.contactConsent) if patch.contactConsent is not None else None),
        "timezone": ("timezone", patch.timezone),
        "notificationPrefs": ("notification_prefs", json.dumps(patch.notificationPrefs) if patch.notificationPrefs is not None else None),
    }
    sets, vals = [], []
    for _, (col, val) in mapping.items():
        if val is not None:
            sets.append(f"{col} = ?")
            vals.append(val)
    if sets:
        vals.append(uid)
        conn.execute(f"UPDATE users SET {', '.join(sets)} WHERE id = ?", vals)
        conn.commit()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    conn.close()
    user = row_to_user(row)
    return {"user": user, "estimatedSkills": estimate_skills(user["technicalSkills"], user["languages"])}


# ---------- Events, Matching, Eligibility & Tavily ----------
@app.get("/api/events")
def list_events(claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid, _, skills, domains, exp, avail, edu = _user_context(claims)
    conn = get_conn()
    rows = conn.execute("SELECT * FROM events").fetchall()
    saved_ids: set[str] = set()
    if claims:
        saved_ids = {r["event_id"] for r in conn.execute("SELECT event_id FROM saved_events WHERE user_id = ?", (uid,)).fetchall()}
    conn.close()

    out = []
    for r in rows:
        ev = row_to_event(r)
        mb = calculate_match(skills, domains, ev, experience=exp, availability=avail)
        score = round(mb["skills"] * 0.3 + mb["domain"] * 0.25 + mb["eligibility"] * 0.2 + mb["experience"] * 0.15 + mb["availability"] * 0.1)
        ev["saved"] = ev["id"] in saved_ids
        ev["matchBreakdown"] = mb
        ev["matchScore"] = score
        ev["matchReasons"] = match_reasons(skills, domains, ev)
        ev["eligibility"] = evaluate_eligibility(ev, education_level=edu, experience=exp, team_size=3)
        out.append(ev)
    out.sort(key=lambda x: (x["isVerified"], x["matchScore"]), reverse=True)
    return {"events": out, "personalizedFor": "account" if claims else "default-profile"}


@app.post("/api/events/{event_id}/eligibility")
def check_event_eligibility(event_id: str, payload: EligibilityPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    _, _, _, _, exp, _, edu = _user_context(claims)
    conn = get_conn()
    row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Event not found.")
    return evaluate_eligibility(row_to_event(row), education_level=edu, experience=exp, team_size=payload.teamSize)


@app.post("/api/events/{event_id}/save")
def toggle_save_event(event_id: str, claims: dict[str, Any] = Depends(require_user)):
    uid = claims["sub"]
    conn = get_conn()
    exists = conn.execute("SELECT 1 FROM saved_events WHERE user_id = ? AND event_id = ?", (uid, event_id)).fetchone()
    if exists:
        conn.execute("DELETE FROM saved_events WHERE user_id = ? AND event_id = ?", (uid, event_id))
        saved = False
    else:
        conn.execute("INSERT INTO saved_events (user_id, event_id, created_at) VALUES (?,?,?)", (uid, event_id, now_iso()))
        saved = True
    conn.commit()
    conn.close()
    return {"eventId": event_id, "saved": saved}


@app.post("/api/tavily/search")
async def live_tavily_search(payload: TavilyQueryPayload):
    try:
        return await tavily_search(query=payload.query, max_results=payload.maxResults, search_depth=payload.searchDepth)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------- Autonomous Orchestrator ----------
@app.post("/api/assistant/run")
async def assistant_run(payload: AssistantPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    _, user, _, _, _, _, _ = _user_context(claims)
    return await run_orchestrator(goal=payload.goal, mode=payload.mode, user=user)


@app.get("/api/assistant/logs")
def assistant_logs(claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    rows = conn.execute("SELECT * FROM agent_execution_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 15", (uid,)).fetchall()
    conn.close()
    return {
        "logs": [
            {
                "id": r["id"], "goal": r["goal"], "mode": r["mode"], "provider": r["provider"],
                "steps": json.loads(r["steps"] or "[]"), "citations": json.loads(r["citations"] or "[]"),
                "finalResponse": r["final_response"], "status": r["status"], "createdAt": r["created_at"],
            }
            for r in rows
        ]
    }


# ---------- Readiness & Dynamic Skill Gap ----------
@app.get("/api/readiness")
def get_readiness(event_id: str = Query(default="evt-ai-agent-hackathon"), claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid, _, skills, _, _, _, _ = _user_context(claims)
    ensure_default_tasks_for_user(uid)
    conn = get_conn()
    t_rows = conn.execute("SELECT * FROM readiness_tasks WHERE user_id = ? ORDER BY day ASC, created_at ASC", (uid,)).fetchall()
    ev_row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
    if not ev_row:
        ev_row = conn.execute("SELECT * FROM events ORDER BY is_verified DESC LIMIT 1").fetchone()
    conn.close()
    ev = row_to_event(ev_row) if ev_row else None
    skill_gaps = compute_skill_gaps(skills, ev) if ev else []
    return {
        "event": ev,
        "skillGaps": skill_gaps,
        "tasks": [
            {
                "id": r["id"], "eventId": r["event_id"], "day": r["day"], "title": r["title"],
                "category": r["category"], "estMinutes": r["est_minutes"],
                "priority": r["priority"], "completed": bool(r["completed"]),
            }
            for r in t_rows
        ],
    }


@app.post("/api/readiness/generate")
def generate_readiness(payload: GenerateReadinessPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid, _, skills, _, _, _, _ = _user_context(claims)
    conn = get_conn()
    ev_row = conn.execute("SELECT * FROM events WHERE id = ?", (payload.eventId,)).fetchone()
    if not ev_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Event not found.")
    ev = row_to_event(ev_row)
    gaps = compute_skill_gaps(skills, ev)
    added = 0
    ts = now_iso()
    for idx, g in enumerate([x for x in gaps if x["status"] != "covered"][:4], start=1):
        title = f"Practice {g['skill']} for {ev['title']}"
        if not conn.execute("SELECT 1 FROM readiness_tasks WHERE user_id = ? AND title = ?", (uid, title)).fetchone():
            conn.execute(
                "INSERT INTO readiness_tasks (id, user_id, event_id, day, title, category, est_minutes, priority, completed, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
                (str(uuid.uuid4()), uid, ev["id"], f"Day {idx}", title, g["skill"], 45, "high" if g["status"] == "gap" else "medium", 0, ts),
            )
            added += 1
    conn.commit()
    conn.close()
    return {"eventId": ev["id"], "tasksCreated": added, "skillGaps": gaps}


@app.patch("/api/readiness/tasks/{task_id}")
def toggle_readiness_task(task_id: str, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    row = conn.execute("SELECT completed FROM readiness_tasks WHERE id = ? AND user_id = ?", (task_id, uid)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Task not found.")
    new_val = 0 if row["completed"] else 1
    conn.execute("UPDATE readiness_tasks SET completed = ? WHERE id = ?", (new_val, task_id))
    conn.commit()
    conn.close()
    return {"id": task_id, "completed": bool(new_val)}


# ---------- Teams & Complementary Matching ----------
@app.get("/api/teams")
def list_teams():
    conn = get_conn()
    rows = conn.execute(
        "SELECT t.*, e.title AS event_title FROM teams t LEFT JOIN events e ON t.event_id = e.id ORDER BY t.created_at DESC"
    ).fetchall()
    conn.close()
    return {
        "teams": [
            {
                "id": r["id"], "name": r["name"], "eventId": r["event_id"],
                "eventTitle": r["event_title"] or r["event_id"], "leaderName": r["leader_name"],
                "memberCount": r["member_count"], "maxSize": r["max_size"],
                "desiredRoles": json.loads(r["desired_roles"] or "[]"),
                "coveredRoles": json.loads(r["covered_roles"] or "[]"),
                "status": r["status"], "description": r["description"],
            }
            for r in rows
        ]
    }


@app.get("/api/teams/recommendations")
def team_recommendations(claims: dict[str, Any] | None = Depends(get_optional_user)):
    _, _, user_skills, user_domains, _, _, _ = _user_context(claims)
    u_low = {s.lower() for s in user_skills}
    u_dom = {d.lower() for d in user_domains}
    conn = get_conn()
    rows = conn.execute("SELECT * FROM team_candidates WHERE visibility_consent = 1").fetchall()
    conn.close()
    out = []
    for r in rows:
        skills = json.loads(r["skills"] or "[]")
        domains = json.loads(r["domains"] or "[]")
        new_skills = [s for s in skills if s.lower() not in u_low]
        dom_overlap = sum(1 for d in domains if d.lower() in u_dom)
        comp_score = min(98, 45 + len(new_skills) * 10 + dom_overlap * 8)
        out.append({
            "id": r["id"],
            "displayName": r["display_name"],
            "college": r["college"],
            "educationLevel": r["education_level"],
            "primaryRoles": json.loads(r["primary_roles"] or "[]"),
            "skills": skills,
            "addedSkills": new_skills,
            "domains": domains,
            "availability": r["availability"],
            "experience": r["experience"],
            "contactConsent": bool(r["contact_consent"]),
            "complementScore": comp_score,
            "compatibilityNote": f"Adds {len(new_skills)} complementary skill(s): {', '.join(new_skills[:3]) or 'aligned stack'}.",
        })
    out.sort(key=lambda x: x["complementScore"], reverse=True)
    return {"candidates": out}


@app.post("/api/teams")
def create_team(payload: CreateTeamPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid, user, _, _, _, _, _ = _user_context(claims)
    leader_name = user["fullName"] if user else "You"
    tid = str(uuid.uuid4())
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO teams (id, name, event_id, leader_id, leader_name, member_count, max_size, desired_roles, covered_roles, status, description, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
        """,
        (tid, payload.name.strip(), payload.eventId, uid, leader_name, 1, payload.maxSize, json.dumps(payload.desiredRoles), json.dumps(["Builder"]), "recruiting", payload.description, now_iso()),
    )
    conn.commit()
    conn.close()
    return {"id": tid, "created": True}


@app.get("/api/teams/invitations")
def list_invitations(claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    rows = conn.execute("SELECT * FROM team_invitations WHERE from_user_id = ? ORDER BY created_at DESC", (uid,)).fetchall()
    conn.close()
    return {
        "invitations": [
            {"id": r["id"], "toName": r["to_name"], "roleOffered": r["role_offered"], "status": r["status"], "createdAt": r["created_at"]}
            for r in rows
        ]
    }


@app.post("/api/teams/invite")
def send_invite(payload: InvitePayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    iid = str(uuid.uuid4())
    conn = get_conn()
    conn.execute(
        "INSERT INTO team_invitations (id, team_id, from_user_id, to_name, role_offered, status, created_at) VALUES (?,?,?,?,?,?,?)",
        (iid, payload.teamId, uid, payload.toName, payload.roleOffered, "pending", now_iso()),
    )
    conn.commit()
    conn.close()
    return {"id": iid, "status": "pending"}


@app.patch("/api/teams/invitations/{invite_id}")
def update_invitation(invite_id: str, patch: InviteStatusPatch):
    if patch.status not in ("accepted", "rejected", "cancelled"):
        raise HTTPException(status_code=400, detail="Invalid status.")
    conn = get_conn()
    conn.execute("UPDATE team_invitations SET status = ? WHERE id = ?", (patch.status, invite_id))
    conn.commit()
    conn.close()
    return {"id": invite_id, "status": patch.status}


# ---------- Applications (Live DB CRUD) ----------
@app.get("/api/applications")
def list_applications(claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    ensure_default_applications(uid)
    conn = get_conn()
    rows = conn.execute(
        """
        SELECT a.*, e.title AS event_title, e.category, e.submission_deadline, e.is_demo
        FROM applications a LEFT JOIN events e ON a.event_id = e.id
        WHERE a.user_id = ? ORDER BY a.updated_at DESC
        """,
        (uid,),
    ).fetchall()
    conn.close()
    return {
        "applications": [
            {
                "id": r["id"], "eventId": r["event_id"], "eventTitle": r["event_title"] or r["event_id"],
                "category": r["category"] or "hackathon", "status": r["status"],
                "deadline": r["submission_deadline"] or "Check official page",
                "teamName": r["team_name"], "isDemo": bool(r["is_demo"]),
                "checklist": json.loads(r["checklist"] or "[]"),
            }
            for r in rows
        ]
    }


@app.post("/api/applications")
def create_application(payload: CreateApplicationPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    ev = conn.execute("SELECT title, submission_deadline FROM events WHERE id = ?", (payload.eventId,)).fetchone()
    if not ev:
        conn.close()
        raise HTTPException(status_code=404, detail="Event not found.")
    exists = conn.execute("SELECT id FROM applications WHERE user_id = ? AND event_id = ?", (uid, payload.eventId)).fetchone()
    if exists:
        conn.close()
        return {"id": exists["id"], "alreadyExists": True}
    aid = str(uuid.uuid4())
    checklist = [
        {"id": "k1", "label": f"Verify eligibility for {ev['title']}", "done": False},
        {"id": "k2", "label": "Confirm team roster & role coverage", "done": False},
        {"id": "k3", "label": "Verify all links are publicly accessible", "done": False},
    ]
    conn.execute(
        "INSERT INTO applications (id, user_id, event_id, status, team_name, checklist, updated_at) VALUES (?,?,?,?,?,?,?)",
        (aid, uid, payload.eventId, payload.status, payload.teamName, json.dumps(checklist), now_iso()),
    )
    conn.commit()
    conn.close()
    return {"id": aid, "created": True}


@app.patch("/api/applications/{app_id}/checklist")
def toggle_application_check(app_id: str, payload: ChecklistTogglePayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    row = conn.execute("SELECT checklist FROM applications WHERE id = ? AND user_id = ?", (app_id, uid)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Application not found.")
    items = json.loads(row["checklist"] or "[]")
    for item in items:
        if item["id"] == payload.itemId:
            item["done"] = not item["done"]
    done_count = sum(1 for i in items if i["done"])
    new_status = "submitted" if items and done_count == len(items) else "in_progress" if done_count > 0 else "saved"
    conn.execute("UPDATE applications SET checklist = ?, status = ?, updated_at = ? WHERE id = ?", (json.dumps(items), new_status, now_iso(), app_id))
    conn.commit()
    conn.close()
    return {"id": app_id, "status": new_status, "checklist": items}


# ---------- Notifications & Announcements ----------
@app.get("/api/notifications")
def list_notifications(claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    rows = conn.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40", (uid,)).fetchall()
    conn.close()
    return {
        "notifications": [
            {"id": r["id"], "type": r["type"], "title": r["title"], "body": r["body"], "isRead": bool(r["is_read"]), "channel": r["channel"], "createdAt": r["created_at"]}
            for r in rows
        ]
    }


@app.patch("/api/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", (notif_id, uid))
    conn.commit()
    conn.close()
    return {"id": notif_id, "isRead": True}


@app.post("/api/notifications/read-all")
def mark_all_notifications_read(claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    conn = get_conn()
    conn.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (uid,))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.post("/api/notifications/reminders")
def create_manual_reminder(payload: ReminderPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    uid = claims["sub"] if claims else "guest"
    nid = str(uuid.uuid4())
    conn = get_conn()
    conn.execute(
        "INSERT INTO notifications (id, user_id, type, title, body, is_read, channel, dedupe_key, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
        (nid, uid, "deadline", payload.title.strip(), payload.body.strip(), 0, "in_app", f"manual-{nid}", now_iso()),
    )
    conn.commit()
    conn.close()
    return {"id": nid, "created": True}


@app.post("/api/organiser/announcements")
def create_announcement(payload: AnnouncementPayload, claims: dict[str, Any] | None = Depends(get_optional_user)):
    if not payload.confirmed:
        raise HTTPException(status_code=400, detail="Human approval confirmation is required.")
    uid = claims["sub"] if claims else "guest"
    aid = str(uuid.uuid4())
    conn = get_conn()
    conn.execute(
        "INSERT INTO announcements (id, title, body, status, approved_by, recipient_count, created_at) VALUES (?,?,?,?,?,?,?)",
        (aid, payload.title, payload.body, "sent", uid, 1, now_iso()),
    )
    conn.execute(
        "INSERT INTO notifications (id, user_id, type, title, body, is_read, channel, dedupe_key, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
        (str(uuid.uuid4()), uid, "announcement", payload.title, payload.body, 0, "in_app", f"ann-{aid}", now_iso()),
    )
    conn.commit()
    conn.close()
    return {"id": aid, "status": "sent"}


# ---------- Evidence-Grounded PDF Analyzer ----------
@app.post("/api/documents/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    eventId: str = Form(default="evt-ai-agent-hackathon"),
    claims: dict[str, Any] | None = Depends(get_optional_user),
):
    if not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    raw = await file.read()
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF file exceeds 10 MB limit.")
    try:
        pages = extract_pdf_pages(raw)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse PDF: {exc}")
    if not pages:
        raise HTTPException(status_code=400, detail="No selectable text found in PDF (scanned image PDFs need OCR).")
    summary = build_extracted_summary(pages)
    doc_id = str(uuid.uuid4())
    conn = get_conn()
    conn.execute(
        "INSERT INTO uploaded_documents (id, event_id, uploaded_by, filename, page_count, pages_json, summary_json, created_at) VALUES (?,?,?,?,?,?,?,?)",
        (doc_id, eventId, claims["sub"] if claims else "guest", file.filename, len(pages), json.dumps(pages), json.dumps(summary), now_iso()),
    )
    conn.commit()
    conn.close()
    return {"id": doc_id, "filename": file.filename, "pageCount": len(pages), "summary": summary}


@app.get("/api/documents")
def list_documents():
    conn = get_conn()
    rows = conn.execute("SELECT id, event_id, filename, page_count, summary_json, created_at FROM uploaded_documents ORDER BY created_at DESC").fetchall()
    conn.close()
    return {
        "documents": [
            {
                "id": r["id"], "eventId": r["event_id"], "filename": r["filename"],
                "pageCount": r["page_count"], "summary": json.loads(r["summary_json"] or "{}"),
                "createdAt": r["created_at"],
            }
            for r in rows
        ]
    }


@app.post("/api/documents/{doc_id}/ask")
async def ask_document(doc_id: str, payload: PdfAskPayload):
    conn = get_conn()
    row = conn.execute("SELECT filename, pages_json FROM uploaded_documents WHERE id = ?", (doc_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found.")
    pages = json.loads(row["pages_json"] or "[]")
    return await answer_pdf_question(row["filename"], pages, payload.question)


# ---------- Enriched Live Analytics ----------
@app.get("/api/analytics")
def analytics():
    conn = get_conn()
    users_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    events_count = conn.execute("SELECT COUNT(*) FROM events").fetchone()[0]
    teams_count = conn.execute("SELECT COUNT(*) FROM teams").fetchone()[0]
    slots_row = conn.execute("SELECT COALESCE(SUM(member_count),0), COALESCE(SUM(max_size),0) FROM teams").fetchone()
    runs_rows = conn.execute("SELECT steps FROM agent_execution_logs").fetchall()
    docs_count = conn.execute("SELECT COUNT(*) FROM uploaded_documents").fetchone()[0]
    tasks_total = conn.execute("SELECT COUNT(*) FROM readiness_tasks").fetchone()[0]
    tasks_done = conn.execute("SELECT COUNT(*) FROM readiness_tasks WHERE completed = 1").fetchone()[0]
    cats = conn.execute("SELECT category, COUNT(*) AS cnt FROM events GROUP BY category").fetchall()
    ann_rows = conn.execute("SELECT id, title, status, recipient_count, created_at FROM announcements ORDER BY created_at DESC LIMIT 8").fetchall()
    conn.close()

    tool_counts: dict[str, int] = {}
    for rr in runs_rows:
        for st in json.loads(rr["steps"] or "[]"):
            tn = st.get("tool", "unknown")
            tool_counts[tn] = tool_counts.get(tn, 0) + 1

    filled, max_slots = int(slots_row[0]), int(slots_row[1])
    return {
        "totalUsers": users_count,
        "totalEvents": events_count,
        "activeTeams": teams_count,
        "agentRuns": len(runs_rows),
        "uploadedDocs": docs_count,
        "teamFillPct": round((filled / max_slots) * 100) if max_slots else 0,
        "readinessCompletionPct": round((tasks_done / tasks_total) * 100) if tasks_total else 0,
        "eventsByCategory": [{"category": r["category"].replace("_", " "), "count": r["cnt"]} for r in cats],
        "toolUsage": [{"tool": k, "calls": v} for k, v in sorted(tool_counts.items(), key=lambda x: x[1], reverse=True)[:6]],
        "announcements": [
            {"id": a["id"], "title": a["title"], "status": a["status"], "recipients": a["recipient_count"], "createdAt": a["created_at"]}
            for a in ann_rows
        ],
    }


@app.get("/api/hackathon/rubric")
def hackathon_rubric():
    conn = get_conn()
    runs_count = conn.execute("SELECT COUNT(*) FROM agent_execution_logs WHERE status = 'completed'").fetchone()[0]
    multi_step_runs = conn.execute("SELECT COUNT(*) FROM agent_execution_logs WHERE steps != '[]' AND status = 'completed'").fetchone()[0]
    conn.close()
    tavily_ok = bool(get_tavily_key())
    gemini_ok = bool(get_gemini_key())
    return {
        "event": "AI Agent Hackathon 2026",
        "organizer": "Cosmicraft Labs",
        "dates": "26–27 December 2026",
        "window": "30-hour submission deadline",
        "team": "Ghostecho (3/4 registered)",
        "theme": "How can AI agents solve problems that existing solutions have overlooked?",
        "criteria": [
            {"label": "Intelligent, context-aware decisions", "feature": "Profile-weighted match, eligibility checks & real skill-gap diff", "ready": True},
            {"label": "Automate complex tasks and workflows", "feature": "Multi-tool orchestrator + PDF rulebook analyzer + checklists", "ready": gemini_ok},
            {"label": "Interact with tools, APIs & external systems", "feature": "Live Tavily Search API + Gemini API + SQLite/MongoDB persistence", "ready": tavily_ok and gemini_ok},
            {"label": "Execute multi-step tasks autonomously", "feature": f"Persisted execution timeline ({multi_step_runs} multi-step run(s) logged)", "ready": multi_step_runs > 0},
            {"label": "Solve meaningful real-world problems", "feature": "Unified PlayByte + Lobby discovery, prep, PDF rules & teams", "ready": True},
        ],
        "completedRuns": runs_count,
        "tavilyConnected": tavily_ok,
        "geminiConnected": gemini_ok,
    }
