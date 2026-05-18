from collections import defaultdict
from decimal import Decimal
from uuid import UUID

from app.models.models import Transaction


def compute_balance(transactions: list[Transaction]) -> dict[str, dict[UUID, Decimal]]:
    """
    Returns per-currency net balances: positive = owed money, negative = owes money.
    Net[user] = sum of amounts others owe them (as payer) - sum of their own shares.
    """
    net: dict[str, dict[UUID, Decimal]] = defaultdict(lambda: defaultdict(Decimal))

    for tx in transactions:
        currency = tx.currency
        for share in tx.shares:
            # share.user owes share.amount to payer
            net[currency][share.user_id] -= Decimal(str(share.amount))
            net[currency][tx.payer_id] += Decimal(str(share.amount))

    return {cur: dict(balances) for cur, balances in net.items()}


def simplify_debts(
    net_balances: dict[UUID, Decimal],
) -> list[tuple[UUID, UUID, Decimal]]:
    """
    Greedy debt simplification. Returns list of (debtor, creditor, amount).
    Minimises number of transfers.
    """
    creditors: list[list] = []
    debtors: list[list] = []

    for user_id, balance in net_balances.items():
        if balance > Decimal("0.001"):
            creditors.append([balance, user_id])
        elif balance < Decimal("-0.001"):
            debtors.append([-balance, user_id])

    creditors.sort(reverse=True)
    debtors.sort(reverse=True)

    transfers: list[tuple[UUID, UUID, Decimal]] = []

    while creditors and debtors:
        credit_amount, creditor = creditors[0]
        debt_amount, debtor = debtors[0]

        settled = min(credit_amount, debt_amount)
        settled = settled.quantize(Decimal("0.01"))

        transfers.append((debtor, creditor, settled))

        creditors[0][0] -= settled
        debtors[0][0] -= settled

        if creditors[0][0] < Decimal("0.01"):
            creditors.pop(0)
        if debtors[0][0] < Decimal("0.01"):
            debtors.pop(0)

    return transfers


def compute_group_balance(
    transactions: list[Transaction],
) -> tuple[list[tuple[UUID, UUID, Decimal, str]], dict[str, dict[UUID, Decimal]]]:
    """
    Returns (transfers_with_currency, per_currency_net_balances).
    transfers_with_currency: list of (from, to, amount, currency)
    """
    per_currency = compute_balance(transactions)
    all_transfers: list[tuple[UUID, UUID, Decimal, str]] = []

    for currency, net in per_currency.items():
        simplified = simplify_debts(net)
        for debtor, creditor, amount in simplified:
            all_transfers.append((debtor, creditor, amount, currency))

    return all_transfers, per_currency
