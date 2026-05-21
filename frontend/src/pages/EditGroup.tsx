import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { deleteGroup, getGroup, updateGroup } from "../api/groups";

export default function EditGroup() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  if (!groupId) return <p>Invalid URL</p>;

  useEffect(() => {
    getGroup(groupId)
      .then((g) => { setName(g.name); setDescription(g.description ?? ""); })
      .catch(() => setError("Failed to load group"))
      .finally(() => setLoading(false));
  }, [groupId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("Czy na pewno chcesz zapisać zmiany?")) return;
    try {
      await updateGroup(groupId, name, description || undefined);
      navigate(`/groups/${groupId}`);
    } catch {
      setError("Failed to update group");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Czy na pewno chcesz usunąć tę grupę i wszystkie jej transakcje? Tej operacji nie można cofnąć.")) return;
    try {
      await deleteGroup(groupId);
      navigate("/");
    } catch {
      setError("Failed to delete group");
    }
  };

  if (loading) return <p style={{ padding: 24 }}>Loading…</p>;

  return (
    <div style={styles.container}>
      <button style={styles.back} onClick={() => navigate(`/groups/${groupId}`)}>← Back</button>
      <h1 style={styles.title}>Edit Group</h1>

      {error && <p style={styles.error}>{error}</p>}

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.field}>
          <label style={styles.label}>Name</label>
          <input style={styles.input} value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Description (optional)</label>
          <input style={styles.input} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div style={styles.actions}>
          <button style={styles.btn} type="submit">Save Changes</button>
          <button style={styles.btnDanger} type="button" onClick={handleDelete}>Delete Group</button>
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
