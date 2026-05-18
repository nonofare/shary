import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createGroup, deleteGroup, listGroups } from "../api/groups";
import { createUser, deleteUser, listUsers } from "../api/users";
import type { Group, User } from "../types";

export default function GroupList() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadGroups = () => listGroups().then(setGroups).catch(() => setError("Failed to load groups"));
  const loadUsers = () => listUsers().then(setUsers).catch(() => {});

  useEffect(() => {
    loadGroups();
    loadUsers();
  }, []);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const g = await createGroup(groupName, groupDesc || undefined);
      setGroupName("");
      setGroupDesc("");
      navigate(`/groups/${g.id}`);
    } catch {
      setError("Failed to create group");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser(newUserName, newUserEmail || undefined);
      setNewUserName("");
      setNewUserEmail("");
      setError("");
      loadUsers();
    } catch {
      setError("Failed to create user (email may already exist)");
    }
  };

  const handleDeleteGroup = async (id: string) => {
    if (!confirm("Delete group?")) return;
    await deleteGroup(id);
    loadGroups();
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm("Delete user?")) return;
    await deleteUser(id);
    loadUsers();
  };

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

          <h3 style={styles.subheader}>All Users</h3>
          {users.length === 0 && <p style={styles.empty}>No users yet.</p>}
          <ul style={styles.list}>
            {users.map((u) => (
              <li key={u.id} style={styles.userItem}>
                <span style={styles.userName}>{u.name}</span>
                {u.email && <span style={styles.userEmail}>{u.email}</span>}
                <span style={styles.userId}>{u.id.slice(0, 8)}…</span>
                <button style={styles.btnDanger} onClick={() => handleDeleteUser(u.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </section>

        <section style={styles.card}>
          <h2>Create Group</h2>
          <form onSubmit={handleCreateGroup} style={styles.form}>
            <input style={styles.input} placeholder="Group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} required />
            <input style={styles.input} placeholder="Description (optional)" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} />
            <button style={styles.btn} type="submit">Create Group</button>
          </form>

          <h3 style={styles.subheader}>Groups</h3>
          {groups.length === 0 && <p style={styles.empty}>No groups yet.</p>}
          <ul style={styles.list}>
            {groups.map((g) => (
              <li key={g.id} style={styles.listItem}>
                <Link to={`/groups/${g.id}`} style={styles.link}>{g.name}</Link>
                {g.description && <span style={styles.desc}> — {g.description}</span>}
                <button style={styles.btnDanger} onClick={() => handleDeleteGroup(g.id)}>Delete</button>
              </li>
            ))}
          </ul>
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
  input: { padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4, fontSize: 14 },
  btn: { padding: "8px 16px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 14, alignSelf: "flex-start" },
  btnDanger: { marginLeft: "auto", padding: "4px 10px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 12 },
  subheader: { marginTop: 20, marginBottom: 8, fontSize: 15, color: "#374151" },
  list: { listStyle: "none", padding: 0, margin: 0 },
  listItem: { display: "flex", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #eee" },
  userItem: { display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid #eee" },
  userName: { fontWeight: 600, fontSize: 14 },
  userEmail: { fontSize: 12, color: "#6b7280", flex: 1 },
  userId: { fontSize: 11, color: "#9ca3af", fontFamily: "monospace" },
  link: { color: "#4f46e5", fontWeight: 600, textDecoration: "none" },
  desc: { color: "#666", fontSize: 13, marginLeft: 4, flex: 1 },
  empty: { color: "#9ca3af", fontSize: 13 },
  error: { color: "#ef4444", marginTop: 12 },
};
