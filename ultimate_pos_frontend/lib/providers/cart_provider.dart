import 'package:flutter/foundation.dart';
import '../models/product.dart';

class CartItem {
  final Product product;
  int quantity;
  double discount;

  CartItem({
    required this.product,
    this.quantity = 1,
    this.discount = 0.0,
  });

  double get totalPrice => (product.price * quantity) - discount;
  double get subtotal => product.price * quantity;
}

class CartProvider with ChangeNotifier {
  final List<CartItem> _items = [];
  double _overallDiscount = 0.0;
  double _taxRate = 0.0; // Tax rate as percentage (e.g., 10 for 10%)

  List<CartItem> get items => List.unmodifiable(_items);
  int get itemCount => _items.length;
  bool get isEmpty => _items.isEmpty;
  bool get isNotEmpty => _items.isNotEmpty;

  double get overallDiscount => _overallDiscount;
  double get taxRate => _taxRate;

  // Calculate subtotal (before discount and tax)
  double get subtotal {
    return _items.fold(0.0, (sum, item) => sum + item.subtotal);
  }

  // Calculate item discounts
  double get itemDiscounts {
    return _items.fold(0.0, (sum, item) => sum + item.discount);
  }

  // Calculate total after item discounts
  double get subtotalAfterItemDiscounts {
    return subtotal - itemDiscounts;
  }

  // Calculate overall discount amount
  double get overallDiscountAmount {
    return subtotalAfterItemDiscounts * (_overallDiscount / 100);
  }

  // Calculate total after all discounts
  double get totalAfterDiscounts {
    return subtotalAfterItemDiscounts - overallDiscountAmount;
  }

  // Calculate tax amount
  double get taxAmount {
    return totalAfterDiscounts * (_taxRate / 100);
  }

  // Calculate final total (with tax)
  double get total {
    return totalAfterDiscounts + taxAmount;
  }

  // Total quantity of all items
  int get totalQuantity {
    return _items.fold(0, (sum, item) => sum + item.quantity);
  }

  // Add product to cart
  void addProduct(Product product, {int quantity = 1}) {
    final existingIndex = _items.indexWhere((item) => item.product.id == product.id);

    if (existingIndex != -1) {
      // Product already in cart, increase quantity
      _items[existingIndex].quantity += quantity;
    } else {
      // New product, add to cart
      _items.add(CartItem(product: product, quantity: quantity));
    }

    notifyListeners();
  }

  // Update item quantity
  void updateQuantity(int productId, int quantity) {
    final index = _items.indexWhere((item) => item.product.id == productId);
    if (index != -1) {
      if (quantity <= 0) {
        _items.removeAt(index);
      } else {
        _items[index].quantity = quantity;
      }
      notifyListeners();
    }
  }

  // Increment item quantity
  void incrementQuantity(int productId) {
    final index = _items.indexWhere((item) => item.product.id == productId);
    if (index != -1) {
      _items[index].quantity++;
      notifyListeners();
    }
  }

  // Decrement item quantity
  void decrementQuantity(int productId) {
    final index = _items.indexWhere((item) => item.product.id == productId);
    if (index != -1) {
      if (_items[index].quantity > 1) {
        _items[index].quantity--;
      } else {
        _items.removeAt(index);
      }
      notifyListeners();
    }
  }

  // Update item discount
  void updateItemDiscount(int productId, double discount) {
    final index = _items.indexWhere((item) => item.product.id == productId);
    if (index != -1) {
      _items[index].discount = discount;
      notifyListeners();
    }
  }

  // Remove item from cart
  void removeProduct(int productId) {
    _items.removeWhere((item) => item.product.id == productId);
    notifyListeners();
  }

  // Clear entire cart
  void clearCart() {
    _items.clear();
    _overallDiscount = 0.0;
    notifyListeners();
  }

  // Set overall discount percentage
  void setOverallDiscount(double discountPercentage) {
    _overallDiscount = discountPercentage.clamp(0.0, 100.0);
    notifyListeners();
  }

  // Set tax rate
  void setTaxRate(double rate) {
    _taxRate = rate.clamp(0.0, 100.0);
    notifyListeners();
  }

  // Get cart item by product ID
  CartItem? getItem(int productId) {
    try {
      return _items.firstWhere((item) => item.product.id == productId);
    } catch (e) {
      return null;
    }
  }

  // Check if product is in cart
  bool isInCart(int productId) {
    return _items.any((item) => item.product.id == productId);
  }

  // Get quantity of specific product
  int getQuantity(int productId) {
    final item = getItem(productId);
    return item?.quantity ?? 0;
  }

  // Prepare cart data for sale creation
  Map<String, dynamic> prepareSaleData({
    int? customerId,
    String paymentMethod = 'cash',
    String notes = '',
  }) {
    return {
      'customer': customerId,
      'items': _items.map((item) => {
        'product': item.product.id,
        'quantity': item.quantity,
        'price': item.product.price,
        'discount': item.discount,
      }).toList(),
      'subtotal': subtotal.toStringAsFixed(2),
      'discount': (itemDiscounts + overallDiscountAmount).toStringAsFixed(2),
      'tax': taxAmount.toStringAsFixed(2),
      'total': total.toStringAsFixed(2),
      'payment_method': paymentMethod,
      'notes': notes,
    };
  }

  // Debug print cart contents
  void printCart() {
    if (kDebugMode) {
      print('=== Cart Contents ===');
      print('Items: ${_items.length}');
      for (var item in _items) {
        print('${item.product.name} x${item.quantity} @ \$${item.product.price} = \$${item.subtotal}');
        if (item.discount > 0) {
          print('  Discount: -\$${item.discount}');
        }
      }
      print('Subtotal: \$${subtotal.toStringAsFixed(2)}');
      print('Item Discounts: -\$${itemDiscounts.toStringAsFixed(2)}');
      if (_overallDiscount > 0) {
        print('Overall Discount ($_overallDiscount%): -\$${overallDiscountAmount.toStringAsFixed(2)}');
      }
      if (_taxRate > 0) {
        print('Tax ($_taxRate%): \$${taxAmount.toStringAsFixed(2)}');
      }
      print('Total: \$${total.toStringAsFixed(2)}');
      print('==================');
    }
  }
}
