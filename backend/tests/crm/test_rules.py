import json
from datetime import date
from pathlib import Path

import pytest

from accountable import clock
from accountable.crm import rules

CASES = json.loads((Path(__file__).resolve().parents[3] / "shared" / "rule-cases.json").read_text())


def test_default_probabilities():
    assert rules.DEFAULT_PROBABILITY == {
        "new": 20,
        "qualified": 40,
        "proposal": 60,
        "negotiation": 80,
        "won": 100,
        "lost": 0,
    }


@pytest.mark.parametrize("case", CASES["late"])
def test_is_late_shared_cases(case):
    today = date.fromisoformat(CASES["today"])
    close = date.fromisoformat(case["close_date"]) if case["close_date"] else None
    assert rules.is_late(case["stage"], close, today) is case["late"]


@pytest.mark.parametrize("case", CASES["expected"])
def test_expected_revenue_shared_cases(case):
    assert rules.expected_revenue_cents(case["value_cents"], case["probability"]) == case["expected_cents"]


def test_late_open_vs_closed_and_today():
    today = clock.today()
    assert rules.is_late("proposal", date(2026, 6, 14), today)
    assert not rules.is_late("proposal", today, today)
    assert not rules.is_late("proposal", date(2026, 6, 16), today)
    assert not rules.is_late("won", date(2026, 1, 1), today)
    assert not rules.is_late("lost", date(2026, 1, 1), today)
    assert not rules.is_late("new", None, today)


@pytest.mark.parametrize(
    ("dollars", "cents"),
    [
        (0, 0),
        (48200, 4820000),
        (0.1 + 0.2, 30),
        (19.99, 1999),
        (1.005, 101),
        (2.675, 268),
        ("12.345", 1235),
        (0.004, 0),
    ],
)
def test_dollars_to_cents_rounds_half_up(dollars, cents):
    assert rules.dollars_to_cents(dollars) == cents


def test_cents_to_dollars():
    assert rules.cents_to_dollars(4820050) == 48200.5


def test_clock_is_fixed_in_tests(fixed_clock):
    assert clock.today() == fixed_clock.date()


def test_stage_move_text():
    assert rules.stage_move_text("proposal", "negotiation") == "Moved from Proposal to Negotiation"
