import type { ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../Auth/context";

const adminNav = [
  { path: "/", label: "dashboard" },
  { path: "/clients", label: "clientes" },
  { path: "/users", label: "usuarios" },
  { path: "/upload", label: "subir csv" },
];

const clientNav = [
  { path: "/", label: "dashboard" },
  { path: "/clients", label: "mis clientes" },
  { path: "/upload", label: "subir csv" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const nav = isAdmin ? adminNav : clientNav;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{
        background: "#ffffff", borderBottom: "1px solid #e2e8f0",
        padding: "0 24px", height: 56,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <span style={{ fontWeight: 700, fontSize: 18, color: "#2563eb" }}>
            Pipeline CSV
          </span>
          <nav style={{ display: "flex", gap: 4 }}>
            {nav.map(({ path, label }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "8px 16px", borderRadius: 6, fontSize: 14,
                  fontWeight: 500,
                  color: location.pathname === path ? "#2563eb" : "#64748b",
                  background: location.pathname === path ? "#eff6ff" : "transparent",
                  transition: "all 0.15s",
                }}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {isAuthenticated ? (
            <>
              <span style={{ fontSize: 13, color: "#64748b" }}>{user?.username}</span>
              <button onClick={logout} style={{
                padding: "6px 14px", borderRadius: 6, border: "1px solid #e2e8f0",
                background: "#fff", fontSize: 12, fontWeight: 500, color: "#64748b",
              }}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <NavLink to="/login" style={{
              padding: "6px 14px", borderRadius: 6, border: "none",
              background: "#2563eb", color: "#fff", fontSize: 13, fontWeight: 500,
              textDecoration: "none",
            }}>
              Iniciar sesión
            </NavLink>
          )}
        </div>
      </header>

      <main style={{ flex: 1, padding: "32px 0" }} className="container">
        {children}
      </main>

      <footer style={{
        borderTop: "1px solid #e2e8f0", padding: "16px 24px",
        textAlign: "center", fontSize: 12, color: "#94a3b8",
      }}>
        Automated CSV Ingestion Pipeline &middot; Django + React + PostgreSQL
      </footer>
    </div>
  );
}
