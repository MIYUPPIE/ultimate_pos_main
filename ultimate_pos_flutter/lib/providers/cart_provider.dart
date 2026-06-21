import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';
import '../models/cart_item.dart';
import '../models/product.dart';
import '../config/app_config.dart';

class CartProvider extends ChangeNotifier {
  List<CartItem> _items = [];
  bool _isLoading = false;

  List<CartItem> get items => _items;
  bool get isLoading => _isLoading;
  int get itemCount => _items.length;
  
  int get totalItems {
    return _items.fold(0, (sum, item) => sum + item.quantity);
  }
  
  bool get isEmpty => _items.isEmpty;
  bool get isNotEmpty => _items.isNotEmpty;
  
  double get taxRate => AppConfig.taxRate;
  
  double get subtotal {
    return _items.fold(0, (sum, item) => sum + item.lineTotal);
  }

  double get tax {
    return subtotal * AppConfig.taxRate;
  }

  double get total {
    return subtotal + tax;
  }

  double get totalTax {
    return _items.fold(0, (sum, item) => sum + (item.lineTotal * AppConfig.taxRate));
  }

  CartProvider() {
    _loadCartFromStorage();
  }

  /// Add product to cart or increase quantity if already exists
  void addItem(Product product, {int quantity = 1}) {
    try {
      final existingIndex = _items.indexWhere((item) => item.product.id == product.id);
      
      if (existingIndex != -1) {
        // Product already in cart, increase quantity
        final existingItem = _items[existingIndex];
        final newQuantity = existingItem.quantity + quantity;
        
        if (newQuantity > AppConfig.maxCartItems) {
          throw Exception('Cannot exceed max quantity of ${AppConfig.maxCartItems}');
        }

        _items[existingIndex] = existingItem.copyWith(quantity: newQuantity);
      } else {
        // New product
        if (quantity < AppConfig.minCartItems) {
          throw Exception('Quantity must be at least ${AppConfig.minCartItems}');
        }

        final cartItem = CartItem(
          id: _items.length + 1,
          product: product,
          quantity: quantity,
          unitPrice: product.price,
        );
        _items.add(cartItem);
      }

      _saveCartToStorage();
      notifyListeners();
    } catch (e) {
      throw Exception('Failed to add item to cart: $e');
    }
  }

  /// Remove item from cart by product ID
  void removeItem(int productId) {
    try {
      _items.removeWhere((item) => item.product.id == productId);
      _saveCartToStorage();
      notifyListeners();
    } catch (e) {
      throw Exception('Failed to remove item from cart: $e');
    }
  }

  /// Update quantity of a cart item
  void updateQuantity(int productId, int quantity) {
    try {
      if (quantity <= 0) {
        removeItem(productId);
        return;
      }

      if (quantity > AppConfig.maxCartItems) {
        throw Exception('Cannot exceed max quantity of ${AppConfig.maxCartItems}');
      }

      final index = _items.indexWhere((item) => item.product.id == productId);
      if (index != -1) {
        final item = _items[index];
        _items[index] = item.copyWith(quantity: quantity);
        _saveCartToStorage();
        notifyListeners();
      }
    } catch (e) {
      throw Exception('Failed to update quantity: $e');
    }
  }

  /// Clear entire cart
  void clearCart() {
    try {
      _items.clear();
      _saveCartToStorage();
      notifyListeners();
    } catch (e) {
      throw Exception('Failed to clear cart: $e');
    }
  }

  /// Clear entire cart (alias for clearCart)
  void clear() {
    clearCart();
  }

  /// Update item in cart
  void updateItem(int productId, int quantity) {
    updateQuantity(productId, quantity);
  }

  /// Check if product is in cart
  bool isInCart(int productId) {
    return _items.any((item) => item.product.id == productId);
  }

  /// Get quantity of product in cart
  int getQuantity(int productId) {
    final item = _items.firstWhere(
      (item) => item.product.id == productId,
      orElse: () => CartItem(
        id: 0,
        product: Product(
          id: 0,
          name: '',
          description: '',
          price: 0,
          stock: 0,
          isActive: false,
          createdAt: DateTime.now(),
        ),
        quantity: 0,
        unitPrice: 0,
      ),
    );
    return item.quantity;
  }

  /// Save cart to local storage
  Future<void> _saveCartToStorage() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cartJson = _items.map((item) => item.toJson()).toList();
      await prefs.setString(AppConfig.storageKeyCart, jsonEncode(cartJson));
    } catch (e) {
      print('Error saving cart to storage: $e');
    }
  }

  /// Load cart from local storage
  Future<void> _loadCartFromStorage() async {
    try {
      _isLoading = true;
      notifyListeners();

      final prefs = await SharedPreferences.getInstance();
      final cartJson = prefs.getString(AppConfig.storageKeyCart);

      if (cartJson != null && cartJson.isNotEmpty) {
        final decoded = jsonDecode(cartJson) as List<dynamic>;
        _items = decoded
            .map((item) => CartItem.fromJson(item as Map<String, dynamic>))
            .toList();
      }

      _isLoading = false;
      notifyListeners();
    } catch (e) {
      print('Error loading cart from storage: $e');
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Apply discount to cart
  double applyDiscount(double discountPercentage) {
    if (discountPercentage < 0 || discountPercentage > AppConfig.discountLimit) {
      throw Exception(
          'Discount must be between 0 and ${AppConfig.discountLimit * 100}%');
    }
    return subtotal * discountPercentage;
  }

  /// Get cart item by product ID
  CartItem? getCartItem(int productId) {
    try {
      return _items.firstWhere((item) => item.product.id == productId);
    } catch (_) {
      return null;
    }
  }

  /// Calculate total after discount
  double calculateTotal({double discountPercentage = 0.0}) {
    final discount = applyDiscount(discountPercentage);
    return subtotal - discount + tax;
  }

  /// Increase quantity by 1
  void incrementQuantity(int productId) {
    final item = getCartItem(productId);
    if (item != null) {
      updateQuantity(productId, item.quantity + 1);
    }
  }

  /// Decrease quantity by 1
  void decrementQuantity(int productId) {
    final item = getCartItem(productId);
    if (item != null) {
      updateQuantity(productId, item.quantity - 1);
    }
  }

  @override
  String toString() =>
      'CartProvider(itemCount: $itemCount, subtotal: $subtotal, total: $total)';
}
