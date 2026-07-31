export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  status: "Activo" | "Inactivo" | "Pendiente";
  created_at: string;
  updated_at: string;
}

export interface ClientListRecord {
  id: number;
  name: string;
  email: string;
  status: string;
  city: string;
  created_at: string;
}

export interface ClientStats {
  total: number;
  active: number;
  inactive: number;
  pending: number;
  incomplete: number;
}

export interface IngestionLog {
  id: number;
  filename: string;
  total_rows: number;
  inserted_rows: number;
  failed_rows: number;
  status: string;
  error_detail: string;
  started_at: string;
  completed_at: string | null;
}

export interface UploadResult {
  status: string;
  filename: string;
  total_rows: number;
  inserted: number;
  failed: number;
  error?: string;
}

export interface RegisteredUser {
  id: number;
  primer_nombre: string;
  segundo_nombre: string;
  primer_apellido: string;
  segundo_apellido: string;
  correo_principal: string;
  correo_secundario: string;
  uso_del_proceso: string;
  fecha_de_registro: string;
  pais_o_region: string;
}

export interface UserAnalytics {
  total: number;
  by_country: { pais_o_region: string; count: number }[];
  registrations_over_time: { fecha_de_registro__date: string; count: number }[];
}

export interface AuthTokens {
  access: string;
  refresh: string;
  user: { id: number; username: string; email: string; is_admin: boolean };
}
