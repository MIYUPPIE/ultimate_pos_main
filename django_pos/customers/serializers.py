from rest_framework import serializers
from .models import Customer


class CustomerSerializer(serializers.ModelSerializer):
    """Serializer for Customer model with validation."""
    
    class Meta:
        model = Customer
        fields = [
            "id",
            "first_name",
            "last_name",
            "phone",
            "email",
            "address",
            "tax_number",
            "is_active",
            "photo",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_phone(self, value):
        """Validate phone number."""
        if value and not value.replace("+", "").replace("-", "").replace(" ", "").isdigit():
            raise serializers.ValidationError("Phone number must contain only digits, spaces, + or -.")
        return value

    def validate_email(self, value):
        """Validate email uniqueness if provided."""
        if value:
            existing = Customer.objects.filter(email=value).exclude(pk=self.instance.pk if self.instance else None)
            if existing.exists():
                raise serializers.ValidationError("A customer with this email already exists.")
        return value

    def validate_first_name(self, value):
        """Validate first name is not empty."""
        if not value or not value.strip():
            raise serializers.ValidationError("First name cannot be empty.")
        return value.strip()
