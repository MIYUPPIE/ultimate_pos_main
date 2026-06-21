from django.contrib.auth import get_user_model
from django.http import HttpRequest, HttpResponse
from django.views.decorators.http import require_http_methods

from django_filters.rest_framework import DjangoFilterBackend
from drf_yasg.utils import swagger_auto_schema
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import Permission, Role
from .permissions import IsAdminOrUserManager
from .serializers import (
    AdminUserSerializer,
    CustomUserSerializer,
    PermissionSerializer,
    RoleSerializer,
    TokenObtainPairResponseSerializer,
    TokenRefreshResponseSerializer,
)
from .utils import ensure_default_roles


User = get_user_model()


class DecoratedTokenObtainPairView(TokenObtainPairView):
    """
    Token obtain view allows unauthenticated users to get access tokens.
    """
    permission_classes = (AllowAny,)

    @swagger_auto_schema(
        responses={
            status.HTTP_200_OK: TokenObtainPairResponseSerializer,
        }
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class DecoratedTokenRefreshView(TokenRefreshView):
    """
    Token refresh view allows unauthenticated users to refresh their tokens.
    """
    permission_classes = (AllowAny,)

    @swagger_auto_schema(
        responses={
            status.HTTP_200_OK: TokenRefreshResponseSerializer,
        }
    )
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


@require_http_methods(["GET"])
@permission_classes([AllowAny])
def no_permission_view(request: HttpRequest) -> HttpResponse:
    return Response(
        {"detail": "You do not have permission to access this resource."},
        status=403,
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def profile(request: HttpRequest) -> HttpResponse:
    if request.method == "GET":
        user = User.objects.get(pk=request.user.id)
        serializer = CustomUserSerializer(user)
        return Response(serializer.data, status=200)
    elif request.method == "POST":
        serializer = CustomUserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"detail": "Profile updated successfully", "status": "Ok"},
                status=200,
            )
        else:
            return Response(
                data={
                    "errors": serializer.errors,
                    "status": "error",
                    "detail": "An error occurred",
                },
                status=400,
            )


class CustomUserViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD endpoints for managing system users."""

    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, IsAdminOrUserManager]
    parser_classes = [JSONParser, FormParser, MultiPartParser]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter, DjangoFilterBackend]
    search_fields = [
        "username",
        "first_name",
        "last_name",
        "email",
        "phone_number",
        "employee_id",
    ]
    ordering_fields = ["date_joined", "last_login", "username", "first_name", "last_name"]
    ordering = ["-date_joined"]
    filterset_fields = [
        "role",
        "status",
        "is_active",
        "is_staff",
        "is_verified",
        "branch",
    ]

    def get_queryset(self):
        queryset = (
            User.objects.all()
            .select_related("branch")
            .prefetch_related("custom_permissions")
            .order_by("-date_joined")
        )

        # Restrict non-admin managers to their branch
        current_user = self.request.user
        if (
            current_user.is_authenticated
            and current_user.role != "Admin"
            and not current_user.is_superuser
            and current_user.branch_id
        ):
            queryset = queryset.filter(branch_id=current_user.branch_id)

        return queryset

    @action(detail=False, methods=["get"], url_path="stats")
    def stats(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        total = queryset.count()
        active = queryset.filter(is_active=True).count()
        inactive = queryset.filter(is_active=False).count()
        suspended = queryset.filter(status="suspended").count()
        by_role = {
            role: queryset.filter(role=role).count() for role, _ in User.ROLES
        }
        return Response(
            {
                "total": total,
                "active": active,
                "inactive": inactive,
                "suspended": suspended,
                "by_role": by_role,
            }
        )

    @action(detail=True, methods=["post"], url_path="reset-password")
    def reset_password(self, request, pk=None):
        user = self.get_object()
        password = request.data.get("password")
        if not password:
            return Response(
                {"detail": "Password is required."}, status=status.HTTP_400_BAD_REQUEST
            )
        user.set_password(password)
        user.save(update_fields=["password"])
        return Response({"detail": "Password reset successfully."})

    @action(detail=True, methods=["post"], url_path="status")
    def update_status(self, request, pk=None):
        user = self.get_object()
        status_value = request.data.get("status")
        valid_statuses = dict(User.STATUS_CHOICES)
        if status_value not in valid_statuses:
            return Response(
                {"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST
            )

        user.status = status_value
        if status_value == "active":
            user.is_active = True
        elif status_value == "inactive":
            user.is_active = False
        user.save(update_fields=["status", "is_active"])
        serializer = self.get_serializer(user)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="assign-role")
    def assign_role(self, request, pk=None):
        user = self.get_object()
        role = request.data.get("role")
        valid_roles = dict(User.ROLES)
        if role not in valid_roles:
            return Response(
                {"detail": "Invalid role."}, status=status.HTTP_400_BAD_REQUEST
            )
        user.role = role
        user.save(update_fields=["role"])
        serializer = self.get_serializer(user)
        return Response(serializer.data)


class RoleViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Role.objects.filter(is_active=True).order_by("name")
    serializer_class = RoleSerializer
    permission_classes = [IsAuthenticated, IsAdminOrUserManager]

    def get_queryset(self):
        ensure_default_roles()
        return super().get_queryset()


class PermissionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Permission.objects.all().order_by("module", "name")
    serializer_class = PermissionSerializer
    permission_classes = [IsAuthenticated, IsAdminOrUserManager]
