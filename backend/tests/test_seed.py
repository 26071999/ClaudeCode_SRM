"""The sample data meets R7, reset and startup seeding work, and data survives a restart (R1.3 to R1.5)."""

from datetime import date, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select

from accountable import clock, db, seed, settings
from accountable.crm import rules
from accountable.crm.tables import activities, contacts, deals, organizations, stage_events
from accountable.main import create_app
from tests.conftest import LOCAL


def _count(engine, table) -> int:
    with engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def _rows(engine, table):
    with engine.connect() as conn:
        return list(conn.execute(select(table)).mappings())


def test_seed_meets_r7(engine):
    seed.reset(engine)
    today = clock.today()
    assert _count(engine, organizations) == 12
    assert 36 <= _count(engine, contacts) <= 44
    assert 40 <= _count(engine, deals) <= 50
    assert 70 <= _count(engine, activities) <= 90

    orgs = _rows(engine, organizations)
    assert len({o["industry"] for o in orgs}) >= 6

    people = _rows(engine, contacts)
    assert {c["status"] for c in people} == {"lead", "qualified", "customer"}
    no_org = [c for c in people if c["organization_id"] is None]
    assert 1 <= len(no_org) <= 6

    all_deals = _rows(engine, deals)
    assert {d["stage"] for d in all_deals} == set(rules.STAGES)
    late = [d for d in all_deals if rules.is_late(d["stage"], d["close_date"], today)]
    assert 3 <= len(late) <= 5
    open_deals = [d for d in all_deals if d["stage"] in rules.OPEN_STAGES]
    assert all(d["close_date"] <= today + timedelta(days=92) for d in open_deals)
    closed = [d for d in all_deals if d["stage"] in rules.CLOSED_STAGES]
    first_month = (today.replace(day=1) - timedelta(days=330)).replace(day=1)
    assert all(first_month <= d["close_date"] <= today for d in closed)
    won_months = {d["close_date"].replace(day=1) for d in closed if d["stage"] == "won"}
    assert len(won_months) >= 8

    acts = _rows(engine, activities)
    assert {a["type"] for a in acts} == {"note", "call", "email"}
    assert any(a["contact_id"] and a["deal_id"] for a in acts)
    open_fu = [a for a in acts if a["follow_up_date"] and not a["done"]]
    overdue = [a for a in open_fu if a["follow_up_date"] < today]
    soon = [a for a in open_fu if 0 <= (a["follow_up_date"] - today).days <= 7]
    assert 4 <= len(overdue) <= 6
    assert 5 <= len(soon) <= 7
    assert any(a["done"] for a in acts if a["follow_up_date"])
    assert all(a["occurred_at"] <= clock.now() for a in acts)

    events = _rows(engine, stage_events)
    moved_ids = {e["deal_id"] for e in events}
    assert all(d["id"] in moved_ids for d in closed)  # every won or lost deal has its move
    assert any(d["id"] in moved_ids for d in open_deals)
    for stage in rules.STAGES:
        positions = sorted(d["position"] for d in all_deals if d["stage"] == stage)
        assert positions == list(range(len(positions)))


def test_dates_follow_today(engine):
    clock.fix(datetime(2027, 3, 10, 9, 0))
    seed.reset(engine)
    first = {d["name"]: d["close_date"] for d in _rows(engine, deals) if d["stage"] in rules.OPEN_STAGES}
    clock.fix(datetime(2027, 3, 20, 9, 0))
    seed.reset(engine)
    second = {d["name"]: d["close_date"] for d in _rows(engine, deals) if d["stage"] in rules.OPEN_STAGES}
    assert all(second[name] - first[name] == timedelta(days=10) for name in first)


def test_reset_wipes_and_reloads(engine):
    seed.reset(engine)
    before = _count(engine, deals)
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Extra", created_at=clock.now(), updated_at=clock.now()))
    assert _count(engine, organizations) == 13
    seed.reset(engine)
    assert _count(engine, organizations) == 12
    assert _count(engine, deals) == before


def test_startup_seeds_only_an_empty_database(tmp_path):
    engine = db.make_engine(settings.database_url(tmp_path / "fresh.db"))
    with TestClient(create_app(engine=engine), base_url=LOCAL) as client:
        assert len(client.get("/api/organizations").json()) == 12
        org_id = client.get("/api/organizations").json()[0]["id"]
        assert client.delete(f"/api/organizations/{org_id}").status_code == 204
    with TestClient(create_app(engine=engine), base_url=LOCAL) as client:
        assert len(client.get("/api/organizations").json()) == 11  # not seeded again
    engine.dispose()


def test_changes_survive_a_new_engine_on_the_same_file(tmp_path):
    path = tmp_path / "keep.db"
    first = db.make_engine(settings.database_url(path))
    with TestClient(create_app(engine=first), base_url=LOCAL) as client:
        client.post("/api/organizations", json={"name": "Kept Ltd"})
    first.dispose()
    second = db.make_engine(settings.database_url(path))
    with TestClient(create_app(engine=second), base_url=LOCAL) as client:
        assert "Kept Ltd" in [o["name"] for o in client.get("/api/organizations").json()]
    second.dispose()


def test_seed_command_uses_the_env_path(tmp_path, monkeypatch):
    path = tmp_path / "cmd.db"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    seed.main(["--reset"])
    engine = db.make_engine(settings.database_url(path))
    assert _count(engine, organizations) == 12
    engine.dispose()
    assert settings.db_path() == path.resolve()


def test_today_is_the_local_date():
    assert isinstance(clock.today(), date)
