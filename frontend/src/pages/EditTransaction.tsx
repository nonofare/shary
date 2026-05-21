import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { deleteTransaction, getTransaction, listMembers, updateTransaction } from "../api/groups";
import type { User } from "../types";

interface ShareRow {
  user_id: string;
  amount: string;
}

export default function EditTransaction() {
  const { groupId, txId } = useParams<{ groupId: string; txId: string }>();
  const navigate = useNavigate();
  const [members, setMembers] = useState<User[]>([]);
  const [payerId, setPayerId] = useState("");
  const [description, setDescription] = useState("");
  const [currency, setCurrency] = useState("PLN");
  const [date, setDate] = useState("");
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  if (!groupId || !txId) return <p>Invalid URL</p>;

  useEffect(() => {
    Promise.all([listMembers(groupId), getTransaction(groupId, txId)])
      .then(([ms, tx]) => {
        setMembers(ms);
        setPayerId(tx.payer_id);
        setDescription(tx.description);
        setCurrency(tx.currency);
        setDate(tx.date);
        const shareMap = new Map(tx.shares.map((s) => [s.user_id, String(s.amount)]));
        setShares(ms.map((m) => ({ user_id: m.id, amount: shareMap.get(m.id) ?? "" })));
      })
      .catch(() => setError("Failed to load transaction"))
      .finally(() => setLoading(false));
  }, [groupId, txId]);

  const setShareAmount = (userId: string, amount: string) => {
    setShares((prev) => prev.map((s) => (s.user_id === userId ? { ...s, amount } : s)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validShares = shares.filter((s) => s.amount !== "" && Number(s.amount) > 0);
    if (validShares.length === 0) {
      setError("Add at least one share with amount > 0");
      return;
    }
    if (!confirm("Czy na pewno chcesz zapisać zmiany w tej transakcji?")) return;
    try {
      await updateTransaction(groupId, txId, {
        payer_id: payerId,
        description,
        currency: currency.trim().toUpperCase(),
        date,
        shares: validShares.map((s) => ({ user_id: s.user_id, amount: s.amount })),
      });
      navigate(`/groups/${groupId}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg ?? "Failed to update transaction");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Czy na pewno chcesz usunąć tę transakcję? Tej operacji nie można cofnąć.")) return;
    try {
      await deleteTransaction(groupId, txId);
      navigate(`/groups/${groupId}`);
    } catch {
      setError("Failed to delete transaction");
    }
  };

  const total = shares.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

  if (loading) return <p style={{ padding: 24 }}>Loading…</p>;

  return (
    <div style={styles.container}>
      <button style={styles.back} onClick={() => navigate(`/groups/${groupId}`)}>← Back</button>
      <h1 style={styles.title}>Edit Transaction</h1>

      {error && <p style={styles.error}>{error}</p>}

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.field}>
          <label style={styles.label}>Description</label>
          <input style={styles.input} value={description} onChange={(e) => setDescription(e.target.value)} required />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Paid by</label>
          <select style={styles.input} value={payerId} onChange={(e) => setPayerId(e.target.value)} required>
            <option value="">— select —</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <div style={styles.row}>
          <div style={{ ...styles.field, flex: 1 }}>
            <label style={styles.label}>Currency</label>
            <select style={styles.input} value={currency} onChange={(e) => setCurrency(e.target.value)} required>
              <option value="PLN">PLN</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
          <div style={{ ...styles.field, flex: 2 }}>
            <label style={styles.label}>Date</label>
            <input style={styles.input} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Shares (leave blank to exclude)</label>
          {members.map((m) => (
            <div key={m.id} style={styles.shareRow}>
              <span style={styles.memberName}>{m.name}</span>
              <input
                style={{ ...styles.input, width: 120 }}
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={shares.find((s) => s.user_id === m.id)?.amount ?? ""}
                onChange={(e) => setShareAmount(m.id, e.target.value)}
              />
            </div>
          ))}
          <div style={styles.total}>Total: <strong>{total.toFixed(2)} {currency}</strong></div>
        </div>

        <div style={styles.actions}>
          <button style={styles.btn} type="submit">Save Changes</button>
          <button style={styles.btnDanger} type="button" onClick={handleDelete}>Delete Transaction</button>
        </div>
      </form>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: 560, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" },
  title: { fontSize: 26, margin: "8px 0 20px" },
  back: { background: "none", border: "none", color: "#4f46e5", cursor: "pointer", fontSize: 14, padding: 0 },
  form: { display: "flex", flexDirection: "column", gap: 16 },
  field: { display: "flex", flexDirection: "column", gap: 4 },
  row: { display: "flex", gap: 16 },
  label: { fontWeight: 600, fontSize: 13, color: "#374151" },
  input: { padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 14 },
  shareRow: { display: "flex", alignItems: "center", gap: 12, padding: "6px 0", borderBottom: "1px solid #f3f4f6" },
  memberName: { flex: 1, fontSize: 14 },
  total: { paddingTop: 8, fontSize: 14, color: "#374151" },
  actions: { display: "flex", gap: 12 },
  btn: { padding: "10px 20px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 15 },
  btnDanger: { padding: "10px 20px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 15 },
  error: { color: "#ef4444", fontSize: 14 },
};
