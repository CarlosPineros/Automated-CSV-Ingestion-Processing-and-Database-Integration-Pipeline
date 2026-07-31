import re
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Client, IngestionLog, RegisteredUser


def sanitize(value):
    """Strip dangerous chars and trim length."""
    if not isinstance(value, str):
        return value
    value = value.strip()
    value = re.sub(r"[<>&\"';\\]", "", value)
    return value[:500]


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = [
            "id", "name", "email", "phone", "city",
            "status", "raw_data", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_name(self, value):
        return sanitize(value)

    def validate_email(self, value):
        return sanitize(value)

    def validate_phone(self, value):
        return sanitize(value)

    def validate_city(self, value):
        return sanitize(value)


class ClientListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ["id", "name", "email", "status", "city", "created_at"]


class IngestionLogSerializer(serializers.ModelSerializer):
    uploaded_by_username = serializers.CharField(source="uploaded_by.username", read_only=True, default="")

    class Meta:
        model = IngestionLog
        fields = "__all__"
        read_only_fields = ["id", "started_at", "completed_at", "uploaded_by"]


class CsvUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    source = serializers.ChoiceField(
        choices=[("upload", "Upload"), ("email", "Email"), ("s3", "S3"), ("ssh", "SSH")],
        default="upload",
    )


class RegisteredUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = RegisteredUser
        fields = [
            "id", "user", "primer_nombre", "segundo_nombre",
            "primer_apellido", "segundo_apellido",
            "correo_principal", "correo_secundario", "uso_del_proceso",
            "fecha_de_registro", "pais_o_region",
        ]
        read_only_fields = ["id", "fecha_de_registro", "user"]

    def validate_primer_nombre(self, value):
        return sanitize(value)

    def validate_segundo_nombre(self, value):
        return sanitize(value)

    def validate_primer_apellido(self, value):
        return sanitize(value)

    def validate_segundo_apellido(self, value):
        return sanitize(value)

    def validate_correo_principal(self, value):
        return sanitize(value)

    def validate_correo_secundario(self, value):
        return sanitize(value)

    def validate_uso_del_proceso(self, value):
        return sanitize(value)

    def validate_pais_o_region(self, value):
        return sanitize(value)


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150, min_length=3)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, min_length=6)
    primer_nombre = serializers.CharField(max_length=100)
    segundo_nombre = serializers.CharField(max_length=100, required=False, default="")
    primer_apellido = serializers.CharField(max_length=100)
    segundo_apellido = serializers.CharField(max_length=100, required=False, default="")
    correo_secundario = serializers.EmailField(max_length=254, required=False, default="")
    uso_del_proceso = serializers.CharField(max_length=255, required=False, default="")
    pais_o_region = serializers.CharField(max_length=100, required=False, default="")

    def validate_username(self, value):
        return sanitize(value)

    def validate_email(self, value):
        return sanitize(value)

    def validate_primer_nombre(self, value):
        return sanitize(value)

    def validate_primer_apellido(self, value):
        return sanitize(value)

    def validate(self, data):
        if User.objects.filter(username=data["username"]).exists():
            raise serializers.ValidationError({"username": "Este usuario ya existe"})
        if RegisteredUser.objects.filter(correo_principal=data["email"]).exists():
            raise serializers.ValidationError({"email": "Este correo ya está registrado"})
        return data

    def create(self, validated_data):
        profile_fields = [
            "primer_nombre", "segundo_nombre", "primer_apellido",
            "segundo_apellido", "correo_secundario", "uso_del_proceso", "pais_o_region",
        ]
        profile_data = {k: validated_data.pop(k, "") for k in profile_fields}

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )

        RegisteredUser.objects.create(
            user=user,
            primer_nombre=profile_data["primer_nombre"],
            segundo_nombre=profile_data.get("segundo_nombre", ""),
            primer_apellido=profile_data["primer_apellido"],
            segundo_apellido=profile_data.get("segundo_apellido", ""),
            correo_principal=validated_data["email"],
            correo_secundario=profile_data.get("correo_secundario", ""),
            uso_del_proceso=profile_data.get("uso_del_proceso", ""),
            pais_o_region=profile_data.get("pais_o_region", ""),
        )

        return user


class SshConfigSerializer(serializers.Serializer):
    host = serializers.CharField(max_length=255)
    port = serializers.IntegerField(default=22)
    username = serializers.CharField(max_length=255)
    password = serializers.CharField(max_length=255, required=False, default="")
    key_file = serializers.CharField(max_length=512, required=False, default="")
    remote_path = serializers.CharField(max_length=1024)

    def validate_host(self, value):
        return sanitize(value)

    def validate_username(self, value):
        return sanitize(value)

    def validate_remote_path(self, value):
        return sanitize(value)
