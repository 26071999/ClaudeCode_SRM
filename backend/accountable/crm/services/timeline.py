"""Timelines: activities and stage events merged, newest first (R4.4)."""

from sqlalchemy import Connection, select

from accountable.crm import rules
from accountable.crm.schemas import TimelineItem
from accountable.crm.services.common import activity_query
from accountable.crm.tables import activities, contacts, deals, stage_events


def _activity_item(row) -> TimelineItem:
    return TimelineItem(
        kind="activity",
        id=row["id"],
        type=row["type"],
        description=row["description"],
        occurred_at=row["occurred_at"],
        contact_id=row["contact_id"],
        contact_name=row["contact_name"],
        deal_id=row["deal_id"],
        deal_name=row["deal_name"],
        follow_up_date=row["follow_up_date"],
        done=row["done"],
    )


def stage_event_query():
    return select(
        stage_events,
        deals.c.name.label("deal_name"),
        deals.c.contact_id.label("contact_id"),
        contacts.c.name.label("contact_name"),
    ).select_from(
        stage_events.join(deals, stage_events.c.deal_id == deals.c.id).outerjoin(
            contacts, deals.c.contact_id == contacts.c.id
        )
    )


def stage_item(row) -> TimelineItem:
    return TimelineItem(
        kind="stage",
        id=row["id"],
        type="stage",
        description=rules.stage_move_text(row["from_stage"], row["to_stage"]),
        occurred_at=row["occurred_at"],
        contact_id=row["contact_id"],
        contact_name=row["contact_name"],
        deal_id=row["deal_id"],
        deal_name=row["deal_name"],
        from_stage=row["from_stage"],
        to_stage=row["to_stage"],
    )


def newest_first(items: list[TimelineItem]) -> list[TimelineItem]:
    return sorted(items, key=lambda i: (i.occurred_at, i.kind == "stage", i.id), reverse=True)


def for_deal(conn: Connection, deal_id: int) -> list[TimelineItem]:
    acts = conn.execute(activity_query().where(activities.c.deal_id == deal_id)).mappings()
    events = conn.execute(stage_event_query().where(stage_events.c.deal_id == deal_id)).mappings()
    return newest_first([_activity_item(r) for r in acts] + [stage_item(r) for r in events])


def for_contact(conn: Connection, contact_id: int) -> list[TimelineItem]:
    """The contact's activities, plus stage moves of deals where they are the main contact."""
    acts = conn.execute(activity_query().where(activities.c.contact_id == contact_id)).mappings()
    events = conn.execute(stage_event_query().where(deals.c.contact_id == contact_id)).mappings()
    return newest_first([_activity_item(r) for r in acts] + [stage_item(r) for r in events])


def recent(conn: Connection, limit: int = 10) -> list[TimelineItem]:
    acts = conn.execute(activity_query().order_by(activities.c.occurred_at.desc()).limit(limit)).mappings()
    events = conn.execute(stage_event_query().order_by(stage_events.c.occurred_at.desc()).limit(limit)).mappings()
    return newest_first([_activity_item(r) for r in acts] + [stage_item(r) for r in events])[:limit]
