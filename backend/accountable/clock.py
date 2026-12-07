"""The one source of "today" and "now" (local time). Tests replace these with fixed values."""

from datetime import date, datetime

_fixed_now: datetime | None = None


def now() -> datetime:
    return _fixed_now if _fixed_now is not None else datetime.now().replace(microsecond=0)


def today() -> date:
    return now().date()


def fix(at: datetime | None) -> None:
    """Freeze the clock at `at`, or unfreeze it with None."""
    global _fixed_now
    _fixed_now = at
