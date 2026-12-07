"""Dashboard figures against a small known data set. Today is fixed at 2026-06-15."""

from datetime import datetime

import pytest

from accountable import clock


@pytest.fixture
def data(make):
    orgs = {
        key: make.org(name, industry=industry)["id"] if industry is not ... else make.org(name)["id"]
        for key, name, industry in [
            ("h1", "Harbor Health", "Healthcare"),
            ("h2", "Summit Dental", " healthcare "),
            ("r", "Maple Retail", "Retail"),
            ("f", "Crestline Finance", "Finance"),
            ("m", "Ironbridge", "Manufacturing"),
            ("e", "Lakeview College", "Education"),
            ("n", "No Industry Ltd", ...),
        ]
    }
    won = [
        ("h1", 10000, "2026-06-10"),
        ("h2", 5000, "2026-06-01"),
        ("r", 8000, "2026-05-20"),
        ("f", 6000, "2026-01-15"),
        ("m", 4000, "2025-07-01"),
        ("e", 2000, "2025-12-01"),
        ("n", 1000, "2026-03-03"),
        (None, 500, "2026-04-04"),
        ("f", 9999, "2025-06-30"),  # outside the 12 months
    ]
    for org, value, close in won:
        make.deal("Won", "won", value, organization_id=orgs[org] if org else None, close_date=close)
    make.deal("Lost A", "lost", 3000, close_date="2026-06-05")
    make.deal("Lost B", "lost", 1000, close_date="2026-02-02")
    make.deal("Open new", "new", 1000, close_date="2026-06-14")  # late
    make.deal("Open qualified", "qualified", 2000)
    make.deal("Open proposal", "proposal", 3000, probability=50)
    make.deal("Open negotiation", "negotiation", 4000, close_date="2026-07-01")
    return orgs


def dash(client):
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    return res.json()


def test_tiles(client, data):
    tiles = dash(client)["tiles"]
    assert tiles["open_value"] == 10000
    assert tiles["open_count"] == 4
    assert tiles["expected_revenue"] == 200 + 800 + 1500 + 3200
    assert tiles["late_count"] == 1
    assert tiles["won_this_month"] == 15000
    assert tiles["won_last_month"] == 8000
    assert tiles["won_change_pct"] == pytest.approx(87.5)


def test_twelve_months_ending_this_month(client, data):
    months = dash(client)["months"]
    assert len(months) == 12
    assert months[0]["month"] == "2025-07" and months[-1]["month"] == "2026-06"
    assert [m["label"] for m in months[:2]] == ["Jul", "Aug"]
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-06"]["revenue_won"] == 15000
    assert by_month["2025-07"]["revenue_won"] == 4000
    assert by_month["2025-08"] == {
        "month": "2025-08",
        "label": "Aug",
        "revenue_won": 0,
        "won_count": 0,
        "lost_count": 0,
    }
    assert (by_month["2026-06"]["won_count"], by_month["2026-06"]["lost_count"]) == (2, 1)
    assert by_month["2026-02"]["lost_count"] == 1
    assert sum(m["revenue_won"] for m in months) == 36500


def test_won_change_is_none_without_last_month(client, make):
    make.deal("W", "won", 100, close_date="2026-06-02")
    assert dash(client)["tiles"]["won_change_pct"] is None


def test_pipeline_by_stage_shares(client, data):
    stages = dash(client)["stages"]
    assert [s["stage"] for s in stages] == ["new", "qualified", "proposal", "negotiation"]
    assert [s["share_pct"] for s in stages] == pytest.approx([10, 20, 30, 40])
    assert sum(s["share_pct"] for s in stages) == pytest.approx(100)
    assert stages[2] == {
        "stage": "proposal",
        "count": 1,
        "value": 3000,
        "expected": 1500,
        "share_pct": pytest.approx(30),
    }


def test_funnel_counts_this_stage_or_further_and_leaves_out_lost(client, data):
    funnel = dash(client)["funnel"]
    assert [f["stage"] for f in funnel] == ["new", "qualified", "proposal", "negotiation", "won"]
    won_total = 36500 + 9999
    assert [f["value"] for f in funnel] == [
        won_total + 10000,
        won_total + 9000,
        won_total + 7000,
        won_total + 4000,
        won_total,
    ]
    assert funnel[0]["carried_pct"] is None
    assert funnel[1]["carried_pct"] == pytest.approx((won_total + 9000) / (won_total + 10000) * 100)


def test_industry_pie(client, data):
    pie = dash(client)["industries"]
    assert pie["total"] == 36500
    assert [(s["name"], s["value"]) for s in pie["slices"]] == [
        ("Healthcare", 15000),  # "Healthcare" and " healthcare " grouped
        ("Retail", 8000),
        ("Finance", 6000),
        ("Manufacturing", 4000),
        ("Other", 2000 + 1000 + 500),  # Education, no industry, no organization
    ]
    assert sum(s["value"] for s in pie["slices"]) == sum(m["revenue_won"] for m in dash(client)["months"])
    assert sum(s["share_pct"] for s in pie["slices"]) == pytest.approx(100)


def test_follow_ups(client, make):
    c = make.contact()["id"]
    for desc, due, done in [
        ("far future", "2026-12-01", False),
        ("8 days", "2026-06-23", False),
        ("7 days", "2026-06-22", False),
        ("today", "2026-06-15", False),
        ("1 day late", "2026-06-14", False),
        ("5 days late", "2026-06-10", False),
        ("done", "2026-06-01", True),
    ]:
        make.activity(desc, contact_id=c, follow_up_date=due, done=done)
    make.activity("no follow-up", contact_id=c)
    data = dash(client)
    fus = data["follow_ups"]
    assert [f["description"] for f in fus] == ["5 days late", "1 day late", "today", "7 days", "8 days", "far future"]
    assert [f["overdue"] for f in fus] == [True, True, False, False, False, False]
    assert [f["due_soon"] for f in fus] == [False, False, True, True, False, False]
    assert fus[0]["days_overdue"] == 5
    assert data["tiles"]["overdue_count"] == 2
    assert data["tiles"]["oldest_overdue_days"] == 5


def test_recent_activity_mixes_and_caps_at_ten(client, make):
    c = make.contact()["id"]
    for day in range(1, 10):
        make.activity(f"Note {day}", "note", contact_id=c, occurred_at=f"2026-06-{day:02d}T09:00:00")
    d = make.deal("Moved deal", "new")
    clock.fix(datetime(2026, 6, 14, 12, 0))
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "qualified", "index": 0})
    recent = dash(client)["recent"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from New to Qualified"
    assert recent[0]["deal_id"] == d["id"]
    assert recent[1]["description"] == "Note 9"
    assert recent[-1]["description"] == "Note 1"
    make.activity("Note 10", "note", contact_id=c, occurred_at="2026-06-10T09:00:00")
    assert "Note 1" not in [r["description"] for r in dash(client)["recent"]]


def test_empty_database(client):
    data = dash(client)
    assert data["tiles"]["open_value"] == 0
    assert data["industries"] == {"total": 0, "slices": []}
    assert all(s["share_pct"] == 0 for s in data["stages"])
