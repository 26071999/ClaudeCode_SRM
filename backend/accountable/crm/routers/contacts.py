from fastapi import APIRouter, Response

from accountable.crm.rules import ContactStatus
from accountable.crm.schemas import ContactDeleteImpact, ContactDetail, ContactIn, ContactOut
from accountable.crm.services import contacts as svc
from accountable.db import DbConnection

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactOut])
def list_contacts(conn: DbConnection, status: ContactStatus | None = None):
    return svc.list_all(conn, status)


@router.post("", response_model=ContactOut, status_code=201)
def create_contact(body: ContactIn, conn: DbConnection):
    return svc.create(conn, body)


@router.get("/{contact_id}", response_model=ContactDetail)
def get_contact(contact_id: int, conn: DbConnection):
    return svc.get_detail(conn, contact_id)


@router.put("/{contact_id}", response_model=ContactOut)
def update_contact(contact_id: int, body: ContactIn, conn: DbConnection):
    return svc.update_one(conn, contact_id, body)


@router.get("/{contact_id}/delete-impact", response_model=ContactDeleteImpact)
def contact_delete_impact(contact_id: int, conn: DbConnection):
    return svc.delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204, response_class=Response)
def delete_contact(contact_id: int, conn: DbConnection):
    svc.delete_one(conn, contact_id)
