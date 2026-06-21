class User {
  final int id;
  final String username;
  final String email;
  final String firstName;
  final String lastName;
  final String? phone;
  final String? role;
  final String? roleDisplay;
  final String? status;
  final String? statusDisplay;
  final String? branchName;
  final String? address;
  final bool isActive;
  final bool isVerified;
  final bool isStaff;
  final bool isSuperuser;
  final DateTime createdAt;
  final DateTime? lastLogin;
  final String? employeeId;
  final String? department;
  final DateTime? hireDate;
  final String? salaryGrade;
  final List<String> permissions;

  User({
    required this.id,
    required this.username,
    required this.email,
    required this.firstName,
    required this.lastName,
    this.phone,
    this.role,
    this.roleDisplay,
    this.status,
    this.statusDisplay,
    this.branchName,
    this.address,
    required this.isActive,
    required this.isVerified,
    required this.isStaff,
    required this.isSuperuser,
    required this.createdAt,
    this.lastLogin,
    this.employeeId,
    this.department,
    this.hireDate,
    this.salaryGrade,
    this.permissions = const [],
  });

  String get fullName => '$firstName $lastName';

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] as int,
      username: json['username'] as String? ?? json['email'] as String? ?? '',
      email: json['email'] as String,
      firstName: json['first_name'] as String? ?? '',
      lastName: json['last_name'] as String? ?? '',
      phone: json['phone_number'] as String? ?? json['phone'] as String?,
      role: json['role'] as String?,
      roleDisplay: json['role_display'] as String?,
      status: json['status'] as String?,
      statusDisplay: json['status_display'] as String?,
      branchName: json['branch_name'] as String?
          ?? (json['branch'] is Map ? json['branch']['name'] as String? : null),
      address: json['address'] as String?,
      isActive: json['is_active'] as bool? ?? true,
      isVerified: json['is_verified'] as bool? ?? false,
      isStaff: json['is_staff'] as bool? ?? false,
      isSuperuser: json['is_superuser'] as bool? ?? false,
      createdAt: json['date_joined'] != null
          ? DateTime.parse(json['date_joined'] as String)
          : (json['created_at'] != null
              ? DateTime.parse(json['created_at'] as String)
              : DateTime.now()),
      lastLogin: json['last_login'] != null
          ? DateTime.parse(json['last_login'] as String)
          : null,
      employeeId: json['employee_id'] as String?,
      department: json['department'] as String?,
      hireDate: json['hire_date'] != null && json['hire_date'] != ''
          ? DateTime.tryParse(json['hire_date'] as String)
          : null,
      salaryGrade: json['salary_grade'] as String?,
      permissions: (json['permissions'] as List?)
              ?.map((p) {
                if (p is Map<String, dynamic>) {
                  return p['code'] as String? ?? '';
                }
                if (p is String) {
                  return p;
                }
                return '';
              })
              .where((code) => code.isNotEmpty)
              .toList() ??
          const [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'username': username,
      'email': email,
      'first_name': firstName,
      'last_name': lastName,
      'phone': phone,
      'role': role,
      'role_display': roleDisplay,
      'status': status,
      'status_display': statusDisplay,
      'branch_name': branchName,
      'address': address,
      'is_active': isActive,
      'is_verified': isVerified,
      'is_staff': isStaff,
      'is_superuser': isSuperuser,
      'created_at': createdAt.toIso8601String(),
      'last_login': lastLogin?.toIso8601String(),
      'employee_id': employeeId,
      'department': department,
      'hire_date': hireDate?.toIso8601String(),
      'salary_grade': salaryGrade,
      'permissions': permissions,
    };
  }

  @override
  String toString() => 'User(id: $id, email: $email, name: $fullName)';
}

class AuthResponse {
  final String accessToken;
  final String? refreshToken;
  final User user;

  AuthResponse({
    required this.accessToken,
    this.refreshToken,
    required this.user,
  });

  factory AuthResponse.fromJson(Map<String, dynamic> json) {
    return AuthResponse(
      accessToken: json['access'] as String? ?? json['access_token'] as String,
      refreshToken:
          json['refresh'] as String? ?? json['refresh_token'] as String?,
      user: User.fromJson(json['user'] as Map<String, dynamic>),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'access': accessToken,
      'refresh': refreshToken,
      'user': user.toJson(),
    };
  }
}
