import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/receipt.dart';
import '../providers/receipt_provider.dart';
import '../services/receipt_service.dart';

/// Widget for displaying and printing receipts
class ReceiptWidget extends StatefulWidget {
  final SaleWithReceipt sale;
  final VoidCallback? onPrintSuccess;
  final VoidCallback? onPrintError;
  final bool showReprint;

  const ReceiptWidget({
    Key? key,
    required this.sale,
    this.onPrintSuccess,
    this.onPrintError,
    this.showReprint = false,
  }) : super(key: key);

  @override
  State<ReceiptWidget> createState() => _ReceiptWidgetState();
}

class _ReceiptWidgetState extends State<ReceiptWidget> {
  String? _selectedPrinter;
  final List<String> _printerOptions = ['Default Printer', 'Printer 1', 'Printer 2'];

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      child: Column(
        children: [
          // Receipt display area
          Container(
            margin: const EdgeInsets.all(16),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              border: Border.all(color: Colors.grey.shade300),
              borderRadius: BorderRadius.circular(8),
              color: Colors.white,
            ),
            child: _buildReceiptContent(),
          ),

          // Print options
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Print Options',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),

                // Printer selection
                DropdownButtonFormField<String>(
                  value: _selectedPrinter,
                  hint: const Text('Select Printer'),
                  items: _printerOptions.map((printer) {
                    return DropdownMenuItem(
                      value: printer,
                      child: Text(printer),
                    );
                  }).toList(),
                  onChanged: (value) {
                    setState(() {
                      _selectedPrinter = value;
                    });
                  },
                  decoration: InputDecoration(
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 12,
                    ),
                  ),
                ),

                const SizedBox(height: 16),

                // Print buttons
                Row(
                  children: [
                    Expanded(
                      child: _buildPrintButton(
                        label: 'Print',
                        icon: Icons.print,
                        onPressed: () => _handlePrint(context),
                      ),
                    ),
                    const SizedBox(width: 12),
                    if (widget.showReprint && widget.sale.printCount > 0)
                      Expanded(
                        child: _buildPrintButton(
                          label: 'Reprint',
                          icon: Icons.replay,
                          onPressed: () => _handleReprint(context),
                          variant: 'secondary',
                        ),
                      ),
                  ],
                ),

                const SizedBox(height: 12),

