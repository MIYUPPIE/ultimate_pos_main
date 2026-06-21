from rest_framework import serializers

from .models import CustomUser, Permission, Role


class CustomUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = CustomUser
        fields = "__all__"


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = [
            "id",
            "code",
            "name",
            "description",
            "module",
            "created_at",
            "updated_at",
        ]


class RoleSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True, read_only=True)

    class Meta:
        model = Role
        fields = [
            "id",
            "name",
            "description",
            "is_active",
            "permissions",
        ]


class AdminUserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    role_display = serializers.CharField(source="get_role_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    permissions = PermissionSerializer(source="custom_permissions", many=True, read_only=True)
    custom_permissions = serializers.PrimaryKeyRelatedField(
        queryset=Permission.objects.all(), many=True, required=False
    )

    class Meta:
        model = CustomUser
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "role_display",
            "status",
            "status_display",
            "is_active",
            "is_staff",
            "is_superuser",
            "branch",
            "branch_name",
            "phone_number",
            "address",
            "profile_pic",
            "date_joined",
            "last_login",
            "last_login_ip",
            "last_activity",
            "is_verified",
            "custom_permissions",
            "permissions",
            "employee_id",
            "department",
            "hire_date",
            "salary_grade",
            "password",
        ]
        read_only_fields = [
            "date_joined",
            "last_login",
            "last_login_ip",
            "last_activity",
            "role_display",
            "status_display",
            "branch_name",
            "permissions",
        ]

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        custom_permissions = validated_data.pop("custom_permissions", [])
        user = CustomUser(**validated_data)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save()
        if custom_permissions:
            user.custom_permissions.set(custom_permissions)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        custom_permissions = validated_data.pop("custom_permissions", None)
        user = super().update(instance, validated_data)

        if password is not None:
            if password:
                user.set_password(password)
            else:
                user.set_unusable_password()
            user.save(update_fields=["password"])

        if custom_permissions is not None:
            user.custom_permissions.set(custom_permissions)

        return user


class TokenObtainPairResponseSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()

    def create(self, validated_data):
        raise NotImplementedError()

    def update(self, instance, validated_data):
        raise NotImplementedError()


class TokenRefreshResponseSerializer(serializers.Serializer):
    access = serializers.CharField()

    def create(self, validated_data):
        raise NotImplementedError()

    def update(self, instance, validated_data):
        raise NotImplementedError()
