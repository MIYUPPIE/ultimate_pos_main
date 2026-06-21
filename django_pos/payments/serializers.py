from decimal import Decimal

from django.db.models import Sum
from rest_framework.serializers import ModelSerializer, SerializerMethodField
from rest_framework import serializers
from .models import Payment


class PaymentSerializer(ModelSerializer):
    """Serializer for Payment model with validation."""
    sale_details = SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            "id",
            "sale",
            "sale_details",
            "amount",
            "currency",
            "payment_method",
            "reference",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_amount(self, value):
        """Validate that amount is positive."""
        if value <= 0:
            raise serializers.ValidationError("Payment amount must be greater than 0.")
        return value

    def validate_reference(self, value):
        """Validate that reference is unique."""
        existing = Payment.objects.filter(reference=value).exclude(
            pk=self.instance.pk if self.instance else None
        )
        if existing.exists():
            raise serializers.ValidationError("A payment with this reference already exists.")
        return value

    def validate(self, data):
        """Validate payment data."""
        reference = data.get("reference")
        if reference is None and self.instance is not None:
            reference = self.instance.reference

        if data.get("status") == "completed" and not reference:
            raise serializers.ValidationError(
                "A reference is required for completed payments."
            )
        return data

    # ------------------------------------------------------------------
    # Sale sync helpers
    # ------------------------------------------------------------------
    def _update_sale_payment_state(self, sale, latest_payment=None):
        """Update sale totals, change, and status based on completed payments."""
        if not sale:
            return

        completed_total = (
            sale.payments.filter(status="completed").aggregate(total=Sum("amount"))
            .get("total")
            or Decimal("0")
        )

        total_due = sale.total_amount or Decimal("0")
        change = completed_total - total_due

        sale.amount_paid = completed_total
        sale.change_amount = change if change > 0 else Decimal("0")

        if latest_payment and latest_payment.payment_method:
            sale.payment_method = latest_payment.payment_method

        if total_due and completed_total >= total_due:
            sale.status = "completed"
        elif completed_total > 0:
            sale.status = "pending"
        else:
            sale.status = sale.status or "pending"

        sale.save(
            update_fields=[
                "amount_paid",
                "change_amount",
                "payment_method",
                "status",
                "updated_at",
            ]
        )

    # ------------------------------------------------------------------
    # CRUD overrides
    # ------------------------------------------------------------------
    def create(self, validated_data):
        payment = super().create(validated_data)
        self._update_sale_payment_state(payment.sale, payment)
        return payment

    def update(self, instance, validated_data):
        previous_sale = instance.sale
        payment = super().update(instance, validated_data)

        if previous_sale and previous_sale != payment.sale:
            self._update_sale_payment_state(previous_sale)

        self._update_sale_payment_state(payment.sale, payment)
        return payment

    def get_sale_details(self, obj):
        """Return sale details if available."""
        if obj.sale:
            from sales.serializers import SaleSerializer
            return SaleSerializer(obj.sale, read_only=True).data
        return None
