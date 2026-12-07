"""Deals: CRUD, stage rules, board moves, delete impact and delete (R2.1 to R2.3, R2.8, R5.3)."""

from sqlalchemy import Connection, delete, func, insert, select, update

from accountable import clock
from accountable.crm import rules
from accountable.crm.schemas import DealDeleteImpact, DealDetail, DealIn, DealOut, DealUpdate
from accountable.crm.services import timeline
from accountable.crm.services.common import check_ref, deal_out, deal_query, sort_deals
from accountable.crm.tables import activities, contacts, deals, organizations, stage_events
from accountable.errors import NotFound


def list_all(conn: Connection) -> list[DealOut]:
    return sort_deals([deal_out(r) for r in conn.execute(deal_query()).mappings()])


def get_one(conn: Connection, deal_id: int) -> DealOut:
    row = conn.execute(deal_query().where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise NotFound("Deal", deal_id)
    return deal_out(row)


def get_detail(conn: Connection, deal_id: int) -> DealDetail:
    return DealDetail(**get_one(conn, deal_id).model_dump(), timeline=timeline.for_deal(conn, deal_id))


def _column_ids(conn: Connection, stage: str, exclude: int | None = None) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    if exclude is not None:
        query = query.where(deals.c.id != exclude)
    return list(conn.execute(query).scalars())


def _renumber(conn: Connection, ids: list[int]) -> None:
    """Positions become 0..n-1 in the given order (Risk 5)."""
    for pos, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=pos))


def _record_stage_event(conn: Connection, deal_id: int, from_stage: str, to_stage: str) -> None:
    conn.execute(
        insert(stage_events).values(deal_id=deal_id, from_stage=from_stage, to_stage=to_stage, occurred_at=clock.now())
    )


def _check_refs(conn: Connection, data: DealIn | DealUpdate) -> None:
    check_ref(conn, organizations, data.organization_id, "organization_id", "organization")
    check_ref(conn, contacts, data.contact_id, "contact_id", "contact")


def create(conn: Connection, data: DealIn) -> DealOut:
    """A new deal starts at the top of its column, with its stage's probability unless one is given."""
    _check_refs(conn, data)
    probability = data.probability if data.probability is not None else rules.DEFAULT_PROBABILITY[data.stage]
    close_date = data.close_date
    if close_date is None and data.stage in rules.CLOSED_STAGES:
        close_date = clock.today()
    now = clock.now()
    new_id = conn.execute(
        insert(deals)
        .values(
            name=data.name,
            organization_id=data.organization_id,
            contact_id=data.contact_id,
            stage=data.stage,
            value_cents=rules.dollars_to_cents(data.value),
            probability=probability,
            close_date=close_date,
            position=-1,
            created_at=now,
            updated_at=now,
        )
        .returning(deals.c.id)
    ).scalar_one()
    _renumber(conn, [new_id, *_column_ids(conn, data.stage, exclude=new_id)])
    return get_one(conn, new_id)


def update_one(conn: Connection, deal_id: int, data: DealUpdate) -> DealOut:
    """Applies R2.2. Probability or close date sent in the same save win over the automatic values (concern 12)."""
    current = get_one(conn, deal_id)
    _check_refs(conn, data)
    sent = data.model_fields_set
    stage_changed = data.stage != current.stage

    if "probability" in sent and data.probability is not None:
        probability = data.probability
    elif stage_changed:
        probability = rules.DEFAULT_PROBABILITY[data.stage]
    else:
        probability = current.probability

    if "close_date" in sent:
        close_date = data.close_date
    elif stage_changed and data.stage in rules.CLOSED_STAGES:
        close_date = clock.today()
    else:
        close_date = current.close_date

    conn.execute(
        update(deals)
        .where(deals.c.id == deal_id)
        .values(
            name=data.name,
            organization_id=data.organization_id,
            contact_id=data.contact_id,
            stage=data.stage,
            value_cents=rules.dollars_to_cents(data.value),
            probability=probability,
            close_date=close_date,
            updated_at=clock.now(),
        )
    )
    if stage_changed:
        _record_stage_event(conn, deal_id, current.stage, data.stage)
        _renumber(conn, _column_ids(conn, current.stage))
        _renumber(conn, [deal_id, *_column_ids(conn, data.stage, exclude=deal_id)])  # top of the column (concern 14)
    return get_one(conn, deal_id)


def move(conn: Connection, deal_id: int, stage: str, index: int) -> DealOut:
    """Board drop: put the deal at `index` in `stage`. A stage change applies R2.2; a reorder keeps the probability."""
    current = get_one(conn, deal_id)
    target = _column_ids(conn, stage, exclude=deal_id)
    target.insert(min(index, len(target)), deal_id)

    if stage != current.stage:
        values = {"stage": stage, "probability": rules.DEFAULT_PROBABILITY[stage], "updated_at": clock.now()}
        if stage in rules.CLOSED_STAGES:
            values["close_date"] = clock.today()
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
        _record_stage_event(conn, deal_id, current.stage, stage)
        _renumber(conn, _column_ids(conn, current.stage))
    _renumber(conn, target)
    return get_one(conn, deal_id)


def _only_here(deal_id: int):
    return (activities.c.deal_id == deal_id) & activities.c.contact_id.is_(None)


def _shared(deal_id: int):
    return (activities.c.deal_id == deal_id) & activities.c.contact_id.is_not(None)


def delete_impact(conn: Connection, deal_id: int) -> DealDeleteImpact:
    get_one(conn, deal_id)

    def count(table, cond) -> int:
        return conn.execute(select(func.count()).select_from(table).where(cond)).scalar_one()

    return DealDeleteImpact(
        stage_events_deleted=count(stage_events, stage_events.c.deal_id == deal_id),
        activities_deleted=count(activities, _only_here(deal_id)),
        activities_kept=count(activities, _shared(deal_id)),
    )


def delete_one(conn: Connection, deal_id: int) -> None:
    """Stage events cascade; activities linked only here go first; shared ones stay on the contact."""
    current = get_one(conn, deal_id)
    conn.execute(delete(activities).where(_only_here(deal_id)))
    conn.execute(delete(stage_events).where(stage_events.c.deal_id == deal_id))
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    _renumber(conn, _column_ids(conn, current.stage))
