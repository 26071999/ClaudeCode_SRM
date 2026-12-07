def test_needs_a_contact_or_deal(client, make):
    res = client.post(
        "/api/activities", json={"type": "note", "description": "x", "occurred_at": "2026-06-15T09:00:00"}
    )
    assert res.status_code == 422
    assert res.json()["detail"][0]["loc"] == ["body", "contact_id"]
    c = make.contact()
    d = make.deal()
    assert make.activity(contact_id=c["id"])["contact_name"] == "Dana Lee"
    assert make.activity(deal_id=d["id"])["deal_name"] == "Big deal"
    both = make.activity(contact_id=c["id"], deal_id=d["id"])
    assert both["contact_id"] == c["id"] and both["deal_id"] == d["id"]


def test_required_fields(client, make):
    c = make.contact()
    res = client.post("/api/activities", json={"contact_id": c["id"]})
    assert {e["loc"][-1] for e in res.json()["detail"]} >= {"type", "description", "occurred_at"}
    res = client.post(
        "/api/activities",
        json={"contact_id": c["id"], "type": "fax", "description": "x", "occurred_at": "2026-06-15T09:00:00"},
    )
    assert res.json()["detail"][0]["loc"] == ["body", "type"]


def test_patch_done_edit_and_delete(client, make):
    c = make.contact()
    a = make.activity("Send pricing", "email", contact_id=c["id"], follow_up_date="2026-06-20")
    assert a["done"] is False
    assert client.patch(f"/api/activities/{a['id']}", json={"done": True}).json()["done"] is True
    body = {
        "type": "call",
        "description": "Called about pricing",
        "occurred_at": "2026-06-14T16:00:00",
        "contact_id": c["id"],
    }
    edited = client.put(f"/api/activities/{a['id']}", json=body).json()
    assert (edited["type"], edited["description"], edited["follow_up_date"]) == ("call", "Called about pricing", None)
    assert client.delete(f"/api/activities/{a['id']}").status_code == 204
    assert client.delete(f"/api/activities/{a['id']}").status_code == 404
    assert client.patch("/api/activities/999", json={"done": True}).status_code == 404


def test_linked_to_both_shows_on_both_timelines(client, make):
    c = make.contact()
    d = make.deal(contact_id=None)
    a = make.activity("Both", contact_id=c["id"], deal_id=d["id"])
    assert a["id"] in [t["id"] for t in client.get(f"/api/contacts/{c['id']}").json()["timeline"]]
    assert a["id"] in [t["id"] for t in client.get(f"/api/deals/{d['id']}").json()["timeline"]]
