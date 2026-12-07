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
