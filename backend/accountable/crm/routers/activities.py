from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from accountable.crm.schemas import ActivityDone, ActivityIn, ActivityOut
from accountable.crm.services import activities as svc
from accountable.db import get_connection

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", response_model=ActivityOut, status_code=201)
def create_activity(body: ActivityIn, conn: Connection = Depends(get_connection)):
    return svc.create(conn, body)


@router.put("/{activity_id}", response_model=ActivityOut)
def update_activity(activity_id: int, body: ActivityIn, conn: Connection = Depends(get_connection)):
    return svc.update_one(conn, activity_id, body)


@router.patch("/{activity_id}", response_model=ActivityOut)
def set_activity_done(activity_id: int, body: ActivityDone, conn: Connection = Depends(get_connection)):
    return svc.set_done(conn, activity_id, body.done)


@router.delete("/{activity_id}", status_code=204, response_class=Response)
def delete_activity(activity_id: int, conn: Connection = Depends(get_connection)):
    svc.delete_one(conn, activity_id)
