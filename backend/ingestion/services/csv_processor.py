import io
import pandas as pd
import logging

logger = logging.getLogger(__name__)


class CsvProcessor:
    """process CSV data entirely in RAM (pandas), then return cleaned records."""

    NORMALISE_MAP = {
        "nombre": "name",
        "first name": "name",
        "first_name": "name",
        "full name": "name",
        "fullname": "name",
        "correo": "email",
        "e-mail": "email",
        "email address": "email",
        "telefono": "phone",
        "phone number": "phone",
        "teléfono": "phone",
        "ciudad": "city",
        "town": "city",
        "status": "status",
        "estado": "status",
    }

    VALID_STATUSES = {"Activo", "Inactivo", "Pendiente"}

    def process_bytes(self, raw: bytes, source: str = "upload") -> dict:
        return self._process(raw, source)

    def process_buffer(self, buffer: bytes) -> dict:
        return self._process(buffer, "buffer")

    def _process(self, raw: bytes, source: str) -> dict:
        try:
            df = pd.read_csv(io.BytesIO(raw))
        except Exception as exc:
            raise ValueError(f"CSV parse error: {exc}") from exc

        if df.empty:
            raise ValueError("CSV is empty")

        df.rename(columns=self.NORMALISE_MAP, inplace=True)

        if "name" not in df.columns:
            raise ValueError("CSV must contain a 'name' column (or 'nombre' / 'first name')")

        df.columns = [c.lower().replace(" ", "_") for c in df.columns]

        for col in ["email", "phone", "city", "status"]:
            if col not in df.columns:
                df[col] = ""

        df["email"] = df["email"].fillna("").astype(str).str.strip().str.lower()
        df["phone"] = df["phone"].fillna("").astype(str).str.strip()
        df["city"] = df["city"].fillna("").astype(str).str.strip()
        df["status"] = df["status"].fillna("Pendiente").astype(str).str.strip().str.capitalize()
        df["status"] = df["status"].apply(lambda s: s if s in self.VALID_STATUSES else "Pendiente")

        errors: list[str] = []
        records: list[dict] = []

        for idx, row in df.iterrows():
            name = str(row.get("name", "")).strip()
            if not name:
                errors.append(f"Row {idx + 2}: missing name")
                continue

            records.append({
                "name": name,
                "email": row.get("email", ""),
                "phone": row.get("phone", ""),
                "city": row.get("city", ""),
                "status": row.get("status", "Pendiente"),
            })

        return {
            "records": records,
            "total_rows": len(df),
            "failed_rows": len(errors),
            "errors": errors,
        }
