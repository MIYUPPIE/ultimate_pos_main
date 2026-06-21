import 'package:http/http.dart' as http;
import 'dart:convert';
import '../config/api_endpoints.dart';
import '../config/app_config.dart';
import '../models/receipt.dart';

/// Service for receipt printing operations
class ReceiptService {
  /// Print receipt for a sale
  static Future<Map<String, dynamic>> printReceipt(
    String saleNumber, {
    String? printerName,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiEndpoints.baseUrl}${ApiEndpoints.printReceipt}/$saleNumber/print_receipt/'),
        headers: {
          'Content-Type': 'application/json',
        },
        body: jsonEncode({
          'printer_name': printerName,
        }),
      ).timeout(AppConfig.apiTimeout);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'receipt_number': data['receipt_number'],
          'print_count': data['print_count'],
          'message': data['message'],
        };
      } else {
        return {
          'success': false,
          'message': 'Failed to print receipt',
          'error': response.body,
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Error printing receipt: $e',
        'error': e.toString(),
      };
    }
  }

  /// Get receipt data for printing
  static Future<Map<String, dynamic>> getReceiptData(String saleNumber) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiEndpoints.baseUrl}${ApiEndpoints.printReceipt}/$saleNumber/receipt_data/'),
        headers: {
          'Content-Type': 'application/json',
        },
      ).timeout(AppConfig.apiTimeout);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'sale': SaleWithReceipt.fromJson(data),
        };
      } else {
        return {
          'success': false,
          'message': 'Failed to get receipt data',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Error fetching receipt data: $e',
        'error': e.toString(),
      };
    }
  }

  /// Reprint receipt
  static Future<Map<String, dynamic>> reprintReceipt(
    String receiptNumber, {
    String? printerName,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiEndpoints.baseUrl}receipts/$receiptNumber/reprint/'),
        headers: {
          'Content-Type': 'application/json',
        },
        body: jsonEncode({
          'printer_name': printerName,
        }),
      ).timeout(AppConfig.apiTimeout);

      if (response.statusCode == 200) {
        return {
          'success': true,
          'message': 'Receipt reprinted successfully',
        };
      } else {
        return {
          'success': false,
          'message': 'Failed to reprint receipt',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Error reprinting receipt: $e',
      };
    }
  }

  /// Get print history
  static Future<List<Receipt>> getPrintHistory() async {
    try {
      final response = await http.get(
        Uri.parse('${ApiEndpoints.baseUrl}receipts/print_history/'),
        headers: {
          'Content-Type': 'application/json',
        },
      ).timeout(AppConfig.apiTimeout);

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final receipts = (data['receipts'] as List)
            .map((receipt) => Receipt.fromJson(receipt))
            .toList();
        return receipts;
      } else {
        return [];
      }
    } catch (e) {
      return [];
    }
  }

  /// Format receipt for printing
  static String formatReceiptForPrint(SaleWithReceipt sale) {
    final buffer = StringBuffer();
    final divider = '=' * 40;
    final subDivider = '-' * 40;

    // Header
    buffer.writeln(divider);
    buffer.writeln('${sale.branchName.toUpperCase()}'.padRight(40).substring(0, 40));
    if (sale.branchAddress != null) {
      buffer.writeln(sale.branchAddress!.padRight(40).substring(0, 40));
    }
    buffer.writeln(divider);

    // Receipt info
    buffer.writeln('Receipt #: ${sale.saleNumber}');
    buffer.writeln('Cashier: ${sale.cashierName}');
    buffer.writeln('Date: ${_formatDate(sale.createdAt)}');
    buffer.writeln('Time: ${_formatTime(sale.createdAt)}');
    if (sale.customerName != null && sale.customerName!.isNotEmpty) {
      buffer.writeln('Customer: ${sale.customerName}');
    }
    buffer.writeln(subDivider);

    // Items header
    buffer.writeln('Item                    Qty    Price   Total');
    buffer.writeln(subDivider);

    // Items
    for (final item in sale.items) {
      final itemLine =
          '${item.productName.padRight(20)} ${item.quantity.toString().padLeft(3)} ${_formatCurrency(item.unitPrice).padLeft(7)} ${_formatCurrency(item.lineTotal).padLeft(7)}';
      buffer.writeln(itemLine);
    }

    buffer.writeln(subDivider);

    // Totals
    buffer.writeln(
        'Subtotal:'.padRight(30) + _formatCurrency(sale.subtotal).padLeft(10));
    if (sale.discount > 0) {
      buffer.writeln('Discount:'.padRight(30) +
          _formatCurrency(-sale.discount).padLeft(10));
    }
    buffer.writeln(
        'Tax:'.padRight(30) + _formatCurrency(sale.taxAmount).padLeft(10));
    buffer.writeln(divider);
    buffer.writeln('TOTAL:'.padRight(30) +
        _formatCurrency(sale.totalAmount).padLeft(10));
    buffer.writeln(divider);

    // Payment info
    buffer.writeln('Payment Method: ${_formatPaymentMethod(sale.paymentMethod)}');
    buffer.writeln('Amount Paid: ${_formatCurrency(sale.amountPaid)}');
    if (sale.changeAmount > 0) {
      buffer.writeln('Change: ${_formatCurrency(sale.changeAmount)}');
    }
    buffer.writeln();

    // Footer
    if (sale.notes != null && sale.notes!.isNotEmpty) {
      buffer.writeln('Notes: ${sale.notes}');
      buffer.writeln();
    }
    buffer.writeln('Thank you for your purchase!'.padLeft(20));
    buffer.writeln(divider);

    if (sale.printCount > 0) {
      buffer.writeln('*** REPRINT ***'.padLeft(20));
    }

    return buffer.toString();
  }

  static String _formatCurrency(double value) {
    return '₦${value.toStringAsFixed(2)}';
  }

  static String _formatDate(DateTime dateTime) {
    return '${dateTime.year}-${dateTime.month.toString().padLeft(2, '0')}-${dateTime.day.toString().padLeft(2, '0')}';
  }

  static String _formatTime(DateTime dateTime) {
    return '${dateTime.hour.toString().padLeft(2, '0')}:${dateTime.minute.toString().padLeft(2, '0')}:${dateTime.second.toString().padLeft(2, '0')}';
  }

  static String _formatPaymentMethod(String method) {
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
