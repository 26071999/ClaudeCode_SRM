from datetime import datetime

from accountable import clock


def _deal(client, deal_id):
    return client.get(f"/api/deals/{deal_id}").json()


def _put(client, deal, **changes):
    body = {k: deal[k] for k in ("name", "organization_id", "contact_id", "stage", "value")}
    body.update(changes)
    return client.put(f"/api/deals/{deal['id']}", json=body)


def test_crud_and_computed_fields(client, make):
    org = make.org()
    d = make.deal("Renewal", "proposal", 48200, organization_id=org["id"], close_date="2026-06-01")
    assert d["probability"] == 60
    assert d["expected_revenue"] == 28920
    assert d["is_late"] is True
    assert d["organization_name"] == "Acme Corp"
    res = _put(client, d, name="Renewal 2027", value=50000)
    assert res.status_code == 200 and res.json()["name"] == "Renewal 2027"
    assert res.json()["close_date"] == "2026-06-01"  # left out of the save, so kept
    assert client.delete(f"/api/deals/{d['id']}").status_code == 204
    assert client.get(f"/api/deals/{d['id']}").status_code == 404


def test_required_fields_and_ranges(client):
    res = client.post("/api/deals", json={})
    assert {e["loc"][-1] for e in res.json()["detail"]} >= {"name", "stage", "value"}
    for body, field in [
        ({"name": "x", "stage": "new", "value": -1}, "value"),
        ({"name": "x", "stage": "new", "value": 1, "probability": 101}, "probability"),
        ({"name": "x", "stage": "new", "value": 1, "probability": -1}, "probability"),
        ({"name": "x", "stage": "done", "value": 1}, "stage"),
    ]:
        res = client.post("/api/deals", json=body)
        assert res.status_code == 422 and res.json()["detail"][0]["loc"] == ["body", field]
    assert client.post("/api/deals", json={"name": "x", "stage": "new", "value": 0}).status_code == 201


def test_new_deal_takes_stage_probability_unless_given(make):
    assert make.deal(stage="qualified")["probability"] == 40
    assert make.deal(stage="qualified", probability=55)["probability"] == 55
    assert make.deal(stage="lost")["probability"] == 0


def test_stage_change_resets_probability_and_records_event(client, make):
    d = make.deal(stage="proposal", probability=75)
    res = _put(client, d, stage="negotiation").json()
    assert res["probability"] == 80
    timeline = _deal(client, d["id"])["timeline"]
    assert timeline[0]["kind"] == "stage"
    assert timeline[0]["description"] == "Moved from Proposal to Negotiation"


def test_manual_probability_kept_until_stage_changes(client, make):
    d = make.deal(stage="proposal")
    d = _put(client, d, probability=65).json()
    assert d["probability"] == 65
    d = _put(client, d, name="Renamed").json()
    assert d["probability"] == 65
    assert _deal(client, d["id"])["timeline"] == []
    d = _put(client, d, stage="negotiation").json()
    assert d["probability"] == 80


def test_won_and_lost_set_close_date_to_today(client, make):
    d = make.deal(stage="negotiation", close_date="2026-09-30")
    won = _put(client, d, stage="won").json()
    assert won["close_date"] == "2026-06-15"
    assert won["probability"] == 100
    lost = _put(client, make.deal(stage="new", close_date="2026-09-30"), stage="lost").json()
    assert lost["close_date"] == "2026-06-15"


def test_open_stage_keeps_close_date_including_won_back_to_open(client, make):
    d = make.deal(stage="new", close_date="2026-09-30")
    assert _put(client, d, stage="qualified").json()["close_date"] == "2026-09-30"
    won = _put(client, d, stage="won").json()
    clock.fix(datetime(2026, 6, 20, 9, 0))
    reopened = _put(client, won, stage="proposal").json()
    assert reopened["close_date"] == "2026-06-15"
    assert reopened["is_late"] is True  # concern 8: correct by the rules


def test_typed_values_in_same_save_win(client, make):
    d = make.deal(stage="proposal", close_date="2026-09-30")
    res = _put(client, d, stage="won", probability=90, close_date="2026-06-01").json()
    assert res["probability"] == 90
    assert res["close_date"] == "2026-06-01"
    d2 = make.deal(stage="proposal", close_date="2026-09-30")
    res2 = _put(client, d2, stage="lost", close_date=None).json()
    assert res2["close_date"] is None  # the user cleared it in the same save


def test_form_stage_change_goes_to_top_of_column(client, make):
    a = make.deal("A", "negotiation")
    b = make.deal("B", "negotiation")
    moved = make.deal("M", "proposal")
    make.deal("P2", "proposal")
    _put(client, moved, stage="negotiation")
    column = [x for x in client.get("/api/deals").json() if x["stage"] == "negotiation"]
    assert [x["name"] for x in column] == ["M", "B", "A"]
    assert [x["position"] for x in column] == [0, 1, 2]
    proposal = [x for x in client.get("/api/deals").json() if x["stage"] == "proposal"]
    assert [(x["name"], x["position"]) for x in proposal] == [("P2", 0)]
    assert a and b


def test_new_deal_goes_to_top(client, make):
    make.deal("First", "new")
    make.deal("Second", "new")
    assert [x["name"] for x in client.get("/api/deals").json()] == ["Second", "First"]


def test_delete_removes_events_and_only_linked_activities(client, make):
    c = make.contact()
    d = make.deal(contact_id=c["id"])
    _put(client, d, stage="qualified")
    only = make.activity("Only on deal", deal_id=d["id"])
    shared = make.activity("On both", deal_id=d["id"], contact_id=c["id"])
    impact = client.get(f"/api/deals/{d['id']}/delete-impact").json()
    assert impact == {"stage_events_deleted": 1, "activities_deleted": 1, "activities_kept": 1}
    client.delete(f"/api/deals/{d['id']}")
    timeline = client.get(f"/api/contacts/{c['id']}").json()["timeline"]
    assert [(t["kind"], t["id"]) for t in timeline] == [("activity", shared["id"])]
    assert timeline[0]["deal_id"] is None
    assert only["id"] not in {t["id"] for t in timeline}


def test_unknown_links_are_field_errors(client):
    res = client.post("/api/deals", json={"name": "x", "stage": "new", "value": 1, "contact_id": 7})
    assert res.status_code == 422 and res.json()["detail"][0]["loc"] == ["body", "contact_id"]


def test_money_round_trip(make):
    assert make.deal(value=0.1 + 0.2)["value"] == 0.3


def test_sub_cent_value_is_refused_not_rounded(client):
    res = client.post("/api/deals", json={"name": "x", "stage": "new", "value": 19.995})
    assert res.status_code == 422
    assert res.json()["detail"][0]["loc"][-1] == "value"
