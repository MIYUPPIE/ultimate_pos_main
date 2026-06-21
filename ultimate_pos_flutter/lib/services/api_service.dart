import 'package:http/http.dart' as http;
import 'dart:convert';
import '../config/api_endpoints.dart';
import '../config/app_config.dart';
import '../models/product.dart';

/// HTTP service for API communication
class ApiService {
  static final ApiService _instance = ApiService._internal();

  factory ApiService() {
    return _instance;
  }

  ApiService._internal();

  String? _token;

  /// Set authentication token
  void setToken(String token) {
    _token = token;
  }

  /// Get authentication token
  String? getToken() {
    return _token;
  }

  /// Clear authentication token
  void clearToken() {
    _token = null;
  }

  /// Build headers with token if available
  Map<String, String> _buildHeaders({
    bool includeAuth = true,
    String contentType = 'application/json',
  }) {
    final headers = {
      'Content-Type': contentType,
    };

    if (includeAuth && _token != null) {
      headers['Authorization'] = 'Bearer $_token';
    }

    return headers;
  }

  /// GET request
  Future<http.Response> get(
    String endpoint, {
    bool includeAuth = true,
  }) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiEndpoints.baseUrl}$endpoint'),
        headers: _buildHeaders(includeAuth: includeAuth),
      ).timeout(AppConfig.apiTimeout);

      return response;
    } catch (e) {
      throw Exception('GET request failed: $e');
    }
  }

  /// POST request
  Future<http.Response> post(
    String endpoint, {
    Map<String, dynamic>? body,
    bool includeAuth = true,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('${ApiEndpoints.baseUrl}$endpoint'),
        headers: _buildHeaders(includeAuth: includeAuth),
        body: body != null ? jsonEncode(body) : null,
      ).timeout(AppConfig.apiTimeout);

      return response;
    } catch (e) {
      throw Exception('POST request failed: $e');
    }
  }

  /// PUT request
  Future<http.Response> put(
    String endpoint, {
    Map<String, dynamic>? body,
    bool includeAuth = true,
  }) async {
    try {
      final response = await http.put(
        Uri.parse('${ApiEndpoints.baseUrl}$endpoint'),
        headers: _buildHeaders(includeAuth: includeAuth),
        body: body != null ? jsonEncode(body) : null,
      ).timeout(AppConfig.apiTimeout);

      return response;
    } catch (e) {
      throw Exception('PUT request failed: $e');
    }
  }

  /// DELETE request
  Future<http.Response> delete(
    String endpoint, {
    bool includeAuth = true,
  }) async {
    try {
      final response = await http.delete(
        Uri.parse('${ApiEndpoints.baseUrl}$endpoint'),
        headers: _buildHeaders(includeAuth: includeAuth),
      ).timeout(AppConfig.apiTimeout);

      return response;
    } catch (e) {
      throw Exception('DELETE request failed: $e');
    }
  }
}

/// Service for product operations
class ProductService {
  static final ApiService _api = ApiService();

  /// Get all products
  static Future<List<Product>> getProducts({
    int page = 1,
    int pageSize = 20,
  }) async {
    try {
      final response = await _api.get(
        '${ApiEndpoints.products}?page=$page&page_size=$pageSize',
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final products = (data['results'] as List)
            .map((p) => Product.fromJson(p))
            .toList();
        return products;
      } else {
        throw Exception('Failed to load products');
      }
    } catch (e) {
      throw Exception('Error loading products: $e');
    }
  }

  /// Search products
  static Future<List<Product>> searchProducts(String query) async {
    try {
      final response = await _api.get(
        '${ApiEndpoints.searchProducts}?q=$query',
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final products = (data['results'] as List)
            .map((p) => Product.fromJson(p))
            .toList();
        return products;
      } else {
        return [];
      }
    } catch (e) {
      throw Exception('Error searching products: $e');
    }
  }

