import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { downloadTransactionReport, getTransaction, listMembers } from "../api/groups";
import type { Transaction, User } from "../types";

export default function TransactionDetail() {
  const { groupId, txId } = useParams<{ groupId: string; txId: string }>();
  const navigate = useNavigate();
  const [members, setMembers] = useState<User[]>([]);
  const [tx, setTx] = useState<Transaction | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  if (!groupId || !txId) return <p>Invalid URL</p>;

  useEffect(() => {
    Promise.all([listMembers(groupId), getTransaction(groupId, txId)])
      .then(([ms, t]) => { setMembers(ms); setTx(t); })
      .catch(() => setError("Failed to load transaction"))
      .finally(() => setLoading(false));
  }, [groupId, txId]);

  if (loading) return <p style={{ padding: 24 }}>Loading…</p>;
  if (!tx) return <p style={{ padding: 24 }}>Transaction not found</p>;

  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? id.slice(0, 8);
  const total = tx.shares.reduce((sum, s) => sum + Number(s.amount), 0);

  const handleDownloadReport = async () => {
    setReportLoading(true);
    try {
      const res = await downloadTransactionReport(groupId, txId);
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `shary-tx-${tx!.description.replace(/\s+/g, "_").slice(0, 30)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to generate report");
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <button style={styles.back} onClick={() => navigate(`/groups/${groupId}`)}>← Back</button>
      <div style={styles.titleRow}>
        <h1 style={styles.title}>Transaction Details</h1>
        <button style={styles.btnEdit} onClick={() => navigate(`/groups/${groupId}/edit-transaction/${txId}`)}>Edit</button>
        <button
          style={{ ...styles.btn, background: reportLoading ? "#6b7280" : "#059669" }}
          onClick={handleDownloadReport}
          disabled={reportLoading}
        >
          {reportLoading ? "Generating…" : "PDF Report"}
        </button>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.card}>
        <div style={styles.field}>
          <span style={styles.label}>Description</span>
          <span style={styles.value}>{tx.description}</span>
        </div>
        <div style={styles.row}>
          <div style={styles.field}>
            <span style={styles.label}>Paid by</span>
            <span style={styles.value}>{memberName(tx.payer_id)}</span>
          </div>
          <div style={styles.field}>
            <span style={styles.label}>Date</span>
            <span style={styles.value}>{tx.date}</span>
          </div>
          <div style={styles.field}>
            <span style={styles.label}>Currency</span>
            <span style={styles.value}>{tx.currency}</span>
          </div>
        </div>
        <div style={styles.field}>
          <span style={styles.label}>Shares</span>
          {tx.shares.map((s) => (
            <div key={s.user_id} style={styles.shareRow}>
              <span style={styles.memberName}>{memberName(s.user_id)}</span>
              <span style={styles.shareAmount}>{Number(s.amount).toFixed(2)} {tx.currency}</span>
            </div>
          ))}
          <div style={styles.total}>Total: <strong>{total.toFixed(2)} {tx.currency}</strong></div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: 560, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" },
  titleRow: { display: "flex", alignItems: "center", gap: 16, margin: "8px 0 20px" },
  title: { fontSize: 26, margin: 0, flex: 1 },
  back: { background: "none", border: "none", color: "#4f46e5", cursor: "pointer", fontSize: 14, padding: 0 },
  btn: { padding: "8px 16px", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14 },
  btnEdit: { padding: "8px 16px", background: "#f59e0b", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14 },
  card: { background: "#f9f9f9", borderRadius: 8, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.1)", display: "flex", flexDirection: "column", gap: 16 },
  field: { display: "flex", flexDirection: "column", gap: 4 },
  row: { display: "flex", gap: 24 },
  label: { fontWeight: 600, fontSize: 11, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" } as React.CSSProperties,
  value: { fontSize: 15, color: "#111827" },
  shareRow: { display: "flex", alignItems: "center", gap: 12, padding: "6px 0", borderBottom: "1px solid #e5e7eb" },
  memberName: { flex: 1, fontSize: 14, color: "#374151" },
  shareAmount: { fontSize: 14, fontWeight: 600, color: "#4f46e5" },
  total: { paddingTop: 8, fontSize: 14, color: "#374151" },
  error: { color: "#ef4444", fontSize: 14 },
};
