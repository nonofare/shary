import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, EmailStr, field_validator


# ── Users ──────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    name: str
    email: EmailStr | None = None


class UserOut(BaseModel):
    id: uuid.UUID
    name: str
    email: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    name: str
    email: EmailStr | None = None


# ── Groups ─────────────────────────────────────────────────────────────────────

class GroupCreate(BaseModel):
    name: str
    description: str | None = None


class GroupOut(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class MemberOut(UserOut):
    joined_at: datetime


class GroupWithMembers(GroupOut):
    members: list[MemberOut] = []


class GroupUpdate(BaseModel):
    name: str
    description: str | None = None


# ── Group Members ──────────────────────────────────────────────────────────────

class AddMemberRequest(BaseModel):
    user_id: uuid.UUID


# ── Transactions ───────────────────────────────────────────────────────────────

class ShareIn(BaseModel):
    user_id: uuid.UUID
    amount: Decimal

    @field_validator("amount")
    @classmethod
    def amount_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("amount must be positive")
        return v


class TransactionCreate(BaseModel):
    payer_id: uuid.UUID
    description: str
    currency: str
    date: date
    shares: list[ShareIn]

    @field_validator("currency")
    @classmethod
    def currency_upper(cls, v: str) -> str:
        v = v.strip().upper()
        if len(v) != 3:
            raise ValueError("currency must be a 3-letter ISO 4217 code")
        return v

    @field_validator("shares")
    @classmethod
    def shares_not_empty(cls, v: list[ShareIn]) -> list[ShareIn]:
        if not v:
            raise ValueError("shares must not be empty")
        return v


class ShareOut(BaseModel):
    user_id: uuid.UUID
    amount: Decimal

    model_config = {"from_attributes": True}


class TransactionOut(BaseModel):
    id: uuid.UUID
    group_id: uuid.UUID
    payer_id: uuid.UUID
    description: str
    currency: str
    total_amount: Decimal
    date: date
    created_at: datetime
    shares: list[ShareOut] = []

    model_config = {"from_attributes": True}


# ── User Groups Summary ────────────────────────────────────────────────────────

class UserGroupBalance(BaseModel):
    currency: str
    amount: Decimal  # positive = owed to user, negative = user owes


class UserGroupSummary(BaseModel):
    group_id: uuid.UUID
    group_name: str
    group_description: str | None
    balances: list[UserGroupBalance]


# ── Balance ────────────────────────────────────────────────────────────────────

class RawBalance(BaseModel):
    user_id: uuid.UUID
    balance: Decimal


class Transfer(BaseModel):
    from_user_id: uuid.UUID
    to_user_id: uuid.UUID
    amount: Decimal
    currency: str


class BalanceOut(BaseModel):
    transfers: list[Transfer]
    raw_balances: list[RawBalance]
