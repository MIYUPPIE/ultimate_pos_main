import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/receipt.dart';
import '../models/cart.dart';
import '../providers/receipt_provider.dart';
import '../providers/role_provider.dart';
import '../widgets/receipt_widget.dart';
import '../services/receipt_service.dart';

/// Example POS Screen Integration with Receipt Printing
class POSScreenWithReceipt extends StatefulWidget {
  const POSScreenWithReceipt({Key? key}) : super(key: key);

  @override
  State<POSScreenWithReceipt> createState() => _POSScreenWithReceiptState();
}

class _POSScreenWithReceiptState extends State<POSScreenWithReceipt> {
  String? _selectedPaymentMethod = 'cash';
  final _amountPaidController = TextEditingController();
  bool _isProcessing = false;

  @override
  void dispose() {
    _amountPaidController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('POS - Point of Sale'),
        elevation: 0,
      ),
      body: Consumer3<RoleProvider, CartProvider, ReceiptProvider>(
        builder: (context, roleProvider, cartProvider, receiptProvider, _) {
          // Check if user can make sales
          if (!roleProvider.canMakeSales) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.lock_outline,
                    size: 64,
                    color: Colors.red.shade300,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'You do not have permission to make sales',
                    style: Theme.of(context).textTheme.titleLarge,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Your role: ${RoleProvider.getRoleDisplayName(roleProvider.userRole ?? '')}',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            );
          }

          // Main POS layout
          return Row(
            children: [
              // Left side - Products/Cart
              Expanded(
                flex: 2,
                child: _buildCartSection(context, cartProvider),
              ),

              // Right side - Checkout
              Expanded(
                flex: 1,
                child: _buildCheckoutSection(
                  context,
                  cartProvider,
                  roleProvider,
                  receiptProvider,
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  /// Build cart display section
  Widget _buildCartSection(BuildContext context, CartProvider cartProvider) {
    return Container(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Cart (${cartProvider.items.length} items)',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 16),
          Expanded(
            child: cartProvider.items.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.shopping_cart_outlined,
                          size: 64,
                          color: Colors.grey.shade300,
                        ),
                        const SizedBox(height: 16),
                        Text(
                          'Cart is empty',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    itemCount: cartProvider.items.length,
                    itemBuilder: (context, index) {
                      final item = cartProvider.items[index];
                      return Card(
                        child: ListTile(
                          title: Text(item.productName),
                          subtitle: Text(
                            'Qty: ${item.quantity} x ₦${item.unitPrice.toStringAsFixed(2)}',
                          ),
                          trailing: SizedBox(
                            width: 100,
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                Text('₦${item.lineTotal.toStringAsFixed(2)}'),
                                IconButton(
                                  icon: const Icon(Icons.close, size: 18),
                                  onPressed: () {
                                    cartProvider.removeItem(item.id);
                                  },
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  /// Build checkout section
  Widget _buildCheckoutSection(
    BuildContext context,
    CartProvider cartProvider,
    RoleProvider roleProvider,
    ReceiptProvider receiptProvider,
  ) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        border: Border(
          left: BorderSide(color: Colors.grey.shade300),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Checkout',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 24),

          // Totals
          _buildTotalRow('Subtotal:', cartProvider.subtotal),
          _buildTotalRow('Tax:', cartProvider.totalTax, isHighlight: true),
          _buildTotalRow('Total:', cartProvider.total, isBold: true),

          const SizedBox(height: 24),
          const Divider(),
          const SizedBox(height: 24),

          // Payment method
          Text(
            'Payment Method',
            style: Theme.of(context).textTheme.titleSmall,
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            value: _selectedPaymentMethod,
            items: [
              'cash',
              'card',
              'cheque',
              'bank_transfer',
              'mobile_money',
            ].map((method) {
              return DropdownMenuItem(
                value: method,
                child: Text(_formatPaymentMethod(method)),
              );
            }).toList(),
            onChanged: (value) {
              setState(() {
                _selectedPaymentMethod = value;
              });
            },
            decoration: InputDecoration(
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 12,
                vertical: 8,
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Amount paid
          TextField(
            controller: _amountPaidController,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(
              labelText: 'Amount Paid',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 12,
                vertical: 8,
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Change calculation
          if (_amountPaidController.text.isNotEmpty)
            _buildTotalRow(
              'Change:',
              double.tryParse(_amountPaidController.text) ?? 0 - cartProvider.total,
              isHighlight: true,
            ),

          const Spacer(),

          // Action buttons
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: _isProcessing || cartProvider.items.isEmpty
                  ? null
                  : () => _handleCheckout(
                        context,
                        cartProvider,
                        roleProvider,
                        receiptProvider,
                      ),
              icon: _isProcessing
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.check),
              label: Text(
                _isProcessing ? 'Processing...' : 'Checkout',
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ),

          const SizedBox(height: 8),

          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: _isProcessing ? null : () => cartProvider.clear(),
              icon: const Icon(Icons.clear),
              label: const Text('Clear Cart'),
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ),

          // Print history (if user can print)
          if (roleProvider.canPrintReceipt) ...[
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => _showPrintHistory(context, receiptProvider),
                icon: const Icon(Icons.history),
                label: const Text('Print History (${receiptProvider.todayPrintCount})'),
              ),
            ),
          ],

          // Error display
          if (receiptProvider.printError != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                border: Border.all(color: Colors.red.shade200),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                receiptProvider.printError!,
                style: TextStyle(color: Colors.red.shade700),
              ),
            ),
          ],
        ],
      ),
    );
  }

  /// Total row widget
  Widget _buildTotalRow(String label, double amount, {bool isBold = false, bool isHighlight = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
              fontSize: isHighlight ? 14 : 13,
            ),
          ),
          Text(
            '₦${amount.toStringAsFixed(2)}',
            style: TextStyle(
              fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
              fontSize: isHighlight ? 14 : 13,
              color: isHighlight ? Colors.green : null,
            ),
          ),
        ],
      ),
    );
  }

  /// Handle checkout action
  Future<void> _handleCheckout(
    BuildContext context,
    CartProvider cartProvider,
    RoleProvider roleProvider,
    ReceiptProvider receiptProvider,
  ) async {
    if (cartProvider.items.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Cart is empty')),
      );
      return;
    }

    setState(() => _isProcessing = true);

    try {
      // Create sale (call your API)
      // For demo purposes, we'll assume you have a sale already
      final amountPaid = double.tryParse(_amountPaidController.text) ?? cartProvider.total;

      // Show receipt dialog after successful sale
      // Assuming you have a saleNumber from the API response
      const saleNumber = '20251024-BR001-00001'; // Example

      // Load receipt data
      final success = await receiptProvider.loadReceiptData(saleNumber);

      if (success && receiptProvider.currentReceipt != null) {
        if (!mounted) return;

        // Show receipt dialog
        showDialog(
          context: context,
          barrierDismissible: false,
          builder: (context) => ReceiptDialog(
            sale: receiptProvider.currentReceipt!,
            onPrintSuccess: () {
              // Clear cart after successful print
              cartProvider.clear();
              _amountPaidController.clear();
            },
          ),
        );
      } else {
        if (!mounted) return;

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to load receipt: ${receiptProvider.printError}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error during checkout: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      setState(() => _isProcessing = false);
    }
  }

  /// Show print history dialog
  Future<void> _showPrintHistory(
    BuildContext context,
    ReceiptProvider receiptProvider,
  ) async {
    await receiptProvider.loadPrintHistory();

    if (!mounted) return;

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Print History'),
        content: SizedBox(
          width: double.maxFinite,
          child: ListView.builder(
            itemCount: receiptProvider.printHistory.length,
            itemBuilder: (context, index) {
              final receipt = receiptProvider.printHistory[index];
              return ListTile(
                title: Text('Receipt #${receipt.receiptNumber}'),
                subtitle: Text(
                  'Printed by ${receipt.printedByName ?? 'Unknown'} at ${receipt.printedAt}',
                ),
                trailing: Chip(
                  label: Text(receipt.receiptType),
                ),
              );
            },
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  /// Format payment method display
  String _formatPaymentMethod(String method) {
    const methods = {
      'cash': '💵 Cash',
      'card': '💳 Card',
      'cheque': '📋 Cheque',
      'bank_transfer': '🏦 Bank Transfer',
      'mobile_money': '📱 Mobile Money',
    };
    return methods[method] ?? method;
  }
}

/// Mock CartProvider for demonstration (extend your actual CartProvider)
class CartProvider extends ChangeNotifier {
  List<CartItem> items = [];
  double subtotal = 0;
  double totalTax = 0;
  double total = 0;

  void removeItem(String id) {
    items.removeWhere((item) => item.id == id);
    _recalculate();
  }

  void clear() {
    items.clear();
    _recalculate();
  }

  void _recalculate() {
    subtotal = items.fold(0, (sum, item) => sum + item.lineTotal);
    totalTax = items.fold(0, (sum, item) => sum + item.taxAmount);
    total = subtotal + totalTax;
    notifyListeners();
  }
}

/// Mock CartItem for demonstration
class CartItem {
  final String id;
  final String productName;
  final int quantity;
  final double unitPrice;
  final double taxAmount;
  final double lineTotal;

  CartItem({
    required this.id,
    required this.productName,
    required this.quantity,
    required this.unitPrice,
    required this.taxAmount,
    required this.lineTotal,
  });
}
