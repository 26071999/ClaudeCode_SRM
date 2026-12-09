import { Link } from "react-router";
import { cn } from "../../lib/cn";
import { money, parseDate } from "../../lib/format";
import { plural } from "../../lib/plural";
import type { Dashboard } from "./hooks";
import { greeting, lateTagline, longDate, monthName } from "./words";

function Tile({
  to,
  onClick,
  dot,
  label,
  figure,
  sub,
  testId,
  danger,
}: {
  to?: string;
  onClick?: () => void;
  dot: string;
  label: string;
  figure: string;
  sub: React.ReactNode;
  testId: string;
  danger?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-center gap-1.5 text-xs leading-4 text-sea-mist">
        <i className={cn("size-2 rounded-full", dot)} />
        {label}
      </div>
      <div
        className={cn(
          "num mt-2 mb-1 text-[32px] leading-9 font-semibold tracking-tight",
          danger ? "text-raspberry" : "text-white",
        )}
        data-testid={testId}
      >
        {figure}
      </div>
      <div className="text-xs leading-4 text-sea-mist">{sub}</div>
    </>
  );
  const cls = "block rounded-2xl bg-white/7 p-4 text-left transition hover:-translate-y-0.5 hover:bg-white/12";
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

/** The Midnight band: date, greeting, the serif tagline and the four headline tiles (R6.1). */
export function SummaryBand({ data, now = new Date() }: { data: Dashboard; now?: Date }) {
  const t = data.tiles;
  const lastMonth = monthName((parseDate(data.today).getMonth() + 11) % 12);
  const change =
    t.won_change_pct == null ? (
      <>Nothing won in {lastMonth}</>
    ) : (
      <>
        <b className={t.won_change_pct >= 0 ? "text-sea-green" : "text-raspberry"}>
          {t.won_change_pct >= 0 ? "+" : ""}
          {Math.round(t.won_change_pct)}%
        </b>{" "}
        on {lastMonth}
      </>
    );
  return (
    <section
      className="grid grid-cols-[1.1fr_2fr] items-center gap-8 rounded-band bg-midnight px-8 py-7 text-white"
      aria-label="Summary"
    >
      <div>
        <div className="mb-1 text-xs text-sea-mist">{longDate(now)}</div>
        <h1 className="text-[28px] leading-9 font-semibold">{greeting(now)}</h1>
        <p className="mt-1.5 font-serif text-[22px] leading-[30px] text-sea-mist italic" data-testid="tagline">
          {lateTagline(t.late_count)}
        </p>
      </div>
      {/* Four tiles in a row need about 760px; with less room they go two by two, so no figure spills out. */}
      <div className="@container">
        <div className="grid grid-cols-2 gap-3 @min-[760px]:grid-cols-4">
          <Tile
            to="/pipeline"
            dot="bg-sea-green"
            label="Open pipeline"
            figure={money(t.open_value)}
            sub={plural(t.open_count, "open deal")}
            testId="tile-open"
          />
          <Tile
            to="/pipeline"
            dot="bg-marigold"
            label="Expected revenue"
            figure={money(t.expected_revenue)}
            sub="Value × probability"
            testId="tile-expected"
          />
          <Tile
            to="/pipeline#won"
            dot="bg-coral"
            label="Won this month"
            figure={money(t.won_this_month)}
            sub={change}
            testId="tile-won"
          />
          <Tile
            onClick={() => document.getElementById("followups")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            dot="bg-raspberry"
            label="Follow-ups overdue"
            figure={String(t.overdue_count)}
            danger={t.overdue_count > 0}
            sub={t.oldest_overdue_days ? `Oldest is ${plural(t.oldest_overdue_days, "day")} late` : "All on time"}
            testId="tile-overdue"
          />
        </div>
      </div>
    </section>
  );
}
