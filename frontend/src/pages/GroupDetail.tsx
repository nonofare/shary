import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addMember, getBalance, getGroup, listTransactions, removeMember,
} from "../api/groups";
import api from "../api/client";
import { listUsers } from "../api/users";
import type { BalanceOut, GroupWithMembers, MemberOut, Transaction, User } from "../types";

export default function GroupDetail() {
  const { groupId } = useParams<{ groupId: string }>();
  const [group, setGroup] = useState<GroupWithMembers | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<BalanceOut | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [error, setError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [sortField, setSortField] = useState<"date" | "amount" | "created">("created");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filterPayerId, setFilterPayerId] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [memberSort, setMemberSort] = useState<{ field: "name" | "date"; dir: "asc" | "desc" }>({ field: "date", dir: "desc" });
  const navigate = useNavigate();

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
    if (!confirm("Czy na pewno chcesz usunąć tego uczestnika z grupy?")) return;
    await removeMember(groupId, userId);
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

  const toggleSort = (field: "date" | "amount" | "created") => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const sortedTransactions = [...transactions]
    .filter((tx) => !filterPayerId || tx.payer_id === filterPayerId)
    .filter((tx) => !filterDate || tx.date === filterDate)
    .sort((a, b) => {
      let diff = 0;
      if (sortField === "date") diff = a.date.localeCompare(b.date);
      else if (sortField === "amount") diff = Number(a.total_amount) - Number(b.total_amount);
      else diff = a.created_at.localeCompare(b.created_at);
      return sortDir === "asc" ? diff : -diff;
    });

  const sortedMembers = [...(group?.members ?? [])].sort((a: MemberOut, b: MemberOut) => {
    const cmp = memberSort.field === "name"
      ? a.name.localeCompare(b.name)
      : a.joined_at.localeCompare(b.joined_at);
    return memberSort.dir === "asc" ? cmp : -cmp;
  });

  if (!group) return <p>Loading...</p>;

  return (
    <div style={styles.container}>
      <button style={styles.back} onClick={() => navigate("/")}>← All groups</button>
      <div style={styles.titleRow}>
        <h1 style={styles.title}>{group.name}</h1>
        <button style={styles.btnEdit} onClick={() => navigate(`/groups/${groupId}/edit`)}>Edit</button>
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
          <div style={styles.memberHeader}>
            <h2 style={{ margin: 0 }}>Members</h2>
            <div style={styles.sortBtns}>
              <button
                style={{ ...styles.sortBtn, ...(memberSort.field === "date" ? styles.sortBtnActive : {}) }}
                onClick={() => setMemberSort((s) => s.field === "date" ? { ...s, dir: s.dir === "asc" ? "desc" : "asc" } : { field: "date", dir: "desc" })}
              >Added{memberSort.field === "date" ? (memberSort.dir === "asc" ? " ↑" : " ↓") : ""}</button>
              <button
                style={{ ...styles.sortBtn, ...(memberSort.field === "name" ? styles.sortBtnActive : {}) }}
                onClick={() => setMemberSort((s) => s.field === "name" ? { ...s, dir: s.dir === "asc" ? "desc" : "asc" } : { field: "name", dir: "asc" })}
              >A–Z{memberSort.field === "name" ? (memberSort.dir === "asc" ? " ↑" : " ↓") : ""}</button>
            </div>
          </div>
          <ul style={styles.list}>
            {sortedMembers.map((m) => (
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
        <div style={styles.sortBar}>
          <Link to={`/groups/${groupId}/add-transaction`}>
            <button style={styles.btn}>+ Add Transaction</button>
          </Link>
          <div style={styles.sortControls}>
            <button
              style={{ ...styles.sortBtn, ...(sortField === "created" ? styles.sortBtnActive : {}) }}
              onClick={() => toggleSort("created")}
            >
              Added {sortField === "created" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
            </button>
            <button
              style={{ ...styles.sortBtn, ...(sortField === "date" ? styles.sortBtnActive : {}) }}
              onClick={() => toggleSort("date")}
            >
              Date {sortField === "date" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
            </button>
            <button
              style={{ ...styles.sortBtn, ...(sortField === "amount" ? styles.sortBtnActive : {}) }}
              onClick={() => toggleSort("amount")}
            >
              Amount {sortField === "amount" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
            </button>
            <select
              style={styles.sortSelect}
              value={filterPayerId}
              onChange={(e) => setFilterPayerId(e.target.value)}
            >
              <option value="">All payers</option>
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <div style={styles.dateFilter}>
              <input
                style={styles.sortSelect}
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
              {filterDate && (
                <button style={styles.clearBtn} onClick={() => setFilterDate("")} title="Clear date filter">×</button>
              )}
            </div>
          </div>
        </div>
        {sortedTransactions.length === 0 && <p style={{ marginTop: 12 }}>No transactions.</p>}
        {sortedTransactions.map((tx) => (
          <div key={tx.id} style={styles.txCard} onClick={() => navigate(`/groups/${groupId}/transactions/${tx.id}`)}>
            <div style={styles.txHeader}>
              <strong>{tx.description}</strong>
              <span style={styles.amount}>{Number(tx.total_amount).toFixed(2)} {tx.currency}</span>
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
  titleRow: { display: "flex", alignItems: "center", gap: 16, margin: "8px 0 20px" },
  title: { fontSize: 26, margin: 0, flex: 1 },
  desc: { color: "#6b7280", marginBottom: 16 },
  back: { background: "none", border: "none", color: "#4f46e5", cursor: "pointer", fontSize: 14, padding: 0 },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 },
  card: { background: "#f9f9f9", borderRadius: 8, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.1)" },
  form: { display: "flex", gap: 8 },
  input: { flex: 1, padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 14 },
  btn: { padding: "8px 16px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14 },
  btnSmall: { marginLeft: 8, padding: "3px 8px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 12 },
  btnEdit: { padding: "8px 16px", background: "#f59e0b", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14 },
  list: { listStyle: "none", padding: 0, margin: 0 },
  listItem: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #eee" },
  muted: { color: "#6b7280", fontSize: 13 },
  hint: { color: "#9ca3af", fontSize: 12, marginTop: 8 },
  transfer: { padding: "8px 0", borderBottom: "1px solid #eee", fontSize: 15 },
  amount: { color: "#4f46e5", fontWeight: 600, marginLeft: 4 },
  settled: { color: "#16a34a", fontWeight: 600 },
  txCard: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: 12, marginTop: 12, cursor: "pointer" },
  txHeader: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4, fontSize: 14, color: "#111827" },
  share: { display: "inline-block", background: "#e0e7ff", color: "#3730a3", borderRadius: 4, padding: "2px 8px", marginRight: 6, fontSize: 12 },
  error: { color: "#ef4444", fontSize: 14 },
  memberHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  sortBtns: { display: "flex", gap: 4 },
  sortBar: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  sortControls: { display: "flex", alignItems: "center", gap: 6 },
  sortBtn: { padding: "5px 12px", background: "#e5e7eb", color: "#374151", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13 },
  sortBtnActive: { background: "#4f46e5", color: "#fff" },
  sortSelect: { padding: "5px 10px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 13, cursor: "pointer" },
  dateFilter: { display: "flex", alignItems: "center", gap: 4 },
  clearBtn: { padding: "3px 8px", background: "#e5e7eb", color: "#374151", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13, lineHeight: 1 },
};
