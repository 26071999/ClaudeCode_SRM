"""Activities: create, edit, delete and the Done toggle. Each needs a contact or a deal."""

from sqlalchemy import Connection, delete, insert, update

from accountable import clock
from accountable.crm.schemas import ActivityIn, ActivityOut
from accountable.crm.services.common import activity_out, activity_query, check_ref
from accountable.crm.tables import activities, contacts, deals
from accountable.errors import NotFound


def get_one(conn: Connection, activity_id: int) -> ActivityOut:
    row = conn.execute(activity_query().where(activities.c.id == activity_id)).mappings().first()
    if row is None:
        raise NotFound("Activity", activity_id)
    return activity_out(row)


def _check_refs(conn: Connection, data: ActivityIn) -> None:
    check_ref(conn, contacts, data.contact_id, "contact_id", "contact")
    check_ref(conn, deals, data.deal_id, "deal_id", "deal")


def create(conn: Connection, data: ActivityIn) -> ActivityOut:
    _check_refs(conn, data)
    now = clock.now()
    new_id = conn.execute(
        insert(activities).values(**data.model_dump(), created_at=now, updated_at=now).returning(activities.c.id)
    ).scalar_one()
    return get_one(conn, new_id)


def update_one(conn: Connection, activity_id: int, data: ActivityIn) -> ActivityOut:
    get_one(conn, activity_id)
    _check_refs(conn, data)
    conn.execute(
        update(activities).where(activities.c.id == activity_id).values(**data.model_dump(), updated_at=clock.now())
    )
    return get_one(conn, activity_id)


def set_done(conn: Connection, activity_id: int, done: bool) -> ActivityOut:
    get_one(conn, activity_id)
    conn.execute(update(activities).where(activities.c.id == activity_id).values(done=done, updated_at=clock.now()))
    return get_one(conn, activity_id)


def delete_one(conn: Connection, activity_id: int) -> None:
    get_one(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
