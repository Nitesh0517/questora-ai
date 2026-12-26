import os
from pathlib import Path
from dotenv import dotenv_values, load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BASE_DIR / ".env"
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "eventpilot.db"

load_dotenv(ENV_PATH, override=False)


def get_env(key: str, default: str = "") -> str:
    return (os.environ.get(key) or default).strip()


def get_tavily_key() -> str:
    return get_env("TAVILY_API_KEY")


def get_gemini_key() -> str:
    return get_env("GEMINI_API_KEY") or get_env("GOOGLE_API_KEY")


def get_gemini_model() -> str:
    return get_env("GEMINI_MODEL", "gemini-2.5-flash")


def get_mongodb_uri() -> str:
    return get_env("MONGODB_URI")


def get_jwt_secret() -> str:
    return get_env("JWT_SECRET", "dev-local-eventpilot-secret-change-in-prod-2026")


def get_cors_origins() -> list[str]:
    raw = get_env("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    return [o.strip() for o in raw.split(",") if o.strip()]


def allow_runtime_key_edit() -> bool:
    return get_env("ALLOW_RUNTIME_KEY_EDIT", "true").lower() in ("1", "true", "yes")


def mask_key(value: str) -> str:
    if not value:
        return ""
    if len(value) <= 8:
        return "••••"
    return f"{value[:4]}••••{value[-4:]}"


def persist_env_updates(updates: dict[str, str]) -> None:
    """Safely update backend/.env and process environment without exposing secrets."""
    existing = dotenv_values(ENV_PATH) if ENV_PATH.exists() else {}
    merged: dict[str, str] = {k: (v or "") for k, v in existing.items()}

    for k, v in updates.items():
        clean = v.strip()
        if clean:
            merged[k] = clean
            os.environ[k] = clean

    lines = [
        "# PlayByte EventPilot — Local Environment (DO NOT COMMIT)",
        *[f"{k}={v}" for k, v in merged.items() if k],
        "",
    ]
    ENV_PATH.write_text("\n".join(lines), encoding="utf-8")


def remove_env_key(key: str) -> None:
    """Remove a key from backend/.env and process environment."""
    existing = dotenv_values(ENV_PATH) if ENV_PATH.exists() else {}
    merged: dict[str, str] = {k: (v or "") for k, v in existing.items() if k != key}
    os.environ.pop(key, None)
    lines = [
        "# PlayByte EventPilot — Local Environment (DO NOT COMMIT)",
        *[f"{k}={v}" for k, v in merged.items() if k],
        "",
    ]
    ENV_PATH.write_text("\n".join(lines), encoding="utf-8")
