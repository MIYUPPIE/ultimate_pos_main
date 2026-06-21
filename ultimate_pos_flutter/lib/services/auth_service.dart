import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/api_endpoints.dart';
import '../config/app_config.dart';
import 'api_client.dart';

/// Authentication service for login, register, logout
class AuthService {
  final ApiClient _apiClient = ApiClient();

  /// Login with username and password
  Future<Map<String, dynamic>> login(String username, String password) async {
    try {
      print('📡 AuthService: POST ${ApiEndpoints.login}');
      print('📡 AuthService: Body: {username: $username, password: ***}');
      
      final response = await _apiClient.post(
        ApiEndpoints.login,
        body: {
          'username': username,
          'password': password,
        },
      );

      print('✅ AuthService: Response status: ${response.statusCode}');
      print('✅ AuthService: Response body length: ${response.body.length}');
      
      final data = jsonDecode(response.body);
      print('✅ AuthService: Response parsed, keys: ${data.keys.toList()}');
      
      // Save tokens and user data
      await _saveAuthData(data);
      print('✅ AuthService: Auth data saved to SharedPreferences');
      
      return data;
    } catch (e) {
      print('❌ AuthService: Login error - $e');
      rethrow;
    }
  }

  /// Register new user
  Future<Map<String, dynamic>> register({
    required String username,
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    String? phone,
  }) async {
    try {
      final response = await _apiClient.post(
        ApiEndpoints.register,
        body: {
          'username': username,
          'email': email,
          'password': password,
          'first_name': firstName,
          'last_name': lastName,
          if (phone != null) 'phone': phone,
        },
      );

      final data = jsonDecode(response.body);
      
      // Save tokens and user data
      await _saveAuthData(data);
      
      return data;
    } catch (e) {
      rethrow;
    }
  }

  /// Logout user
  Future<void> logout() async {
    try {
      // Try to call logout endpoint (best effort)
      try {
        await _apiClient.post(ApiEndpoints.logout);
      } catch (e) {
        // Ignore logout endpoint errors, just clear local data
      }
      
      // Clear local auth data
      await _clearAuthData();
    } catch (e) {
      rethrow;
    }
  }

  /// Get current user profile
  Future<Map<String, dynamic>> getCurrentUser() async {
    try {
      final response = await _apiClient.get(ApiEndpoints.currentUser);
      return jsonDecode(response.body);
    } catch (e) {
      rethrow;
    }
  }

  /// Change password
  Future<void> changePassword({
    required String oldPassword,
    required String newPassword,
  }) async {
    try {
      await _apiClient.post(
        ApiEndpoints.changePassword,
        body: {
          'old_password': oldPassword,
          'new_password': newPassword,
        },
      );
    } catch (e) {
      rethrow;
    }
  }

  /// Refresh authentication token
  Future<String> refreshAuthToken() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final refreshToken = prefs.getString(AppConfig.storageKeyRefreshToken);

      if (refreshToken == null) {
        throw ApiException('No refresh token available');
      }

      final response = await _apiClient.post(
        ApiEndpoints.refreshToken,
        body: {
          'refresh': refreshToken,
        },
      );

      final data = jsonDecode(response.body);
      final newAccessToken = data['access'];

      // Save new access token
      await prefs.setString(AppConfig.storageKeyToken, newAccessToken);

      return newAccessToken;
    } catch (e) {
      // If refresh fails, clear auth data
      await _clearAuthData();
      rethrow;
    }
  }

  /// Check if user is authenticated
  Future<bool> isAuthenticated() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(AppConfig.storageKeyToken);
    return token != null && token.isNotEmpty;
  }

  /// Get stored auth token
  Future<String?> getAuthToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(AppConfig.storageKeyToken);
  }

  /// Save authentication data to local storage
  Future<void> _saveAuthData(Map<String, dynamic> data) async {
    final prefs = await SharedPreferences.getInstance();

    // Save access token (required)
    if (data.containsKey('access')) {
      await prefs.setString(AppConfig.storageKeyToken, data['access']);
    }

    // Save refresh token (required)
    if (data.containsKey('refresh')) {
      await prefs.setString(AppConfig.storageKeyRefreshToken, data['refresh']);
    }

    // Save user data
    if (data.containsKey('user')) {
      final user = data['user'];
      if (user is Map) {
        if (user.containsKey('id')) {
          await prefs.setInt(AppConfig.storageKeyUserId, user['id']);
        }
        if (user.containsKey('email')) {
          await prefs.setString(AppConfig.storageKeyUserEmail, user['email']);
        }
      }
    }

    // Save last login timestamp
    await prefs.setString(
      AppConfig.storageKeyLastLogin,
      DateTime.now().toIso8601String(),
    );
  }

  /// Clear authentication data from local storage
  Future<void> _clearAuthData() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(AppConfig.storageKeyToken);
    await prefs.remove(AppConfig.storageKeyRefreshToken);
    await prefs.remove(AppConfig.storageKeyUserId);
    await prefs.remove(AppConfig.storageKeyUserEmail);
  }

  /// Dispose resources
  void dispose() {
    _apiClient.dispose();
  }
}
