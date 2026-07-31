import re
from django.db import models
from django.contrib.auth.models import User


def sanitize_text(value: str) -> str:
    """Strip and limit characters to prevent injection."""
    if not isinstance(value, str):
        return value
    value = value.strip()
    value = re.sub(r"[<>&\"';]", "", value)
    return value[:500]


class Administrator(models.Model):
    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="admin_profile",
        verbose_name="Cuenta de usuario",
    )
    phone = models.CharField(max_length=50, blank=True, default="", verbose_name="Teléfono")
    department = models.CharField(max_length=100, blank=True, default="", verbose_name="Departamento")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Fecha de creación")

    class Meta:
        verbose_name = "Administrador"
        verbose_name_plural = "Administradores"

    def __str__(self) -> str:
        return f"Admin: {self.user.username}"


class Client(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "Activo", "Active"
        INACTIVE = "Inactivo", "Inactive"
        PENDING = "Pendiente", "Pending"

    name = models.CharField(max_length=255, db_index=True)
    email = models.EmailField(max_length=255, blank=True, default="")
    phone = models.CharField(max_length=50, blank=True, default="")
    city = models.CharField(max_length=255, blank=True, default="")
    status = models.CharField(
        max_length=20, choices=Status.choices, db_index=True
    )
    raw_data = models.JSONField(default=dict, blank=True)
    uploaded_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="clients", verbose_name="Subido por",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["status", "created_at"]),
            models.Index(fields=["email"]),
            models.Index(fields=["uploaded_by", "created_at"]),
        ]
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.name} ({self.status})"


class IngestionLog(models.Model):
    filename = models.CharField(max_length=512)
    total_rows = models.IntegerField(default=0)
    inserted_rows = models.IntegerField(default=0)
    failed_rows = models.IntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=[
            ("pending", "Pending"),
            ("processing", "Processing"),
            ("completed", "Completed"),
            ("failed", "Failed"),
        ],
        default="pending",
    )
    error_detail = models.TextField(blank=True, default="")
    uploaded_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="ingestions", verbose_name="Subido por",
    )
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["started_at"]),
            models.Index(fields=["uploaded_by", "started_at"]),
        ]
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"{self.filename} [{self.status}]"


class RegisteredUser(models.Model):
    user = models.OneToOneField(
        User, on_delete=models.CASCADE, null=True, blank=True,
        related_name="profile", verbose_name="Cuenta de usuario",
    )
    primer_nombre = models.CharField(max_length=100, verbose_name="Primer nombre")
    segundo_nombre = models.CharField(max_length=100, blank=True, default="", verbose_name="Segundo nombre")
    primer_apellido = models.CharField(max_length=100, verbose_name="Primer apellido")
    segundo_apellido = models.CharField(max_length=100, blank=True, default="", verbose_name="Segundo apellido")
    correo_principal = models.EmailField(max_length=254, unique=True, verbose_name="Correo principal")
    correo_secundario = models.EmailField(max_length=254, blank=True, default="", verbose_name="Correo secundario")
    uso_del_proceso = models.CharField(max_length=255, blank=True, default="", verbose_name="Uso del proceso")
    fecha_de_registro = models.DateTimeField(auto_now_add=True, verbose_name="Fecha de registro")
    pais_o_region = models.CharField(max_length=100, blank=True, default="", verbose_name="País o región")

    class Meta:
        verbose_name = "Usuario registrado"
        verbose_name_plural = "Usuarios registrados"
        ordering = ["-fecha_de_registro"]
        indexes = [
            models.Index(fields=["correo_principal"]),
            models.Index(fields=["pais_o_region", "fecha_de_registro"]),
        ]

    def __str__(self) -> str:
        return f"{self.primer_nombre} {self.primer_apellido} ({self.correo_principal})"
