import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import type { AuthTokens } from "../../types";
import { login as apiLogin, register as apiRegister } from "../../services/api";

interface AuthContextType {
  user: AuthTokens["user"] | null;
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: {
    username: string; email: string; password: string;
    primer_nombre: string; segundo_nombre?: string;
    primer_apellido: string; segundo_apellido?: string;
    correo_secundario?: string; uso_del_proceso?: string; pais_o_region?: string;
  }) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthTokens["user"] | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("auth_user");
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch { localStorage.removeItem("auth_user"); }
    }
  }, []);

  const login = async (username: string, password: string) => {
    const tokens = await apiLogin(username, password);
    localStorage.setItem("access_token", tokens.access);
    localStorage.setItem("refresh_token", tokens.refresh);
    localStorage.setItem("auth_user", JSON.stringify(tokens.user));
    setUser(tokens.user);
  };

  const register = async (payload: Parameters<typeof apiRegister>[0]) => {
    await apiRegister(payload);
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("auth_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAdmin: !!user?.is_admin, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
