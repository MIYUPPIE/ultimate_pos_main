import 'package:flutter/foundation.dart';
import '../models/product.dart';
import '../services/product_service.dart';

class ProductProvider extends ChangeNotifier {
  final ProductService _service = ProductService();
  List<Product> _products = [];
  bool _isLoading = false;
  String? _error;
  DateTime? _lastFetched;

  List<Product> get products => _products;
  bool get isLoading => _isLoading;
  String? get error => _error;
  DateTime? get lastFetched => _lastFetched;

  Future<void> fetchProducts({String? query}) async {
    try {
      _isLoading = true;
      _error = null;
      notifyListeners();

      final resp = await _service.getProducts(search: query);
      // Expecting resp to be a paginated map with 'results'
      final results = resp['results'] as List<dynamic>? ?? [];
      _products = results.map((e) => Product.fromJson(e)).toList();
      _lastFetched = DateTime.now();
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Product? findByBarcode(String barcode) {
    try {
      return _products.firstWhere((p) => p.barcode == barcode);
    } catch (_) {
      return null;
    }
  }
}
