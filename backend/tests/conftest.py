"""Each test gets a fresh temporary SQLite file, a fixed "today" and an app from create_app()."""

from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from accountable import clock, db, settings
from accountable.main import create_app

LOCAL = "http://127.0.0.1"  # the API answers only to local host names
FIXED_NOW = datetime(2026, 6, 15, 10, 0, 0)


@pytest.fixture(autouse=True)
def fixed_clock():
    clock.fix(FIXED_NOW)
    yield FIXED_NOW
    clock.fix(None)


@pytest.fixture
def engine(tmp_path):
    eng = db.make_engine(settings.database_url(tmp_path / "test.db"))
    db.metadata.create_all(eng)
    yield eng
    eng.dispose()


@pytest.fixture
def client(engine):
    app = create_app(engine=engine, seed_if_empty=False)
    with TestClient(app, base_url=LOCAL) as c:
        yield c


class Builders:
    """Small helpers that create records through the API and return the JSON answer."""

    def __init__(self, client: TestClient):
        self.c = client

    def _post(self, path: str, body: dict) -> dict:
        res = self.c.post(path, json=body)
        assert res.status_code == 201, res.text
        return res.json()

    def org(self, name: str = "Acme Corp", **kw) -> dict:
        return self._post("/api/organizations", {"name": name, **kw})

    def contact(self, name: str = "Dana Lee", status: str = "lead", **kw) -> dict:
        return self._post("/api/contacts", {"name": name, "status": status, **kw})

    def deal(self, name: str = "Big deal", stage: str = "new", value: float = 1000, **kw) -> dict:
        return self._post("/api/deals", {"name": name, "stage": stage, "value": value, **kw})

    def activity(self, description: str = "Called them", type: str = "call", **kw) -> dict:
        body = {"type": type, "description": description, "occurred_at": "2026-06-15T09:00:00", **kw}
        return self._post("/api/activities", body)


@pytest.fixture
def make(client) -> Builders:
    return Builders(client)
