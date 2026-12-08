import { Link } from "react-router";
import { cn } from "../../lib/cn";
import { money } from "../../lib/format";
import { plural } from "../../lib/plural";
import { type Stage, stageInfo } from "./stages";

export type StageShare = { stage: Stage; count: number; value: number; expected: number; share_pct: number };

/** One stacked bar of open value by stage, with an entry per stage. Each part opens the board at that column (R6.4). */
export function StageShareBar({ stages, onPick }: { stages: StageShare[]; onPick?: (stage: Stage) => void }) {
  const visible = stages.filter((s) => s.value > 0);
  return (
    <div>
      <div
        className="group/bar flex h-[18px] gap-[3px] overflow-hidden rounded-[9px] bg-page"
        aria-label="Open value by stage"
      >
        {visible.map((s) => (
          <Link
            key={s.stage}
            to={`/pipeline#${s.stage}`}
            onClick={() => onPick?.(s.stage)}
            aria-label={`${stageInfo(s.stage).label}: ${money(s.value)}, ${Math.round(s.share_pct)}%`}
            title={`${stageInfo(s.stage).label}: ${money(s.value)}`}
            className={cn("transition-opacity group-hover/bar:opacity-50 hover:!opacity-100", stageInfo(s.stage).bar)}
            style={{ width: `${s.share_pct}%` }}
          />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-4">
        {stages.map((s) => (
          <Link
            key={s.stage}
            to={`/pipeline#${s.stage}`}
            onClick={() => onPick?.(s.stage)}
            className="-mx-2 -my-1.5 block rounded-[10px] px-2 py-1.5 transition hover:bg-page"
          >
            <div className="flex items-center gap-2 font-semibold">
              <i className={cn("size-2.5 rounded-[3px]", stageInfo(s.stage).dot)} />
              {stageInfo(s.stage).label}
              <span className="ml-auto text-xs font-medium text-ink-muted">
                {plural(s.count, "deal")} · {Math.round(s.share_pct)}%
              </span>
            </div>
            <div className="num mt-1 text-xl font-semibold">{money(s.value)}</div>
            <div className="num text-xs text-ink-muted">expected {money(s.expected)}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
