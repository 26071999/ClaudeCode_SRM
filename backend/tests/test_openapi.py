from pathlib import Path

from accountable.export_openapi import schema_json

COMMITTED = Path(__file__).resolve().parents[2] / "frontend" / "openapi.json"


def test_committed_schema_is_current():
    assert COMMITTED.read_text(encoding="utf-8") == schema_json(), (
        "frontend/openapi.json is out of date: run `npm run gen:types`"
    )


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
