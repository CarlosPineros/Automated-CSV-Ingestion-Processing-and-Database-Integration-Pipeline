import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context";

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "10px 14px", borderRadius: 8,
  border: "1px solid #e2e8f0", fontSize: 14,
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "#475569",
};

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [form, setForm] = useState({
    username: "", email: "", password: "",
    primer_nombre: "", segundo_nombre: "",
    primer_apellido: "", segundo_apellido: "",
    correo_secundario: "", uso_del_proceso: "", pais_o_region: "",
  });

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      setOk(true);
    } catch {
      setError("Error al registrar. Verifique los datos.");
    }
  };

  if (ok) {
    return (
      <div style={{
        maxWidth: 480, margin: "60px auto", padding: 32,
        background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0",
        textAlign: "center",
      }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "#16a34a" }}>¡Registrado!</h2>
        <p style={{ margin: "12px 0 20px", color: "#64748b", fontSize: 14 }}>
          Ya puede iniciar sesión con su cuenta.
        </p>
        <button onClick={() => navigate("/login")} style={{
          padding: "10px 24px", borderRadius: 8, border: "none",
          background: "#2563eb", color: "#fff", fontSize: 14, fontWeight: 600,
        }}>
          Ir a iniciar sesión
        </button>
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: 520, margin: "40px auto", padding: 32,
      background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0",
      boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
    }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Registrarse</h1>
      <p style={{ fontSize: 14, color: "#64748b", marginBottom: 24 }}>
        Cree una cuenta para acceder al sistema
      </p>
      <form onSubmit={handleSubmit}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: "#2563eb", marginBottom: 12, marginTop: 8 }}>Cuenta de acceso</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={labelStyle}>Usuario *</label>
            <input style={inputStyle} value={form.username} onChange={set("username")} required minLength={3} maxLength={150} />
          </div>
          <div>
            <label style={labelStyle}>Contraseña *</label>
            <input type="password" style={inputStyle} value={form.password} onChange={set("password")} required minLength={6} />
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Correo electrónico *</label>
          <input type="email" style={inputStyle} value={form.email} onChange={set("email")} required />
        </div>

        <h3 style={{ fontSize: 14, fontWeight: 600, color: "#2563eb", marginBottom: 12, marginTop: 20 }}>Datos personales</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={labelStyle}>Primer nombre *</label>
            <input style={inputStyle} value={form.primer_nombre} onChange={set("primer_nombre")} required maxLength={100} />
          </div>
          <div>
            <label style={labelStyle}>Segundo nombre</label>
            <input style={inputStyle} value={form.segundo_nombre} onChange={set("segundo_nombre")} maxLength={100} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={labelStyle}>Primer apellido *</label>
            <input style={inputStyle} value={form.primer_apellido} onChange={set("primer_apellido")} required maxLength={100} />
          </div>
          <div>
            <label style={labelStyle}>Segundo apellido</label>
            <input style={inputStyle} value={form.segundo_apellido} onChange={set("segundo_apellido")} maxLength={100} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={labelStyle}>Correo secundario</label>
            <input type="email" style={inputStyle} value={form.correo_secundario} onChange={set("correo_secundario")} />
          </div>
          <div>
            <label style={labelStyle}>País / Región</label>
            <input style={inputStyle} value={form.pais_o_region} onChange={set("pais_o_region")} maxLength={100} />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={labelStyle}>Uso del proceso</label>
          <input style={inputStyle} value={form.uso_del_proceso} onChange={set("uso_del_proceso")} maxLength={255} />
        </div>

        {error && <p style={{ color: "#dc2626", fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button type="submit" style={{
          width: "100%", padding: "12px 0", borderRadius: 8, border: "none",
          background: "#2563eb", color: "#fff", fontSize: 15, fontWeight: 600,
        }}>
          Crear cuenta
        </button>
      </form>
      <p style={{ marginTop: 16, fontSize: 13, color: "#64748b", textAlign: "center" }}>
        ¿Ya tiene cuenta? <a href="/login" style={{ color: "#2563eb", fontWeight: 500 }}>Inicie sesión</a>
      </p>
    </div>
  );
}
