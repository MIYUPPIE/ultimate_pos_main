import 'dart:convert';

/// Receipt model for Flutter app
class Receipt {
  final String id;
  final String receiptNumber;
  final String saleNumber;
  final String receiptType; // original, reprint, duplicate
  final String printedByName;
  final DateTime printedAt;
  final String? printerName;
  final bool isSentToCustomer;
  final String? notes;

  Receipt({
    required this.id,
    required this.receiptNumber,
    required this.saleNumber,
    required this.receiptType,
    required this.printedByName,
    required this.printedAt,
    this.printerName,
    this.isSentToCustomer = false,
    this.notes,
  });

  factory Receipt.fromJson(Map<String, dynamic> json) {
    return Receipt(
      id: json['id']?.toString() ?? '',
      receiptNumber: json['receipt_number'] ?? '',
      saleNumber: json['sale_number'] ?? '',
      receiptType: json['receipt_type'] ?? 'original',
      printedByName: json['printed_by']?['first_name'] ?? 'System',
      printedAt: DateTime.parse(json['printed_at'] ?? DateTime.now().toIso8601String()),
      printerName: json['printer_name'],
      isSentToCustomer: json['is_sent_to_customer'] ?? false,
      notes: json['notes'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'receipt_number': receiptNumber,
      'sale_number': saleNumber,
      'receipt_type': receiptType,
      'printed_by_name': printedByName,
      'printed_at': printedAt.toIso8601String(),
      'printer_name': printerName,
      'is_sent_to_customer': isSentToCustomer,
      'notes': notes,
    };
  }
}

/// Sale model with receipt information
class SaleWithReceipt {
  final String id;
  final String saleNumber;
  final String? customerName;
  final List<SaleItemReceipt> items;
  final double subtotal;
  final double discount;
  final double taxAmount;
  final double totalAmount;
  final double amountPaid;
  final double changeAmount;
  final String paymentMethod;
  final String status;
  final bool receiptIsPrinted;
  final int printCount;
  final DateTime? lastPrintedAt;
  final String cashierName;
  final String branchName;
  final String? branchAddress;
  final String? notes;
  final DateTime createdAt;
  final List<Receipt>? receipts;

  SaleWithReceipt({
    required this.id,
    required this.saleNumber,
    this.customerName,
    required this.items,
    required this.subtotal,
    required this.discount,
    required this.taxAmount,
    required this.totalAmount,
    required this.amountPaid,
    required this.changeAmount,
    required this.paymentMethod,
    required this.status,
    required this.receiptIsPrinted,
    required this.printCount,
    this.lastPrintedAt,
    required this.cashierName,
    required this.branchName,
    this.branchAddress,
    this.notes,
    required this.createdAt,
    this.receipts,
  });

  factory SaleWithReceipt.fromJson(Map<String, dynamic> json) {
    return SaleWithReceipt(
      id: json['id']?.toString() ?? '',
      saleNumber: json['sale_number'] ?? '',
      customerName: json['customer']?['name'],
      items: (json['items'] as List?)
              ?.map((item) => SaleItemReceipt.fromJson(item))
              .toList() ??
          [],
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0.0,
      discount: (json['discount'] as num?)?.toDouble() ?? 0.0,
      taxAmount: (json['tax_amount'] as num?)?.toDouble() ?? 0.0,
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0.0,
      amountPaid: (json['amount_paid'] as num?)?.toDouble() ?? 0.0,
      changeAmount: (json['change_amount'] as num?)?.toDouble() ?? 0.0,
      paymentMethod: json['payment_method'] ?? 'cash',
      status: json['status'] ?? 'pending',
      receiptIsPrinted: json['receipt_is_printed'] ?? false,
      printCount: json['print_count'] ?? 0,
      lastPrintedAt: json['last_printed_at'] != null
          ? DateTime.parse(json['last_printed_at'])
          : null,
      cashierName:
          '${json['cashier']?['first_name'] ?? ''} ${json['cashier']?['last_name'] ?? ''}'
              .trim(),
      branchName: json['branch']?['name'] ?? 'Main Branch',
      branchAddress: json['branch']?['address'],
      notes: json['notes'],
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
      receipts: (json['receipts'] as List?)
          ?.map((receipt) => Receipt.fromJson(receipt))
          .toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'sale_number': saleNumber,
      'customer_name': customerName,
      'items': items.map((item) => item.toJson()).toList(),
      'subtotal': subtotal,
      'discount': discount,
      'tax_amount': taxAmount,
      'total_amount': totalAmount,
      'amount_paid': amountPaid,
      'change_amount': changeAmount,
      'payment_method': paymentMethod,
      'status': status,
      'receipt_is_printed': receiptIsPrinted,
      'print_count': printCount,
      'last_printed_at': lastPrintedAt?.toIso8601String(),
      'cashier_name': cashierName,
      'branch_name': branchName,
      'branch_address': branchAddress,
      'notes': notes,
      'created_at': createdAt.toIso8601String(),
    };
  }
}

/// Sale item for receipt
class SaleItemReceipt {
  final String productName;
  final String productCode;
  final int quantity;
  final double unitPrice;
  final double taxAmount;
  final double discountAmount;
  final double lineTotal;

  SaleItemReceipt({
    required this.productName,
    required this.productCode,
    required this.quantity,
    required this.unitPrice,
    required this.taxAmount,
    required this.discountAmount,
    required this.lineTotal,
  });

  factory SaleItemReceipt.fromJson(Map<String, dynamic> json) {
    return SaleItemReceipt(
      productName: json['product']?['name'] ?? '',
      productCode: json['product']?['code'] ?? '',
      quantity: json['quantity'] ?? 0,
      unitPrice: (json['unit_price'] as num?)?.toDouble() ?? 0.0,
      taxAmount: (json['tax_amount'] as num?)?.toDouble() ?? 0.0,
      discountAmount: (json['discount_amount'] as num?)?.toDouble() ?? 0.0,
      lineTotal: (json['line_total'] as num?)?.toDouble() ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'product_name': productName,
      'product_code': productCode,
      'quantity': quantity,
      'unit_price': unitPrice,
      'tax_amount': taxAmount,
      'discount_amount': discountAmount,
      'line_total': lineTotal,
    };
  }
}
