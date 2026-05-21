import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createGroup, listGroups } from "../api/groups";
import { createUser, listUsers } from "../api/users";
import type { GroupWithMembers, User } from "../types";

type SortField = "name" | "date";
type SortDir = "asc" | "desc";

function sortList<T extends { name: string; created_at: string }>(
  items: T[], field: SortField, dir: SortDir,
): T[] {
  return [...items].sort((a, b) => {
    const cmp = field === "name"
      ? a.name.localeCompare(b.name)
      : a.created_at.localeCompare(b.created_at);
    return dir === "asc" ? cmp : -cmp;
  });
}

export default function GroupList() {
  const [groups, setGroups] = useState<GroupWithMembers[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [error, setError] = useState("");
  const [userSort, setUserSort] = useState<{ field: SortField; dir: SortDir }>({ field: "date", dir: "desc" });
  const [groupSort, setGroupSort] = useState<{ field: SortField; dir: SortDir }>({ field: "date", dir: "desc" });
  const navigate = useNavigate();

  const loadGroups = () => listGroups().then(setGroups).catch(() => setError("Failed to load groups"));
  const loadUsers = () => listUsers().then(setUsers).catch(() => {});

  useEffect(() => { loadGroups(); loadUsers(); }, []);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const g = await createGroup(groupName, groupDesc || undefined);
      setGroupName(""); setGroupDesc("");
      navigate(`/groups/${g.id}`);
    } catch { setError("Failed to create group"); }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser(newUserName, newUserEmail || undefined);
      setNewUserName(""); setNewUserEmail(""); setError("");
      loadUsers();
    } catch { setError("Failed to create user (email may already exist)"); }
  };

  const toggleSort = (
    current: { field: SortField; dir: SortDir },
    set: (s: { field: SortField; dir: SortDir }) => void,
    field: SortField,
  ) => {
    if (current.field === field) set({ field, dir: current.dir === "asc" ? "desc" : "asc" });
    else set({ field, dir: field === "date" ? "desc" : "asc" });
  };

  const sortArrow = (current: { field: SortField; dir: SortDir }, field: SortField) =>
    current.field === field ? (current.dir === "asc" ? " ↑" : " ↓") : "";

  const sortedUsers = sortList(users, userSort.field, userSort.dir);
  const sortedGroups = sortList(groups, groupSort.field, groupSort.dir);

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Shary</h1>

      <div style={styles.grid}>
        <section style={styles.card}>
          <h2>Create User</h2>
          <form onSubmit={handleCreateUser} style={styles.form}>
            <input style={styles.input} placeholder="Name" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} required />
            <input style={styles.input} placeholder="Email (optional)" type="email" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} />
            <button style={styles.btn} type="submit">Add User</button>
          </form>

          <div style={styles.listHeader}>
            <h3 style={styles.subheader}>All Users</h3>
            <div style={styles.sortBtns}>
              <button
                style={{ ...styles.sortBtn, ...(userSort.field === "date" ? styles.sortBtnActive : {}) }}
                onClick={() => toggleSort(userSort, setUserSort, "date")}
              >Added{sortArrow(userSort, "date")}</button>
              <button
                style={{ ...styles.sortBtn, ...(userSort.field === "name" ? styles.sortBtnActive : {}) }}
                onClick={() => toggleSort(userSort, setUserSort, "name")}
              >A–Z{sortArrow(userSort, "name")}</button>
            </div>
          </div>
          {users.length === 0 && <p style={styles.empty}>No users yet.</p>}
          <div style={styles.tileList}>
            {sortedUsers.map((u) => (
              <div key={u.id} style={styles.groupTile} onClick={() => navigate(`/users/${u.id}`)}>
                <span style={styles.tileName}>{u.name}</span>
                {u.email && <div style={styles.tileMuted}>{u.email}</div>}
              </div>
            ))}
          </div>
        </section>

        <section style={styles.card}>
          <h2>Create Group</h2>
          <form onSubmit={handleCreateGroup} style={styles.form}>
            <input style={styles.input} placeholder="Group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} required />
            <input style={styles.input} placeholder="Description (optional)" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} />
            <button style={styles.btn} type="submit">Create Group</button>
          </form>

          <div style={styles.listHeader}>
            <h3 style={styles.subheader}>Groups</h3>
            <div style={styles.sortBtns}>
              <button
                style={{ ...styles.sortBtn, ...(groupSort.field === "date" ? styles.sortBtnActive : {}) }}
                onClick={() => toggleSort(groupSort, setGroupSort, "date")}
              >Added{sortArrow(groupSort, "date")}</button>
              <button
                style={{ ...styles.sortBtn, ...(groupSort.field === "name" ? styles.sortBtnActive : {}) }}
                onClick={() => toggleSort(groupSort, setGroupSort, "name")}
              >A–Z{sortArrow(groupSort, "name")}</button>
            </div>
          </div>
          {groups.length === 0 && <p style={styles.empty}>No groups yet.</p>}
          <div style={styles.tileList}>
            {sortedGroups.map((g) => {
              const MAX = 5;
              const shown = g.members.slice(0, MAX);
              const overflow = g.members.length > MAX;
              return (
                <div key={g.id} style={styles.groupTile} onClick={() => navigate(`/groups/${g.id}`)}>
                  <div style={styles.tileHeader}>
                    <span style={styles.tileName}>{g.name}</span>
                    {g.description && <span style={styles.tileDesc}>{g.description}</span>}
                  </div>
                  <div style={styles.tileMembers}>
                    {shown.map((m) => (
                      <span key={m.id} style={styles.memberChip}>{m.name}</span>
                    ))}
                    {overflow && <span style={styles.memberChipMore}>…</span>}
                    {g.members.length === 0 && <span style={styles.tileEmpty}>No members</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {error && <p style={styles.error}>{error}</p>}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: 900, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" },
  title: { fontSize: 32, marginBottom: 24 },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 },
  card: { background: "#f9f9f9", borderRadius: 8, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.1)" },
  form: { display: "flex", flexDirection: "column", gap: 8 },
  input: { padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 14 },
  btn: { padding: "8px 16px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14, alignSelf: "flex-start" },
  listHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 8 },
  subheader: { margin: 0, fontSize: 15, color: "#374151" },
  sortBtns: { display: "flex", gap: 4 },
  sortBtn: { padding: "5px 12px", background: "#e5e7eb", color: "#374151", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13 },
  sortBtnActive: { background: "#4f46e5", color: "#fff" },
  list: { listStyle: "none", padding: 0, margin: 0 },
  rowItem: { display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid #eee", cursor: "pointer" },
  rowPrimary: { fontWeight: 600, fontSize: 14, color: "#111827" },
  rowSecondary: { fontSize: 13, color: "#6b7280", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  tileList: { display: "flex", flexDirection: "column", gap: 10, marginTop: 4 },
  groupTile: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: 12, cursor: "pointer" },
  tileHeader: { display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 },
  tileName: { fontWeight: 600, fontSize: 14, color: "#111827" },
  tileDesc: { fontSize: 13, color: "#6b7280", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  tileMembers: { display: "flex", flexWrap: "wrap", gap: 6 },
  memberChip: { display: "inline-block", background: "#e0e7ff", color: "#3730a3", borderRadius: 4, padding: "2px 8px", fontSize: 12 },
  memberChipMore: { display: "inline-block", background: "#e5e7eb", color: "#6b7280", borderRadius: 4, padding: "2px 8px", fontSize: 12 },
  tileMuted: { color: "#6b7280", fontSize: 13, marginTop: 2 },
  tileEmpty: { fontSize: 12, color: "#9ca3af" },
  empty: { color: "#9ca3af", fontSize: 13 },
  error: { color: "#ef4444", fontSize: 14, marginTop: 12 },
};
