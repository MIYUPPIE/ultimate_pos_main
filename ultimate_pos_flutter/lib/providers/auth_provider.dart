import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/user.dart';
import '../config/app_config.dart';
import '../services/auth_service.dart';
import '../services/api_client.dart';

class AuthProvider extends ChangeNotifier {
  final AuthService _authService = AuthService();
  
  User? _user;
  String? _accessToken;
  String? _refreshToken;
  bool _isLoading = true;
  String? _error;

  User? get user => _user;
  String? get accessToken => _accessToken;
  String? get refreshToken => _refreshToken;
  bool get isLoading => _isLoading;
  bool get isLoggedIn => _user != null && _accessToken != null;
  String? get error => _error;

  AuthProvider() {
    _initializeAuth();
  }

  /// Initialize authentication by checking for stored tokens
  Future<void> _initializeAuth() async {
    try {
      _isLoading = true;
      notifyListeners();

      final prefs = await SharedPreferences.getInstance();
      _accessToken = prefs.getString(AppConfig.storageKeyToken);
      _refreshToken = prefs.getString(AppConfig.storageKeyRefreshToken);

      if (_accessToken != null) {
        // Try to fetch user profile
        await _fetchUserProfile();
      }
    } catch (e) {
      _error = 'Failed to initialize authentication: $e';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Login with username and password
  Future<bool> login(String username, String password) async {
    try {
      print('🔐 AuthProvider: Starting login for user: $username');
      _isLoading = true;
      _error = null;
      notifyListeners();

      print('📡 AuthProvider: Calling AuthService.login()...');
      final data = await _authService.login(username, password);
      print('✅ AuthProvider: Login response received');

      // Extract tokens from response
      if (data.containsKey('access')) {
        _accessToken = data['access'];
        print('✅ AuthProvider: Access token saved (${_accessToken!.substring(0, 20)}...)');
      } else {
        print('⚠️  AuthProvider: No access token in response');
      }
      
      if (data.containsKey('refresh')) {
        _refreshToken = data['refresh'];
        print('✅ AuthProvider: Refresh token saved');
      } else {
        print('⚠️  AuthProvider: No refresh token in response');
      }

      // Django JWT only returns tokens, need to fetch user profile separately
      if (_accessToken != null) {
        try {
          print('👤 AuthProvider: Fetching user profile...');
          await _fetchUserProfile();
          print('✅ AuthProvider: User profile loaded: ${_user?.fullName}');
        } catch (e) {
          print('⚠️  AuthProvider: Failed to fetch user profile: $e');
          // Continue even if profile fetch fails - user can still use the app
        }
      }

      _isLoading = false;
      notifyListeners();
      print('🎉 AuthProvider: Login successful!');
      return true;
    } on ApiException catch (e) {
      print('❌ AuthProvider: ApiException - ${e.message}');
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      print('❌ AuthProvider: Unexpected error - $e');
      _error = 'Login failed: $e';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Register new user
  Future<bool> register({
    required String username,
    required String email,
    required String password,
    required String firstName,
    required String lastName,
    String? phone,
  }) async {
    try {
      _isLoading = true;
      _error = null;
      notifyListeners();

      final data = await _authService.register(
        username: username,
        email: email,
        password: password,
        firstName: firstName,
        lastName: lastName,
        phone: phone,
      );

      // Extract user and tokens from response
      if (data.containsKey('user')) {
        _user = User.fromJson(data['user']);
      }
      
      if (data.containsKey('access')) {
        _accessToken = data['access'];
      }
      
      if (data.containsKey('refresh')) {
        _refreshToken = data['refresh'];
      }

      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _error = 'Registration failed: $e';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Fetch user profile
  Future<bool> _fetchUserProfile() async {
    try {
      final data = await _authService.getCurrentUser();
      _user = User.fromJson(data);
      notifyListeners();
      return true;
    } catch (e) {
      // Token might be invalid, clear it
      await logout();
      return false;
    }
  }

  /// Refresh access token
  Future<bool> refreshAccessToken() async {
    if (_refreshToken == null) {
      await logout();
      return false;
    }

    try {
      _accessToken = await _authService.refreshAuthToken();
      notifyListeners();
      return true;
    } catch (e) {
      _error = 'Token refresh failed: $e';
      await logout();
      return false;
    }
  }

  /// Logout user
  Future<void> logout() async {
    try {
      _isLoading = true;
      notifyListeners();

      await _authService.logout();

      // Clear local data
      _user = null;
      _accessToken = null;
      _refreshToken = null;
      _error = null;

      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _error = 'Logout failed: $e';
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Change password
  Future<bool> changePassword({
    required String oldPassword,
    required String newPassword,
  }) async {
    try {
      _isLoading = true;
      _error = null;
      notifyListeners();

      await _authService.changePassword(
        oldPassword: oldPassword,
        newPassword: newPassword,
      );

      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _error = 'Password change failed: $e';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Clear error message
  void clearError() {
    _error = null;
    notifyListeners();
  }

  @override
  void dispose() {
    _authService.dispose();
    super.dispose();
  }
}
