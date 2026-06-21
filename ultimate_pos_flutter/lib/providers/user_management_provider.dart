import 'package:flutter/material.dart';

import '../models/permission.dart';
import '../models/role.dart';
import '../models/user.dart';
import '../services/user_service.dart';

class UserManagementProvider extends ChangeNotifier {
  final UserService _service = UserService();
  final int _limit = 20;

  List<User> _users = [];
  List<RoleModel> _roles = [];
  List<PermissionModel> _permissions = [];
  Map<String, dynamic>? _stats;

  bool _isLoading = false;
  bool _isSaving = false;
  bool _hasMore = true;
  String? _error;

  int _offset = 0;
  String _search = '';
  String _roleFilter = '';
  String _statusFilter = '';

  List<User> get users => _users;
  List<RoleModel> get roles => _roles;
  List<PermissionModel> get permissions => _permissions;
  Map<String, dynamic>? get stats => _stats;
  bool get isLoading => _isLoading;
  bool get isSaving => _isSaving;
  bool get hasMore => _hasMore;
  String? get error => _error;

  Future<void> initialize() async {
    await Future.wait([
      _loadRoles(),
      _loadPermissions(),
    ]);
    await Future.wait([
      refreshUsers(),
      _loadStats(),
    ]);
  }

  Future<void> refreshUsers() async {
    _offset = 0;
    _hasMore = true;
    _users = [];
    notifyListeners();
    await _fetchUsers(reset: true);
  }

  Future<void> loadMore() async {
    if (_isLoading || !_hasMore) return;
    await _fetchUsers();
  }

  Future<void> searchUsers(String query) async {
    _search = query;
    await refreshUsers();
  }

  Future<void> setFilters({String? role, String? status}) async {
    if (role != null) _roleFilter = role;
    if (status != null) _statusFilter = status;
    await refreshUsers();
  }

  Future<bool> saveUser({
    int? id,
    required String username,
    required String email,
    required String firstName,
    required String lastName,
    required String role,
    String? phone,
    String status = 'active',
    String? password,
  }) async {
    final payload = {
      'username': username,
      'email': email,
      'first_name': firstName,
      'last_name': lastName,
      'role': role,
      'phone_number': phone,
      'status': status,
      'is_active': status == 'active',
    };

    if (password != null && password.isNotEmpty) {
      payload['password'] = password;
    }

    _isSaving = true;
    _error = null;
    notifyListeners();

    try {
      final user = id == null
          ? await _service.createUser(payload)
          : await _service.updateUser(id, payload);

      if (id == null) {
        _users.insert(0, user);
      } else {
        final index = _users.indexWhere((element) => element.id == id);
        if (index >= 0) {
          _users[index] = user;
        } else {
          _users.insert(0, user);
        }
      }
      return true;
    } catch (e) {
      _error = e.toString();
      return false;
    } finally {
      _isSaving = false;
      notifyListeners();
    }
  }

  Future<bool> deleteUser(int id) async {
    try {
      await _service.deleteUser(id);
      _users.removeWhere((element) => element.id == id);
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> toggleStatus(User user) async {
    try {
      final nextStatus = user.isActive ? 'inactive' : 'active';
      final updated = await _service.updateStatus(user.id, nextStatus);
      final index = _users.indexWhere((element) => element.id == user.id);
      if (index >= 0) {
        _users[index] = updated;
        notifyListeners();
      }
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> resetPassword(int id, String password) async {
    try {
      await _service.resetPassword(id, password);
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<void> _fetchUsers({bool reset = false}) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final data = await _service.listUsers(
        limit: _limit,
        offset: reset ? 0 : _offset,
        search: _search,
        role: _roleFilter,
        status: _statusFilter,
      );

      final results = (data['results'] as List? ?? [])
          .whereType<Map<String, dynamic>>()
          .map(User.fromJson)
          .toList();

      if (reset) {
        _users = results;
        _offset = results.length;
      } else {
        _users.addAll(results);
        _offset += results.length;
      }

      _hasMore = data['next'] != null;
    } catch (e) {
      _error = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> _loadStats() async {
    try {
      _stats = await _service.fetchStats();
    } catch (e) {
      _error ??= e.toString();
    } finally {
      notifyListeners();
    }
  }

  Future<void> _loadRoles() async {
    try {
      _roles = await _service.fetchRoles();
      notifyListeners();
    } catch (e) {
      _error ??= e.toString();
      notifyListeners();
    }
  }

  Future<void> _loadPermissions() async {
    try {
      _permissions = await _service.fetchPermissions();
      notifyListeners();
    } catch (e) {
      _error ??= e.toString();
      notifyListeners();
    }
  }
}
