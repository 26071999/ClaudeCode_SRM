def test_crud(client, make):
    org = make.org()
    c = make.contact("Dana Lee", "qualified", email="dana@example.com", organization_id=org["id"], job_title="CTO")
    assert c["organization_name"] == "Acme Corp"
    res = client.put(f"/api/contacts/{c['id']}", json={"name": "Dana Lee", "status": "customer"})
    assert res.status_code == 200
    assert res.json()["status"] == "customer"
    assert res.json()["organization_id"] is None
    assert client.delete(f"/api/contacts/{c['id']}").status_code == 204
    assert client.get(f"/api/contacts/{c['id']}").status_code == 404


def test_name_and_status_required_and_status_checked(client):
    res = client.post("/api/contacts", json={})
    fields = {e["loc"][-1] for e in res.json()["detail"]}
    assert res.status_code == 422 and {"name", "status"} <= fields
    res = client.post("/api/contacts", json={"name": "X", "status": "vip"})
    assert res.status_code == 422
    assert res.json()["detail"][0]["loc"] == ["body", "status"]


def test_status_filter(client, make):
    make.contact("Lead 1", "lead")
    make.contact("Lead 2", "lead")
    make.contact("Cust", "customer")
    assert [c["name"] for c in client.get("/api/contacts?status=lead").json()] == ["Lead 1", "Lead 2"]
    assert len(client.get("/api/contacts").json()) == 3
    assert client.get("/api/contacts?status=nope").status_code == 422


def test_get_one_includes_org_deals_and_timeline(client, make):
    org = make.org()
    c = make.contact(organization_id=org["id"])
    deal = make.deal("Renewal", contact_id=c["id"])
    make.activity("Intro call", contact_id=c["id"])
    detail = client.get(f"/api/contacts/{c['id']}").json()
    assert detail["organization"] == {"id": org["id"], "name": "Acme Corp"}
    assert [d["id"] for d in detail["deals"]] == [deal["id"]]
    assert [t["description"] for t in detail["timeline"]] == ["Intro call"]


def test_unknown_organization_is_a_field_error(client):
    res = client.post("/api/contacts", json={"name": "X", "status": "lead", "organization_id": 42})
    assert res.status_code == 422
    assert res.json()["detail"][0]["loc"] == ["body", "organization_id"]


def test_delete_keeps_deals_and_shared_activities(client, make):
    c = make.contact()
    deal = make.deal(contact_id=c["id"])
    only = make.activity("Only on contact", contact_id=c["id"])
    shared = make.activity("On both", contact_id=c["id"], deal_id=deal["id"])
    deal_only = make.activity("Only on deal", deal_id=deal["id"])
    impact = client.get(f"/api/contacts/{c['id']}/delete-impact").json()
    assert impact == {"deals_kept": 1, "activities_deleted": 1, "activities_kept": 1}

    assert client.delete(f"/api/contacts/{c['id']}").status_code == 204
    kept_deal = client.get(f"/api/deals/{deal['id']}").json()
    assert kept_deal["contact_id"] is None
    ids = {t["id"] for t in kept_deal["timeline"] if t["kind"] == "activity"}
    assert ids == {shared["id"], deal_only["id"]}
    assert only["id"] not in ids
    shared_now = next(t for t in kept_deal["timeline"] if t["id"] == shared["id"])
    assert shared_now["contact_id"] is None