  /// Get product by ID
  static Future<Product?> getProduct(String productId) async {
    try {
      final response = await _api.get('${ApiEndpoints.products}/$productId/');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return Product.fromJson(data);
      } else if (response.statusCode == 404) {
        return null;
      } else {
        throw Exception('Failed to load product');
      }
    } catch (e) {
      throw Exception('Error loading product: $e');
    }
  }

  /// Create new product
  static Future<Product> createProduct({
    required String name,
    required double price,
    String? description,
    String? category,
    String? sku,
    String? barcode,
    int stock = 0,
  }) async {
    try {
      final response = await _api.post(
        ApiEndpoints.products,
        body: {
          'name': name,
          'price': price,
          'description': description,
          'category': category,
          'sku': sku,
          'barcode': barcode,
          'stock': stock,
        },
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return Product.fromJson(data);
      } else {
        throw Exception('Failed to create product');
      }
    } catch (e) {
      throw Exception('Error creating product: $e');
    }
  }

  /// Update product
  static Future<Product> updateProduct(
    String productId, {
    String? name,
    double? price,
    String? description,
    String? category,
    String? sku,
    String? barcode,
    int? stock,
  }) async {
    try {
      final body = <String, dynamic>{};
      if (name != null) body['name'] = name;
      if (price != null) body['price'] = price;
      if (description != null) body['description'] = description;
      if (category != null) body['category'] = category;
      if (sku != null) body['sku'] = sku;
      if (barcode != null) body['barcode'] = barcode;
      if (stock != null) body['stock'] = stock;

      final response = await _api.put(
        '${ApiEndpoints.products}/$productId/',
        body: body,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return Product.fromJson(data);
      } else {
        throw Exception('Failed to update product');
      }
    } catch (e) {
      throw Exception('Error updating product: $e');
    }
  }

  /// Scan barcode and get product
  /// @deprecated Use BarcodeService.scanBarcode instead
  static Future<Map<String, dynamic>> scanBarcode(String barcode) async {
    try {
      // Use products endpoint to search by barcode
      final response = await _api.get(
        '${ApiEndpoints.products}?barcode=$barcode',
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        // Handle both direct list and paginated response
        final results = data is List ? data : (data['results'] ?? []);
        
        if (results.isNotEmpty) {
          return {
            'success': true,
            'product': Product.fromJson(results[0]),
            'message': 'Product found',
          };
        } else {
          return {
            'success': false,
            'product': null,
            'message': 'Product not found',
          };
        }
      } else if (response.statusCode == 404) {
        return {
          'success': false,
          'product': null,
          'message': 'Product not found',
        };
      } else {
        throw Exception('Barcode scan failed');
      }
    } catch (e) {
      throw Exception('Error scanning barcode: $e');
    }
  }
}

/// Service for inventory operations
class InventoryService {
  static final ApiService _api = ApiService();

  /// Get inventory status
  static Future<Map<String, dynamic>> getInventoryStatus(
    String productId,
  ) async {
    try {
      final response = await _api.get(
        '${ApiEndpoints.inventory}/$productId/',
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data;
      } else {
        throw Exception('Failed to get inventory status');
      }
    } catch (e) {
      throw Exception('Error getting inventory: $e');
    }
  }

  /// Update inventory
  static Future<Map<String, dynamic>> updateInventory(
    String productId, {
    required int quantity,
    String? reason,
  }) async {
    try {
      final response = await _api.post(
        '${ApiEndpoints.inventory}/$productId/',
        body: {
          'quantity': quantity,
          'reason': reason,
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data;
      } else {
        throw Exception('Failed to update inventory');
      }
    } catch (e) {
      throw Exception('Error updating inventory: $e');
    }
  }
}

/// Service for sales operations
class SalesService {
  static final ApiService _api = ApiService();

  /// Create sale/order
  static Future<Map<String, dynamic>> createSale({
    required List<Map<String, dynamic>> items,
    required double total,
    String? paymentMethod,
    String? notes,
  }) async {
    try {
      final response = await _api.post(
        ApiEndpoints.sales,
        body: {
          'items': items,
          'total': total,
          'payment_method': paymentMethod,
          'notes': notes,
        },
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'sale': data,
        };
      } else {
        throw Exception('Failed to create sale');
      }
    } catch (e) {
      throw Exception('Error creating sale: $e');
    }
  }

  /// Get sale by ID
  static Future<Map<String, dynamic>> getSale(String saleId) async {
    try {
      final response = await _api.get('${ApiEndpoints.sales}/$saleId/');

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data;
      } else {
        throw Exception('Failed to get sale');
      }
    } catch (e) {
      throw Exception('Error getting sale: $e');
    }
  }

  /// Get sales history
  static Future<List<Map<String, dynamic>>> getSalesHistory({
    int page = 1,
    int pageSize = 20,
  }) async {
    try {
      final response = await _api.get(
        '${ApiEndpoints.sales}?page=$page&page_size=$pageSize',
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final sales = (data['results'] as List)
            .cast<Map<String, dynamic>>()
            .toList();
        return sales;
      } else {
        throw Exception('Failed to load sales history');
      }
    } catch (e) {
      throw Exception('Error loading sales history: $e');
    }
  }
}
