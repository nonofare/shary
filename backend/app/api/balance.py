import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Group, Transaction
from app.schemas.schemas import BalanceOut, RawBalance, Transfer
from app.services.balance import compute_group_balance

router = APIRouter(prefix="/groups", tags=["balance"])


@router.get("/{group_id}/balance", response_model=BalanceOut)
def get_balance(group_id: uuid.UUID, db: Session = Depends(get_db)):
    group = db.get(Group, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    transactions = db.query(Transaction).filter(Transaction.group_id == group_id).all()
    transfers_raw, per_currency = compute_group_balance(transactions)

    transfers = [
        Transfer(from_user_id=frm, to_user_id=to, amount=amt, currency=cur)
        for frm, to, amt, cur in transfers_raw
    ]

    raw_balances: list[RawBalance] = []
    for currency, net in per_currency.items():
        for user_id, balance in net.items():
            raw_balances.append(RawBalance(user_id=user_id, balance=balance))

    return BalanceOut(transfers=transfers, raw_balances=raw_balances)
