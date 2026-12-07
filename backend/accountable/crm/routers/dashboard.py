from fastapi import APIRouter

from accountable.crm.schemas import Dashboard
from accountable.crm.services import dashboard as svc
from accountable.db import DbConnection

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=Dashboard)
def get_dashboard(conn: DbConnection):
    return svc.build(conn)
