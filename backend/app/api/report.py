import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Group, Transaction, User
from app.services.report import generate_group_report, generate_transaction_report, generate_user_report

router = APIRouter(prefix="/groups", tags=["report"])
users_router = APIRouter(prefix="/users", tags=["report"])


@router.get("/{group_id}/report")
def get_group_report(group_id: uuid.UUID, db: Session = Depends(get_db)):
    group = db.get(Group, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    members = [m.user for m in group.members]
    transactions = db.query(Transaction).filter(Transaction.group_id == group_id).all()

    pdf_bytes = generate_group_report(group, members, transactions)
    filename = f"shary-{group.name.replace(' ', '_')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{group_id}/transactions/{tx_id}/report")
def get_transaction_report(group_id: uuid.UUID, tx_id: uuid.UUID, db: Session = Depends(get_db)):
    group = db.get(Group, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    tx = db.query(Transaction).filter(Transaction.id == tx_id, Transaction.group_id == group_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    members = [m.user for m in group.members]
    pdf_bytes = generate_transaction_report(tx, group, members)
    filename = f"shary-tx-{tx.description[:30].replace(' ', '_')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@users_router.get("/{user_id}/report")
def get_user_report(user_id: uuid.UUID, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    group_data = []
    for membership in user.memberships:
        group = membership.group
        members = [m.user for m in group.members]
        transactions = db.query(Transaction).filter(Transaction.group_id == group.id).all()
        group_data.append((group, members, transactions))

    pdf_bytes = generate_user_report(user, group_data)
    filename = f"shary-user-{user.name.replace(' ', '_')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
