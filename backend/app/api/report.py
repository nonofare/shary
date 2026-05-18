import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Group, Transaction
from app.services.report import generate_group_report

router = APIRouter(prefix="/groups", tags=["report"])


@router.get("/{group_id}/report")
def get_report(group_id: uuid.UUID, db: Session = Depends(get_db)):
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
