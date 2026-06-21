from django.db import models
from django.contrib.auth.models import AbstractUser, PermissionsMixin
from django.utils import timezone
from company.models import Branch
from utils.models import TimestampedModel


class Permission(TimestampedModel):
    """
    Permission model for granular access control
    Example permissions: 'make_sales', 'view_reports', 'manage_inventory', 'print_receipt'
    """
    code = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True, null=True)
    module = models.CharField(
        max_length=50,
        choices=[
            ('sales', 'Sales'),
            ('inventory', 'Inventory'),
            ('reports', 'Reports'),
            ('users', 'Users'),
            ('settings', 'Settings'),
            ('payments', 'Payments'),
        ],
        default='sales'
    )

    def __str__(self):
        return f"{self.name} ({self.code})"

    class Meta:
        verbose_name = "Permission"
        verbose_name_plural = "Permissions"
        ordering = ['module', 'name']


class Role(TimestampedModel):
    """
    Role model for organizing permissions by user role
    """
    ROLE_CHOICES = (
        ('Cashier', 'Cashier'),
        ('InventoryManager', 'Inventory Manager'),
        ('BranchManager', 'Branch Manager'),
        ('FinanceManager', 'Finance Manager'),
        ('Admin', 'System Administrator'),
    )

    name = models.CharField(max_length=50, choices=ROLE_CHOICES, unique=True)
    description = models.TextField(blank=True, null=True)
    permissions = models.ManyToManyField(Permission, related_name='roles', blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.get_name_display()

    class Meta:
        verbose_name = "Role"
        verbose_name_plural = "Roles"
        ordering = ['name']


class CustomUser(AbstractUser, PermissionsMixin):
    """
    Custom user model with role-based access control
    """
    ROLES = (
        ('Cashier', 'Cashier'),
        ('InventoryManager', 'Inventory Manager'),
        ('BranchManager', 'Branch Manager'),
        ('FinanceManager', 'Finance Manager'),
        ('Admin', 'System Administrator'),
    )

    STATUS_CHOICES = (
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('suspended', 'Suspended'),
        ('on_leave', 'On Leave'),
    )

    # Core fields
    branch = models.ForeignKey(Branch, on_delete=models.SET_NULL, null=True, blank=True, related_name='users')
    role = models.CharField(max_length=50, choices=ROLES, default='Cashier')
    
    # Extended fields
    phone_number = models.CharField(max_length=15, null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    profile_pic = models.ImageField(upload_to='profile_pics/', null=True, blank=True)
    
    # Status and activity tracking
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    is_verified = models.BooleanField(default=False)
    last_login_ip = models.GenericIPAddressField(null=True, blank=True)
    last_activity = models.DateTimeField(auto_now=True)
    
    # Role-based permissions (custom for specific user if needed)
    custom_permissions = models.ManyToManyField(Permission, blank=True, related_name='custom_user_set')
    
    # Employee info
    employee_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    department = models.CharField(max_length=100, null=True, blank=True)
    hire_date = models.DateField(null=True, blank=True)
    salary_grade = models.CharField(max_length=50, null=True, blank=True)

    def __str__(self):
        return self.username

    def has_perm_code(self, code):
        return self.custom_permissions.filter(code=code).exists()
