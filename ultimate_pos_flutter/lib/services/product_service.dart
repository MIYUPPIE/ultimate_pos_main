import 'dart:convert';
import '../config/api_endpoints.dart';
import '../models/product.dart';
import 'api_client.dart';

/// Product service for managing products
class ProductService {
  final ApiClient _apiClient = ApiClient();

  /// Get all products with pagination
  Future<Map<String, dynamic>> getProducts({
    int? page,
    int? limit,
    String? search,
    int? categoryId,
  }) async {
    try {
      var url = ApiEndpoints.products;
      final queryParams = <String>[];

      if (page != null) queryParams.add('page=$page');
      if (limit != null) queryParams.add('limit=$limit');
      if (search != null && search.isNotEmpty) {
        queryParams.add('search=$search');
      }
      if (categoryId != null) queryParams.add('category=$categoryId');

      if (queryParams.isNotEmpty) {
        url += '?${queryParams.join('&')}';
      }

      final response = await _apiClient.get(url);
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Get product by ID
  Future<Product> getProductById(int id) async {
    try {
      final response = await _apiClient.get(ApiEndpoints.productDetail(id));
      final data = jsonDecode(response.body);
      return Product.fromJson(data);
    } catch (e) {
      rethrow;
    }
  }

  /// Search products by name or barcode
  Future<List<Product>> searchProducts(String query) async {
    try {
      final url = '${ApiEndpoints.searchProducts}?q=$query';
      final response = await _apiClient.get(url);
      final data = jsonDecode(response.body);

      if (data is List) {
        return data.map((json) => Product.fromJson(json)).toList();
      } else if (data is Map && data.containsKey('results')) {
        return (data['results'] as List)
            .map((json) => Product.fromJson(json))
            .toList();
      }

      return [];
    } catch (e) {
      rethrow;
    }
  }

  /// Get product by barcode
  Future<Product?> getProductByBarcode(String barcode) async {
    try {
      final url = '${ApiEndpoints.products}?barcode=$barcode';
      final response = await _apiClient.get(url);
      final data = jsonDecode(response.body);

      if (data is Map && data.containsKey('results')) {
        final results = data['results'] as List;
        if (results.isNotEmpty) {
          return Product.fromJson(results.first);
        }
      }

      return null;
    } catch (e) {
      rethrow;
    }
  }

  /// Create new product
  Future<Product> createProduct(Map<String, dynamic> productData) async {
    try {
      final response = await _apiClient.post(
        ApiEndpoints.products,
        body: productData,
      );
      final data = jsonDecode(response.body);
      return Product.fromJson(data);
    } catch (e) {
      rethrow;
    }
  }

  /// Update product
  Future<Product> updateProduct(int id, Map<String, dynamic> productData) async {
    try {
      final response = await _apiClient.put(
        ApiEndpoints.productDetail(id),
        body: productData,
      );
      final data = jsonDecode(response.body);
      return Product.fromJson(data);
    } catch (e) {
      rethrow;
    }
  }

  /// Delete product
  Future<void> deleteProduct(int id) async {
    try {
      await _apiClient.delete(ApiEndpoints.productDetail(id));
    } catch (e) {
      rethrow;
    }
  }

  /// Get all categories
  Future<List<Map<String, dynamic>>> getCategories() async {
    try {
      final response = await _apiClient.get(ApiEndpoints.categories);
      final data = jsonDecode(response.body);

      if (data is List) {
        return List<Map<String, dynamic>>.from(data);
      } else if (data is Map && data.containsKey('results')) {
        return List<Map<String, dynamic>>.from(data['results']);
      }

      return [];
    } catch (e) {
      rethrow;
    }
  }

  /// Get low stock products
  Future<List<Product>> getLowStockProducts() async {
    try {
      final url = '${ApiEndpoints.products}?low_stock=true';
      final response = await _apiClient.get(url);
      final data = jsonDecode(response.body);

      if (data is List) {
        return data.map((json) => Product.fromJson(json)).toList();
      } else if (data is Map && data.containsKey('results')) {
        return (data['results'] as List)
            .map((json) => Product.fromJson(json))
            .toList();
      }

      return [];
    } catch (e) {
      rethrow;
    }
  }

  /// Dispose resources
  void dispose() {
    _apiClient.dispose();
  }
}
