import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { money, moneyShort } from "../../lib/format";
import { chartColors } from "../deals/stages";
import { ChartTooltip } from "./ChartTooltip";
import type { Dashboard } from "./hooks";
import { monthName } from "./words";

/** Revenue won by month, last 12 months (R6.2). The one gradient in the app: a very light fade under the line. */
export function RevenueLine({ months }: { months: Dashboard["months"] }) {
  const total = months.reduce((t, m) => t + m.revenue_won, 0);
  const last = months[months.length - 1];
  return (
    <Panel>
      <PanelHeader title="Revenue won, last 12 months" sub={`${money(total)} in the last 12 months`} />
      <div className="h-[250px] overflow-hidden" data-testid="revenue-chart">
        {/* Redraw once the sidebar has finished sliding (200ms), not on every frame; the box clips it meanwhile. */}
        <ResponsiveContainer width="100%" height="100%" debounce={250}>
          <AreaChart data={months} margin={{ top: 24, right: 12, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="revenue-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-sea-green)" stopOpacity={0.16} />
                <stop offset="100%" stopColor="var(--color-sea-green)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={chartColors.grid} strokeDasharray="3 4" strokeOpacity={0.7} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickFormatter={(v: number) => moneyShort(v)} tickLine={false} axisLine={false} width={52} />
            <Tooltip
              cursor={{ stroke: "var(--color-line)", strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                const p = active && payload?.[0]?.payload;
                if (!p) return null;
                const [y, m] = p.month.split("-").map(Number);
                return (
                  <ChartTooltip
                    title={`${monthName(m - 1)} ${y}`}
                    rows={[
                      { color: chartColors.won, label: "Revenue won", value: money(p.revenue_won) },
                      { color: chartColors.won, label: "Deals won", value: p.won_count },
                    ]}
                  />
                );
              }}
            />
            <Area
              type="linear"
              dataKey="revenue_won"
              stroke="var(--color-sea-green)"
              strokeWidth={2}
              fill="url(#revenue-fade)"
              dot={{ r: 3.5, fill: "var(--color-sea-green)", stroke: "var(--color-panel)", strokeWidth: 2 }}
              activeDot={{ r: 5.5, fill: "var(--color-sea-green)", stroke: "var(--color-panel)", strokeWidth: 2 }}
              label={({ x, y, index }: { x?: number | string; y?: number | string; index?: number }) =>
                index === months.length - 1 ? (
                  <text
                    key="last"
                    x={Number(x)}
                    y={Number(y) - 12}
                    textAnchor="end"
                    className="num"
                    fontSize={12}
                    fontWeight={600}
                    fill="var(--color-ink)"
                  >
                    {money(last.revenue_won)}
                  </text>
                ) : (
                  <g key={index} />
                )
              }
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
