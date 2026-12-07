"""Contacts: CRUD, status filter, delete impact and delete with the shared-activity rule (R2.7, R4.2)."""

from sqlalchemy import Connection, delete, func, insert, select, update

from accountable import clock
from accountable.crm.schemas import ContactDeleteImpact, ContactDetail, ContactIn, ContactOut, OrganizationRef
from accountable.crm.services import timeline
from accountable.crm.services.common import check_ref, contact_out, contact_query, deal_out, deal_query, sort_deals
from accountable.crm.tables import activities, contacts, deals, organizations
from accountable.errors import NotFound


def list_all(conn: Connection, status: str | None = None) -> list[ContactOut]:
    query = contact_query().order_by(contacts.c.name)
    if status:
        query = query.where(contacts.c.status == status)
    return [contact_out(r) for r in conn.execute(query).mappings()]


def get_one(conn: Connection, contact_id: int) -> ContactOut:
    row = conn.execute(contact_query().where(contacts.c.id == contact_id)).mappings().first()
    if row is None:
        raise NotFound("Contact", contact_id)
    return contact_out(row)


def get_detail(conn: Connection, contact_id: int) -> ContactDetail:
    contact = get_one(conn, contact_id)
    org = (
        OrganizationRef(id=contact.organization_id, name=contact.organization_name or "")
        if contact.organization_id is not None
        else None
    )
    contact_deals = sort_deals(
        [deal_out(r) for r in conn.execute(deal_query().where(deals.c.contact_id == contact_id)).mappings()]
    )
    return ContactDetail(
        **contact.model_dump(),
        organization=org,
        deals=contact_deals,
        timeline=timeline.for_contact(conn, contact_id),
    )


def create(conn: Connection, data: ContactIn) -> ContactOut:
    check_ref(conn, organizations, data.organization_id, "organization_id", "organization")
    now = clock.now()
    new_id = conn.execute(
        insert(contacts).values(**data.model_dump(), created_at=now, updated_at=now).returning(contacts.c.id)
    ).scalar_one()
    return get_one(conn, new_id)


def update_one(conn: Connection, contact_id: int, data: ContactIn) -> ContactOut:
    get_one(conn, contact_id)
    check_ref(conn, organizations, data.organization_id, "organization_id", "organization")
    conn.execute(
        update(contacts).where(contacts.c.id == contact_id).values(**data.model_dump(), updated_at=clock.now())
    )
    return get_one(conn, contact_id)


def _only_here(contact_id: int):
    return (activities.c.contact_id == contact_id) & activities.c.deal_id.is_(None)


def _shared(contact_id: int):
    return (activities.c.contact_id == contact_id) & activities.c.deal_id.is_not(None)


def delete_impact(conn: Connection, contact_id: int) -> ContactDeleteImpact:
    get_one(conn, contact_id)

    def count(cond) -> int:
        return conn.execute(select(func.count()).select_from(activities).where(cond)).scalar_one()

    return ContactDeleteImpact(
        deals_kept=conn.execute(select(func.count()).where(deals.c.contact_id == contact_id)).scalar_one(),
        activities_deleted=count(_only_here(contact_id)),
        activities_kept=count(_shared(contact_id)),
    )


def delete_one(conn: Connection, contact_id: int) -> None:
    """Activities linked only here go first, so SET NULL never leaves one linked to nothing."""
    get_one(conn, contact_id)
    conn.execute(delete(activities).where(_only_here(contact_id)))
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
