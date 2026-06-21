import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../models/sale.dart';

class ReceiptScreen extends StatelessWidget {
  final Sale sale;

  const ReceiptScreen({
    Key? key,
    required this.sale,
  }) : super(key: key);

  Future<void> _printReceipt() async {
    // TODO: Implement actual printing logic
    // This could integrate with thermal printer, PDF generation, or share functionality
    print('Printing receipt for sale #${sale.id}');
  }

  Future<void> _shareReceipt() async {
    // TODO: Implement share functionality
    // This could share as PDF, image, or text
    print('Sharing receipt for sale #${sale.id}');
  }

  String _formatDateTime(DateTime dateTime) {
    return '${dateTime.year}-${dateTime.month.toString().padLeft(2, '0')}-${dateTime.day.toString().padLeft(2, '0')} '
        '${dateTime.hour.toString().padLeft(2, '0')}:${dateTime.minute.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Receipt #${sale.id}'),
        actions: [
          IconButton(
            icon: const Icon(Icons.share),
            onPressed: () => _shareReceipt(),
            tooltip: 'Share Receipt',
          ),
          IconButton(
            icon: const Icon(Icons.print),
            onPressed: () => _printReceipt(),
            tooltip: 'Print Receipt',
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Receipt Preview Card
            Card(
              margin: const EdgeInsets.all(16),
              elevation: 4,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    // Business Header
                    const Text(
                      'ULTIMATE POS',
                      style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Point of Sale System',
                      style: TextStyle(
                        fontSize: 14,
                        color: Colors.grey[600],
                      ),
                    ),
                    const Divider(height: 32),

                    // Sale Info
                    _InfoRow(
                      label: 'Receipt No:',
                      value: '#${sale.id}',
                      bold: true,
                    ),
                    _InfoRow(
                      label: 'Date:',
                      value: _formatDateTime(sale.createdAt),
                    ),
                    _InfoRow(
                      label: 'Cashier:',
                      value: sale.user ?? 'N/A',
                    ),
                    if (sale.customer != null)
                      _InfoRow(
                        label: 'Customer:',
                        value: sale.customer ?? 'N/A',
                      ),
                    const Divider(height: 32),

                    // Items Header
                    const Row(
                      children: [
                        Expanded(
                          flex: 3,
                          child: Text(
                            'Item',
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                        Expanded(
                          child: Text(
                            'Qty',
                            textAlign: TextAlign.center,
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                        Expanded(
                          child: Text(
                            'Price',
                            textAlign: TextAlign.right,
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                        Expanded(
                          child: Text(
                            'Total',
                            textAlign: TextAlign.right,
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ),
                    const Divider(height: 16),

                    // Items List
                    ...sale.items.map((item) => Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                flex: 3,
                                child: Text(item.productName ?? 'Product'),
                              ),
                              Expanded(
                                child: Text(
                                  '${item.quantity}',
                                  textAlign: TextAlign.center,
                                ),
                              ),
                              Expanded(
                                child: Text(
                                  '\$${item.price.toStringAsFixed(2)}',
                                  textAlign: TextAlign.right,
                                ),
                              ),
                              Expanded(
                                child: Text(
                                  '\$${(item.quantity * item.price).toStringAsFixed(2)}',
                                  textAlign: TextAlign.right,
                                  style: const TextStyle(fontWeight: FontWeight.w500),
                                ),
                              ),
                            ],
                          ),
                        )),

                    const Divider(height: 32),

                    // Totals
                    _TotalRow(
                      label: 'Subtotal:',
                      value: '\$${sale.subtotal.toStringAsFixed(2)}',
                    ),
                    if (sale.discount > 0)
                      _TotalRow(
                        label: 'Discount:',
                        value: '-\$${sale.discount.toStringAsFixed(2)}',
                        color: Colors.red,
                      ),
                    if (sale.tax > 0)
                      _TotalRow(
                        label: 'Tax:',
                        value: '\$${sale.tax.toStringAsFixed(2)}',
                      ),
                    const Divider(height: 16),
                    _TotalRow(
                      label: 'TOTAL:',
                      value: '\$${sale.total.toStringAsFixed(2)}',
                      bold: true,
                      size: 20,
                    ),

                    const Divider(height: 32),

                    // Payment Info
                    _InfoRow(
                      label: 'Payment Method:',
                      value: sale.paymentMethod.toUpperCase(),
                    ),
                    _InfoRow(
                      label: 'Status:',
                      value: sale.status.toUpperCase(),
                    ),

                    const SizedBox(height: 24),

                    // Footer
                    Text(
                      'Thank you for your business!',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w500,
                        color: Colors.grey[700],
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Visit us again!',
                      style: TextStyle(
                        fontSize: 14,
                        color: Colors.grey[600],
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Action Buttons
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ElevatedButton.icon(
                    onPressed: () => _printReceipt(),
                    icon: const Icon(Icons.print),
                    label: const Text('Print Receipt'),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.all(16),
                    ),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: () => _shareReceipt(),
                    icon: const Icon(Icons.share),
                    label: const Text('Share Receipt'),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.all(16),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextButton.icon(
                    onPressed: () {
                      Navigator.popUntil(context, (route) => route.isFirst);
                    },
                    icon: const Icon(Icons.home),
                    label: const Text('Back to Home'),
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.all(16),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  final bool bold;

  const _InfoRow({
    required this.label,
    required this.value,
    this.bold = false,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontWeight: bold ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontWeight: bold ? FontWeight.bold : FontWeight.normal,
            ),
          ),
        ],
      ),
    );
  }
}

class _TotalRow extends StatelessWidget {
  final String label;
  final String value;
  final bool bold;
  final double size;
  final Color? color;

  const _TotalRow({
    required this.label,
    required this.value,
    this.bold = false,
    this.size = 16,
    this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: size,
              fontWeight: bold ? FontWeight.bold : FontWeight.normal,
              color: color,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: size,
              fontWeight: bold ? FontWeight.bold : FontWeight.w500,
              color: color ?? (bold ? Theme.of(context).primaryColor : null),
            ),
          ),
        ],
      ),
    );
  }
}
