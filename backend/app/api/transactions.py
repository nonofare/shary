import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Group, GroupMember, Transaction, TransactionShare
from app.schemas.schemas import TransactionCreate, TransactionOut

router = APIRouter(prefix="/groups", tags=["transactions"])


def _get_group_or_404(group_id: uuid.UUID, db: Session) -> Group:
    group = db.get(Group, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group


def _member_ids(group: Group) -> set[uuid.UUID]:
    return {m.user_id for m in group.members}


@router.post("/{group_id}/transactions", response_model=TransactionOut, status_code=201)
def create_transaction(
    group_id: uuid.UUID, payload: TransactionCreate, db: Session = Depends(get_db)
):
    group = _get_group_or_404(group_id, db)
    members = _member_ids(group)

    if payload.payer_id not in members:
        raise HTTPException(status_code=422, detail="Payer is not a group member")

    share_user_ids = {s.user_id for s in payload.shares}
    if not share_user_ids.issubset(members):
        raise HTTPException(status_code=422, detail="Some share participants are not group members")

    total = sum(s.amount for s in payload.shares)

    tx = Transaction(
        group_id=group_id,
        payer_id=payload.payer_id,
        description=payload.description,
        currency=payload.currency,
        total_amount=total,
        date=payload.date,
    )
    db.add(tx)
    db.flush()

    for share in payload.shares:
        db.add(TransactionShare(transaction_id=tx.id, user_id=share.user_id, amount=share.amount))

    db.commit()
    db.refresh(tx)
    return tx


@router.get("/{group_id}/transactions", response_model=list[TransactionOut])
def list_transactions(group_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_group_or_404(group_id, db)
    return db.query(Transaction).filter(Transaction.group_id == group_id).all()


@router.get("/{group_id}/transactions/{tx_id}", response_model=TransactionOut)
def get_transaction(group_id: uuid.UUID, tx_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_group_or_404(group_id, db)
    tx = db.query(Transaction).filter(Transaction.id == tx_id, Transaction.group_id == group_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return tx


@router.put("/{group_id}/transactions/{tx_id}", response_model=TransactionOut)
def update_transaction(
    group_id: uuid.UUID, tx_id: uuid.UUID, payload: TransactionCreate, db: Session = Depends(get_db)
):
    group = _get_group_or_404(group_id, db)
    members = _member_ids(group)

    tx = db.query(Transaction).filter(Transaction.id == tx_id, Transaction.group_id == group_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if payload.payer_id not in members:
        raise HTTPException(status_code=422, detail="Payer is not a group member")

    share_user_ids = {s.user_id for s in payload.shares}
    if not share_user_ids.issubset(members):
        raise HTTPException(status_code=422, detail="Some share participants are not group members")

    tx.payer_id = payload.payer_id
    tx.description = payload.description
    tx.currency = payload.currency
    tx.total_amount = sum(s.amount for s in payload.shares)
    tx.date = payload.date

    for share in tx.shares:
        db.delete(share)
    db.flush()

    for share in payload.shares:
        db.add(TransactionShare(transaction_id=tx.id, user_id=share.user_id, amount=share.amount))

    db.commit()
    db.refresh(tx)
    return tx


@router.delete("/{group_id}/transactions/{tx_id}", status_code=204)
def delete_transaction(group_id: uuid.UUID, tx_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_group_or_404(group_id, db)
    tx = db.query(Transaction).filter(Transaction.id == tx_id, Transaction.group_id == group_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(tx)
    db.commit()
