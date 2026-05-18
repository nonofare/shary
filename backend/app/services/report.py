from collections import defaultdict
from decimal import Decimal
from io import BytesIO
from datetime import datetime
from uuid import UUID

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

from app.models.models import Group, Transaction, User
from app.services.balance import compute_balance, simplify_debts


# ── colour palette ─────────────────────────────────────────────────────────────
C_HEADER  = colors.HexColor("#4f46e5")
C_SUBHEAD = colors.HexColor("#e0e7ff")
C_POS     = colors.HexColor("#d1fae5")  # creditor row bg
C_NEG     = colors.HexColor("#fee2e2")  # debtor row bg
C_ZERO    = colors.HexColor("#f3f4f6")
C_WHITE   = colors.white
C_DARK    = colors.HexColor("#1f2937")
C_MUTED   = colors.HexColor("#6b7280")


def _user_map(members: list[User]) -> dict[UUID, str]:
    return {m.id: m.name for m in members}


def _fmt(amount: Decimal, currency: str) -> str:
    return f"{float(amount):.2f} {currency}"


def _balance_table(
    net: dict[str, dict[UUID, Decimal]],
    user_names: dict[UUID, str],
    styles: dict,
) -> list:
    """Build balance-after flowables for all currencies in net."""
    elements = []
    for currency, balances in net.items():
        rows = [
            [
                Paragraph("User", styles["th"]),
                Paragraph(f"Balance ({currency})", styles["th"]),
            ]
        ]
        row_styles = []
        for i, (uid, bal) in enumerate(
            sorted(balances.items(), key=lambda x: -x[1])
        ):
            name = user_names.get(uid, str(uid)[:8])
            bal_str = _fmt(bal, currency)
            rows.append([Paragraph(name, styles["td"]), Paragraph(bal_str, styles["td"])])
            row_idx = i + 1
            if bal > Decimal("0.001"):
                row_styles.append(("BACKGROUND", (0, row_idx), (-1, row_idx), C_POS))
            elif bal < Decimal("-0.001"):
                row_styles.append(("BACKGROUND", (0, row_idx), (-1, row_idx), C_NEG))
            else:
                row_styles.append(("BACKGROUND", (0, row_idx), (-1, row_idx), C_ZERO))

        t = Table(rows, colWidths=[8 * cm, 6 * cm])
        t.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), C_HEADER),
                    ("TEXTCOLOR", (0, 0), (-1, 0), C_WHITE),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    *row_styles,
                ]
            )
        )
        elements.append(t)
        elements.append(Spacer(1, 0.2 * cm))
    return elements


