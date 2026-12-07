from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from accountable.crm.schemas import DealDeleteImpact, DealDetail, DealIn, DealMove, DealOut, DealUpdate
from accountable.crm.services import deals as svc
from accountable.db import get_connection

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("", response_model=list[DealOut])
def list_deals(conn: Connection = Depends(get_connection)):
    return svc.list_all(conn)


@router.post("", response_model=DealOut, status_code=201)
def create_deal(body: DealIn, conn: Connection = Depends(get_connection)):
    return svc.create(conn, body)


@router.get("/{deal_id}", response_model=DealDetail)
def get_deal(deal_id: int, conn: Connection = Depends(get_connection)):
    return svc.get_detail(conn, deal_id)


@router.put("/{deal_id}", response_model=DealOut)
def update_deal(deal_id: int, body: DealUpdate, conn: Connection = Depends(get_connection)):
    return svc.update_one(conn, deal_id, body)


@router.post("/{deal_id}/move", response_model=DealOut)
def move_deal(deal_id: int, body: DealMove, conn: Connection = Depends(get_connection)):
    return svc.move(conn, deal_id, body.stage, body.index)


@router.get("/{deal_id}/delete-impact", response_model=DealDeleteImpact)
def deal_delete_impact(deal_id: int, conn: Connection = Depends(get_connection)):
    return svc.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204, response_class=Response)
def delete_deal(deal_id: int, conn: Connection = Depends(get_connection)):
    svc.delete_one(conn, deal_id)
