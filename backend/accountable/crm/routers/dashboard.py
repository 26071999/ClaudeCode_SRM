from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from accountable.crm.schemas import Dashboard
from accountable.crm.services import dashboard as svc
from accountable.db import get_connection

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=Dashboard)
def get_dashboard(conn: Connection = Depends(get_connection)):
    return svc.build(conn)