def generate_group_report(group: Group, members: list[User], transactions: list[Transaction]) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        title=f"Shary — {group.name}",
    )

    base = getSampleStyleSheet()
    st = {
        "h1": ParagraphStyle("h1", parent=base["Heading1"], textColor=C_HEADER, fontSize=18, spaceAfter=4),
        "h2": ParagraphStyle("h2", parent=base["Heading2"], textColor=C_DARK, fontSize=13, spaceBefore=12, spaceAfter=4),
        "h3": ParagraphStyle("h3", parent=base["Heading3"], textColor=C_DARK, fontSize=11, spaceBefore=8, spaceAfter=2),
        "body": ParagraphStyle("body", parent=base["Normal"], fontSize=9, textColor=C_DARK),
        "muted": ParagraphStyle("muted", parent=base["Normal"], fontSize=8, textColor=C_MUTED),
        "th": ParagraphStyle("th", parent=base["Normal"], fontSize=9, textColor=C_WHITE, fontName="Helvetica-Bold"),
        "td": ParagraphStyle("td", parent=base["Normal"], fontSize=9, textColor=C_DARK),
    }

    user_names = _user_map(members)
    txs_sorted = sorted(transactions, key=lambda t: (t.date, t.created_at))

    story = []

    # ── Title ──────────────────────────────────────────────────────────────────
    story.append(Paragraph(f"Shary — {group.name}", st["h1"]))
    if group.description:
        story.append(Paragraph(group.description, st["muted"]))
    story.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}", st["muted"]))
    story.append(Spacer(1, 0.4 * cm))
    story.append(HRFlowable(width="100%", thickness=1, color=C_HEADER))
    story.append(Spacer(1, 0.4 * cm))

    # ── Transactions with running balance ──────────────────────────────────────
    story.append(Paragraph("Transactions", st["h2"]))

    if not txs_sorted:
        story.append(Paragraph("No transactions recorded.", st["body"]))
    else:
        # running cumulative net for each currency
        running: dict[str, dict[UUID, Decimal]] = defaultdict(lambda: defaultdict(Decimal))

        for tx in txs_sorted:
            payer_name = user_names.get(tx.payer_id, str(tx.payer_id)[:8])

            # ── transaction header box ─────────────────────────────────────────
            tx_rows = [
                [
                    Paragraph("Date", st["th"]),
                    Paragraph("Description", st["th"]),
                    Paragraph("Paid by", st["th"]),
                    Paragraph("Total", st["th"]),
                ],
                [
                    Paragraph(str(tx.date), st["td"]),
                    Paragraph(tx.description, st["td"]),
                    Paragraph(payer_name, st["td"]),
                    Paragraph(_fmt(Decimal(str(tx.total_amount)), tx.currency), st["td"]),
                ],
            ]
            tx_table = Table(tx_rows, colWidths=[3 * cm, 7 * cm, 4 * cm, 3 * cm])
            tx_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), C_HEADER),
                    ("BACKGROUND", (0, 1), (-1, 1), C_SUBHEAD),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#c7d2fe")),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ])
            )
            story.append(tx_table)

            # ── shares breakdown ───────────────────────────────────────────────
            share_rows = [[Paragraph("Participant", st["th"]), Paragraph("Amount", st["th"])]]
            for share in tx.shares:
                name = user_names.get(share.user_id, str(share.user_id)[:8])
                share_rows.append([
                    Paragraph(name, st["td"]),
                    Paragraph(_fmt(Decimal(str(share.amount)), tx.currency), st["td"]),
                ])

            share_table = Table(share_rows, colWidths=[8 * cm, 6 * cm])
            share_table.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#6366f1")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), C_WHITE),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("TOPPADDING", (0, 0), (-1, -1), 3),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ])
            )
            story.append(share_table)
            story.append(Spacer(1, 0.2 * cm))

            # ── update running balance ─────────────────────────────────────────
            cur = tx.currency
            for share in tx.shares:
                running[cur][share.user_id] -= Decimal(str(share.amount))
                running[cur][tx.payer_id] += Decimal(str(share.amount))

            # ── balance after this transaction ─────────────────────────────────
            story.append(Paragraph("Balance after this transaction:", st["muted"]))
            story.extend(_balance_table(dict(running), user_names, st))
            story.append(Spacer(1, 0.5 * cm))
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e5e7eb")))
            story.append(Spacer(1, 0.3 * cm))

    # ── Final settlement ───────────────────────────────────────────────────────
    story.append(Paragraph("Final Settlement", st["h2"]))
    story.append(HRFlowable(width="100%", thickness=1, color=C_HEADER))
    story.append(Spacer(1, 0.3 * cm))

    all_net = compute_balance(txs_sorted)
    if not all_net:
        story.append(Paragraph("Nothing to settle.", st["body"]))
    else:
        for currency, net in all_net.items():
            transfers = simplify_debts(net)
            story.append(Paragraph(f"Transfers — {currency}", st["h3"]))
            if not transfers:
                story.append(Paragraph("All settled.", st["body"]))
                continue
            rows = [
                [
                    Paragraph("From", st["th"]),
                    Paragraph("To", st["th"]),
                    Paragraph("Amount", st["th"]),
                ]
            ]
            for debtor, creditor, amount in transfers:
                rows.append([
                    Paragraph(user_names.get(debtor, str(debtor)[:8]), st["td"]),
                    Paragraph(user_names.get(creditor, str(creditor)[:8]), st["td"]),
                    Paragraph(_fmt(amount, currency), st["td"]),
                ])
            t = Table(rows, colWidths=[6 * cm, 6 * cm, 5 * cm])
            t.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), C_HEADER),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [C_WHITE, C_SUBHEAD]),
                ])
            )
            story.append(t)
            story.append(Spacer(1, 0.4 * cm))

    doc.build(story)
    return buf.getvalue()
