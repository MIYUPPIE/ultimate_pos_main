class PermissionModel {
  final int id;
  final String code;
  final String name;
  final String? description;
  final String? module;

  const PermissionModel({
    required this.id,
    required this.code,
    required this.name,
    this.description,
    this.module,
  });

  factory PermissionModel.fromJson(Map<String, dynamic> json) {
    return PermissionModel(
      id: json['id'] as int,
      code: json['code'] as String? ?? '',
      name: json['name'] as String? ?? '',
      description: json['description'] as String?,
      module: json['module'] as String?,
    );
  }
}
