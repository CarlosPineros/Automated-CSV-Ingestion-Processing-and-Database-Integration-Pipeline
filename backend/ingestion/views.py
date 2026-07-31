from django.db.models import Q, Count
from django.utils.timezone import now
from django.contrib.auth.models import User
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import Client, IngestionLog, RegisteredUser, Administrator
from .permissions import IsAdmin, IsOwnerOrAdmin
from .serializers import (
    ClientSerializer,
    ClientListSerializer,
    IngestionLogSerializer,
    CsvUploadSerializer,
    RegisteredUserSerializer,
    RegisterSerializer,
    SshConfigSerializer,
)
from .services.csv_processor import CsvProcessor
from .services.s3_service import S3Service
from .services.email_service import EmailService
from .services.ssh_service import SshService
from django.conf import settings


def _is_admin(user) -> bool:
    return Administrator.objects.filter(user=user).exists()


class ClientViewSet(viewsets.ModelViewSet):
    serializer_class = ClientSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Client.objects.select_related("uploaded_by")
        if not _is_admin(self.request.user):
            qs = qs.filter(uploaded_by=self.request.user)
        status_filter = self.request.query_params.get("status")
        search = self.request.query_params.get("search")
        if status_filter:
            qs = qs.filter(status__iexact=status_filter)
        if search:
            qs = qs.filter(
                Q(name__icontains=search) | Q(email__icontains=search)
            )
        return qs[:1000]

    def get_serializer_class(self):
        if self.action == "list":
            return ClientListSerializer
        return ClientSerializer

    @action(detail=False, methods=["get"])
    def stats(self, request):
        base = Client.objects
        if not _is_admin(request.user):
            base = base.filter(uploaded_by=request.user)
        return Response(
            {
                "total": base.count(),
                "active": base.filter(status=Client.Status.ACTIVE).count(),
                "inactive": base.filter(status=Client.Status.INACTIVE).count(),
                "pending": base.filter(status=Client.Status.PENDING).count(),
                "incomplete": base.filter(
                    Q(city="") | Q(email="") | Q(phone="")
                ).count(),
            }
        )

    @action(detail=False, methods=["get"])
    def incomplete(self, request):
        qs = Client.objects.filter(Q(city="") | Q(email="") | Q(phone=""))
        if not _is_admin(request.user):
            qs = qs.filter(uploaded_by=request.user)
        qs = qs.only("id", "name", "email", "city", "phone", "status")[:200]
        return Response(ClientListSerializer(qs, many=True).data)


class IngestionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = IngestionLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = IngestionLog.objects.select_related("uploaded_by")
        if not _is_admin(self.request.user):
            qs = qs.filter(uploaded_by=self.request.user)
        return qs


class RegisteredUserViewSet(viewsets.ModelViewSet):
    queryset = RegisteredUser.objects.select_related("user").all()
    serializer_class = RegisteredUserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        if not _is_admin(self.request.user):
            qs = qs.filter(user=self.request.user)
        return qs

    @action(detail=False, methods=["get"])
    def me(self, request):
        profile = RegisteredUser.objects.filter(user=request.user).first()
        if not profile:
            return Response({"detail": "No profile found"}, status=404)
        return Response(RegisteredUserSerializer(profile).data)

    @action(detail=False, methods=["get"])
    def analytics(self, request):
        if _is_admin(request.user):
            total = RegisteredUser.objects.count()
            by_country = list(
                RegisteredUser.objects.values("pais_o_region")
                .annotate(count=Count("id"))
                .order_by("-count")[:20]
            )
            recent = list(
                RegisteredUser.objects.values("fecha_de_registro__date")
                .annotate(count=Count("id"))
                .order_by("fecha_de_registro__date")[:30]
            )
        else:
            total = RegisteredUser.objects.filter(user=request.user).count()
            by_country = list(
                RegisteredUser.objects.filter(user=request.user)
                .values("pais_o_region")
                .annotate(count=Count("id"))
                .order_by("-count")[:20]
            )
            recent = list(
                RegisteredUser.objects.filter(user=request.user)
                .values("fecha_de_registro__date")
                .annotate(count=Count("id"))
                .order_by("fecha_de_registro__date")[:30]
            )
        return Response({
            "total": total,
            "by_country": by_country,
            "registrations_over_time": recent,
        })


class AuthViewSet(viewsets.ViewSet):
    permission_classes = [AllowAny]

    @action(detail=False, methods=["post"])
    def login(self, request):
        from django.contrib.auth import authenticate
        from rest_framework_simplejwt.tokens import RefreshToken

        username = str(request.data.get("username", "")).strip()[:150]
        password = str(request.data.get("password", ""))
        user = authenticate(username=username, password=password)
        if not user:
            return Response(
                {"error": "Credenciales inválidas"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        refresh = RefreshToken.for_user(user)
        is_admin = Administrator.objects.filter(user=user).exists()
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "is_admin": is_admin,
            },
        })

    @action(detail=False, methods=["post"])
    def register(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {"id": user.id, "username": user.username, "email": user.email},
            status=status.HTTP_201_CREATED,
        )


