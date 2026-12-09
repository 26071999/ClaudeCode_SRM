import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { cn } from "../../lib/cn";
import { money, moneyShort } from "../../lib/format";
import { chartColors } from "../deals/stages";
import type { Dashboard } from "./hooks";

/** Revenue won by industry, last 12 months (R6.9). Hovering a slice or a legend row fills the centre. */
export function IndustryPie({ pie }: { pie: Dashboard["industries"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const colorOf = (name: string, i: number) => (name === "Other" ? chartColors.other : chartColors.series[i]);
  const picked = hover != null ? pie.slices[hover] : null;

  return (
    <Panel>
      <PanelHeader title="Revenue won by industry" sub="Last 12 months, top four industries" />
      {pie.total === 0 ? (
        <p className="py-16 text-center text-ink-muted">No deals won in the last 12 months yet.</p>
      ) : (
        // When the panel is too narrow for the donut and the legend side by side, the legend goes under the donut.
        <div className="@container">
          <div className="grid grid-cols-1 items-center gap-5 @min-[470px]:grid-cols-[200px_1fr]">
            <div className="relative h-[200px] w-[200px] justify-self-center" data-testid="industry-pie">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pie.slices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={66}
                    outerRadius={96}
                    startAngle={90}
                    endAngle={-270}
                    stroke="var(--color-panel)"
                    strokeWidth={2}
                    isAnimationActive={false}
                    onMouseLeave={() => setHover(null)}
                  >
                    {pie.slices.map((s, i) => (
                      <Cell
                        key={s.name}
                        fill={colorOf(s.name, i)}
                        fillOpacity={hover == null || hover === i ? 1 : 0.4}
                        onMouseEnter={() => setHover(i)}
                        style={{ cursor: "pointer", transition: "fill-opacity .15s" }}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div
                className="pointer-events-none absolute inset-0 grid place-content-center text-center"
                data-testid="pie-centre"
              >
                <div className="text-xs text-ink-muted">{picked ? picked.name : "Total won"}</div>
                <div className="num text-[22px] leading-7 font-semibold">
                  {moneyShort(picked ? picked.value : pie.total)}
                </div>
                <div className="text-xs text-ink-muted">
                  {picked ? `${Math.round(picked.share_pct)}% of revenue` : "last 12 months"}
                </div>
              </div>
            </div>
            <ul className="flex flex-col gap-1" aria-label="Industries">
              {pie.slices.map((s, i) => (
                <li
                  key={s.name}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  className={cn(
                    "grid cursor-default grid-cols-[12px_1fr_auto_auto] items-center gap-2.5 rounded-[10px] px-2 py-1.5 transition",
                    hover === i && "bg-page",
                  )}
                >
                  <i className="size-3 rounded-[4px]" style={{ background: colorOf(s.name, i) }} />
                  <span className="truncate" data-testid="industry-name">
                    {s.name}
                  </span>
                  <span className="num font-semibold">{money(s.value)}</span>
                  <span className="num w-9 text-right text-xs text-ink-muted">{Math.round(s.share_pct)}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Panel>
  );
}
