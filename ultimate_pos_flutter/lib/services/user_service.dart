import 'dart:convert';

import '../config/api_endpoints.dart';
import '../models/permission.dart';
import '../models/role.dart';
import '../models/user.dart';
import 'api_client.dart';

class UserService {
  final ApiClient _apiClient = ApiClient();

  Uri _buildUri(String base, Map<String, String> query) {
    query.removeWhere((key, value) => value.isEmpty);
    return Uri.parse(base).replace(queryParameters: query.isEmpty ? null : query);
  }

  Future<Map<String, dynamic>> listUsers({
    int limit = 20,
    int offset = 0,
    String search = '',
    String role = '',
    String status = '',
  }) async {
    final uri = _buildUri(ApiEndpoints.users, {
      'limit': limit.toString(),
      'offset': offset.toString(),
      if (search.isNotEmpty) 'search': search,
      if (role.isNotEmpty) 'role': role,
      if (status.isNotEmpty) 'status': status,
    });

    final response = await _apiClient.get(uri.toString());
    return jsonDecode(response.body) as Map<String, dynamic>;
  }

  Future<User> createUser(Map<String, dynamic> payload) async {
    final response = await _apiClient.post(ApiEndpoints.users, body: payload);
    return User.fromJson(jsonDecode(response.body) as Map<String, dynamic>);
  }

  Future<User> updateUser(int id, Map<String, dynamic> payload) async {
    final response = await _apiClient.put(
      ApiEndpoints.userDetail(id),
      body: payload,
    );
    return User.fromJson(jsonDecode(response.body) as Map<String, dynamic>);
  }

  Future<void> deleteUser(int id) async {
    await _apiClient.delete(ApiEndpoints.userDetail(id));
  }

  Future<User> updateStatus(int id, String status) async {
    final response = await _apiClient.post(
      ApiEndpoints.userStatus(id),
      body: {'status': status},
    );
    return User.fromJson(jsonDecode(response.body) as Map<String, dynamic>);
  }

  Future<User> assignRole(int id, String role) async {
    final response = await _apiClient.post(
      ApiEndpoints.userAssignRole(id),
      body: {'role': role},
    );
    return User.fromJson(jsonDecode(response.body) as Map<String, dynamic>);
  }

  Future<void> resetPassword(int id, String password) async {
    await _apiClient.post(
      ApiEndpoints.userResetPassword(id),
      body: {'password': password},
    );
  }

  Future<Map<String, dynamic>> fetchStats() async {
    final response = await _apiClient.get(ApiEndpoints.userStats);
    return jsonDecode(response.body) as Map<String, dynamic>;
  }

  Future<List<RoleModel>> fetchRoles() async {
    final response = await _apiClient.get(ApiEndpoints.roles);
    final data = jsonDecode(response.body);
    final List roles = data is List
        ? data
        : (data['results'] as List? ?? []);
    return roles
        .whereType<Map<String, dynamic>>()
        .map(RoleModel.fromJson)
        .toList();
  }

  Future<List<PermissionModel>> fetchPermissions() async {
    final response = await _apiClient.get(ApiEndpoints.permissions);
    final data = jsonDecode(response.body);
    final List permissions = data is List
        ? data
        : (data['results'] as List? ?? []);
    return permissions
        .whereType<Map<String, dynamic>>()
        .map(PermissionModel.fromJson)
        .toList();
  }
}
