"""Small query helpers shared by the CRM services: joined selects and row-to-model conversion."""

from sqlalchemy import Connection, select

from accountable import clock
from accountable.crm import rules
from accountable.crm.schemas import ActivityOut, ContactOut, DealOut
from accountable.crm.tables import activities, contacts, deals, organizations
from accountable.errors import FieldError


def deal_query():
    return select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
    ).select_from(
        deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
            contacts, deals.c.contact_id == contacts.c.id
        )
    )


def deal_out(row) -> DealOut:
    today = clock.today()
    return DealOut(
        id=row["id"],
        name=row["name"],
        organization_id=row["organization_id"],
        organization_name=row["organization_name"],
        contact_id=row["contact_id"],
        contact_name=row["contact_name"],
        stage=row["stage"],
        value=rules.cents_to_dollars(row["value_cents"]),
        probability=row["probability"],
        close_date=row["close_date"],
        position=row["position"],
        expected_revenue=rules.cents_to_dollars(rules.expected_revenue_cents(row["value_cents"], row["probability"])),
        is_late=rules.is_late(row["stage"], row["close_date"], today),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def sort_deals(items: list[DealOut]) -> list[DealOut]:
    """Board order: stage order, then position."""
    return sorted(items, key=lambda d: (rules.STAGES.index(d.stage), d.position, d.id))


def contact_query():
    return select(contacts, organizations.c.name.label("organization_name")).select_from(
        contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
    )


def contact_out(row) -> ContactOut:
    return ContactOut(**{k: row[k] for k in ContactOut.model_fields})


def activity_query():
    return select(
        activities,
        contacts.c.name.label("contact_name"),
        deals.c.name.label("deal_name"),
    ).select_from(
        activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
            deals, activities.c.deal_id == deals.c.id
        )
    )


def activity_out(row) -> ActivityOut:
    return ActivityOut(**{k: row[k] for k in ActivityOut.model_fields})


def check_ref(conn: Connection, table, record_id: int | None, field: str, label: str) -> None:
    """A linked record must exist, or the field gets a clear 422 instead of a database error."""
    if record_id is None:
        return
    if conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
        raise FieldError(field, f"That {label} no longer exists")
