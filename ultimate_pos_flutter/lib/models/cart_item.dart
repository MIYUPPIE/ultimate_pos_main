import 'product.dart';

class CartItem {
  final int id;
  final Product product;
  final int quantity;
  final double unitPrice;

  CartItem({
    required this.id,
    required this.product,
    required this.quantity,
    required this.unitPrice,
  });

  double get lineTotal => quantity * unitPrice;
  double get subtotal => quantity * unitPrice;

  CartItem copyWith({
    int? id,
    Product? product,
    int? quantity,
    double? unitPrice,
  }) {
    return CartItem(
      id: id ?? this.id,
      product: product ?? this.product,
      quantity: quantity ?? this.quantity,
      unitPrice: unitPrice ?? this.unitPrice,
    );
  }

  factory CartItem.fromJson(Map<String, dynamic> json) {
    return CartItem(
      id: json['id'] as int,
      product: Product.fromJson(json['product'] as Map<String, dynamic>),
      quantity: json['quantity'] as int,
      unitPrice: (json['unit_price'] is int)
          ? (json['unit_price'] as int).toDouble()
          : json['unit_price'] as double,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'product': product.toJson(),
      'quantity': quantity,
      'unit_price': unitPrice,
    };
  }

  @override
  String toString() =>
      'CartItem(product: ${product.name}, quantity: $quantity, total: $lineTotal)';
}
