import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./context";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const from = (location.state as { from?: string })?.from || "/";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await login(username, password);
      navigate(from, { replace: true });
    } catch {
      setError("Invalid credentials");
    }
  };

  return (
    <div style={{
      maxWidth: 400, margin: "80px auto", padding: 32,
      background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0",
      boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
    }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Iniciar sesión</h1>
      <p style={{ fontSize: 14, color: "#64748b", marginBottom: 24 }}>
        Ingrese sus credenciales para acceder
      </p>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "#475569" }}>
            Usuario
          </label>
          <input
            value={username} onChange={(e) => setUsername(e.target.value)}
            style={{
              width: "100%", padding: "10px 14px", borderRadius: 8,
              border: "1px solid #e2e8f0", fontSize: 14,
            }}
            required
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "#475569" }}>
            Contraseña
          </label>
          <input
            type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            style={{
              width: "100%", padding: "10px 14px", borderRadius: 8,
              border: "1px solid #e2e8f0", fontSize: 14,
            }}
            required
          />
        </div>
        {error && <p style={{ color: "#dc2626", fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button type="submit" style={{
          width: "100%", padding: "12px 0", borderRadius: 8, border: "none",
          background: "#2563eb", color: "#fff", fontSize: 15, fontWeight: 600,
        }}>
          Entrar
        </button>
      </form>
      <p style={{ marginTop: 16, fontSize: 13, color: "#64748b", textAlign: "center" }}>
        ¿No tiene cuenta? <a href="/register" style={{ color: "#2563eb", fontWeight: 500 }}>Regístrese</a>
      </p>
    </div>
  );
}
