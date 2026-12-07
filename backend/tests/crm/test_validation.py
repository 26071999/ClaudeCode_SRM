"""Each bad field returns a 422 that names that field (R2.10)."""

import pytest


@pytest.mark.parametrize(
    ("path", "body", "field"),
    [
        ("/api/organizations", {"name": ""}, "name"),
        ("/api/organizations", {"name": "x", "website": "w" * 301}, "website"),
        ("/api/organizations", {"name": "x", "colour": "red"}, "colour"),
        ("/api/contacts", {"status": "lead"}, "name"),
        ("/api/contacts", {"name": "x"}, "status"),
        ("/api/contacts", {"name": "x", "status": "lead", "email": "not-an-email"}, "email"),
        ("/api/contacts", {"name": "x", "status": "boss"}, "status"),
        ("/api/deals", {"stage": "new", "value": 1}, "name"),
        ("/api/deals", {"name": "x", "value": 1}, "stage"),
        ("/api/deals", {"name": "x", "stage": "new"}, "value"),
        ("/api/deals", {"name": "x", "stage": "new", "value": "lots"}, "value"),
        ("/api/deals", {"name": "x", "stage": "new", "value": 10.555}, "value"),
        ("/api/deals", {"name": "x", "stage": "new", "value": 1, "probability": 150}, "probability"),
        ("/api/deals", {"name": "x", "stage": "new", "value": 1, "probability": 50.5}, "probability"),
        ("/api/deals", {"name": "x", "stage": "new", "value": 1, "close_date": "soon"}, "close_date"),
        ("/api/activities", {"type": "call", "description": "x", "occurred_at": "2026-06-15T09:00:00"}, "contact_id"),
        ("/api/activities", {"type": "call", "contact_id": 1, "occurred_at": "2026-06-15T09:00:00"}, "description"),
        ("/api/activities", {"type": "call", "contact_id": 1, "description": "x"}, "occurred_at"),
        (
            "/api/activities",
            {
                "type": "call",
                "contact_id": 1,
                "description": "x",
                "occurred_at": "2026-06-15T09:00:00",
                "follow_up_date": "x",
            },
            "follow_up_date",
        ),
    ],
)
def test_bad_field_is_named(client, path, body, field):
    res = client.post(path, json=body)
    assert res.status_code == 422, res.text
    assert field in [e["loc"][-1] for e in res.json()["detail"]]
    assert all(e["msg"] for e in res.json()["detail"])


def test_blank_optional_text_becomes_null(make):
    c = make.contact(email="  ", phone="")
    assert c["email"] is None and c["phone"] is None


@pytest.mark.parametrize("value", [0, 1, 10.5, 10.55, 0.1, 1_000_000_000])
def test_whole_cents_are_accepted(client, value):
    res = client.post("/api/deals", json={"name": "x", "stage": "new", "value": value})
    assert res.status_code == 201, res.text
    assert res.json()["value"] == value
