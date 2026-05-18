import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  addMember, deleteTransaction, getBalance, getGroup, listTransactions, removeMember,
} from "../api/groups";
import api from "../api/client";
import { listUsers } from "../api/users";
import type { BalanceOut, GroupWithMembers, Transaction, User } from "../types";

export default function GroupDetail() {
  const { groupId } = useParams<{ groupId: string }>();
  const [group, setGroup] = useState<GroupWithMembers | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<BalanceOut | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [error, setError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);

  if (!groupId) return <p>Invalid group</p>;

  const load = async () => {
    try {
      const [g, txs, bal, users] = await Promise.all([
        getGroup(groupId),
        listTransactions(groupId),
        getBalance(groupId),
        listUsers(),
      ]);
      setGroup(g);
      setTransactions(txs);
      setBalance(bal);
      setAllUsers(users);
    } catch {
      setError("Failed to load group data");
    }
  };

  useEffect(() => { load(); }, [groupId]);

  const memberIds = new Set(group?.members.map((m) => m.id) ?? []);
  const nonMembers = allUsers.filter((u) => !memberIds.has(u.id));

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      await addMember(groupId, selectedUserId);
      setSelectedUserId("");
      load();
    } catch {
      setError("Failed to add member");
    }
  };

  const handleRemoveMember = async (userId: string) => {
    await removeMember(groupId, userId);
    load();
  };

  const handleDeleteTx = async (txId: string) => {
    if (!confirm("Delete transaction?")) return;
    await deleteTransaction(groupId, txId);
    load();
  };

  const handleDownloadReport = async () => {
    setReportLoading(true);
    try {
      const res = await api.get(`/groups/${groupId}/report`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `shary-${group!.name.replace(/\s+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to generate report");
    } finally {
      setReportLoading(false);
    }
  };

  const userName = (id: string) =>
    group?.members.find((m) => m.id === id)?.name ?? id.slice(0, 8);

  if (!group) return <p>Loading...</p>;

  return (
    <div style={styles.container}>
      <Link to="/" style={styles.back}>← All groups</Link>
      <div style={styles.titleRow}>
        <h1 style={styles.title}>{group.name}</h1>
        <button
          style={{ ...styles.btn, background: reportLoading ? "#6b7280" : "#059669" }}
          onClick={handleDownloadReport}
          disabled={reportLoading}
        >
          {reportLoading ? "Generating…" : "PDF Report"}
        </button>
      </div>
      {group.description && <p style={styles.desc}>{group.description}</p>}

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.grid}>
        <section style={styles.card}>
          <h2>Members</h2>
          <ul style={styles.list}>
            {group.members.map((m) => (
              <li key={m.id} style={styles.listItem}>
                <span>
                  {m.name}
                  {m.email && <small style={styles.muted}> ({m.email})</small>}
                </span>
                <button style={styles.btnSmall} onClick={() => handleRemoveMember(m.id)}>Remove</button>
              </li>
            ))}
          </ul>
          <form onSubmit={handleAddMember} style={{ ...styles.form, marginTop: 12 }}>
            <select
              style={styles.input}
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              required
            >
              <option value="">— select user to add —</option>
              {nonMembers.map((u) => (
                <option key={u.id} value={u.id}>{u.name}{u.email ? ` (${u.email})` : ""}</option>
              ))}
            </select>
            <button style={styles.btn} type="submit">Add</button>
          </form>
          {nonMembers.length === 0 && allUsers.length > 0 && (
            <p style={styles.hint}>All users are already members.</p>
          )}
        </section>

        <section style={styles.card}>
          <h2>Balance</h2>
          {balance && balance.transfers.length === 0 && <p style={styles.settled}>All settled up!</p>}
          {balance && balance.transfers.map((t, i) => (
            <div key={i} style={styles.transfer}>
              <strong>{userName(t.from_user_id)}</strong>
              {" owes "}
              <strong>{userName(t.to_user_id)}</strong>
              {" "}
              <span style={styles.amount}>{Number(t.amount).toFixed(2)} {t.currency}</span>
            </div>
          ))}
        </section>
      </div>

      <section style={styles.card}>
        <h2>Transactions</h2>
        <Link to={`/groups/${groupId}/add-transaction`}>
          <button style={styles.btn}>+ Add Transaction</button>
        </Link>
        {transactions.length === 0 && <p style={{ marginTop: 12 }}>No transactions yet.</p>}
        {transactions.map((tx) => (
          <div key={tx.id} style={styles.txCard}>
            <div style={styles.txHeader}>
              <strong>{tx.description}</strong>
              <span style={styles.amount}>{Number(tx.total_amount).toFixed(2)} {tx.currency}</span>
              <button style={styles.btnSmall} onClick={() => handleDeleteTx(tx.id)}>Delete</button>
            </div>
            <div style={styles.muted}>
              Paid by {userName(tx.payer_id)} · {tx.date}
            </div>
            <div style={{ marginTop: 4 }}>
              {tx.shares.map((s) => (
                <span key={s.user_id} style={styles.share}>
                  {userName(s.user_id)}: {Number(s.amount).toFixed(2)} {tx.currency}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: 900, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" },
  titleRow: { display: "flex", alignItems: "center", gap: 16, margin: "8px 0 4px" },
  title: { fontSize: 28, margin: 0 },
  desc: { color: "#666", marginBottom: 16 },
  back: { color: "#4f46e5", textDecoration: "none", fontSize: 14 },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 },
  card: { background: "#f9f9f9", borderRadius: 8, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.1)" },
  form: { display: "flex", gap: 8 },
  input: { flex: 1, padding: "7px 12px", border: "1px solid #ccc", borderRadius: 4, fontSize: 14 },
  btn: { padding: "8px 16px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14 },
  btnSmall: { marginLeft: 8, padding: "3px 8px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 12 },
  list: { listStyle: "none", padding: 0, margin: 0 },
  listItem: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #eee" },
  muted: { color: "#888", fontSize: 12 },
  hint: { color: "#9ca3af", fontSize: 12, marginTop: 8 },
  transfer: { padding: "8px 0", borderBottom: "1px solid #eee", fontSize: 15 },
  amount: { color: "#4f46e5", fontWeight: 600, marginLeft: 4 },
  settled: { color: "#16a34a", fontWeight: 600 },
  txCard: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: 12, marginTop: 12 },
  txHeader: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4 },
  share: { display: "inline-block", background: "#e0e7ff", color: "#3730a3", borderRadius: 4, padding: "2px 8px", marginRight: 6, fontSize: 12 },
  error: { color: "#ef4444" },
};
