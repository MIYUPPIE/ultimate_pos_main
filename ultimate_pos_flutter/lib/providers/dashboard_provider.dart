import 'package:flutter/foundation.dart';

import '../models/dashboard_stats.dart';
import '../services/dashboard_service.dart';
import '../services/api_client.dart';

class DashboardProvider extends ChangeNotifier {
  final DashboardService _service = DashboardService();

  DashboardStats? _stats;
  bool _isLoading = false;
  String? _error;
  DateTime? _lastFetched;

  DashboardStats? get stats => _stats;
  bool get isLoading => _isLoading;
  String? get error => _error;
  DateTime? get lastFetched => _lastFetched;

  Future<void> loadDashboard({bool forceRefresh = false}) async {
    if (_stats != null && !forceRefresh && _lastFetched != null) {
      final difference = DateTime.now().difference(_lastFetched!);
      if (difference.inMinutes < 5) {
        return;
      }
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final data = await _service.fetchDashboard();
      _stats = DashboardStats.fromJson(data);
      _lastFetched = DateTime.now();
    } on ApiException catch (e) {
      _error = e.message;
    } catch (e) {
      _error = 'Failed to load dashboard: $e';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> refresh() => loadDashboard(forceRefresh: true);
}
