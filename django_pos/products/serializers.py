from rest_framework import serializers
from .models import Product, Category, TaxGroup


class TaxGroupSerializer(serializers.ModelSerializer):
    """Serializer for TaxGroup model."""
    
    class Meta:
        model = TaxGroup
        fields = [
            "id",
            "name",
            "description",
            "tax_rate",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_tax_rate(self, value):
        """Validate tax rate is between 0 and 100."""
        if not (0 <= value <= 100):
            raise serializers.ValidationError("Tax rate must be between 0 and 100.")
        return value

    def validate_name(self, value):
        """Validate name is not empty."""
        if not value or not value.strip():
            raise serializers.ValidationError("Tax group name cannot be empty.")
        return value.strip()


class CategorySerializer(serializers.ModelSerializer):
    """Serializer for Category model."""
    
    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "description",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_name(self, value):
        """Validate name is not empty."""
        if not value or not value.strip():
            raise serializers.ValidationError("Category name cannot be empty.")
        return value.strip()


class ProductSerializer(serializers.ModelSerializer):
    """Serializer for Product model."""

    class Meta:
        model = Product
        fields = [
            "id",
            "supplier",
            "name",
            "description",
            "track_inventory",
            "photos",
            "display_image",
            "status",
            "category",
            "price",
            "tax_group",
            "get_sku",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["get_sku", "created_at", "updated_at"]

    def validate_price(self, value):
        """Validate price is not negative."""
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    def validate_name(self, value):
        """Validate product name is not empty."""
        if not value or not value.strip():
            raise serializers.ValidationError("Product name cannot be empty.")
        return value.strip()
