import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { chartColors } from "../deals/stages";
import { ChartTooltip } from "./ChartTooltip";
import type { Dashboard } from "./hooks";
import { monthName } from "./words";

function Legend() {
  return (
    <div className="flex gap-4 text-xs text-ink-muted">
      <span className="inline-flex items-center gap-1.5">
        <i className="size-2.5 rounded-[3px] bg-sea-green" />
        Won
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="size-2.5 rounded-[3px] bg-marigold" />
        Lost
      </span>
    </div>
  );
}

/** Deals won and lost per month, side by side (R6.3). */
export function WonLostBars({ months }: { months: Dashboard["months"] }) {
  return (
    <Panel>
      <PanelHeader title="Deals won and lost" action={<Legend />} />
      <div className="h-[240px] overflow-hidden" data-testid="wonlost-chart">
        {/* Redraw once the sidebar has finished sliding (200ms), not on every frame; the box clips it meanwhile. */}
        <ResponsiveContainer width="100%" height="100%" debounce={250}>
          <BarChart data={months} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke={chartColors.grid} strokeDasharray="3 4" strokeOpacity={0.7} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
            <Tooltip
              cursor={{ fill: "var(--color-page)" }}
              content={({ active, payload }) => {
                const p = active && payload?.[0]?.payload;
                if (!p) return null;
                const [y, m] = p.month.split("-").map(Number);
                return (
                  <ChartTooltip
                    title={`${monthName(m - 1)} ${y}`}
                    rows={[
                      { color: chartColors.won, label: "Won", value: p.won_count },
                      { color: chartColors.lost, label: "Lost", value: p.lost_count },
                    ]}
                  />
                );
              }}
            />
            <Bar
              dataKey="won_count"
              name="Won"
              fill={chartColors.won}
              radius={[4, 4, 0, 0]}
              maxBarSize={14}
              isAnimationActive={false}
            />
            <Bar
              dataKey="lost_count"
              name="Lost"
              fill={chartColors.lost}
              radius={[4, 4, 0, 0]}
              maxBarSize={14}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
