from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from accountable.crm.schemas import OrganizationDeleteImpact, OrganizationDetail, OrganizationIn, OrganizationOut
from accountable.crm.services import organizations as svc
from accountable.db import get_connection

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=list[OrganizationOut])
def list_organizations(conn: Connection = Depends(get_connection)):
    return svc.list_all(conn)


@router.post("", response_model=OrganizationOut, status_code=201)
def create_organization(body: OrganizationIn, conn: Connection = Depends(get_connection)):
    return svc.create(conn, body)


@router.get("/{org_id}", response_model=OrganizationDetail)
def get_organization(org_id: int, conn: Connection = Depends(get_connection)):
    return svc.get_detail(conn, org_id)


@router.put("/{org_id}", response_model=OrganizationOut)
def update_organization(org_id: int, body: OrganizationIn, conn: Connection = Depends(get_connection)):
    return svc.update_one(conn, org_id, body)


@router.get("/{org_id}/delete-impact", response_model=OrganizationDeleteImpact)
def organization_delete_impact(org_id: int, conn: Connection = Depends(get_connection)):
    return svc.delete_impact(conn, org_id)


@router.delete("/{org_id}", status_code=204, response_class=Response)
def delete_organization(org_id: int, conn: Connection = Depends(get_connection)):
    svc.delete_one(conn, org_id)
