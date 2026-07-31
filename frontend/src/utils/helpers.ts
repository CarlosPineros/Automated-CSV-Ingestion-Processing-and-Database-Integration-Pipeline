export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function statusColor(status: string): string {
  switch (status.toLowerCase()) {
    case "activo":
      return "#16a34a";
    case "inactivo":
      return "#dc2626";
    case "pendiente":
      return "#ca8a04";
    default:
      return "#6b7280";
  }
}
