import random


def _column(client, stage):
    return [d for d in client.get("/api/deals").json() if d["stage"] == stage]


def _move(client, deal_id, stage, index):
    res = client.post(f"/api/deals/{deal_id}/move", json={"stage": stage, "index": index})
    assert res.status_code == 200, res.text
    return res.json()


def _names(client, stage):
    return [d["name"] for d in _column(client, stage)]


def test_move_to_other_column_at_index(client, make):
    for name in ["P3", "P2", "P1"]:
        make.deal(name, "proposal")
    n = make.deal("N", "new", probability=33)
    moved = _move(client, n["id"], "proposal", 1)
    assert moved["stage"] == "proposal" and moved["probability"] == 60
    assert _names(client, "proposal") == ["P1", "N", "P2", "P3"]
    assert _column(client, "new") == []
    timeline = client.get(f"/api/deals/{n['id']}").json()["timeline"]
    assert timeline[0]["description"] == "Moved from New to Proposal"


def test_reorder_within_column_keeps_probability_and_no_event(client, make):
    for name in ["C", "B", "A"]:
        make.deal(name, "qualified", probability=45)
    a = _column(client, "qualified")[0]
    moved = _move(client, a["id"], "qualified", 2)
    assert moved["probability"] == 45
    assert _names(client, "qualified") == ["B", "C", "A"]
    assert client.get(f"/api/deals/{a['id']}").json()["timeline"] == []
    _move(client, a["id"], "qualified", 0)
    assert _names(client, "qualified") == ["A", "B", "C"]


def test_move_into_empty_column_and_past_the_end(client, make):
    d = make.deal("D", "new")
    _move(client, d["id"], "negotiation", 0)
    assert _names(client, "negotiation") == ["D"]
    e = make.deal("E", "new")
    _move(client, e["id"], "negotiation", 99)
    assert _names(client, "negotiation") == ["D", "E"]


def test_move_to_won_sets_close_date(client, make):
    d = make.deal("D", "negotiation", close_date="2026-08-01")
    moved = _move(client, d["id"], "won", 0)
    assert moved["close_date"] == "2026-06-15" and moved["probability"] == 100


def test_positions_stay_dense_after_random_moves(client, make):
    stages = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    ids = [make.deal(f"D{i}", stages[i % 6])["id"] for i in range(18)]
    rnd = random.Random(7)
    for _ in range(60):
        _move(client, rnd.choice(ids), rnd.choice(stages), rnd.randint(0, 8))
    for stage in stages:
        assert [d["position"] for d in _column(client, stage)] == list(range(len(_column(client, stage))))
    assert sum(len(_column(client, s)) for s in stages) == 18


def test_move_validation(client, make):
    d = make.deal()
    assert client.post(f"/api/deals/{d['id']}/move", json={"stage": "nope", "index": 0}).status_code == 422
    assert client.post(f"/api/deals/{d['id']}/move", json={"stage": "new", "index": -1}).status_code == 422
    assert client.post("/api/deals/999/move", json={"stage": "new", "index": 0}).status_code == 404
