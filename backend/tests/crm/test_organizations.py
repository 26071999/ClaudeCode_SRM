def test_crud(client, make):
    org = make.org("Harbor Health", industry="Healthcare", website="harbor.example")
    assert org["name"] == "Harbor Health"
    res = client.put(f"/api/organizations/{org['id']}", json={"name": "Harbor Health Group", "industry": "Healthcare"})
    assert res.status_code == 200
    assert res.json()["name"] == "Harbor Health Group"
    assert res.json()["website"] is None
    assert [o["name"] for o in client.get("/api/organizations").json()] == ["Harbor Health Group"]
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get("/api/organizations").json() == []


def test_name_required(client):
    res = client.post("/api/organizations", json={"name": "   "})
    assert res.status_code == 422
    assert res.json()["detail"][0]["loc"] == ["body", "name"]


def test_list_counts_and_open_value(client, make):
    org = make.org()
    other = make.org("Other Inc")
    make.contact("A", organization_id=org["id"])
    make.contact("B", organization_id=org["id"])
    make.contact("C", organization_id=other["id"])
    make.deal("Open 1", "new", 1000, organization_id=org["id"])
    make.deal("Open 2", "negotiation", 2500.5, organization_id=org["id"])
    make.deal("Won", "won", 9999, organization_id=org["id"])
    make.deal("Lost", "lost", 5000, organization_id=org["id"])
    row = next(o for o in client.get("/api/organizations").json() if o["id"] == org["id"])
    assert row["contact_count"] == 2
    assert row["open_deal_count"] == 2
    assert row["open_value"] == 3500.5
    other_row = next(o for o in client.get("/api/organizations").json() if o["id"] == other["id"])
    assert (other_row["contact_count"], other_row["open_deal_count"], other_row["open_value"]) == (1, 0, 0)


def test_get_one_includes_contacts_and_deals(client, make):
    org = make.org()
    make.contact("Dana Lee", organization_id=org["id"])
    make.deal("Renewal", organization_id=org["id"])
    detail = client.get(f"/api/organizations/{org['id']}").json()
    assert [c["name"] for c in detail["contacts"]] == ["Dana Lee"]
    assert [d["name"] for d in detail["deals"]] == ["Renewal"]


def test_delete_keeps_contacts_and_deals(client, make):
    org = make.org()
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(organization_id=org["id"], contact_id=contact["id"])
    impact = client.get(f"/api/organizations/{org['id']}/delete-impact").json()
    assert impact == {"contacts_kept": 1, "deals_kept": 1}
    client.delete(f"/api/organizations/{org['id']}")
    assert client.get(f"/api/contacts/{contact['id']}").json()["organization_id"] is None
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["organization_id"] is None
    assert kept["contact_id"] == contact["id"]


def test_missing_is_404(client):
    for method, path in [
        ("get", "/api/organizations/99"),
        ("put", "/api/organizations/99"),
        ("delete", "/api/organizations/99"),
        ("get", "/api/organizations/99/delete-impact"),
    ]:
        kwargs = {"json": {"name": "x"}} if method == "put" else {}
        res = getattr(client, method)(path, **kwargs)
        assert res.status_code == 404, (method, path)
        assert res.json() == {"detail": "Organization not found"}
