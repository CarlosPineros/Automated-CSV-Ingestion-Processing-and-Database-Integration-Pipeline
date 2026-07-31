import { useEffect, useState } from "react";
import type { ClientStats, IngestionLog, UserAnalytics } from "../../types";
import { fetchClientStats, fetchIngestions, fetchUserAnalytics } from "../../services/api";

const card: React.CSSProperties = {
  background: "#ffffff", borderRadius: 10, padding: "20px 24px",
  border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
};

function Bar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
        <span style={{ fontWeight: 500, color: "#475569" }}>{label}</span>
        <span style={{ fontWeight: 700, color }}>{value}</span>
      </div>
      <div style={{ height: 8, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width 0.6s" }} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<ClientStats | null>(null);
  const [logs, setLogs] = useState<IngestionLog[]>([]);
  const [userAnalytics, setUserAnalytics] = useState<UserAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchClientStats(), fetchIngestions(), fetchUserAnalytics()])
      .then(([s, l, u]) => {
        setStats(s);
        setLogs(l.slice(0, 8));
        setUserAnalytics(u);
      })
      .catch(() => setError("could not load dashboard data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>loading...</div>;
  if (error) return <div style={{ textAlign: "center", padding: 60, color: "#dc2626" }}>{error}</div>;
  if (!stats) return null;

  const maxStatus = Math.max(stats.active, stats.inactive, stats.pending);
  const maxCountry = userAnalytics
    ? Math.max(...userAnalytics.by_country.map((c) => c.count), 1)
    : 1;

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>Dashboard</h1>
        <p style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>
          Resumen de la base de datos y actividad reciente
        </p>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, marginTop: 24,
      }}>
        {[
          { label: "Total clientes", value: stats.total, color: "#2563eb" },
          { label: "Activos", value: stats.active, color: "#16a34a" },
          { label: "Inactivos", value: stats.inactive, color: "#dc2626" },
          { label: "Pendientes", value: stats.pending, color: "#ca8a04" },
          { label: "Datos incompletos", value: stats.incomplete, color: "#64748b" },
          { label: "Usuarios registrados", value: userAnalytics?.total ?? 0, color: "#8b5cf6" },
        ].map((c) => (
          <div key={c.label} style={card}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {c.label}
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: c.color, marginTop: 4 }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 32 }}>
        <div style={card}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Clientes por estado</h3>
          <Bar value={stats.active} max={maxStatus} color="#16a34a" label="Activos" />
          <Bar value={stats.inactive} max={maxStatus} color="#dc2626" label="Inactivos" />
          <Bar value={stats.pending} max={maxStatus} color="#ca8a04" label="Pendientes" />
        </div>

        <div style={card}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>Usuarios por país / región</h3>
          {userAnalytics && userAnalytics.by_country.length > 0 ? (
            userAnalytics.by_country.slice(0, 8).map((c) => (
              <Bar key={c.pais_o_region} value={c.count} max={maxCountry} color="#8b5cf6" label={c.pais_o_region || "(sin especificar)"} />
            ))
          ) : (
            <p style={{ color: "#94a3b8", fontSize: 13 }}>Sin datos aún</p>
          )}
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Ingestiones recientes</h3>
        {logs.length === 0 ? (
          <div style={card}>
            <p style={{ color: "#94a3b8", textAlign: "center", padding: 16 }}>
              No hay ingestiones aún. <a href="/upload" style={{ color: "#2563eb", fontWeight: 500 }}>Subir CSV</a>
            </p>
          </div>
        ) : (
          <div style={{ background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                  {["Archivo", "Filas", "Insertadas", "Fallidas", "Estado", "Fecha"].map((h) => (
                    <th key={h} style={{ padding: "10px 14px", fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase", textAlign: "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 14px", fontSize: 13, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.filename}</td>
                    <td style={{ padding: "10px 14px", fontSize: 13 }}>{log.total_rows}</td>
                    <td style={{ padding: "10px 14px", fontSize: 13 }}>{log.inserted_rows}</td>
                    <td style={{ padding: "10px 14px", fontSize: 13 }}>{log.failed_rows}</td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{
                        display: "inline-block", padding: "2px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                        background: log.status === "completed" ? "#f0fdf4" : log.status === "failed" ? "#fef2f2" : "#fefce8",
                        color: log.status === "completed" ? "#16a34a" : log.status === "failed" ? "#dc2626" : "#ca8a04",
                      }}>{log.status}</span>
                    </td>
                    <td style={{ padding: "10px 14px", fontSize: 11, color: "#94a3b8" }}>
                      {new Date(log.started_at).toLocaleDateString("es-CO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
