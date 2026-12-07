"""Organizations: CRUD with counts, delete impact and delete (R2.6, R3.7, R4.1)."""

from sqlalchemy import Connection, delete, func, insert, select, update

from accountable import clock
from accountable.crm import rules
from accountable.crm.schemas import (
    OrganizationDeleteImpact,
    OrganizationDetail,
    OrganizationIn,
    OrganizationOut,
)
from accountable.crm.services.common import contact_out, contact_query, deal_out, deal_query, sort_deals
from accountable.crm.tables import contacts, deals, organizations
from accountable.errors import NotFound


def _rows(conn: Connection, org_id: int | None = None) -> list[OrganizationOut]:
    contact_counts = (
        select(contacts.c.organization_id.label("org_id"), func.count().label("n"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id.label("org_id"),
            func.count().label("n"),
            func.sum(deals.c.value_cents).label("cents"),
        )
        .where(deals.c.stage.in_(rules.OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(contact_counts.c.n, 0).label("contact_count"),
            func.coalesce(open_deals.c.n, 0).label("open_deal_count"),
            func.coalesce(open_deals.c.cents, 0).label("open_cents"),
        )
        .select_from(
            organizations.outerjoin(contact_counts, contact_counts.c.org_id == organizations.c.id).outerjoin(
                open_deals, open_deals.c.org_id == organizations.c.id
            )
        )
        .order_by(organizations.c.name)
    )
    if org_id is not None:
        query = query.where(organizations.c.id == org_id)
    return [
        OrganizationOut(
            id=r["id"],
            name=r["name"],
            website=r["website"],
            industry=r["industry"],
            notes=r["notes"],
            contact_count=r["contact_count"],
            open_deal_count=r["open_deal_count"],
            open_value=rules.cents_to_dollars(r["open_cents"]),
            created_at=r["created_at"],
            updated_at=r["updated_at"],
        )
        for r in conn.execute(query).mappings()
    ]


def list_all(conn: Connection) -> list[OrganizationOut]:
    return _rows(conn)


def get_one(conn: Connection, org_id: int) -> OrganizationOut:
    found = _rows(conn, org_id)
    if not found:
        raise NotFound("Organization", org_id)
    return found[0]


def get_detail(conn: Connection, org_id: int) -> OrganizationDetail:
    org = get_one(conn, org_id)
    org_contacts = [
        contact_out(r)
        for r in conn.execute(
            contact_query().where(contacts.c.organization_id == org_id).order_by(contacts.c.name)
        ).mappings()
    ]
    org_deals = sort_deals(
        [deal_out(r) for r in conn.execute(deal_query().where(deals.c.organization_id == org_id)).mappings()]
    )
    return OrganizationDetail(**org.model_dump(), contacts=org_contacts, deals=org_deals)


def create(conn: Connection, data: OrganizationIn) -> OrganizationOut:
    now = clock.now()
    new_id = conn.execute(
        insert(organizations).values(**data.model_dump(), created_at=now, updated_at=now).returning(organizations.c.id)
    ).scalar_one()
    return get_one(conn, new_id)


def update_one(conn: Connection, org_id: int, data: OrganizationIn) -> OrganizationOut:
    get_one(conn, org_id)
    conn.execute(
        update(organizations).where(organizations.c.id == org_id).values(**data.model_dump(), updated_at=clock.now())
    )
    return get_one(conn, org_id)


def delete_impact(conn: Connection, org_id: int) -> OrganizationDeleteImpact:
    get_one(conn, org_id)
    n_contacts = conn.execute(select(func.count()).where(contacts.c.organization_id == org_id)).scalar_one()
    n_deals = conn.execute(select(func.count()).where(deals.c.organization_id == org_id)).scalar_one()
    return OrganizationDeleteImpact(contacts_kept=n_contacts, deals_kept=n_deals)


def delete_one(conn: Connection, org_id: int) -> None:
    """Contacts and deals stay, with no organization (ON DELETE SET NULL)."""
    get_one(conn, org_id)
    conn.execute(delete(organizations).where(organizations.c.id == org_id))
