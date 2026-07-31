from django.contrib import admin
from .models import Client, IngestionLog, RegisteredUser, Administrator


@admin.register(Administrator)
class AdministratorAdmin(admin.ModelAdmin):
    list_display = ["user", "department", "phone", "created_at"]
    search_fields = ["user__username", "department"]
    date_hierarchy = "created_at"


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ["name", "email", "status", "city", "uploaded_by", "created_at"]
    list_filter = ["status"]
    search_fields = ["name", "email"]
    date_hierarchy = "created_at"


@admin.register(IngestionLog)
class IngestionLogAdmin(admin.ModelAdmin):
    list_display = ["filename", "status", "total_rows", "inserted_rows", "uploaded_by", "started_at"]
    list_filter = ["status"]
    date_hierarchy = "started_at"


@admin.register(RegisteredUser)
class RegisteredUserAdmin(admin.ModelAdmin):
    list_display = [
        "primer_nombre", "primer_apellido",
        "correo_principal", "pais_o_region", "fecha_de_registro",
    ]
    list_filter = ["pais_o_region"]
    search_fields = ["primer_nombre", "primer_apellido", "correo_principal"]
    date_hierarchy = "fecha_de_registro"
