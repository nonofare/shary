from decimal import Decimal
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.services.balance import compute_balance, compute_group_balance, simplify_debts


def make_share(user_id, amount):
    return SimpleNamespace(user_id=user_id, amount=Decimal(str(amount)))


def make_tx(payer_id, currency, shares):
    return SimpleNamespace(payer_id=payer_id, currency=currency, shares=shares)


asia = uuid4()
basia = uuid4()
kasia = uuid4()


def test_single_transaction_asia_pays():
    shares = [
        make_share(asia, "20.00"),
        make_share(basia, "25.00"),
        make_share(kasia, "22.50"),
    ]
    tx = make_tx(asia, "PLN", shares)
    net = compute_balance([tx])["PLN"]

    assert net[basia] == Decimal("-25.00")
    assert net[kasia] == Decimal("-22.50")
    assert net[asia] == Decimal("47.50")


def test_simplify_debts_verification_case():
    net = {
        asia: Decimal("47.50"),
        basia: Decimal("-25.00"),
        kasia: Decimal("-22.50"),
    }
    transfers = simplify_debts(net)
    assert len(transfers) == 2

    amounts = {(frm, to): amt for frm, to, amt in transfers}
    assert amounts[(basia, asia)] == Decimal("25.00")
    assert amounts[(kasia, asia)] == Decimal("22.50")


def test_zero_balance_no_transfers():
    shares = [make_share(asia, "10.00"), make_share(basia, "10.00")]
    tx1 = make_tx(asia, "PLN", [make_share(basia, "10.00")])
    tx2 = make_tx(basia, "PLN", [make_share(asia, "10.00")])
    net = compute_balance([tx1, tx2])["PLN"]

    transfers = simplify_debts(net)
    assert transfers == []


def test_multi_currency():
    shares_pln = [make_share(asia, "50.00"), make_share(basia, "50.00")]
    shares_eur = [make_share(asia, "20.00"), make_share(basia, "20.00")]

    tx_pln = make_tx(asia, "PLN", [make_share(basia, "50.00")])
    tx_eur = make_tx(basia, "EUR", [make_share(asia, "20.00")])

    transfers, per_currency = compute_group_balance([tx_pln, tx_eur])

    currencies = {t[3] for t in transfers}
    assert "PLN" in currencies
    assert "EUR" in currencies


def test_three_way_split_minimises_transfers():
    a, b, c = uuid4(), uuid4(), uuid4()
    # a paid 90, split equally
    tx = make_tx(a, "PLN", [
        make_share(a, "30.00"),
        make_share(b, "30.00"),
        make_share(c, "30.00"),
    ])
    net = compute_balance([tx])["PLN"]
    transfers = simplify_debts(net)

    assert len(transfers) == 2
    total_transferred = sum(t[2] for t in transfers)
    assert total_transferred == Decimal("60.00")
