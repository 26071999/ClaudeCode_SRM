import { Panel } from "../../components/ui/Panel";
import { money } from "../../lib/format";
import { plural } from "../../lib/plural";
import { StageShareBar } from "../deals/StageShareBar";
import { type Columns, openTotals, stageShares } from "./board";

function Kbd({ children }: { children: string }) {
  return (
    <span className="num rounded-md bg-panel px-1.5 py-px text-[11px] text-midnight shadow-[0_1px_0_var(--color-sea-mist)]">
      {children}
    </span>
  );
}

/** Open totals and the stacked stage bar, worked out from the board's local columns, so they change on drop. */
export function BoardSummary({ columns }: { columns: Columns }) {
  const t = openTotals(columns);
  return (
    <Panel>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1" data-testid="board-summary">
          <h1 className="text-lg font-semibold">Open pipeline</h1>
          <span className="num text-xl font-semibold" data-testid="open-value">
            {money(t.value)}
          </span>
          <span className="text-xs text-slate">
            expected{" "}
            <span className="num" data-testid="open-expected">
              {money(t.expected)}
            </span>{" "}
            · {plural(t.count, "deal")} ·{" "}
            <span className={t.late ? "font-semibold text-raspberry-ink" : undefined}>{t.late} late</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate">
          Keyboard: <Kbd>Space</Kbd> pick up, <Kbd>←</Kbd>
          <Kbd>→</Kbd>
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> move, <Kbd>Space</Kbd> drop
        </div>
      </div>
      <StageShareBar stages={stageShares(columns)} />
    </Panel>
  );
}
