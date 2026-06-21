import 'cart_item.dart';

class Order {
  final int id;
  final List<CartItem> items;
  final double subtotal;
  final double tax;
  final double total;
  final double? discount;
  final String paymentMethod;
  final String status;
  final String? notes;
  final DateTime createdAt;
  final DateTime? completedAt;

  Order({
    required this.id,
    required this.items,
    required this.subtotal,
    required this.tax,
    required this.total,
    this.discount,
    required this.paymentMethod,
    required this.status,
    this.notes,
    required this.createdAt,
    this.completedAt,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    final itemsJson = json['items'] as List<dynamic>? ?? [];
    final items = itemsJson
        .map((item) => CartItem.fromJson(item as Map<String, dynamic>))
        .toList();

    return Order(
      id: json['id'] as int,
      items: items,
      subtotal: (json['subtotal'] is int)
          ? (json['subtotal'] as int).toDouble()
          : json['subtotal'] as double,
      tax: (json['tax'] is int)
          ? (json['tax'] as int).toDouble()
          : json['tax'] as double,
      total: (json['total'] is int)
          ? (json['total'] as int).toDouble()
          : json['total'] as double,
      discount: json['discount'] != null
          ? (json['discount'] is int)
              ? (json['discount'] as int).toDouble()
              : json['discount'] as double
          : null,
      paymentMethod: json['payment_method'] as String,
      status: json['status'] as String,
      notes: json['notes'] as String?,
      createdAt: DateTime.parse(json['created_at'] as String),
      completedAt: json['completed_at'] != null
          ? DateTime.parse(json['completed_at'] as String)
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'items': items.map((item) => item.toJson()).toList(),
      'subtotal': subtotal,
      'tax': tax,
      'total': total,
      'discount': discount,
      'payment_method': paymentMethod,
      'status': status,
      'notes': notes,
      'created_at': createdAt.toIso8601String(),
      'completed_at': completedAt?.toIso8601String(),
    };
  }

  bool get isPending => status.toLowerCase() == 'pending';
  bool get isCompleted => status.toLowerCase() == 'completed';
  bool get isCancelled => status.toLowerCase() == 'cancelled';

  @override
  String toString() =>
      'Order(id: $id, total: $total, status: $status, itemCount: ${items.length})';
}
