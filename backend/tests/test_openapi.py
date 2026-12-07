from pathlib import Path

from accountable.export_openapi import schema_json

COMMITTED = Path(__file__).resolve().parents[2] / "frontend" / "openapi.json"


def test_committed_schema_is_current():
    assert COMMITTED.read_text(encoding="utf-8") == schema_json(), (
        "frontend/openapi.json is out of date: run `npm run gen:types`"
    )


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_local_host_names_are_answered(client):
    for host in ("127.0.0.1:8000", "localhost:5173"):
        assert client.get("/api/health", headers={"host": host}).status_code == 200


def test_other_host_names_are_refused(client):
    """A site using DNS rebinding sends its own host name, so it gets nothing (review finding 3)."""
    res = client.get("/api/organizations", headers={"host": "evil.example:8000"})
    assert res.status_code == 400
    assert client.post("/api/organizations", json={"name": "X"}, headers={"host": "evil.example"}).status_code == 400
