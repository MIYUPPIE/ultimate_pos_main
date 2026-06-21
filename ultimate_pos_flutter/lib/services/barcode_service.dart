import 'dart:convert';
import '../config/app_config.dart';
import '../models/product.dart';
import 'product_service.dart';
import 'api_client.dart';

/// Service for barcode scanning operations
class BarcodeService {
  static final ProductService _productService = ProductService();
  static final ApiClient _apiClient = ApiClient();

  /// Scan barcode and fetch product
  static Future<Map<String, dynamic>> scanBarcode(String barcode) async {
    try {
      // Use ProductService to get product by barcode
      final product = await _productService.getProductByBarcode(barcode);
      
      if (product != null) {
        return {
          'success': true,
          'product': product,
          'message': 'Product found',
        };
      } else {
        return {
          'success': false,
          'product': null,
          'message': 'Product not found',
          'barcode': barcode,
        };
      }
    } on ApiException catch (e) {
      return {
        'success': false,
        'product': null,
        'message': e.message,
        'error': e.message,
      };
    } catch (e) {
      return {
        'success': false,
        'product': null,
        'message': 'Error scanning barcode: $e',
        'error': e.toString(),
      };
    }
  }

  /// Search product by barcode or SKU
  static Future<Map<String, dynamic>> searchProduct(String query) async {
    try {
      // Use ProductService to search products
      final products = await _productService.searchProducts(query);
      
      return {
        'success': true,
        'products': products,
        'message': 'Search complete',
      };
    } on ApiException catch (e) {
      return {
        'success': false,
        'products': <Product>[],
        'message': e.message,
        'error': e.message,
      };
    } catch (e) {
      return {
        'success': false,
        'products': <Product>[],
        'message': 'Error searching product: $e',
        'error': e.toString(),
      };
    }
  }

  /// Quick add new product
  static Future<Map<String, dynamic>> quickAddProduct({
    required String name,
    required double price,
    String? category,
    String? barcode,
    String? sku,
  }) async {
    try {
      // Prepare product data
      final productData = {
        'name': name,
        'price': price.toString(),
        'selling_price': price.toString(),
        if (category != null) 'category': category,
        if (barcode != null && barcode.isNotEmpty) 'barcode': barcode,
        if (sku != null && sku.isNotEmpty) 'sku': sku,
        'stock_quantity': 0,
        'reorder_level': 10,
        'is_active': true,
      };

      // Use ProductService to create product
      final product = await _productService.createProduct(productData);
      
      return {
        'success': true,
        'product': product,
        'message': 'Product created successfully',
      };
    } on ApiException catch (e) {
      return {
        'success': false,
        'product': null,
        'message': e.message,
        'error': e.message,
      };
    } catch (e) {
      return {
        'success': false,
        'product': null,
        'message': 'Error creating product: $e',
        'error': e.toString(),
      };
    }
  }

  /// Validate barcode format
  static bool isValidBarcode(String barcode) {
    if (barcode.isEmpty) return false;
    if (barcode.length < 8) return false;
    if (!RegExp(r'^[0-9]+$').hasMatch(barcode)) return false;
    return true;
  }

  /// Format barcode (remove spaces, special chars)
  static String formatBarcode(String barcode) {
    return barcode.replaceAll(RegExp(r'[^0-9]'), '').trim();
  }

  /// Check if barcode is valid and formatted
  static bool checkBarcode(String barcode) {
    final formatted = formatBarcode(barcode);
    return isValidBarcode(formatted);
  }
}
