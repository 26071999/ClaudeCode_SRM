from fastapi import APIRouter, Response

from accountable.crm.schemas import ActivityDone, ActivityIn, ActivityOut
from accountable.crm.services import activities as svc
from accountable.db import DbConnection

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", response_model=ActivityOut, status_code=201)
def create_activity(body: ActivityIn, conn: DbConnection):
    return svc.create(conn, body)


@router.put("/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: int, body: ActivityIn, conn: DbConnection):
    return svc.update_one(conn, activity_id, body)


@router.patch("/{activity_id}", response_model=ActivityOut)
def set_activity_done(activity_id: int, body: ActivityDone, conn: DbConnection):
    return svc.set_done(conn, activity_id, body.done)


@router.delete("/{activity_id}", status_code=204, response_class=Response)
def delete_activity(activity_id: int, conn: DbConnection):
    svc.delete_one(conn, activity_id)
