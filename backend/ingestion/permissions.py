from rest_framework.permissions import BasePermission
from .models import Administrator


class IsAdmin(BasePermission):
    """Only administrators can access."""
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and Administrator.objects.filter(user=request.user).exists()
        )


class IsOwnerOrAdmin(BasePermission):
    """Admin sees all. Regular user sees only own data."""
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        if Administrator.objects.filter(user=request.user).exists():
            return True
        if hasattr(obj, "uploaded_by") and obj.uploaded_by == request.user:
            return True
        if hasattr(obj, "user") and obj.user == request.user:
            return True
        return False
