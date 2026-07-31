import { useEffect, useState, useCallback } from "react";
import type { ClientListRecord } from "../../types";
import { fetchClients } from "../../services/api";

const statusColors: Record<string, string> = {
  Activo: "#16a34a",
  Inactivo: "#dc2626",
  Pendiente: "#ca8a04",
};

export default function ClientList() {
  const [clients, setClients] = useState<ClientListRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const data = await fetchClients(params);
      setClients(data);
    } catch {
      setError("failed to load clients");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>clients</h1>
        <p style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>
          browse, search and filter imported client records
        </p>
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          marginTop: 24,
          marginBottom: 24,
          flexWrap: "wrap",
        }}
      >
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: "8px 12px",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            background: "#ffffff",
            fontSize: 14,
            color: "#1e293b",
            minWidth: 140,
          }}
        >
          <option value="">all statuses</option>
          {["Activo", "Inactivo", "Pendiente"].map((s) => (
            <option key={s} value={s.toLowerCase()}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: "8px 12px",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            fontSize: 14,
            flex: 1,
            minWidth: 200,
            outline: "none",
          }}
        />

        <button
          onClick={() => load()}
          style={{
            padding: "8px 20px",
            border: "none",
            borderRadius: 8,
            background: "#2563eb",
            color: "#ffffff",
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          search
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: "#fef2f2",
            color: "#dc2626",
            fontSize: 14,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>
          loading...
        </div>
      ) : (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            overflow: "hidden",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "#f8fafc",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                {["name", "email", "city", "status", "created"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "12px 16px",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#64748b",
                      textTransform: "uppercase",
                      textAlign: "left",
                      letterSpacing: "0.03em",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      padding: 48,
                      textAlign: "center",
                      color: "#94a3b8",
                      fontSize: 14,
                    }}
                  >
                    no clients found.{" "}
                    <a href="/upload" style={{ color: "#2563eb" }}>
                      import a csv
                    </a>
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr
                    key={c.id}
                    style={{ borderBottom: "1px solid #f1f5f9" }}
                  >
                    <td
                      style={{
                        padding: "12px 16px",
                        fontWeight: 500,
                        fontSize: 14,
                      }}
                    >
                      {c.name}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: 13,
                        color: "#475569",
                      }}
                    >
                      {c.email || "—"}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: 13,
                        color: "#475569",
                      }}
                    >
                      {c.city || "—"}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 10px",
                          borderRadius: 99,
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#ffffff",
                          background:
                            statusColors[c.status] || "#64748b",
                        }}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        fontSize: 12,
                        color: "#94a3b8",
                      }}
                    >
                      {new Date(c.created_at).toLocaleDateString("es-CO", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
