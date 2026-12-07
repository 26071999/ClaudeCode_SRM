from datetime import datetime

from accountable import clock


def test_merged_newest_first(client, make):
    d = make.deal("Renewal", "proposal")
    make.activity("Old note", "note", deal_id=d["id"], occurred_at="2026-06-10T09:00:00")
    clock.fix(datetime(2026, 6, 12, 15, 30))
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "negotiation", "index": 0})
    make.activity("Newest call", "call", deal_id=d["id"], occurred_at="2026-06-14T11:00:00")
    items = client.get(f"/api/deals/{d['id']}").json()["timeline"]
    assert [i["description"] for i in items] == ["Newest call", "Moved from Proposal to Negotiation", "Old note"]
    stage = items[1]
    assert (stage["kind"], stage["type"], stage["from_stage"], stage["to_stage"]) == (
        "stage",
        "stage",
        "proposal",
        "negotiation",
    )
    assert stage["occurred_at"] == "2026-06-12T15:30:00"


def test_contact_timeline_has_their_deals_stage_moves(client, make):
    c = make.contact()
    d = make.deal(contact_id=c["id"])
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "won", "index": 0})
    items = client.get(f"/api/contacts/{c['id']}").json()["timeline"]
    assert items[0]["description"] == "Moved from New to Won"
    assert items[0]["deal_name"] == "Big deal"


def test_stage_events_cannot_be_edited_or_deleted(client, make):
    d = make.deal()
    client.post(f"/api/deals/{d['id']}/move", json={"stage": "qualified", "index": 0})
    paths = list(client.app.openapi()["paths"])
    assert not any("stage" in p and "event" in p for p in paths)
    # The only write routes for timeline items are the activity ones, and the event id is not an activity.
    event = client.get(f"/api/deals/{d['id']}").json()["timeline"][0]
    assert event["kind"] == "stage"
    assert client.delete(f"/api/activities/{event['id']}").status_code == 404
    assert client.get(f"/api/deals/{d['id']}").json()["timeline"][0]["kind"] == "stage"
