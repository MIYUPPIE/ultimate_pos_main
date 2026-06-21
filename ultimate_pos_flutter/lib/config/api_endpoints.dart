import 'app_config.dart';

/// API Endpoints Configuration matching Django backend
class ApiEndpoints {
  // Base URL from AppConfig
  static String get baseUrl => AppConfig.apiBaseUrl;

  // Authentication endpoints (matching Django router.py)
  static String get login => '$baseUrl/auth/token/';  // POST with username & password
  static String get register => '$baseUrl/auth/register/';
  static String get logout => '$baseUrl/auth/logout/';
  static String get refreshToken => '$baseUrl/auth/token/refresh/';
  static String get currentUser => '$baseUrl/auth/profile/';
  static String get changePassword => '$baseUrl/auth/change-password/';

  // Product endpoints
  static String get products => '$baseUrl/products/';
  static String productDetail(int id) => '$baseUrl/products/$id/';
  static String get categories => '$baseUrl/categories/';
  static String categoryDetail(int id) => '$baseUrl/categories/$id/';
  static String get searchProducts => '$baseUrl/products/search/';

  // Sales endpoints
  static String get sales => '$baseUrl/sales/';
  static String saleDetail(int id) => '$baseUrl/sales/$id/';
  static String printReceipt(int id) => '$baseUrl/sales/$id/print_receipt/';
  static String refundSale(int id) => '$baseUrl/sales/$id/refund/';
  static String get dailySales => '$baseUrl/sales/daily_sales/';
  static String get branchSales => '$baseUrl/sales/branch_sales/';
  static String get createOrder => '$baseUrl/sales/';

  // Receipt endpoints
  static String get receipts => '$baseUrl/receipts/';
  static String receiptDetail(int id) => '$baseUrl/receipts/$id/';
  static String get printHistory => '$baseUrl/receipts/print_history/';

  // Customers endpoints
  static String get customers => '$baseUrl/customers/';
  static String customerDetail(int id) => '$baseUrl/customers/$id/';

  // Inventory endpoints
  static String get inventory => '$baseUrl/inventory/';
  static String inventoryDetail(int id) => '$baseUrl/inventory/$id/';
  static String get stockLevels => '$baseUrl/inventory/stock_levels/';

  // Suppliers endpoints
  static String get suppliers => '$baseUrl/suppliers/';
  static String supplierDetail(int id) => '$baseUrl/suppliers/$id/';

  // Expenses endpoints
  static String get expenses => '$baseUrl/expenses/';
  static String expenseDetail(int id) => '$baseUrl/expenses/$id/';

  // Reports endpoints
  static String get salesReport => '$baseUrl/reports/sales/';
  static String get inventoryReport => '$baseUrl/reports/inventory/';
  static String get financialReport => '$baseUrl/reports/financial/';
  static String get dailyReport => '$baseUrl/reports/daily/';

  // Payment endpoints
  static String get payments => '$baseUrl/payments/';
  static String paymentDetail(int id) => '$baseUrl/payments/$id/';

  // Company/Branch endpoints
  static String get companies => '$baseUrl/company/';
  static String get branches => '$baseUrl/company/branches/';
  static String branchDetail(int id) => '$baseUrl/company/branches/$id/';

  // POS endpoints
  static String get posSession => '$baseUrl/pos/session/';
  static String get posCheckout => '$baseUrl/pos/checkout/';
  static String get dashboard => '$baseUrl/pos/dashboard/';
  // Note: For barcode scanning, use ProductService.getProductByBarcode() instead

  // User management endpoints
  static String get users => '$baseUrl/users/';
  static String userDetail(int id) => '$baseUrl/users/$id/';
  static String userResetPassword(int id) => '$baseUrl/users/$id/reset-password/';
  static String userStatus(int id) => '$baseUrl/users/$id/status/';
  static String userAssignRole(int id) => '$baseUrl/users/$id/assign-role/';
  static String get userStats => '$baseUrl/users/stats/';
  static String get roles => '$baseUrl/roles/';
  static String get permissions => '$baseUrl/permissions/';
}
