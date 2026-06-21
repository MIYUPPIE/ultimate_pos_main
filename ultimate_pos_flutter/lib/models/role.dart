import 'permission.dart';

class RoleModel {
  final int id;
  final String name;
  final String? description;
  final bool isActive;
  final List<PermissionModel> permissions;

  const RoleModel({
    required this.id,
    required this.name,
    this.description,
    required this.isActive,
    this.permissions = const [],
  });

  String get displayName => name.replaceAll('_', ' ');

  factory RoleModel.fromJson(Map<String, dynamic> json) {
    return RoleModel(
      id: json['id'] as int,
      name: json['name'] as String? ?? '',
      description: json['description'] as String?,
      isActive: json['is_active'] as bool? ?? true,
      permissions: (json['permissions'] as List?)
              ?.whereType<Map<String, dynamic>>()
              .map(PermissionModel.fromJson)
              .toList() ??
          const [],
    );
  }
}
