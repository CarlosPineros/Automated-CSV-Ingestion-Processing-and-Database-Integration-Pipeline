from django.urls import path
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"clients", views.ClientViewSet, basename="client")
router.register(r"ingestions", views.IngestionViewSet, basename="ingestion")
router.register(r"upload", views.UploadViewSet, basename="upload")
router.register(r"users", views.RegisteredUserViewSet, basename="registereduser")
router.register(r"auth", views.AuthViewSet, basename="auth")

urlpatterns = router.urls
