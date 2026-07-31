import { useEffect, useState } from "react";
import { fetchRegisteredUsers, createRegisteredUser, fetchUserAnalytics } from "../../services/api";
import type { RegisteredUser, UserAnalytics } from "../../types";

const card: React.CSSProperties = {
  background: "#ffffff", borderRadius: 10, padding: "20px 24px",
  border: "1px solid #e2e8f0", marginBottom: 24,
};

const input: React.CSSProperties = {
  width: "100%", padding: "8px 12px", borderRadius: 6,
  border: "1px solid #e2e8f0", fontSize: 13,
};

export default function UserRegistry() {
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    primer_nombre: "", segundo_nombre: "", primer_apellido: "", segundo_apellido: "",
    correo_principal: "", correo_secundario: "", uso_del_proceso: "", pais_o_region: "",
  });

  const load = () => {
    setLoading(true);
    Promise.all([fetchRegisteredUsers(), fetchUserAnalytics()])
      .then(([u, a]) => { setUsers(u); setAnalytics(a); })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRegisteredUser(form);
    setForm({ primer_nombre: "", segundo_nombre: "", primer_apellido: "", segundo_apellido: "", correo_principal: "", correo_secundario: "", uso_del_proceso: "", pais_o_region: "" });
    setShowForm(false);
    load();
  };

  if (loading) return <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>loading...</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>Registro de Usuarios</h1>
          <p style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>{users.length} usuarios registrados</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{
          padding: "10px 20px", borderRadius: 8, border: "none",
          background: showForm ? "#f1f5f9" : "#2563eb",
          color: showForm ? "#475569" : "#fff", fontSize: 13, fontWeight: 600,
        }}>
          {showForm ? "Cancelar" : "+ Nuevo usuario"}
        </button>
      </div>

      {showForm && (
        <div style={card}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Registrar nuevo usuario</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Primer nombre *</label>
                <input style={input} value={form.primer_nombre} onChange={(e) => setForm({ ...form, primer_nombre: e.target.value })} required />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Segundo nombre</label>
                <input style={input} value={form.segundo_nombre} onChange={(e) => setForm({ ...form, segundo_nombre: e.target.value })} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Primer apellido *</label>
                <input style={input} value={form.primer_apellido} onChange={(e) => setForm({ ...form, primer_apellido: e.target.value })} required />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Segundo apellido</label>
                <input style={input} value={form.segundo_apellido} onChange={(e) => setForm({ ...form, segundo_apellido: e.target.value })} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Correo principal *</label>
                <input type="email" style={input} value={form.correo_principal} onChange={(e) => setForm({ ...form, correo_principal: e.target.value })} required />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Correo secundario</label>
                <input type="email" style={input} value={form.correo_secundario} onChange={(e) => setForm({ ...form, correo_secundario: e.target.value })} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>Uso del proceso</label>
                <input style={input} value={form.uso_del_proceso} onChange={(e) => setForm({ ...form, uso_del_proceso: e.target.value })} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#475569" }}>País / Región</label>
                <input style={input} value={form.pais_o_region} onChange={(e) => setForm({ ...form, pais_o_region: e.target.value })} />
              </div>
            </div>
            <button type="submit" style={{
              padding: "10px 24px", borderRadius: 8, border: "none",
              background: "#2563eb", color: "#fff", fontSize: 13, fontWeight: 600,
            }}>
              Guardar
            </button>
          </form>
        </div>
      )}

      <div style={{
        display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 24,
      }}>
        <div style={card}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Total usuarios</h3>
          <div style={{ fontSize: 32, fontWeight: 700, color: "#8b5cf6" }}>{analytics?.total ?? 0}</div>
        </div>
        <div style={card}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Países registrados</h3>
          <div style={{ fontSize: 32, fontWeight: 700, color: "#2563eb" }}>{analytics?.by_country.length ?? 0}</div>
        </div>
      </div>

      <div style={{ background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
              {["Nombre", "Apellidos", "Correo principal", "País", "Uso del proceso", "Registro"].map((h) => (
                <th key={h} style={{ padding: "10px 14px", fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase", textAlign: "left" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 40, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>No hay usuarios registrados</td></tr>
            ) : users.map((u) => (
              <tr key={u.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "10px 14px", fontSize: 13, fontWeight: 500 }}>{u.primer_nombre} {u.segundo_nombre}</td>
                <td style={{ padding: "10px 14px", fontSize: 13 }}>{u.primer_apellido} {u.segundo_apellido}</td>
                <td style={{ padding: "10px 14px", fontSize: 13 }}>{u.correo_principal}</td>
                <td style={{ padding: "10px 14px", fontSize: 13 }}>{u.pais_o_region || "-"}</td>
                <td style={{ padding: "10px 14px", fontSize: 13 }}>{u.uso_del_proceso || "-"}</td>
                <td style={{ padding: "10px 14px", fontSize: 11, color: "#94a3b8" }}>
                  {new Date(u.fecha_de_registro).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
