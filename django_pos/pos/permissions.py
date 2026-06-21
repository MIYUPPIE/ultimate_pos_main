from rest_framework import permissions
from authentication.models import CustomUser


class IsCashier(permissions.BasePermission):
    """
    Allow access only to Cashier users
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'Cashier'


class IsBranchManager(permissions.BasePermission):
    """
    Allow access only to Branch Manager users
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'BranchManager'


class IsFinanceManager(permissions.BasePermission):
    """
    Allow access only to Finance Manager users
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'FinanceManager'


class IsInventoryManager(permissions.BasePermission):
    """
    Allow access only to Inventory Manager users
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'InventoryManager'


class IsAdmin(permissions.BasePermission):
    """
    Allow access only to Admin users
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'Admin'


class HasPermission(permissions.BasePermission):
    """
    Check if user has specific permission code
    """
    def has_permission(self, request, view):
        permission_code = getattr(view, 'required_permission', None)
        if not permission_code:
            return True
        return request.user.has_permission(permission_code)


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Allow access to object owner or admin
    """
    def has_object_permission(self, request, view, obj):
        if request.user.role == 'Admin':
            return True
        return obj.cashier == request.user if hasattr(obj, 'cashier') else obj.user == request.user


class IsFromSameBranch(permissions.BasePermission):
    """
    Allow access to users from the same branch
    """
    def has_object_permission(self, request, view, obj):
        if request.user.role in ['Admin', 'FinanceManager']:
            return True
        return obj.branch == request.user.branch if hasattr(obj, 'branch') else True


class CanPrintReceipt(permissions.BasePermission):
    """
    Allow access only if user has print_receipt permission
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.has_permission('print_receipt')


class CanProcessRefunds(permissions.BasePermission):
    """
    Allow access only if user has process_refunds permission
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.has_permission('process_refunds')


class CanViewAllBranches(permissions.BasePermission):
    """
    Allow access only if user can view all branches
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.can_view_all_branches()
