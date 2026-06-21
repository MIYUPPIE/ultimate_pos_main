import 'package:flutter/material.dart';
import '../models/auth.dart';

/// Provider for role-based access control
class RoleProvider extends ChangeNotifier {
  CustomUser? _currentUser;
  List<String> _userPermissions = [];
  String? _userRole;

  // Getters
  CustomUser? get currentUser => _currentUser;
  List<String> get userPermissions => _userPermissions;
  String? get userRole => _userRole;

  // Role constants
  static const String ROLE_CASHIER = 'cashier';
  static const String ROLE_INVENTORY_MANAGER = 'inventory_manager';
  static const String ROLE_BRANCH_MANAGER = 'branch_manager';
  static const String ROLE_FINANCE_MANAGER = 'finance_manager';
  static const String ROLE_ADMIN = 'admin';

  // Permission constants
  static const String PERM_MAKE_SALES = 'make_sales';
  static const String PERM_PRINT_RECEIPT = 'print_receipt';
  static const String PERM_PROCESS_REFUNDS = 'process_refunds';
  static const String PERM_MANAGE_INVENTORY = 'manage_inventory';
  static const String PERM_VIEW_REPORTS = 'view_reports';
  static const String PERM_MANAGE_USERS = 'manage_users';
  static const String PERM_VIEW_BRANCH_DATA = 'view_branch_data';
  static const String PERM_VIEW_ALL_BRANCHES = 'view_all_branches';
  static const String PERM_ACCESS_SETTINGS = 'access_settings';

  /// Set current user
  void setUser(CustomUser user) {
    _currentUser = user;
    _userRole = user.role;
    _setPermissionsForRole(user.role);
    notifyListeners();
  }

  /// Set permissions based on role
  void _setPermissionsForRole(String role) {
    _userPermissions = [];

    switch (role.toLowerCase()) {
      case ROLE_CASHIER:
        _userPermissions = [
          PERM_MAKE_SALES,
          PERM_PRINT_RECEIPT,
        ];
        break;

      case ROLE_INVENTORY_MANAGER:
        _userPermissions = [
          PERM_MANAGE_INVENTORY,
          PERM_VIEW_REPORTS,
        ];
        break;

      case ROLE_BRANCH_MANAGER:
        _userPermissions = [
          PERM_MAKE_SALES,
          PERM_PRINT_RECEIPT,
          PERM_VIEW_BRANCH_DATA,
          PERM_VIEW_REPORTS,
          PERM_PROCESS_REFUNDS,
        ];
        break;

      case ROLE_FINANCE_MANAGER:
        _userPermissions = [
          PERM_VIEW_REPORTS,
          PERM_VIEW_ALL_BRANCHES,
          PERM_PROCESS_REFUNDS,
        ];
        break;

      case ROLE_ADMIN:
        _userPermissions = [
          PERM_MAKE_SALES,
          PERM_PRINT_RECEIPT,
          PERM_MANAGE_INVENTORY,
          PERM_VIEW_REPORTS,
          PERM_MANAGE_USERS,
          PERM_VIEW_BRANCH_DATA,
          PERM_VIEW_ALL_BRANCHES,
          PERM_ACCESS_SETTINGS,
          PERM_PROCESS_REFUNDS,
        ];
        break;
    }
  }

  /// Check if user has permission
  bool hasPermission(String permission) {
    return _userPermissions.contains(permission);
  }

  /// Check if user has all permissions
  bool hasAllPermissions(List<String> permissions) {
    return permissions.every((perm) => _userPermissions.contains(perm));
  }

  /// Check if user has any permission
  bool hasAnyPermission(List<String> permissions) {
    return permissions.any((perm) => _userPermissions.contains(perm));
  }

  /// Check if user has specific role
  bool hasRole(String role) {
    return _userRole?.toLowerCase() == role.toLowerCase();
  }

  /// Check if user is cashier
  bool get isCashier => hasRole(ROLE_CASHIER);

  /// Check if user is inventory manager
  bool get isInventoryManager => hasRole(ROLE_INVENTORY_MANAGER);

  /// Check if user is branch manager
  bool get isBranchManager => hasRole(ROLE_BRANCH_MANAGER);

  /// Check if user is finance manager
  bool get isFinanceManager => hasRole(ROLE_FINANCE_MANAGER);

  /// Check if user is admin
  bool get isAdmin => hasRole(ROLE_ADMIN);

  /// Check if user can make sales
  bool get canMakeSales => hasPermission(PERM_MAKE_SALES);

  /// Check if user can print receipt
  bool get canPrintReceipt => hasPermission(PERM_PRINT_RECEIPT);

  /// Check if user can process refunds
  bool get canProcessRefunds => hasPermission(PERM_PROCESS_REFUNDS);

  /// Check if user can manage inventory
  bool get canManageInventory => hasPermission(PERM_MANAGE_INVENTORY);

  /// Check if user can view reports
  bool get canViewReports => hasPermission(PERM_VIEW_REPORTS);

  /// Check if user can manage users
  bool get canManageUsers => hasPermission(PERM_MANAGE_USERS);

  /// Check if user can view branch data
  bool get canViewBranchData => hasPermission(PERM_VIEW_BRANCH_DATA);

  /// Check if user can view all branches
  bool get canViewAllBranches => hasPermission(PERM_VIEW_ALL_BRANCHES);

  /// Check if user can access settings
  bool get canAccessSettings => hasPermission(PERM_ACCESS_SETTINGS);

  /// Get role display name
  static String getRoleDisplayName(String role) {
    final names = {
      ROLE_CASHIER: 'Cashier',
      ROLE_INVENTORY_MANAGER: 'Inventory Manager',
      ROLE_BRANCH_MANAGER: 'Branch Manager',
      ROLE_FINANCE_MANAGER: 'Finance Manager',
      ROLE_ADMIN: 'Administrator',
    };
    return names[role.toLowerCase()] ?? role;
  }

  /// Get role color
  static Color getRoleColor(String role) {
    final colors = {
      ROLE_CASHIER: Colors.blue,
      ROLE_INVENTORY_MANAGER: Colors.green,
      ROLE_BRANCH_MANAGER: Colors.orange,
      ROLE_FINANCE_MANAGER: Colors.purple,
      ROLE_ADMIN: Colors.red,
    };
    return colors[role.toLowerCase()] ?? Colors.grey;
  }

  /// Get all available roles
  static List<String> getAllRoles() {
    return [
      ROLE_CASHIER,
      ROLE_INVENTORY_MANAGER,
      ROLE_BRANCH_MANAGER,
      ROLE_FINANCE_MANAGER,
      ROLE_ADMIN,
    ];
  }

  /// Clear user
  void clearUser() {
    _currentUser = null;
    _userRole = null;
    _userPermissions = [];
    notifyListeners();
  }
}
