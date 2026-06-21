import 'dart:convert';
import '../config/api_endpoints.dart';
import '../models/cart_item.dart';
import 'api_client.dart';

/// Sales service for managing sales and orders
class SalesService {
  final ApiClient _apiClient = ApiClient();

  /// Create a new sale/order
  Future<Map<String, dynamic>> createSale({
    required List<CartItem> items,
    required double totalAmount,
    required double subtotal,
    required double taxAmount,
    required String paymentMethod,
    double? discount,
    String? discountReason,
    int? customerId,
    String? notes,
  }) async {
    try {
      // Prepare sale items
      final saleItems = items.map((item) => {
        'product': item.product.id,
        'quantity': item.quantity,
        'unit_price': item.unitPrice,
        'line_total': item.lineTotal,
      }).toList();

      // Prepare sale data matching Django backend
      final saleData = {
        'items': saleItems,
        'subtotal': subtotal,
        'tax_amount': taxAmount,
        'total_amount': totalAmount,
        'payment_method': paymentMethod.toUpperCase(),
        'amount_paid': totalAmount,
        'change_amount': 0.0,
        'status': 'completed',
        if (discount != null && discount > 0) 'discount': discount,
        if (discountReason != null && discountReason.isNotEmpty)
          'discount_reason': discountReason,
        if (customerId != null) 'customer': customerId,
        if (notes != null && notes.isNotEmpty) 'notes': notes,
      };

      final response = await _apiClient.post(
        ApiEndpoints.sales,
        body: saleData,
      );

      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Get all sales with pagination
  Future<Map<String, dynamic>> getSales({
    int? page,
    int? limit,
    String? status,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    try {
      var url = ApiEndpoints.sales;
      final queryParams = <String>[];

      if (page != null) queryParams.add('page=$page');
      if (limit != null) queryParams.add('limit=$limit');
      if (status != null) queryParams.add('status=$status');
      if (startDate != null) {
        queryParams.add('start_date=${startDate.toIso8601String()}');
      }
      if (endDate != null) {
        queryParams.add('end_date=${endDate.toIso8601String()}');
      }

      if (queryParams.isNotEmpty) {
        url += '?${queryParams.join('&')}';
      }

      final response = await _apiClient.get(url);
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Get sale by ID
  Future<Map<String, dynamic>> getSaleById(int id) async {
    try {
      final response = await _apiClient.get(ApiEndpoints.saleDetail(id));
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Print receipt for a sale
  Future<Map<String, dynamic>> printReceipt(int saleId) async {
    try {
      final response = await _apiClient.post(
        ApiEndpoints.printReceipt(saleId),
      );
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Process refund for a sale
  Future<Map<String, dynamic>> refundSale({
    required int saleId,
    String? reason,
  }) async {
    try {
      final response = await _apiClient.post(
        ApiEndpoints.refundSale(saleId),
        body: {
          if (reason != null && reason.isNotEmpty) 'reason': reason,
        },
      );
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Get daily sales report
  Future<Map<String, dynamic>> getDailySales({DateTime? date}) async {
    try {
      var url = ApiEndpoints.dailySales;
      if (date != null) {
        url += '?date=${date.toIso8601String().split('T')[0]}';
      }

      final response = await _apiClient.get(url);
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Get branch sales report
  Future<Map<String, dynamic>> getBranchSales({
    int? branchId,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    try {
      var url = ApiEndpoints.branchSales;
      final queryParams = <String>[];

      if (branchId != null) queryParams.add('branch=$branchId');
      if (startDate != null) {
        queryParams.add('start_date=${startDate.toIso8601String()}');
      }
      if (endDate != null) {
        queryParams.add('end_date=${endDate.toIso8601String()}');
      }

      if (queryParams.isNotEmpty) {
        url += '?${queryParams.join('&')}';
      }

      final response = await _apiClient.get(url);
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Get receipt print history
  Future<List<Map<String, dynamic>>> getPrintHistory({int? saleId}) async {
    try {
      var url = ApiEndpoints.printHistory;
      if (saleId != null) {
        url += '?sale=$saleId';
      }

      final response = await _apiClient.get(url);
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

  /// Get sales report
  Future<Map<String, dynamic>> getSalesReport({
    DateTime? startDate,
    DateTime? endDate,
    String? groupBy, // 'day', 'week', 'month'
  }) async {
    try {
      var url = ApiEndpoints.salesReport;
      final queryParams = <String>[];

      if (startDate != null) {
        queryParams.add('start_date=${startDate.toIso8601String()}');
      }
      if (endDate != null) {
        queryParams.add('end_date=${endDate.toIso8601String()}');
      }
      if (groupBy != null) {
        queryParams.add('group_by=$groupBy');
      }

      if (queryParams.isNotEmpty) {
        url += '?${queryParams.join('&')}';
      }

      final response = await _apiClient.get(url);
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Dispose resources
  void dispose() {
    _apiClient.dispose();
  }
}
