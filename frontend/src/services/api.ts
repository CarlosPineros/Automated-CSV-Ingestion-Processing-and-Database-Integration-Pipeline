import axios from "axios";
import type {
  Client,
  ClientListRecord,
  ClientStats,
  IngestionLog,
  UploadResult,
  RegisteredUser,
  UserAnalytics,
  AuthTokens,
} from "../types";

const http = axios.create({ baseURL: "/api" });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401) {
      const refresh = localStorage.getItem("refresh_token");
      if (refresh && err.config.url !== "/auth/login/") {
        try {
          const { data } = await axios.post("/api/token/refresh/", { refresh });
          localStorage.setItem("access_token", data.access);
          err.config.headers.Authorization = `Bearer ${data.access}`;
          return http(err.config);
        } catch {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(err);
  }
);

export async function login(username: string, password: string): Promise<AuthTokens> {
  const { data } = await http.post("/auth/login/", { username, password });
  return data;
}

export async function register(payload: {
  username: string; email: string; password: string;
  primer_nombre: string; segundo_nombre?: string;
  primer_apellido: string; segundo_apellido?: string;
  correo_secundario?: string; uso_del_proceso?: string; pais_o_region?: string;
}) {
  const { data } = await http.post("/auth/register/", payload);
  return data;
}

export async function fetchClients(params?: Record<string, string>): Promise<ClientListRecord[]> {
  const { data } = await http.get("/clients/", { params });
  return data.results ?? data;
}

export async function fetchClientStats(): Promise<ClientStats> {
  const { data } = await http.get("/clients/stats/");
  return data;
}

export async function fetchIncompleteClients(): Promise<ClientListRecord[]> {
  const { data } = await http.get("/clients/incomplete/");
  return data;
}

export async function fetchIngestions(): Promise<IngestionLog[]> {
  const { data } = await http.get("/ingestions/");
  return data.results ?? data;
}

export async function uploadCsv(file: File, source = "upload"): Promise<UploadResult> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("source", source);
  const { data } = await http.post("/upload/csv/", fd);
  return data;
}

export async function ingestFromEmail(sender: string, attachmentId = "csv"): Promise<UploadResult> {
  const { data } = await http.post("/upload/from_email/", {
    sender,
    attachment_id: attachmentId,
  });
  return data;
}

export async function ingestFromS3(key: string): Promise<UploadResult> {
  const { data } = await http.post("/upload/from_s3/", { key });
  return data;
}

export async function ingestFromSsh(config: {
  host: string;
  port?: number;
  username: string;
  password?: string;
  key_file?: string;
  remote_path: string;
}): Promise<UploadResult> {
  const { data } = await http.post("/upload/from_ssh/", config);
  return data;
}

export async function fetchRegisteredUsers(params?: Record<string, string>): Promise<RegisteredUser[]> {
  const { data } = await http.get("/users/", { params });
  return data.results ?? data;
}

export async function createRegisteredUser(user: Partial<RegisteredUser>): Promise<RegisteredUser> {
  const { data } = await http.post("/users/", user);
  return data;
}

export async function fetchUserAnalytics(): Promise<UserAnalytics> {
  const { data } = await http.get("/users/analytics/");
  return data;
}
