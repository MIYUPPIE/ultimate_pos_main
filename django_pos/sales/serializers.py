from decimal import Decimal

from rest_framework import serializers
from rest_framework.serializers import ModelSerializer, SerializerMethodField
from rest_framework.serializers import ValidationError
from .models import Sale, SaleItem
from products.serializers import ProductSerializer
from customers.serializers import CustomerSerializer


class SaleItemSerializer(ModelSerializer):
    """Serializer for SaleItem with product details and pricing metadata."""
    product_details = ProductSerializer(source='product', read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_display_image = SerializerMethodField()
    unit_price = SerializerMethodField()
    price = SerializerMethodField()
    line_subtotal = SerializerMethodField()
    total_price = SerializerMethodField()
    tax_amount = SerializerMethodField()
    tax_percentage = SerializerMethodField()
    total = SerializerMethodField()

    class Meta:
        model = SaleItem
        fields = [
            "id",
            "product",
            "product_details",
            "product_name",
            "product_display_image",
            "quantity",
            "unit_price",
            "price",
            "line_subtotal",
            "total_price",
            "tax_percentage",
            "tax_amount",
            "total",
        ]

    def validate_quantity(self, value):
        """Validate that quantity is positive."""
        if value <= 0:
            raise ValidationError("Quantity must be greater than 0.")
        return value

    def _get_unit_price(self, obj):
        return obj.unit_price or obj.product.price

    def get_product_display_image(self, obj):
        display_image = getattr(obj.product, "display_image", None)
        request = self.context.get("request") if hasattr(self, "context") else None
        if not display_image:
            return None
        image_url = getattr(display_image, "url", None)
        if not image_url:
            return None
        if request is not None:
            return request.build_absolute_uri(image_url)
        return image_url

    def get_unit_price(self, obj):
        return round(self._get_unit_price(obj), 2)

    def get_price(self, obj):
        return self.get_unit_price(obj)

    def get_line_subtotal(self, obj):
        return round(obj.get_subtotal(), 2)

    def get_total_price(self, obj):
        subtotal = Decimal(str(obj.get_subtotal()))
        tax = Decimal(str(obj.get_tax_amount()))
        discount = Decimal(obj.discount_amount or 0)
        total = subtotal - discount + tax
        return round(total, 2)

    def get_tax_amount(self, obj):
        """Calculate tax amount."""
        return round(obj.get_tax_amount(), 2)

    def get_tax_percentage(self, obj):
        """Get tax percentage."""
        return obj.get_tax_percentage()

    def get_total(self, obj):
        """Get total for this item (price * quantity + tax)."""
        return round(obj.total(), 2)


class SaleSerializer(ModelSerializer):
    """Serializer for Sale with nested items and customer details."""
    items = SaleItemSerializer(many=True, required=True)
    customer_details = CustomerSerializer(source='customer', read_only=True)
    tax_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Sale
        fields = [
            "id",
            "created_at",
            "updated_at",
            "customer",
            "customer_details",
            "items",
            "receipt_is_printed",
            "discount",
            "sub_total",
            "grand_total",
            "tax_amount",
            "total_tax",
        ]
        read_only_fields = ["receipt_is_printed", "created_at", "updated_at"]

    def validate_discount(self, value):
        """Validate that discount is not negative."""
        if value < 0:
            raise ValidationError("Discount cannot be negative.")
        return value

    def validate_items(self, value):
        """Validate items data."""
        if not value:
            raise ValidationError("A sale must have at least one item.")
        
        # Check for duplicate products
        product_ids = [item.get('product').id if hasattr(item.get('product'), 'id') 
                      else item.get('product') for item in value]
        if len(product_ids) != len(set(product_ids)):
            raise ValidationError("Duplicate products in sale items are not allowed.")
        
        return value

    def _recalculate_totals(self, sale: Sale):
        """Recalculate and persist aggregate totals for the sale."""
        sale.calculate_totals()
        sale.save(update_fields=["subtotal", "tax_amount", "total_amount", "change_amount"])

    def create(self, validated_data):
        """Custom create method to handle nested serialization for items."""
        items_data = validated_data.pop("items", [])
        
        items = []
        for item_data in items_data:
            item = SaleItem.objects.create(**item_data)
            items.append(item)

        sale = Sale.objects.create(**validated_data)
        sale.items.set([item.id for item in items])
        self._recalculate_totals(sale)
        return sale

    def update(self, instance, validated_data):
        """Update sale with new items."""
        items_data = validated_data.pop("items", None)
        
        # Update basic fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        # Update items if provided
        if items_data is not None:
            # Delete old items
            instance.items.all().delete()
            
            # Create new items
            items = []
            for item_data in items_data:
                item = SaleItem.objects.create(**item_data)
                items.append(item)
            
            instance.items.set([item.id for item in items])
        
        instance.save()
        self._recalculate_totals(instance)
        return instance


# ==================== NEW SERIALIZERS FOR RECEIPT PRINTING ====================

from sales.models import Receipt
from authentication.models import CustomUser
from company.models import Branch


class CashierSerializer(serializers.ModelSerializer):
    """Serializer for Cashier user info"""
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'role', 'employee_id', 'branch']


class SaleDetailSerializer(serializers.ModelSerializer):
    """Detailed sale serializer for receipt printing"""
    cashier = CashierSerializer(read_only=True)
    customer = CustomerSerializer(read_only=True)
    items = SaleItemSerializer(many=True, read_only=True)
    printed_by = CashierSerializer(read_only=True)
    branch = serializers.SerializerMethodField()
    total_items_count = serializers.SerializerMethodField()

    class Meta:
        model = Sale
        fields = [
            'id', 'sale_number', 'cashier', 'customer', 'branch',
            'items', 'total_items_count', 'subtotal', 'discount', 'discount_reason',
            'tax_amount', 'total_amount', 'payment_method',
            'amount_paid', 'change_amount', 'status',
            'receipt_is_printed', 'print_count', 'last_printed_at',
            'printed_by', 'notes', 'created_at', 'reference_number'
        ]

    def get_branch(self, obj):
        if obj.branch:
            return {
                'id': obj.branch.id,
                'name': obj.branch.name,
                'code': obj.branch.code,
                'address': obj.branch.address,
                'phone': obj.branch.phone if hasattr(obj.branch, 'phone') else ''
            }
        return None

    def get_total_items_count(self, obj):
        return obj.items.count()


class ReceiptSerializer(serializers.ModelSerializer):
    """Serializer for Receipt tracking"""
    printed_by = CashierSerializer(read_only=True)
    sale_number = serializers.CharField(source='sale.sale_number', read_only=True)

    class Meta:
        model = Receipt
        fields = [
            'id', 'receipt_number', 'sale_number', 'receipt_type',
            'printed_by', 'printed_at', 'printer_name',
            'is_sent_to_customer', 'notes', 'created_at'
        ]
        read_only_fields = ['receipt_number', 'printed_at', 'created_at']


class SaleStatisticsSerializer(serializers.Serializer):
    """Serializer for sales statistics"""
    date = serializers.DateField()
    total_sales = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_items = serializers.IntegerField()
    average_transaction = serializers.DecimalField(max_digits=12, decimal_places=2)
    payment_methods = serializers.DictField()


