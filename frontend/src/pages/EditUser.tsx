import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { deleteUser, getUser, updateUser } from "../api/users";

export default function EditUser() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  if (!userId) return <p>Invalid URL</p>;

  useEffect(() => {
    getUser(userId)
      .then((u) => { setName(u.name); setEmail(u.email ?? ""); })
      .catch(() => setError("Failed to load user"))
      .finally(() => setLoading(false));
  }, [userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("Czy na pewno chcesz zapisać zmiany?")) return;
    try {
      await updateUser(userId, name, email || undefined);
      navigate(`/users/${userId}`);
    } catch {
      setError("Failed to update user");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Czy na pewno chcesz usunąć tego użytkownika? Tej operacji nie można cofnąć.")) return;
    try {
      await deleteUser(userId);
      navigate("/");
    } catch {
      setError("Failed to delete user");
    }
  };

  if (loading) return <p style={{ padding: 24 }}>Loading…</p>;

  return (
    <div style={styles.container}>
      <button style={styles.back} onClick={() => navigate(`/users/${userId}`)}>← Back</button>
      <h1 style={styles.title}>Edit User</h1>

      {error && <p style={styles.error}>{error}</p>}

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.field}>
          <label style={styles.label}>Name</label>
          <input style={styles.input} value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Email (optional)</label>
          <input style={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div style={styles.actions}>
          <button style={styles.btn} type="submit">Save Changes</button>
          <button style={styles.btnDanger} type="button" onClick={handleDelete}>Delete User</button>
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
  label: { fontWeight: 600, fontSize: 13, color: "#374151" },
  input: { padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 14 },
  actions: { display: "flex", gap: 12 },
  btn: { padding: "10px 20px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 15 },
  btnDanger: { padding: "10px 20px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 15 },
  error: { color: "#ef4444", fontSize: 14 },
};
