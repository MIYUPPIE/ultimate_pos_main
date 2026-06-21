from decimal import Decimal

from django.test import TestCase

from payments.serializers import PaymentSerializer
from payments.models import Payment
from sales.models import Sale


class PaymentStatusSyncTests(TestCase):
    def _create_sale(self, total="100.00"):
        return Sale.objects.create(
            subtotal=Decimal(total),
            tax_amount=Decimal("0"),
            total_amount=Decimal(total),
            status="pending",
        )

    def test_completed_payment_marks_sale_completed(self):
        sale = self._create_sale()
        data = {
            "sale": sale.id,
            "amount": "100.00",
            "currency": "NGN",
            "payment_method": "cash",
            "reference": "REF-COMPLETE",
            "status": "completed",
        }

        serializer = PaymentSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        payment = serializer.save()
        self.assertIsInstance(payment, Payment)

        sale.refresh_from_db()
        self.assertEqual(sale.status, "completed")
        self.assertEqual(sale.amount_paid, Decimal("100.00"))
        self.assertEqual(sale.change_amount, Decimal("0"))

    def test_partial_completed_payment_updates_amount_but_not_status(self):
        sale = self._create_sale("150.00")
        data = {
            "sale": sale.id,
            "amount": "50.00",
            "currency": "NGN",
            "payment_method": "cash",
            "reference": "REF-PARTIAL",
            "status": "completed",
        }

        serializer = PaymentSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()

        sale.refresh_from_db()
        self.assertEqual(sale.status, "pending")
        self.assertEqual(sale.amount_paid, Decimal("50.00"))
        self.assertEqual(sale.change_amount, Decimal("0"))

    def test_pending_payment_does_not_increment_amount_until_completed(self):
        sale = self._create_sale("80.00")
        create_data = {
            "sale": sale.id,
            "amount": "80.00",
            "currency": "NGN",
            "payment_method": "bank_transfer",
            "reference": "REF-PENDING",
            "status": "pending",
        }

        serializer = PaymentSerializer(data=create_data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        payment = serializer.save()

        sale.refresh_from_db()
        self.assertEqual(sale.amount_paid, Decimal("0"))
        self.assertEqual(sale.status, "pending")

        update_data = {"status": "completed"}
        update_serializer = PaymentSerializer(payment, data=update_data, partial=True)
        self.assertTrue(update_serializer.is_valid(), update_serializer.errors)
        update_serializer.save()

        sale.refresh_from_db()
        self.assertEqual(sale.amount_paid, Decimal("80.00"))
        self.assertEqual(sale.status, "completed")