                // Action buttons
                Row(
                  children: [
                    Expanded(
                      child: _buildActionButton(
                        label: 'Save as PDF',
                        icon: Icons.download,
                        onPressed: () => _handleSavePDF(context),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _buildActionButton(
                        label: 'Share',
                        icon: Icons.share,
                        onPressed: () => _handleShare(context),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 24),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Build receipt content display
  Widget _buildReceiptContent() {
    final sale = widget.sale;
    final receiptText = ReceiptService.formatReceiptForPrint(sale);

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: SizedBox(
        width: 400,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            Center(
              child: Column(
                children: [
                  Text(
                    sale.branchName.toUpperCase(),
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  if (sale.branchAddress != null)
                    Text(
                      sale.branchAddress ?? '',
                      style: const TextStyle(fontSize: 10),
                      textAlign: TextAlign.center,
                    ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            const Divider(),

            // Receipt info
            _receiptInfoRow('Receipt #:', sale.saleNumber),
            _receiptInfoRow('Cashier:', sale.cashierName),
            _receiptInfoRow('Date:', _formatDate(sale.createdAt)),
            _receiptInfoRow('Time:', _formatTime(sale.createdAt)),
            if (sale.customerName != null && sale.customerName!.isNotEmpty)
              _receiptInfoRow('Customer:', sale.customerName ?? ''),

            const SizedBox(height: 12),
            const Divider(),

            // Items header
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: const [
                  Expanded(
                    flex: 3,
                    child: Text(
                      'Item',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                    ),
                  ),
                  Expanded(
                    child: Text(
                      'Qty',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                      textAlign: TextAlign.right,
                    ),
                  ),
                  Expanded(
                    child: Text(
                      'Price',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                      textAlign: TextAlign.right,
                    ),
                  ),
                  Expanded(
                    child: Text(
                      'Total',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                      textAlign: TextAlign.right,
                    ),
                  ),
                ],
              ),
            ),

            // Items list
            ...sale.items.map((item) {
              return _receiptItemRow(item);
            }).toList(),

            const SizedBox(height: 12),
            const Divider(),

            // Totals
            _totalRow('Subtotal:', _formatCurrency(sale.subtotal)),
            if (sale.discount > 0)
              _totalRow('Discount:', _formatCurrency(-sale.discount), isDiscount: true),
            _totalRow('Tax:', _formatCurrency(sale.taxAmount)),
            const SizedBox(height: 8),
            _totalRow('TOTAL:', _formatCurrency(sale.totalAmount), isBold: true),

            const SizedBox(height: 12),
            const Divider(),

            // Payment info
            _receiptInfoRow('Payment Method:', _formatPaymentMethod(sale.paymentMethod)),
            _receiptInfoRow('Amount Paid:', _formatCurrency(sale.amountPaid)),
            if (sale.changeAmount > 0)
              _receiptInfoRow('Change:', _formatCurrency(sale.changeAmount)),

            const SizedBox(height: 12),

            // Footer message
            Center(
              child: const Text(
                'Thank you for your purchase!',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),

            if (sale.printCount > 0) ...[
              const SizedBox(height: 8),
              Center(
                child: Text(
                  '*** REPRINT (${sale.printCount} of ${sale.printCount}) ***',
                  style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  /// Receipt info row
  Widget _receiptInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 10),
          ),
          Text(
            value,
            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w500),
          ),
        ],
      ),
    );
  }

  /// Receipt item row
  Widget _receiptItemRow(SaleItemReceipt item) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            item.productName,
            style: const TextStyle(fontSize: 10),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                '${item.quantity}x',
                style: const TextStyle(fontSize: 9),
              ),
              Text(
                _formatCurrency(item.unitPrice),
                style: const TextStyle(fontSize: 9),
              ),
              Text(
                _formatCurrency(item.lineTotal),
                style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Total row
  Widget _totalRow(String label, String value, {bool isBold = false, bool isDiscount = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: isBold ? 12 : 10,
              fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: isBold ? 12 : 10,
              fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
              color: isDiscount ? Colors.red : null,
            ),
          ),
        ],
      ),
    );
  }

  /// Print button
  Widget _buildPrintButton({
    required String label,
    required IconData icon,
    required VoidCallback onPressed,
    String variant = 'primary',
  }) {
    return Consumer<ReceiptProvider>(
      builder: (context, receiptProvider, _) {
        final isPrinting = receiptProvider.isPrinting;

        if (variant == 'primary') {
          return ElevatedButton.icon(
            onPressed: isPrinting ? null : onPressed,
            icon: isPrinting ? const SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(strokeWidth: 2),
            ) : Icon(icon),
            label: Text(label),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.blue,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 12),
            ),
          );
        } else {
          return OutlinedButton.icon(
            onPressed: isPrinting ? null : onPressed,
            icon: isPrinting ? const SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(strokeWidth: 2),
            ) : Icon(icon),
            label: Text(label),
            style: OutlinedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 12),
            ),
          );
        }
      },
    );
  }

  /// Action button
  Widget _buildActionButton({
    required String label,
    required IconData icon,
    required VoidCallback onPressed,
  }) {
    return OutlinedButton.icon(
      onPressed: onPressed,
      icon: Icon(icon),
      label: Text(label),
      style: OutlinedButton.styleFrom(
        padding: const EdgeInsets.symmetric(vertical: 12),
      ),
    );
  }

  /// Handle print action
  Future<void> _handlePrint(BuildContext context) async {
    final receiptProvider = context.read<ReceiptProvider>();
    final success = await receiptProvider.printReceipt(
      widget.sale.saleNumber,
      printerName: _selectedPrinter,
    );

    if (success) {
      widget.onPrintSuccess?.call();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Receipt printed successfully')),
        );
      }
    } else {
      widget.onPrintError?.call();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Print failed: ${receiptProvider.printError}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  /// Handle reprint action
  Future<void> _handleReprint(BuildContext context) async {
    final receiptProvider = context.read<ReceiptProvider>();
    final success = await receiptProvider.reprintReceipt(
      widget.sale.saleNumber,
      printerName: _selectedPrinter,
    );

    if (success) {
      widget.onPrintSuccess?.call();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Receipt reprinted successfully')),
        );
      }
    } else {
      widget.onPrintError?.call();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Reprint failed: ${receiptProvider.printError}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  /// Handle save as PDF
  void _handleSavePDF(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Saving as PDF... (Feature coming soon)')),
    );
  }

  /// Handle share
  void _handleShare(BuildContext context) {
    final receiptText = ReceiptService.formatReceiptForPrint(widget.sale);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Sharing receipt... ${receiptText.length} characters')),
    );
  }

  /// Format currency
  String _formatCurrency(double value) {
    return '₦${value.toStringAsFixed(2)}';
  }

  /// Format date
  String _formatDate(DateTime dateTime) {
    return '${dateTime.year}-${dateTime.month.toString().padLeft(2, '0')}-${dateTime.day.toString().padLeft(2, '0')}';
  }

  /// Format time
  String _formatTime(DateTime dateTime) {
    return '${dateTime.hour.toString().padLeft(2, '0')}:${dateTime.minute.toString().padLeft(2, '0')}';
  }

  /// Format payment method
  String _formatPaymentMethod(String method) {
    final methods = {
      'cash': 'Cash',
      'card': 'Card',
      'cheque': 'Cheque',
      'bank_transfer': 'Bank Transfer',
      'mobile_money': 'Mobile Money',
      'mixed': 'Mixed Payment',
    };
    return methods[method] ?? method;
  }
}

/// Receipt dialog widget
class ReceiptDialog extends StatelessWidget {
  final SaleWithReceipt sale;
  final VoidCallback? onPrintSuccess;
  final VoidCallback? onPrintError;

  const ReceiptDialog({
    Key? key,
    required this.sale,
    this.onPrintSuccess,
    this.onPrintError,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Dialog(
      insetPadding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // Header
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.blue,
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(4),
                topRight: Radius.circular(4),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Receipt',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close, color: Colors.white),
                ),
              ],
            ),
          ),

          // Content
          Expanded(
            child: ReceiptWidget(
              sale: sale,
              onPrintSuccess: () {
                onPrintSuccess?.call();
                Navigator.pop(context);
              },
              onPrintError: onPrintError,
              showReprint: true,
            ),
          ),
        ],
      ),
    );
  }
}
