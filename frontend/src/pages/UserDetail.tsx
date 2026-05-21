import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { downloadUserReport, getUser, getUserGroups } from "../api/users";
import type { User, UserGroupSummary } from "../types";

export default function UserDetail() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<UserGroupSummary[]>([]);
  const [error, setError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);

  if (!userId) return <p>Invalid URL</p>;

  useEffect(() => {
    Promise.all([getUser(userId), getUserGroups(userId)])
      .then(([u, g]) => { setUser(u); setGroups(g); })
      .catch(() => setError("Failed to load user data"));
  }, [userId]);

  if (!user && !error) return <p style={{ padding: 24 }}>Loading…</p>;

  const handleDownloadReport = async () => {
    if (!user) return;
    setReportLoading(true);
    try {
      const res = await downloadUserReport(userId);
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `shary-user-${user.name.replace(/\s+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to generate report");
    } finally {
      setReportLoading(false);
    }
  };

  const overallBalance = groups
    .flatMap((g) => g.balances)
    .reduce<Record<string, number>>((acc, b) => {
      acc[b.currency] = (acc[b.currency] ?? 0) + Number(b.amount);
      return acc;
    }, {});

  const balanceColor = (amount: number) =>
    amount > 0.005 ? "#16a34a" : amount < -0.005 ? "#ef4444" : "#6b7280";

  const fmtBalance = (amount: number, currency: string) => {
    const sign = amount > 0.005 ? "+" : "";
    return `${sign}${amount.toFixed(2)} ${currency}`;
  };

  return (
    <div style={styles.container}>
      <button style={styles.back} onClick={() => navigate("/")}>← Back</button>
      <div style={styles.titleRow}>
        <h1 style={styles.title}>User Details</h1>
        {user && (
          <>
            <button style={styles.btnEdit} onClick={() => navigate(`/users/${userId}/edit`)}>Edit</button>
            <button
              style={{ ...styles.btn, background: reportLoading ? "#6b7280" : "#059669" }}
              onClick={handleDownloadReport}
              disabled={reportLoading}
            >
              {reportLoading ? "Generating…" : "PDF Report"}
            </button>
          </>
        )}
      </div>

      {error && <p style={styles.error}>{error}</p>}

      {user && (
        <>
          <div style={styles.card}>
            <div style={styles.field}>
              <span style={styles.label}>Name</span>
              <span style={styles.value}>{user.name}</span>
            </div>
            <div style={styles.field}>
              <span style={styles.label}>Email</span>
              <span style={styles.value}>{user.email ?? "—"}</span>
            </div>
            <div style={styles.field}>
              <span style={styles.label}>ID</span>
              <span style={{ ...styles.value, fontFamily: "monospace", fontSize: 12 }}>{user.id}</span>
            </div>
          </div>

          <section style={{ ...styles.card, marginTop: 20 }}>
            <div style={styles.sectionHeader}>
              <h2 style={styles.sectionTitle}>Groups & Balance</h2>
              {Object.keys(overallBalance).length > 0 && (
                <div style={styles.overallRow}>
                  <span style={styles.overallLabel}>Overall:</span>
                  {Object.entries(overallBalance).map(([cur, amt]) => (
                    <span key={cur} style={{ ...styles.overallBadge, color: balanceColor(amt) }}>
                      {fmtBalance(amt, cur)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {groups.length === 0 && <p style={styles.empty}>Not a member of any group.</p>}
            {groups.map((g) => (
              <div key={String(g.group_id)} style={styles.groupRow}>
                <div style={styles.groupInfo}>
                  <Link to={`/groups/${g.group_id}`} style={styles.groupName}>{g.group_name}</Link>
                  {g.group_description && (
                    <span style={styles.groupDesc}>{g.group_description}</span>
                  )}
                </div>
                <div style={styles.balances}>
                  {g.balances.length === 0 && (
                    <span style={{ color: "#6b7280", fontSize: 13 }}>No transactions</span>
                  )}
                  {g.balances.map((b) => {
                    const amt = Number(b.amount);
                    return (
                      <span key={b.currency} style={{ ...styles.balanceBadge, color: balanceColor(amt), borderColor: balanceColor(amt) }}>
                        {fmtBalance(amt, b.currency)}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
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
  label: { fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" } as React.CSSProperties,
  value: { fontSize: 15, color: "#111827" },
  sectionHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  sectionTitle: { fontSize: 18, margin: 0, color: "#111827" },
  overallRow: { display: "flex", alignItems: "center", gap: 6 },
  overallLabel: { fontSize: 13, color: "#6b7280", fontWeight: 600 },
  overallBadge: { fontSize: 14, fontWeight: 700 },
  groupRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid #e5e7eb" },
  groupInfo: { display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 },
  groupName: { fontWeight: 600, fontSize: 14, color: "#111827", textDecoration: "none" },
  groupDesc: { fontSize: 12, color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  balances: { display: "flex", gap: 6, flexShrink: 0, flexWrap: "wrap", justifyContent: "flex-end" },
  balanceBadge: { fontSize: 13, fontWeight: 600, padding: "2px 8px", borderRadius: 4, border: "1px solid", background: "#fff" },
  empty: { color: "#9ca3af", fontSize: 13, marginTop: 4 },
  error: { color: "#ef4444", fontSize: 14 },
};
