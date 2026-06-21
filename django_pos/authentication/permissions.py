from rest_framework.permissions import BasePermission


class IsAdminOrUserManager(BasePermission):
    """Allow requests from Admin role, superusers, or users with manage_users permission."""

    message = "You do not have permission to manage user accounts."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if getattr(user, "is_superuser", False):
            return True

        role = getattr(user, "role", None)
        if role == "Admin":
            return True

        # Users granted the manage_users permission manually via custom_permissions
        permissions_manager = getattr(user, "custom_permissions", None)
        if permissions_manager is not None and permissions_manager.filter(code="manage_users").exists():
            return True

        return False
