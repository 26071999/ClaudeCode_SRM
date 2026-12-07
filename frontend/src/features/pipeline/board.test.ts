import type { Deal } from "../deals/hooks";
import type { Stage } from "../deals/stages";
import { applyStage, columnTotals, moveCard, openTotals, stageShares, toColumns } from "./board";

const TODAY = "2026-12-07";
let nextId = 1;
function deal(stage: Stage, value: number, probability: number, position: number, close_date: string | null = "2027-01-15"): Deal {
  return {
    id: nextId++, name: `D${nextId}`, organization_id: null, organization_name: null, contact_id: null, contact_name: null,
    stage, value, probability, close_date, position, expected_revenue: (value * probability) / 100,
    is_late: false, created_at: "", updated_at: "",
  };
}

function board() {
  nextId = 1;
  return toColumns([
    deal("new", 10000, 20, 0),
    deal("new", 5000, 20, 1),
    deal("proposal", 20000, 60, 0),
    deal("proposal", 8000, 70, 1),
    deal("won", 3000, 100, 0, "2026-11-01"),
  ]);
}

test("columns follow position order", () => {
  const cols = board();
  expect(cols.new.map((d) => d.id)).toEqual([1, 2]);
  expect(cols.negotiation).toEqual([]);
});

test("totals after a move to another column, with the probability reset", () => {
  const cols = board();
  expect(openTotals(cols)).toEqual({ count: 4, value: 43000, expected: 2000 + 1000 + 12000 + 5600, late: 0 });
  const moved = moveCard(cols, 4, "negotiation", 0, TODAY); // the 70% proposal deal
  const d = moved.negotiation[0];
  expect(d.probability).toBe(80);
  expect(d.expected_revenue).toBe(6400);
  expect(columnTotals(moved.proposal)).toEqual({ count: 1, value: 20000, expected: 12000 });
  expect(columnTotals(moved.negotiation)).toEqual({ count: 1, value: 8000, expected: 6400 });
  expect(openTotals(moved).expected).toBe(2000 + 1000 + 12000 + 6400);
});

test("a move within a column keeps the probability and renumbers", () => {
  const cols = board();
  const moved = moveCard(cols, 4, "proposal", 0, TODAY);
  expect(moved.proposal.map((d) => [d.id, d.position, d.probability])).toEqual([
    [4, 0, 70],
    [3, 1, 60],
  ]);
  expect(openTotals(moved)).toEqual(openTotals(cols));
});

test("a move into an empty column, and past the end", () => {
  const cols = board();
  const a = moveCard(cols, 1, "qualified", 5, TODAY);
  expect(a.qualified.map((d) => d.id)).toEqual([1]);
  expect(a.new.map((d) => [d.id, d.position])).toEqual([[2, 0]]);
  const b = moveCard(a, 2, "qualified", 99, TODAY);
  expect(b.qualified.map((d) => d.id)).toEqual([1, 2]);
});

test("moving to Won sets today's date and leaves the open totals", () => {
  const cols = board();
  const moved = moveCard(cols, 3, "won", 0, TODAY);
  expect(moved.won[0]).toMatchObject({ id: 3, probability: 100, close_date: TODAY, is_late: false });
  expect(openTotals(moved).value).toBe(23000);
  expect(stageShares(moved).find((s) => s.stage === "proposal")!.share_pct).toBeCloseTo((8000 / 23000) * 100);
});

test("an open deal past its date is late after a move", () => {
  nextId = 1;
  const d = deal("won", 1000, 100, 0, "2026-11-01");
  expect(applyStage(d, "proposal", TODAY)).toMatchObject({ probability: 60, close_date: "2026-11-01", is_late: true });
});

test("rollback restores the exact old state", () => {
  const cols = board();
  const before = structuredClone(cols);
  const moved = moveCard(cols, 1, "proposal", 1, TODAY);
  expect(moved).not.toEqual(cols);
  expect(cols).toEqual(before); // the snapshot taken before the move is untouched
});

test("stage shares add up to 100", () => {
  const total = stageShares(board()).reduce((t, s) => t + s.share_pct, 0);
  expect(total).toBeCloseTo(100);
});
