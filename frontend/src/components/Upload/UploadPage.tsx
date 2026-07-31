import { useState, useRef } from "react";
import { uploadCsv, ingestFromEmail, ingestFromS3, ingestFromSsh } from "../../services/api";
import type { UploadResult } from "../../types";

const sectionStyle: React.CSSProperties = {
  background: "#ffffff", borderRadius: 10, border: "1px solid #e2e8f0",
  padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
};

const inputStyle: React.CSSProperties = {
  display: "block", width: "100%", padding: "10px 12px",
  border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: 13, fontWeight: 600, color: "#475569",
  marginBottom: 4, marginTop: 12,
};

export default function UploadPage() {
  const [mode, setMode] = useState<"file" | "email" | "s3" | "ssh">("file");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [sender, setSender] = useState("");
  const [attachmentId, setAttachmentId] = useState("csv");
  const [s3Key, setS3Key] = useState("");
  const [sshHost, setSshHost] = useState("");
  const [sshPort, setSshPort] = useState("22");
  const [sshUser, setSshUser] = useState("");
  const [sshPass, setSshPass] = useState("");
  const [sshKey, setSshKey] = useState("");
  const [sshPath, setSshPath] = useState("");

  const clear = () => { setResult(null); setError(""); };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true); setError(""); setResult(null);
    try { setResult(await uploadCsv(file)); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "upload failed"); }
    finally { setLoading(false); }
  };

  const handleEmail = async () => {
    if (!sender) return;
    setLoading(true); setError(""); setResult(null);
    try { setResult(await ingestFromEmail(sender, attachmentId)); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "email fetch failed"); }
    finally { setLoading(false); }
  };

  const handleS3 = async () => {
    if (!s3Key) return;
    setLoading(true); setError(""); setResult(null);
    try { setResult(await ingestFromS3(s3Key)); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "s3 fetch failed"); }
    finally { setLoading(false); }
  };

  const handleSsh = async () => {
    if (!sshHost || !sshUser || !sshPath) return;
    setLoading(true); setError(""); setResult(null);
    try {
      setResult(await ingestFromSsh({
        host: sshHost, port: parseInt(sshPort) || 22,
        username: sshUser, password: sshPass, key_file: sshKey, remote_path: sshPath,
      }));
    } catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "ssh fetch failed"); }
    finally { setLoading(false); }
  };

  const tab = (key: string, label: string) => (
    <button onClick={() => { setMode(key as typeof mode); clear(); }} style={{
      padding: "10px 20px", border: "1px solid #e2e8f0", borderRight: "none",
      background: mode === key ? "#2563eb" : "#ffffff",
      color: mode === key ? "#ffffff" : "#475569", fontSize: 14, fontWeight: 500,
      borderRadius: 0, transition: "all 0.15s",
    }}>
      {label}
    </button>
  );

  const btn = (onClick: () => void, disabled: boolean, label: string) => (
    <button onClick={onClick} disabled={disabled} style={{
      marginTop: 16, padding: "10px 28px", border: "none", borderRadius: 8,
      background: disabled ? "#cbd5e1" : "#2563eb", color: "#ffffff",
      fontSize: 14, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
    }}>
      {loading ? "processing..." : label}
    </button>
  );

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600 }}>Importar datos</h1>
        <p style={{ fontSize: 14, color: "#64748b", marginTop: 4 }}>
          Seleccione una fuente para ingestar registros desde un archivo CSV
        </p>
      </div>

      <div style={{
        display: "flex", marginTop: 24, marginBottom: 24,
        border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden", width: "fit-content",
      }}>
        {tab("file", "Archivo")}
        {tab("email", "Gmail")}
        {tab("s3", "S3")}
        {tab("ssh", "SSH")}
      </div>

      <div style={{ maxWidth: 560 }}>
        {mode === "file" && (
          <div style={sectionStyle}>
            <p style={{ fontSize: 14, color: "#475569", marginBottom: 16 }}>
              Seleccione un archivo <strong>.csv</strong> de su computadora. Se procesará completamente en memoria.
            </p>
            <div onClick={() => fileRef.current?.click()} style={{
              border: "2px dashed #cbd5e1", borderRadius: 8, padding: 32,
              textAlign: "center", cursor: "pointer",
              background: file ? "#f0fdf4" : "#fafafa",
            }}>
              <div style={{ fontSize: 28, marginBottom: 8 }}>{file ? "📄" : "📁"}</div>
              {file ? (
                <div>
                  <p style={{ fontWeight: 600, fontSize: 14 }}>{file.name}</p>
                  <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{(file.size / 1024).toFixed(1)} kb</p>
                </div>
              ) : (
                <div>
                  <p style={{ fontWeight: 500, fontSize: 14, color: "#475569" }}>Haga clic para seleccionar</p>
                  <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>o arrastre el archivo</p>
                </div>
              )}
              <input ref={fileRef} type="file" accept=".csv" hidden onChange={(e) => { setFile(e.target.files?.[0] || null); clear(); }} />
            </div>
            {btn(handleUpload, !file || loading, "Subir e ingestar")}
          </div>
        )}

        {mode === "email" && (
          <div style={sectionStyle}>
            <p style={{ fontSize: 14, color: "#475569", marginBottom: 8 }}>
              Descargue el adjunto CSV más reciente desde Gmail. Requiere credenciales de API de Gmail configuradas.
            </p>
            <label style={labelStyle}>Correo del remitente</label>
            <input type="email" value={sender} onChange={(e) => { setSender(e.target.value); clear(); }} placeholder="user@gmail.com" style={inputStyle} />
            <label style={labelStyle}>ID del adjunto</label>
            <input type="text" value={attachmentId} onChange={(e) => { setAttachmentId(e.target.value); clear(); }} placeholder="csv" style={inputStyle} />
            {btn(handleEmail, !sender || loading, "Obtener e ingestar")}
          </div>
        )}

        {mode === "s3" && (
          <div style={sectionStyle}>
            <p style={{ fontSize: 14, color: "#475569", marginBottom: 8 }}>
              Obtenga un archivo CSV desde un bucket S3 (LocalStack en desarrollo, AWS S3 en producción).
            </p>
            <label style={labelStyle}>Clave del objeto S3</label>
            <input type="text" value={s3Key} onChange={(e) => { setS3Key(e.target.value); clear(); }} placeholder="path/to/file.csv" style={inputStyle} />
            {btn(handleS3, !s3Key || loading, "Obtener e ingestar")}
          </div>
        )}

        {mode === "ssh" && (
          <div style={sectionStyle}>
            <p style={{ fontSize: 14, color: "#475569", marginBottom: 8 }}>
              Conéctese vía SFTP/SSH a un servidor remoto y descargue un archivo CSV automáticamente.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={labelStyle}>Host *</label>
                <input type="text" value={sshHost} onChange={(e) => setSshHost(e.target.value)} placeholder="192.168.1.100" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Puerto</label>
                <input type="number" value={sshPort} onChange={(e) => setSshPort(e.target.value)} placeholder="22" style={inputStyle} />
              </div>
            </div>
            <label style={labelStyle}>Usuario *</label>
            <input type="text" value={sshUser} onChange={(e) => setSshUser(e.target.value)} placeholder="root" style={inputStyle} />
            <label style={labelStyle}>Contraseña</label>
            <input type="password" value={sshPass} onChange={(e) => setSshPass(e.target.value)} placeholder="••••••••" style={inputStyle} />
            <label style={labelStyle}>Archivo de clave privada (opcional)</label>
            <input type="text" value={sshKey} onChange={(e) => setSshKey(e.target.value)} placeholder="/path/to/id_rsa" style={inputStyle} />
            <label style={labelStyle}>Ruta remota del CSV *</label>
            <input type="text" value={sshPath} onChange={(e) => setSshPath(e.target.value)} placeholder="/home/data/export.csv" style={inputStyle} />
            {btn(handleSsh, !sshHost || !sshUser || !sshPath || loading, "Conectar e ingestar")}
          </div>
        )}

        {error && (
          <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: 14 }}>
            {error}
          </div>
        )}

        {result && (
          <div style={{
            marginTop: 16, padding: 16, borderRadius: 8, border: "1px solid #e2e8f0",
            background: result.status === "completed" ? "#f0fdf4" : "#fef2f2",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 20 }}>{result.status === "completed" ? "✅" : "❌"}</span>
              <span style={{ fontWeight: 600, fontSize: 16, color: result.status === "completed" ? "#16a34a" : "#dc2626" }}>
                {result.status === "completed" ? "Ingestión completa" : "Ingestión fallida"}
              </span>
            </div>
            <table style={{ fontSize: 14, borderCollapse: "collapse" }}>
              <tbody>
                {[["archivo", result.filename], ["filas totales", String(result.total_rows)], ["insertadas", String(result.inserted)], result.failed > 0 && ["fallidas", String(result.failed)]]
                  .filter(Boolean)
                  .map(([k, v]) => (
                    <tr key={k as string}>
                      <td style={{ padding: "4px 16px 4px 0", color: "#64748b", fontWeight: 500 }}>{(k as string).toLowerCase()}</td>
                      <td style={{ padding: "4px 0" }}>{v as string}</td>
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
