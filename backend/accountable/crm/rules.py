"""Deal rules shared by every service: stages, probabilities, late, expected revenue, money (R2.1, R2.4, R2.5)."""

from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from typing import Literal

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
STAGES: list[Stage] = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
OPEN_STAGES: list[Stage] = ["new", "qualified", "proposal", "negotiation"]
CLOSED_STAGES: list[Stage] = ["won", "lost"]
STAGE_LABELS: dict[str, str] = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}
DEFAULT_PROBABILITY: dict[str, int] = {
    "new": 20,
    "qualified": 40,
    "proposal": 60,
    "negotiation": 80,
    "won": 100,
    "lost": 0,
}

ContactStatus = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    """Open stage and a close date before today. No close date is never late (concern 11)."""
    return stage in OPEN_STAGES and close_date is not None and close_date < today


def expected_revenue_cents(value_cents: int, probability: int) -> int:
    """value x probability / 100, rounded half up to whole cents."""
    return (value_cents * probability + 50) // 100


def dollars_to_cents(value: float | int | Decimal | str) -> int:
    """Uses the number's shortest text form, so 0.1 + 0.2 still becomes 30 cents."""
    amount = value if isinstance(value, Decimal) else Decimal(repr(value) if isinstance(value, float) else str(value))
    return int((amount * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def cents_to_dollars(cents: int) -> float:
    return cents / 100


def stage_move_text(from_stage: str, to_stage: str) -> str:
    return f"Moved from {STAGE_LABELS[from_stage]} to {STAGE_LABELS[to_stage]}"
