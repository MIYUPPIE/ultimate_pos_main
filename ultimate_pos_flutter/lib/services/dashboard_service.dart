import 'dart:convert';

import '../config/api_endpoints.dart';
import 'api_client.dart';

class DashboardService {
  final ApiClient _apiClient = ApiClient();

  Future<Map<String, dynamic>> fetchDashboard() async {
    final response = await _apiClient.get(ApiEndpoints.dashboard);
    final data = jsonDecode(response.body);
    if (data is Map<String, dynamic>) {
      return data;
    }
    throw ApiException('Unexpected dashboard response');
  }
}
