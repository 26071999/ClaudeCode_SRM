"""The dashboard figures (R6). Grouping by month is done in Python, so the queries stay portable."""

from collections import Counter, defaultdict
from datetime import date

from sqlalchemy import Connection, select

from accountable import clock
from accountable.crm import rules
from accountable.crm.schemas import (
    Dashboard,
    FollowUp,
    FunnelStep,
    IndustryPie,
    IndustrySlice,
    MonthPoint,
    StageShare,
    Tiles,
)
from accountable.crm.services import timeline
from accountable.crm.services.common import activity_query
from accountable.crm.tables import activities, deals, organizations

MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
DUE_SOON_DAYS = 7
TOP_INDUSTRIES = 4
dollars = rules.cents_to_dollars


def add_months(first_of_month: date, n: int) -> date:
    years, month0 = divmod(first_of_month.month - 1 + n, 12)
    return date(first_of_month.year + years, month0 + 1, 1)


def month_window(today: date) -> list[date]:
    """First days of the 12 months up to and including this one."""
    this_month = today.replace(day=1)
    return [add_months(this_month, i - 11) for i in range(12)]


def _pct(part: float, whole: float) -> float:
    return part / whole * 100 if whole else 0.0


def build(conn: Connection) -> Dashboard:
    today = clock.today()
    rows = list(
        conn.execute(
            select(
                deals.c.stage,
                deals.c.value_cents,
                deals.c.probability,
                deals.c.close_date,
                organizations.c.industry,
            ).select_from(deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id))
        ).mappings()
    )

    # ---- 12 monthly buckets ----
    months = month_window(today)
    window_start, window_end = months[0], add_months(months[-1], 1)
    buckets: dict[date, dict[str, int]] = {m: {"revenue": 0, "won": 0, "lost": 0} for m in months}
    won_in_window = []
    for r in rows:
        closed = r["close_date"]
        if r["stage"] not in rules.CLOSED_STAGES or closed is None or not (window_start <= closed < window_end):
            continue
        bucket = buckets[closed.replace(day=1)]
        if r["stage"] == "won":
            bucket["revenue"] += r["value_cents"]
            bucket["won"] += 1
            won_in_window.append(r)
        else:
            bucket["lost"] += 1
    month_points = [
        MonthPoint(
            month=f"{m.year}-{m.month:02d}",
            label=MONTH_LABELS[m.month - 1],
            revenue_won=dollars(b["revenue"]),
            won_count=b["won"],
            lost_count=b["lost"],
        )
        for m, b in buckets.items()
    ]

    # ---- open pipeline and stages ----
    open_rows = [r for r in rows if r["stage"] in rules.OPEN_STAGES]
    open_cents = sum(r["value_cents"] for r in open_rows)
    expected_cents = sum(rules.expected_revenue_cents(r["value_cents"], r["probability"]) for r in open_rows)
    stages = []
    for stage in rules.OPEN_STAGES:
        in_stage = [r for r in open_rows if r["stage"] == stage]
        value = sum(r["value_cents"] for r in in_stage)
        stages.append(
            StageShare(
                stage=stage,
                count=len(in_stage),
                value=dollars(value),
                expected=dollars(
                    sum(rules.expected_revenue_cents(r["value_cents"], r["probability"]) for r in in_stage)
                ),
                share_pct=_pct(value, open_cents),
            )
        )

    # ---- funnel: value now at this stage or further, Lost left out (concern 7) ----
    funnel: list[FunnelStep] = []
    for i, stage in enumerate(rules.STAGES[:5]):
        cents = sum(r["value_cents"] for r in rows if r["stage"] != "lost" and rules.STAGES.index(r["stage"]) >= i)
        prev = funnel[-1].value if funnel else None
        funnel.append(
            FunnelStep(
                stage=stage, value=dollars(cents), carried_pct=None if prev is None else _pct(dollars(cents), prev)
            )
        )

    # ---- follow-ups (concern 13) ----
    follow_rows = conn.execute(
        activity_query()
        .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
        .order_by(activities.c.follow_up_date, activities.c.occurred_at, activities.c.id)
    ).mappings()
    follow_ups = []
    for r in follow_rows:
        days_until = (r["follow_up_date"] - today).days
        follow_ups.append(
            FollowUp(
                id=r["id"],
                type=r["type"],
                description=r["description"],
                follow_up_date=r["follow_up_date"],
                contact_id=r["contact_id"],
                contact_name=r["contact_name"],
                deal_id=r["deal_id"],
                deal_name=r["deal_name"],
                overdue=days_until < 0,
                days_overdue=max(0, -days_until),
                due_soon=0 <= days_until <= DUE_SOON_DAYS,
            )
        )
    overdue = [f for f in follow_ups if f.overdue]

    this_month, last_month = buckets[months[-1]]["revenue"], buckets[months[-2]]["revenue"]
    tiles = Tiles(
        open_value=dollars(open_cents),
        open_count=len(open_rows),
        expected_revenue=dollars(expected_cents),
        late_count=sum(1 for r in open_rows if rules.is_late(r["stage"], r["close_date"], today)),
        won_this_month=dollars(this_month),
        won_last_month=dollars(last_month),
        won_change_pct=(this_month - last_month) / last_month * 100 if last_month else None,
        overdue_count=len(overdue),
        oldest_overdue_days=max((f.days_overdue for f in overdue), default=None),
    )

    return Dashboard(
        today=today,
        tiles=tiles,
        months=month_points,
        stages=stages,
        funnel=funnel,
        industries=_industry_pie(won_in_window),
        follow_ups=follow_ups,
        recent=timeline.recent(conn, 10),
    )


def _industry_pie(won_rows) -> IndustryPie:
    """Revenue won by industry: top four plus Other (concern 16). Groups ignore case and outer spaces."""
    totals: dict[str | None, int] = defaultdict(int)
    spellings: dict[str, Counter] = defaultdict(Counter)
    for r in won_rows:
        raw = (r["industry"] or "").strip()
        key = raw.lower() or None
        totals[key] += r["value_cents"]
        if key:
            spellings[key][raw] += 1
    total = sum(totals.values())
    named = sorted(((k, v) for k, v in totals.items() if k is not None and v > 0), key=lambda kv: (-kv[1], kv[0]))
    top, rest = named[:TOP_INDUSTRIES], named[TOP_INDUSTRIES:]
    other = totals.get(None, 0) + sum(v for _, v in rest)

    def display(key: str) -> str:
        return min(spellings[key].items(), key=lambda sc: (-sc[1], sc[0]))[0]

    slices = [IndustrySlice(name=display(k), value=dollars(v), share_pct=_pct(v, total)) for k, v in top]
    if other:
        slices.append(IndustrySlice(name="Other", value=dollars(other), share_pct=_pct(other, total)))
    return IndustryPie(total=dollars(total), slices=slices)
