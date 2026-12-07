"""Reads environment settings once. The database URL lives only here."""

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BACKEND_DIR / "data" / "accountable.db"


def db_path() -> Path:
    raw = os.environ.get("ACCOUNTABLE_DB_PATH")
    return Path(raw).resolve() if raw else DEFAULT_DB_PATH


def database_url(path: Path | None = None) -> str:
    target = path or db_path()
    return f"sqlite:///{target.as_posix()}"


def allowed_hosts() -> list[str]:
    """Host names the API answers to. Local only, so a site using DNS rebinding can't reach it."""
    raw = os.environ.get("ACCOUNTABLE_ALLOWED_HOSTS", "127.0.0.1,localhost")
    return [h.strip() for h in raw.split(",") if h.strip()]
