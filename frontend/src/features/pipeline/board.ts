// The board's local state: columns of deals, moves and totals. Uses the same rules as the server (Risk 7).
import type { Deal } from "../deals/hooks";
import { defaultProbability, expectedRevenue, isLate } from "../deals/rules";
import { CLOSED_STAGES, OPEN_STAGES, STAGE_KEYS, type Stage } from "../deals/stages";

export type Columns = Record<Stage, Deal[]>;
export type Totals = { count: number; value: number; expected: number };

export function toColumns(deals: Deal[]): Columns {
  const cols = Object.fromEntries(STAGE_KEYS.map((s) => [s, [] as Deal[]])) as Columns;
  for (const d of deals) cols[d.stage].push(d);
  for (const s of STAGE_KEYS) cols[s].sort((a, b) => a.position - b.position || a.id - b.id);
  return cols;
}

/** What the server does to a deal whose stage changes on the board (R2.2). */
export function applyStage(deal: Deal, stage: Stage, today: string): Deal {
  if (deal.stage === stage) return deal;
  const probability = defaultProbability(stage);
  const close_date = CLOSED_STAGES.includes(stage) ? today : deal.close_date;
  return {
    ...deal,
    stage,
    probability,
    close_date,
    expected_revenue: expectedRevenue(deal.value, probability),
    is_late: isLate(stage, close_date, today),
  };
}

export function findStage(cols: Columns, dealId: number): Stage | undefined {
  return STAGE_KEYS.find((s) => cols[s].some((d) => d.id === dealId));
}

/**
 * Move a card to `index` in `stage`. Returns new columns; the old ones are left as they were, for rollback.
 * `original` is the deal as it was when the drag began. The stage rules are applied to it, not to the card's
 * mid-drag copy, so a card dragged out and back into its own column keeps its own probability and close date.
 */
export function moveCard(
  cols: Columns,
  dealId: number,
  stage: Stage,
  index: number,
  today: string,
  original?: Deal,
): Columns {
  const from = findStage(cols, dealId);
  if (!from) return cols;
  const deal = cols[from].find((d) => d.id === dealId)!;
  const base = original ? { ...original, position: deal.position } : deal;
  const next: Columns = { ...cols, [from]: cols[from].filter((d) => d.id !== dealId) };
  const target = [...next[stage]];
  target.splice(Math.max(0, Math.min(index, target.length)), 0, applyStage(base, stage, today));
  next[stage] = target;
  return renumber(next, [from, stage]);
}

/**
 * Undo one failed move: put `original` (the deal as it was when its drag began) back at `index` in its old column.
 * Only that card changes, so another move made meanwhile stays on the board.
 */
export function putBack(cols: Columns, original: Deal, index: number, today: string): Columns {
  return moveCard(cols, original.id, original.stage, index, today, original);
}

function renumber(cols: Columns, stages: Stage[]): Columns {
  const next = { ...cols };
  for (const s of new Set(stages)) next[s] = next[s].map((d, i) => (d.position === i ? d : { ...d, position: i }));
  return next;
}

export function columnTotals(deals: Deal[]): Totals {
  return deals.reduce(
    (t, d) => ({ count: t.count + 1, value: t.value + d.value, expected: t.expected + d.expected_revenue }),
    { count: 0, value: 0, expected: 0 },
  );
}

export function openTotals(cols: Columns): Totals & { late: number } {
  const open = OPEN_STAGES.flatMap((s) => cols[s]);
  return { ...columnTotals(open), late: open.filter((d) => d.is_late).length };
}

export function stageShares(cols: Columns) {
  const total = openTotals(cols).value;
  return OPEN_STAGES.map((stage) => {
    const t = columnTotals(cols[stage]);
    return { stage, ...t, share_pct: total ? (t.value / total) * 100 : 0 };
  });
}
