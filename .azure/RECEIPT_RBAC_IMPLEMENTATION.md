# Receipt Printing & Role-Based Access Control Implementation Guide

## Overview

This document provides a comprehensive guide for implementing receipt printing functionality and role-based access control (RBAC) in the Ultimate POS application.

## Table of Contents

1. [Backend Infrastructure](#backend-infrastructure)
2. [Frontend Implementation](#frontend-implementation)
3. [Database Migrations](#database-migrations)
4. [API Integration](#api-integration)
5. [Testing](#testing)
6. [Deployment](#deployment)

---

## Backend Infrastructure

### 1. Django Models Enhanced

#### Authentication Models (`authentication/models.py`)

**Permission Model**
- Module categorization (sales, inventory, reports, users, settings, payments)
- Code-based lookup system
- Description field for management UI

**Role Model**
- 5 predefined roles (Cashier, InventoryManager, BranchManager, FinanceManager, Admin)
- ManyToMany relationship to Permissions
- Active/inactive status

**CustomUser Model (Enhanced)**
- `role` field with 5 choices
- `status` field (active/inactive/suspended/on_leave)
- Employee info: `employee_id`, `department`, `hire_date`, `salary_grade`
- Custom permissions support (ManyToMany)
- Key methods:
  - `has_permission(code)` - Check specific permission
  - `get_all_permissions()` - Get all user permissions
  - `can_view_all_branches()` - Check branch visibility
  - `get_accessible_branches()` - Get list of accessible branches

#### Sales Models (`sales/models.py`)

**SaleItem Model (Enhanced)**
- Added `unit_price` field (separate from product.price)
- Added `discount_amount` (per-item discounts)
- Enhanced calculations: `get_line_total()`, `get_tax_amount()`, `get_subtotal()`

**Sale Model (Completely Redesigned)**
- Core fields: `sale_number` (auto-generated, unique, indexed), customer FK, items ManyToMany
- User tracking: `cashier` FK (required), `branch` FK (required)
- Financial tracking:
  - `subtotal`, `discount`, `discount_reason`
  - `tax_amount`, `total_amount`
  - `payment_method` (cash/card/cheque/bank_transfer/mobile_money/mixed)
  - `amount_paid`, `change_amount`
- Receipt tracking:
  - `receipt_is_printed` (boolean)
  - `print_count` (incremented each print)
  - `last_printed_at` (timestamp)
  - `printed_by` FK (tracks who printed)
- `status` field: pending/completed/cancelled/refunded
- Key methods:
  - `calculate_totals()` - Update all financial fields
  - `mark_as_printed(user)` - Update receipt info
  - `can_be_refunded()` - Check 30-day refund window

**Receipt Model (NEW)**
- `receipt_number` (unique, indexed, auto-generated)
- FK to Sale
- `receipt_type`: original/reprint/duplicate
- `printed_by` (FK to CustomUser)
- `printed_at` (auto timestamp)
- `printer_name` (optional, tracks printer device)
- `is_sent_to_customer` (flag for email/SMS delivery)
- `notes` field
- Database indexes on key fields

### 2. Django ViewSets

#### SaleViewSet (`sales/sales_views.py`)

**Role-Based Filtering**
```
- Cashier → only own sales
- BranchManager → only branch sales
- InventoryManager → all sales (read-only)
- FinanceManager → all sales
- Admin → all sales
```

**Key Methods**
- `perform_create()` - Auto-generate sale_number (format: YYYYMMDD-BRANCHCODE-#####), set cashier/branch
- `perform_update()` - Prevent updates to non-pending sales
- `@action print_receipt()` - Create Receipt record, increment print_count, send to printer
- `@action receipt_data()` - Get detailed sale data for receipt rendering
- `@action refund()` - Process refunds with 30-day limit
- `@action daily_sales()` - Get daily summary with counts, revenue, average transaction
- `@action branch_sales()` - Get branch sales with date range filtering

#### ReceiptViewSet (`sales/sales_views.py`)

**Role-Based Filtering**
```
- Cashier → receipts they printed
- BranchManager → receipts from their branch
- Others → all or restricted
```

**Methods**
- `@action print_history()` - Get user's print history (today + all-time)

### 3. Permission Classes

#### Available Permission Classes (`pos/permissions.py`)

- `IsCashier` - Role check
- `IsBranchManager` - Role check
- `IsFinanceManager` - Role check
- `IsInventoryManager` - Role check
- `IsAdmin` - Role check
- `HasPermission` - Check specific permission code
- `IsOwnerOrAdmin` - Check object ownership
- `IsFromSameBranch` - Check branch-level access
- `CanPrintReceipt` - Specific print permission
- `CanProcessRefunds` - Refund permission
- `CanViewAllBranches` - Multi-branch visibility

### 4. Serializers

#### Sales Serializers (`sales/serializers.py`)

**CashierSerializer**
- User info (username, first/last name, role, employee_id, branch)

**SaleDetailSerializer**
- Comprehensive sale data for receipt printing
- Nested: cashier, customer, items, printed_by, branch
- Custom methods: `get_branch()`, `get_total_items_count()`
- All financial and receipt data

**ReceiptSerializer**
- Receipt tracking and history

**SaleStatisticsSerializer**
- For analytics (date, total_sales, total_revenue, payment methods)

---

## Frontend Implementation

### 1. Flutter Models

#### Receipt Models (`lib/models/receipt.dart`)

**Receipt Class**
```dart
class Receipt {
  final int id;
  final String receiptNumber;
  final String saleNumber;
  final String receiptType; // original, reprint, duplicate
  final String? printedByName;
  final DateTime printedAt;
  final String? printerName;
  final bool isSentToCustomer;
  final String? notes;
}
```

**SaleWithReceipt Class**
```dart
class SaleWithReceipt {
  final String saleNumber;
  final List<SaleItemReceipt> items;
  final double subtotal;
  final double discount;
  final double taxAmount;
  final double totalAmount;
  final String cashierName;
  final String? branchName;
  final String? branchAddress;
  final String? customerName;
  // ... receipt fields
}
```

### 2. Receipt Service (`lib/services/receipt_service.dart`)

**Available Methods**
- `printReceipt(saleNumber, printerName)` - Print receipt for a sale
- `getReceiptData(saleNumber)` - Get receipt data for printing
- `reprintReceipt(receiptNumber, printerName)` - Reprint receipt
- `getPrintHistory()` - Get print history
- `formatReceiptForPrint(sale)` - Format receipt for printing

**Features**
- API integration with Django backend
- Error handling
- Receipt formatting
- Currency formatting
- Date/time formatting

### 3. Receipt Provider (`lib/providers/receipt_provider.dart`)

**State Management**
- `_currentReceipt` - Current receipt being displayed
- `_isPrinting` - Print operation status
- `_lastPrintedReceiptNumber` - Last printed receipt number
- `_todayPrintCount` - Count of prints today
- `_printHistory` - List of print history
- `_printError` - Last error message

**Key Methods**
- `loadReceiptData(saleNumber)` - Load receipt data
- `printReceipt(saleNumber, printerName)` - Print receipt
- `reprintReceipt(receiptNumber, printerName)` - Reprint receipt
- `loadPrintHistory()` - Load print history
- `getFormattedReceipt()` - Get formatted receipt text
- `clearReceipt()` - Clear current receipt
- `clearError()` - Clear error message

### 4. Role Provider (`lib/providers/role_provider.dart`)

**Roles**
- CASHIER
- INVENTORY_MANAGER
- BRANCH_MANAGER
- FINANCE_MANAGER
- ADMIN

**Permissions**
- MAKE_SALES
- PRINT_RECEIPT
- PROCESS_REFUNDS
- MANAGE_INVENTORY
- VIEW_REPORTS
- MANAGE_USERS
- VIEW_BRANCH_DATA
- VIEW_ALL_BRANCHES
- ACCESS_SETTINGS

**Key Methods**
- `setUser(user)` - Set current user and permissions
- `hasPermission(permission)` - Check if user has permission
- `hasAllPermissions(permissions)` - Check if user has all permissions
- `hasAnyPermission(permissions)` - Check if user has any permission
- `hasRole(role)` - Check if user has specific role

**Convenience Getters**
- `isCashier`, `isInventoryManager`, `isBranchManager`, `isFinanceManager`, `isAdmin`
- `canMakeSales`, `canPrintReceipt`, `canProcessRefunds`, `canManageInventory`, etc.

### 5. Receipt Widget (`lib/widgets/receipt_widget.dart`)

**Features**
- Receipt display with formatted layout
- Print options with printer selection
- Reprint capability
- Save as PDF (placeholder)
- Share functionality
- Receipt dialog variant for modal display

**UI Components**
- Receipt header with branch info
- Receipt info (receipt number, cashier, date, time, customer)
- Items list with quantity, price, and totals
- Financial summary (subtotal, discount, tax, total)
- Payment information
- Print status indicators
- Error messages

---

## Database Migrations

### Step 1: Create Migrations

```bash
cd django_pos
source venv/bin/activate

# Create migrations for enhanced models
python manage.py makemigrations authentication
python manage.py makemigrations sales
```

### Step 2: Apply Migrations

```bash
# Apply all migrations
python manage.py migrate

# Verify migration status
python manage.py showmigrations
```

### Step 3: Create Initial Data (Roles & Permissions)

Create a Django management command or use the admin to set up:

**Roles:**
1. Cashier - Basic POS operations
2. Inventory Manager - Stock management
3. Branch Manager - Branch oversight
4. Finance Manager - Financial reports
5. Admin - System administration

**Permissions:**
- sales.make_sales
- sales.print_receipt
- sales.process_refunds
- inventory.manage_inventory
- reports.view_reports
- users.manage_users
- settings.access_settings
- etc.

---

## API Integration

### Django API Endpoints

**Sales Endpoints:**
```
POST   /api/sales/                    - Create sale
GET    /api/sales/                    - List sales (role-filtered)
GET    /api/sales/{id}/               - Retrieve sale
PUT    /api/sales/{id}/               - Update sale
POST   /api/sales/{id}/print_receipt/ - Print receipt
GET    /api/sales/{id}/receipt_data/  - Get receipt data
POST   /api/sales/{id}/refund/        - Process refund
GET    /api/sales/daily_sales/        - Get daily sales summary
GET    /api/sales/branch_sales/       - Get branch sales summary
```

**Receipt Endpoints:**
```
GET    /api/receipts/                 - List receipts (role-filtered)
GET    /api/receipts/{id}/            - Retrieve receipt
GET    /api/receipts/print_history/   - Get print history
POST   /api/receipts/{id}/reprint/    - Reprint receipt
```

### Flutter Integration

**Register Providers in `main.dart`:**

```dart
MultiProvider(
  providers: [
    ChangeNotifierProvider(create: (_) => AuthProvider()),
    ChangeNotifierProvider(create: (_) => RoleProvider()),
    ChangeNotifierProvider(create: (_) => ReceiptProvider()),
    ChangeNotifierProvider(create: (_) => CartProvider()),
    // ... other providers
  ],
  child: const MyApp(),
)
```

**Usage in POS Screen:**

```dart
// Access receipt provider
final receiptProvider = context.read<ReceiptProvider>();

// Access role provider for permission checks
final roleProvider = context.read<RoleProvider>();

if (roleProvider.canPrintReceipt) {
  // Show print button
}

// Print receipt after sale
await receiptProvider.printReceipt(saleNumber);

// Show receipt dialog
showDialog(
  context: context,
  builder: (context) => ReceiptDialog(sale: sale),
);
```

---

## Testing

### Backend Testing

```bash
# Run all tests
python manage.py test

# Run specific app tests
python manage.py test sales
python manage.py test authentication

# Run with coverage
coverage run --source='.' manage.py test
coverage report
```

### Frontend Testing

```bash
# Run Flutter tests
flutter test

# Run specific test file
flutter test test/services/receipt_service_test.dart
```

---

## Key Features Implemented

### ✅ Receipt Printing System
- Multi-print tracking (original, reprint, duplicate)
- Printer metadata storage
- Print history with timestamps
- User attribution for audit trail
- Receipt formatting for display/printing

### ✅ Role-Based Access Control
- 5 predefined roles with hierarchical permissions
- Role-based data filtering at ViewSet level
- Permission-based feature access in UI
- Employee information tracking
- User status management (active/inactive/suspended/on_leave)

### ✅ Financial Tracking
- Separate financial fields in Sale model
- Per-item discounts and unit prices
- Payment method tracking
- Change amount calculation
- Refund capability with 30-day window

### ✅ Audit Trail
- Receipt printing tracked by user
- Print timestamp and printer info
- Sale ownership and branch assignment
- User role tracking

---

## Role & Permission Hierarchy

### Cashier
**Permissions:** make_sales, print_receipt
**Access:** Own sales and receipts only

### Inventory Manager
**Permissions:** manage_inventory, view_reports (sales read-only)
**Access:** All sales (read-only), branch inventory data

### Branch Manager
**Permissions:** make_sales, print_receipt, view_branch_data, view_reports, process_refunds
**Access:** Branch data only

### Finance Manager
**Permissions:** view_reports, view_all_branches, process_refunds
**Access:** All branch data for financial analysis

### Admin
**Permissions:** All permissions
**Access:** Complete system access

---

## Configuration

### Django Settings (`django_pos/settings.py`)

Add to `INSTALLED_APPS`:
```python
INSTALLED_APPS = [
    # ...
    'sales',
    'authentication',
    # ...
]
```

### Flutter Configuration (`pubspec.yaml`)

Required dependencies:
```yaml
dependencies:
  provider: ^6.0.0
  http: ^1.1.0
  intl: ^0.19.0
  url_launcher: ^6.1.0
```

---

## Deployment Checklist

- [ ] Run `python manage.py check` for Django validation
- [ ] Create and apply database migrations
- [ ] Populate initial roles and permissions
- [ ] Test API endpoints with different user roles
- [ ] Verify Flutter models match API responses
- [ ] Test receipt printing with different printers
- [ ] Verify role-based filtering in all ViewSets
- [ ] Test permission checks in UI
- [ ] Deploy to staging environment
- [ ] Run comprehensive testing
- [ ] Deploy to production

---

## Troubleshooting

### Common Issues

**Issue: Permission Denied Error**
- Check user role and permissions in database
- Verify permission class is applied to ViewSet
- Check role-based filtering logic

**Issue: Receipt Not Printing**
- Verify printer configuration
- Check API endpoint response
- Verify receipt data is complete

**Issue: Django Check Fails**
- Ensure all models are registered in `INSTALLED_APPS`
- Check for migration issues: `python manage.py showmigrations`
- Verify import paths in router.py

**Issue: Flutter Models Not Matching API**
- Verify serializer fields match model class
- Check API response JSON format
- Update Flutter models if API changes

---

## File Locations

### Backend Files
- `/django_pos/authentication/models.py` - Enhanced RBAC models
- `/django_pos/sales/models.py` - Enhanced sales and receipt models
- `/django_pos/sales/sales_views.py` - ViewSets with role-based filtering
- `/django_pos/pos/permissions.py` - Permission classes
- `/django_pos/sales/serializers.py` - Enhanced serializers
- `/django_pos/django_pos/router.py` - API endpoint registration

### Frontend Files
- `/ultimate_pos_flutter/lib/models/receipt.dart` - Receipt data models
- `/ultimate_pos_flutter/lib/services/receipt_service.dart` - API service
- `/ultimate_pos_flutter/lib/providers/receipt_provider.dart` - State management
- `/ultimate_pos_flutter/lib/providers/role_provider.dart` - RBAC provider
- `/ultimate_pos_flutter/lib/widgets/receipt_widget.dart` - UI widgets

---

## Next Steps

1. **Run Database Migrations**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

2. **Create Initial Roles & Permissions**
   - Use Django admin or management command
   - Assign roles to test users

3. **Test API Endpoints**
   - Use Postman or curl to test endpoints
   - Verify role-based filtering
   - Check permission enforcement

4. **Integrate with POS Screen**
   - Import receipt widget into POS screen
   - Add print button to checkout flow
   - Integrate role provider for permission checks

5. **Deploy and Monitor**
   - Deploy to staging environment
   - Run comprehensive testing
   - Monitor logs for errors
   - Deploy to production

---

## Support & Documentation

For more information, see:
- Django REST Framework: https://www.django-rest-framework.org/
- Flutter Provider: https://pub.dev/packages/provider
- Django Security: https://docs.djangoproject.com/en/stable/topics/security/

