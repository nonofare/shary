import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Group, GroupMember, User
from app.schemas.schemas import AddMemberRequest, GroupCreate, GroupOut, GroupUpdate, GroupWithMembers, MemberOut, UserOut

router = APIRouter(prefix="/groups", tags=["groups"])


def _get_group_or_404(group_id: uuid.UUID, db: Session) -> Group:
    group = db.get(Group, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group


@router.post("", response_model=GroupOut, status_code=201)
def create_group(payload: GroupCreate, db: Session = Depends(get_db)):
    group = Group(name=payload.name, description=payload.description)
    db.add(group)
    db.commit()
    db.refresh(group)
    return group


@router.get("", response_model=list[GroupWithMembers])
def list_groups(db: Session = Depends(get_db)):
    groups = db.query(Group).all()
    return [
        GroupWithMembers(
            id=g.id,
            name=g.name,
            description=g.description,
            created_at=g.created_at,
            members=[
                MemberOut(
                    id=m.user.id,
                    name=m.user.name,
                    email=m.user.email,
                    created_at=m.user.created_at,
                    joined_at=m.joined_at,
                )
                for m in g.members
            ],
        )
        for g in groups
    ]


@router.get("/{group_id}", response_model=GroupWithMembers)
def get_group(group_id: uuid.UUID, db: Session = Depends(get_db)):
    group = _get_group_or_404(group_id, db)
    return GroupWithMembers(
        id=group.id,
        name=group.name,
        description=group.description,
        created_at=group.created_at,
        members=[
            MemberOut(
                id=m.user.id,
                name=m.user.name,
                email=m.user.email,
                created_at=m.user.created_at,
                joined_at=m.joined_at,
            )
            for m in group.members
        ],
    )


@router.put("/{group_id}", response_model=GroupOut)
def update_group(group_id: uuid.UUID, payload: GroupUpdate, db: Session = Depends(get_db)):
    group = _get_group_or_404(group_id, db)
    group.name = payload.name
    group.description = payload.description
    db.commit()
    db.refresh(group)
    return group


@router.delete("/{group_id}", status_code=204)
def delete_group(group_id: uuid.UUID, db: Session = Depends(get_db)):
    group = _get_group_or_404(group_id, db)
    db.delete(group)
    db.commit()


@router.post("/{group_id}/members", response_model=UserOut, status_code=201)
def add_member(group_id: uuid.UUID, payload: AddMemberRequest, db: Session = Depends(get_db)):
    group = _get_group_or_404(group_id, db)
    user = db.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    existing = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group_id, GroupMember.user_id == payload.user_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="User already in group")
    db.add(GroupMember(group_id=group.id, user_id=user.id))
    db.commit()
    return user


@router.delete("/{group_id}/members/{user_id}", status_code=204)
def remove_member(group_id: uuid.UUID, user_id: uuid.UUID, db: Session = Depends(get_db)):
    _get_group_or_404(group_id, db)
    membership = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group_id, GroupMember.user_id == user_id)
        .first()
    )
    if not membership:
        raise HTTPException(status_code=404, detail="Member not found in group")
    db.delete(membership)
    db.commit()


@router.get("/{group_id}/members", response_model=list[MemberOut])
def list_members(group_id: uuid.UUID, db: Session = Depends(get_db)):
    group = _get_group_or_404(group_id, db)
    return [
        MemberOut(
            id=m.user.id,
            name=m.user.name,
            email=m.user.email,
            created_at=m.user.created_at,
            joined_at=m.joined_at,
        )
        for m in group.members
    ]
