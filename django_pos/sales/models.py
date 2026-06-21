from decimal import Decimal

from django.db import models
from django.utils import timezone

from customers.models import Customer
from authentication.models import CustomUser
from products.models import Product
from company.models import Branch
from utils.models import TimestampedModel


class SaleItem(models.Model):
    """Individual item in a sale"""
    product = models.ForeignKey(Product, models.CASCADE, db_column="product", related_name='sale_items')
    quantity = models.IntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    def get_tax_percentage(self):
        """Get tax percentage from product's tax group."""
        if self.product.tax_group:
            return self.product.tax_group.tax_rate
        return 0

    def get_tax_amount(self):
        """Calculate tax amount for this line item."""
        tax_percentage = self.get_tax_percentage()
        subtotal = self.get_subtotal()
        return (subtotal * tax_percentage) / 100

    def get_subtotal(self):
        """Get subtotal without tax (price * quantity)."""
        price = self.unit_price or self.product.price
        return price * self.quantity

    def get_line_total(self):
        """Get total including tax (price * quantity + tax - discount)."""
        return self.get_subtotal() - self.discount_amount + self.get_tax_amount()

    def total(self):
        """Get total including tax (price * quantity + tax)."""
        return self.get_subtotal() + self.get_tax_amount()

    class Meta:
        db_table = "SaleItems"
        verbose_name_plural = "SaleItems"
        verbose_name = "SaleItem"
        ordering = ['id']

    def __str__(self) -> str:
        return f"{self.product.name} - {self.quantity}"


class Sale(TimestampedModel):
    """Sales transaction with receipt tracking"""
    
    PAYMENT_METHOD_CHOICES = (
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('cheque', 'Cheque'),
        ('bank_transfer', 'Bank Transfer'),
        ('mobile_money', 'Mobile Money'),
        ('mixed', 'Mixed Payment'),
    )

    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    )

    # Core sale info
    sale_number = models.CharField(max_length=100, unique=True, db_index=True, null=True, blank=True)
    customer = models.ForeignKey(
        Customer, models.SET_NULL, db_column="customer", blank=True, null=True, related_name='sales'
    )
    items = models.ManyToManyField(SaleItem, blank=True, related_name='sales')
    
    # User and branch info
    cashier = models.ForeignKey(CustomUser, on_delete=models.PROTECT, related_name='sales', null=True, blank=True)
    branch = models.ForeignKey(Branch, on_delete=models.PROTECT, related_name='sales', null=True, blank=True)
    
    # Financial details
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount_reason = models.CharField(max_length=255, null=True, blank=True)
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Payment info
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash')
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    change_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Status and receipts
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    receipt_is_printed = models.BooleanField(default=False)
    print_count = models.IntegerField(default=0)
    last_printed_at = models.DateTimeField(null=True, blank=True)
    printed_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='printed_sales')
    
    # Additional info
    notes = models.TextField(null=True, blank=True)
    reference_number = models.CharField(max_length=100, null=True, blank=True)

    def calculate_totals(self):
        """Calculate and update all financial fields using Decimal arithmetic."""
        subtotal = sum(
            (Decimal(item.get_subtotal()) for item in self.items.all()),
            Decimal("0"),
        )
        tax_amount = sum(
            (Decimal(item.get_tax_amount()) for item in self.items.all()),
            Decimal("0"),
        )

        discount = Decimal(self.discount or 0)
        amount_paid = Decimal(self.amount_paid or 0)

        self.subtotal = subtotal
        self.tax_amount = tax_amount
        self.total_amount = subtotal + tax_amount - discount
        self.change_amount = amount_paid - self.total_amount

    def mark_as_printed(self, user):
        """Mark receipt as printed"""
        self.receipt_is_printed = True
        self.print_count += 1
        self.last_printed_at = timezone.now()
        self.printed_by = user
        self.save()

    def can_be_refunded(self):
        """Check if sale can be refunded"""
        return self.status == 'completed' and (timezone.now() - self.created_at).days <= 30

    def _get_total_tax(self):
        total_tax = 0
        for item in self.items.all():
            total_tax += item.get_tax_amount()
        return total_tax

    def _get_sub_total(self):
        sub_total = 0
        for item in self.items.all():
            sub_total += item.total()
        return sub_total

    def _grand_total(self):
        return self._get_sub_total() - self.discount + self._get_total_tax()

    @property
    def sub_total(self):
        return self.subtotal

    @property
    def grand_total(self):
        return self.total_amount

    @property
    def total_tax(self):
        return self.tax_amount

    class Meta:
        db_table = "Sales"
        verbose_name = "Sale"
        verbose_name_plural = "Sales"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['sale_number']),
            models.Index(fields=['cashier']),
            models.Index(fields=['branch']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self) -> str:
        return f"Sale {self.sale_number}"


class Receipt(TimestampedModel):
    """Receipt history and tracking"""
    
    RECEIPT_TYPE_CHOICES = (
        ('original', 'Original'),
        ('reprint', 'Reprint'),
        ('duplicate', 'Duplicate'),
    )

    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='receipts')
    receipt_type = models.CharField(max_length=20, choices=RECEIPT_TYPE_CHOICES, default='original')
    receipt_number = models.CharField(max_length=100, unique=True, db_index=True)
    printed_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True)
    printed_at = models.DateTimeField(auto_now_add=True)
    printer_name = models.CharField(max_length=255, null=True, blank=True)
    notes = models.TextField(null=True, blank=True)
    is_sent_to_customer = models.BooleanField(default=False)

    class Meta:
        db_table = "Receipts"
        verbose_name = "Receipt"
        verbose_name_plural = "Receipts"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['receipt_number']),
            models.Index(fields=['sale']),
            models.Index(fields=['printed_at']),
        ]

    def __str__(self):
        return f"Receipt {self.receipt_number}"
