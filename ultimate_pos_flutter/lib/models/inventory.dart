class Inventory {
  final int id;
  final int productId;
  final int quantity;
  final int reorderLevel;
  final int reorderQuantity;
  final DateTime lastRestocked;
  final DateTime? expiryDate;

  Inventory({
    required this.id,
    required this.productId,
    required this.quantity,
    required this.reorderLevel,
    required this.reorderQuantity,
    required this.lastRestocked,
    this.expiryDate,
  });

  bool get isLowStock => quantity < reorderLevel;
  bool get needsReorder => quantity <= reorderLevel;
  bool get isExpired =>
      expiryDate != null && DateTime.now().isAfter(expiryDate!);

  factory Inventory.fromJson(Map<String, dynamic> json) {
    return Inventory(
      id: json['id'] as int,
      productId: json['product_id'] as int,
      quantity: json['quantity'] as int,
      reorderLevel: json['reorder_level'] as int? ?? 10,
      reorderQuantity: json['reorder_quantity'] as int? ?? 50,
      lastRestocked: DateTime.parse(json['last_restocked'] as String),
      expiryDate: json['expiry_date'] != null
          ? DateTime.parse(json['expiry_date'] as String)
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'product_id': productId,
      'quantity': quantity,
      'reorder_level': reorderLevel,
      'reorder_quantity': reorderQuantity,
      'last_restocked': lastRestocked.toIso8601String(),
      'expiry_date': expiryDate?.toIso8601String(),
    };
  }

  @override
  String toString() =>
      'Inventory(productId: $productId, quantity: $quantity, lowStock: $isLowStock)';
}
