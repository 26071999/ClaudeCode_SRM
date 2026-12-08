import { Panel, PanelHeader } from "../../components/ui/Panel";
import { money } from "../../lib/format";
import { stageInfo } from "../deals/stages";
import type { Dashboard } from "./hooks";

/** Value that reached each stage or went further, as centred tapering bars (R6.5, concern 7). */
export function Funnel({ steps }: { steps: Dashboard["funnel"] }) {
  const max = Math.max(...steps.map((s) => s.value), 1);
  return (
    <Panel>
      <PanelHeader
        title="Sales funnel"
        action={<span className="text-xs text-ink-muted">Value that reached each stage</span>}
      />
      <ol className="flex flex-col" data-testid="funnel">
        {steps.map((s, i) => {
          const info = stageInfo(s.stage);
          const width = (s.value / max) * 100;
          return (
            <li key={s.stage}>
              {i > 0 && s.carried_pct != null && (
                <div className="pl-[108px] text-[11px] leading-4 text-ink-muted">
                  {Math.round(s.carried_pct)}% carried on from {stageInfo(steps[i - 1].stage).label}
                </div>
              )}
              <div className="grid h-[34px] grid-cols-[96px_1fr_96px] items-center gap-3" data-testid="funnel-step">
                <span className="font-semibold">{info.label}</span>
                <div className="relative h-[26px]" title={`${info.label}: ${money(s.value)}`}>
                  <div
                    className={`absolute inset-y-0 rounded-lg ${info.bar}`}
                    style={{ left: `${(100 - width) / 2}%`, width: `${Math.max(width, 1)}%` }}
                  />
                </div>
                <span className="num text-right text-xs font-semibold">{money(s.value)}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
