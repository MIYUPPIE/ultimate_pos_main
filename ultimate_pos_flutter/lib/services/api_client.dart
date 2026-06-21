import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/app_config.dart';

/// Base API client with authentication and error handling
class ApiClient {
  final http.Client _client = http.Client();

  /// Get authentication headers with token
  Future<Map<String, String>> _getHeaders() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(AppConfig.storageKeyToken);

    final headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (token != null && token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }

    return headers;
  }

  /// GET request
  Future<http.Response> get(String url) async {
    try {
      final headers = await _getHeaders();
      final response = await _client
          .get(Uri.parse(url), headers: headers)
          .timeout(AppConfig.apiTimeout);
      return _handleResponse(response);
    } on SocketException {
      throw ApiException('No internet connection');
    } on HttpException {
      throw ApiException('Server error');
    } on FormatException {
      throw ApiException('Bad response format');
    } catch (e) {
      throw ApiException('Request failed: $e');
    }
  }

  /// POST request
  Future<http.Response> post(String url, {Map<String, dynamic>? body}) async {
    try {
      print('📤 API POST: $url');
      if (body != null) {
        print('📤 Body keys: ${body.keys.toList()}');
      }
      
      final headers = await _getHeaders();
      print('📤 Headers: ${headers.keys.toList()}');
      
      final response = await _client
          .post(
            Uri.parse(url),
            headers: headers,
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(AppConfig.apiTimeout);
      
      print('📥 Response: ${response.statusCode}');
      return _handleResponse(response);
    } on SocketException {
      print('❌ No internet connection');
      throw ApiException('No internet connection');
    } on HttpException {
      print('❌ Server error');
      throw ApiException('Server error');
    } on FormatException {
      print('❌ Bad response format');
      throw ApiException('Bad response format');
    } catch (e) {
      print('❌ Request failed: $e');
      throw ApiException('Request failed: $e');
    }
  }

  /// PUT request
  Future<http.Response> put(String url, {Map<String, dynamic>? body}) async {
    try {
      final headers = await _getHeaders();
      final response = await _client
          .put(
            Uri.parse(url),
            headers: headers,
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(AppConfig.apiTimeout);
      return _handleResponse(response);
    } on SocketException {
      throw ApiException('No internet connection');
    } on HttpException {
      throw ApiException('Server error');
    } on FormatException {
      throw ApiException('Bad response format');
    } catch (e) {
      throw ApiException('Request failed: $e');
    }
  }

  /// PATCH request
  Future<http.Response> patch(String url, {Map<String, dynamic>? body}) async {
    try {
      final headers = await _getHeaders();
      final response = await _client
          .patch(
            Uri.parse(url),
            headers: headers,
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(AppConfig.apiTimeout);
      return _handleResponse(response);
    } on SocketException {
      throw ApiException('No internet connection');
    } on HttpException {
      throw ApiException('Server error');
    } on FormatException {
      throw ApiException('Bad response format');
    } catch (e) {
      throw ApiException('Request failed: $e');
    }
  }

  /// DELETE request
  Future<http.Response> delete(String url) async {
    try {
      final headers = await _getHeaders();
      final response = await _client
          .delete(Uri.parse(url), headers: headers)
          .timeout(AppConfig.apiTimeout);
      return _handleResponse(response);
    } on SocketException {
      throw ApiException('No internet connection');
    } on HttpException {
      throw ApiException('Server error');
    } on FormatException {
      throw ApiException('Bad response format');
    } catch (e) {
      throw ApiException('Request failed: $e');
    }
  }

  /// Handle HTTP response and errors
  http.Response _handleResponse(http.Response response) {
    switch (response.statusCode) {
      case 200:
      case 201:
      case 204:
        return response;
      case 400:
        throw ApiException('Bad request: ${_extractError(response)}');
      case 401:
        throw UnauthorizedException('Unauthorized: Please login again');
      case 403:
        throw ApiException('Forbidden: ${_extractError(response)}');
      case 404:
        throw ApiException('Not found: ${_extractError(response)}');
      case 500:
        throw ApiException('Server error: ${_extractError(response)}');
      default:
        throw ApiException(
            'Request failed with status: ${response.statusCode}');
    }
  }

  /// Extract error message from response
  String _extractError(http.Response response) {
    try {
      final data = jsonDecode(response.body);
      if (data is Map<String, dynamic>) {
        if (data.containsKey('detail')) {
          return data['detail'];
        }
        if (data.containsKey('error')) {
          return data['error'];
        }
        if (data.containsKey('message')) {
          return data['message'];
        }
        // Return first error from validation errors
        for (var value in data.values) {
          if (value is List && value.isNotEmpty) {
            return value.first.toString();
          }
          if (value is String) {
            return value;
          }
        }
      }
      return response.body;
    } catch (e) {
      return response.body;
    }
  }

  /// Close the client
  void dispose() {
    _client.close();
  }
}

/// Custom API Exception
class ApiException implements Exception {
  final String message;
  ApiException(this.message);

  @override
  String toString() => message;
}

/// Unauthorized Exception (401)
class UnauthorizedException extends ApiException {
  UnauthorizedException(String message) : super(message);
}