class UploadViewSet(viewsets.ViewSet):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    def _get_user(self, request):
        if request.user and request.user.is_authenticated:
            return request.user
        return None

    @action(detail=False, methods=["post"])
    def csv(self, request):
        serializer = CsvUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        file = serializer.validated_data["file"]
        source = serializer.validated_data["source"]
        user = self._get_user(request)
        log = IngestionLog.objects.create(
            filename=file.name, status="processing",
            uploaded_by=user,
        )

        try:
            processor = CsvProcessor()
            raw_data = file.read()
            result = processor.process_bytes(raw_data, source=source)

            clients = [Client(**row, uploaded_by=user) for row in result["records"]]
            inserted = len(clients)
            if inserted:
                Client.objects.bulk_create(clients, batch_size=500)

            log.total_rows = result["total_rows"]
            log.inserted_rows = inserted
            log.failed_rows = result["failed_rows"]
            log.status = "completed"
            log.completed_at = now()
            log.save()

            return Response(
                {
                    "status": "completed",
                    "filename": file.name,
                    "total_rows": log.total_rows,
                    "inserted": inserted,
                    "failed": log.failed_rows,
                }
            )
        except Exception as exc:
            log.status = "failed"
            log.error_detail = str(exc)[:1000]
            log.completed_at = now()
            log.save()
            return Response(
                {"status": "failed", "error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["post"])
    def from_email(self, request):
        sender = str(request.data.get("sender", "")).strip()[:254]
        attachment_id = str(request.data.get("attachment_id", "csv")).strip()[:255]
        user = self._get_user(request)

        log = IngestionLog.objects.create(
            filename=f"email:{attachment_id}", status="processing",
            uploaded_by=user,
        )

        try:
            email_service = EmailService()
            buffer, filename = email_service.download_attachment(
                sender=sender, id_file=attachment_id
            )
            if buffer is None:
                raise FileNotFoundError(
                    f"no attachment found from {sender} matching '{attachment_id}'"
                )

            processor = CsvProcessor()
            result = processor.process_buffer(buffer)

            clients = [Client(**row, uploaded_by=user) for row in result["records"]]
            inserted = len(clients)
            if inserted:
                Client.objects.bulk_create(clients, batch_size=500)

            log.filename = filename or log.filename
            log.total_rows = result["total_rows"]
            log.inserted_rows = inserted
            log.failed_rows = result["failed_rows"]
            log.status = "completed"
            log.completed_at = now()
            log.save()

            return Response(
                {
                    "status": "completed",
                    "filename": log.filename,
                    "total_rows": log.total_rows,
                    "inserted": inserted,
                    "failed": log.failed_rows,
                }
            )
        except Exception as exc:
            log.status = "failed"
            log.error_detail = str(exc)[:1000]
            log.completed_at = now()
            log.save()
            return Response(
                {"status": "failed", "error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["post"])
    def from_s3(self, request):
        s3_key = str(request.data.get("key", "")).strip()[:1024]
        if not s3_key:
            return Response(
                {"error": "key is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = self._get_user(request)
        log = IngestionLog.objects.create(
            filename=f"s3://{settings.S3_BUCKET}/{s3_key}",
            status="processing",
            uploaded_by=user,
        )

        try:
            s3 = S3Service()
            buffer = s3.download_object(s3_key)
            if buffer is None:
                raise FileNotFoundError(
                    f"object s3://{settings.S3_BUCKET}/{s3_key} not found"
                )

            processor = CsvProcessor()
            result = processor.process_buffer(buffer)

            clients = [Client(**row, uploaded_by=user) for row in result["records"]]
            inserted = len(clients)
            if inserted:
                Client.objects.bulk_create(clients, batch_size=500)

            log.total_rows = result["total_rows"]
            log.inserted_rows = inserted
            log.failed_rows = result["failed_rows"]
            log.status = "completed"
            log.completed_at = now()
            log.save()

            return Response(
                {
                    "status": "completed",
                    "key": s3_key,
                    "total_rows": log.total_rows,
                    "inserted": inserted,
                    "failed": log.failed_rows,
                }
            )
        except Exception as exc:
            log.status = "failed"
            log.error_detail = str(exc)[:1000]
            log.completed_at = now()
            log.save()
            return Response(
                {"status": "failed", "error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["post"])
    def from_ssh(self, request):
        serializer = SshConfigSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        ssh = SshService(
            host=serializer.validated_data["host"],
            port=serializer.validated_data.get("port", 22),
            username=serializer.validated_data.get("username", ""),
            password=serializer.validated_data.get("password", ""),
            key_file=serializer.validated_data.get("key_file", ""),
        )
        remote_path = serializer.validated_data["remote_path"]
        user = self._get_user(request)

        log = IngestionLog.objects.create(
            filename=f"ssh://{serializer.validated_data['host']}{remote_path}",
            status="processing",
            uploaded_by=user,
        )

        try:
            raw_data = ssh.fetch_file(remote_path)
            if raw_data is None:
                raise FileNotFoundError(f"file not found at {remote_path}")

            processor = CsvProcessor()
            result = processor.process_bytes(raw_data, source="ssh")

            clients = [Client(**row, uploaded_by=user) for row in result["records"]]
            inserted = len(clients)
            if inserted:
                Client.objects.bulk_create(clients, batch_size=500)

            log.total_rows = result["total_rows"]
            log.inserted_rows = inserted
            log.failed_rows = result["failed_rows"]
            log.status = "completed"
            log.completed_at = now()
            log.save()

            return Response(
                {
                    "status": "completed",
                    "total_rows": log.total_rows,
                    "inserted": inserted,
                    "failed": log.failed_rows,
                }
            )
        except Exception as exc:
            log.status = "failed"
            log.error_detail = str(exc)[:1000]
            log.completed_at = now()
            log.save()
            return Response(
                {"status": "failed", "error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
