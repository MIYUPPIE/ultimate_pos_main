import 'dart:convert';

class DashboardStats {
  final int products;
  final int categories;
  final double annualEarnings;
  final List<double> monthlyEarnings;
  final double avgMonth;
  final double todaySales;
  final int lowStockItems;
  final int totalCustomers;
  final Map<String, TopProduct> topProducts;
  final String role;
  final RoleDashboardData? roleDashboard;

  DashboardStats({
    required this.products,
    required this.categories,
    required this.annualEarnings,
    required this.monthlyEarnings,
    required this.avgMonth,
    required this.todaySales,
    required this.lowStockItems,
    required this.totalCustomers,
    required this.topProducts,
    required this.role,
    required this.roleDashboard,
  });

  factory DashboardStats.fromJson(Map<String, dynamic> json) {
    final monthlyRaw = json['monthly_earnings'];
    final monthlyValues = <double>[];
    if (monthlyRaw is String) {
      try {
        final decoded = jsonDecode(monthlyRaw);
        if (decoded is List) {
          for (final value in decoded) {
            if (value is num) {
              monthlyValues.add(value.toDouble());
            }
          }
        }
      } catch (_) {
        // ignore parse errors
      }
    } else if (monthlyRaw is List) {
      for (final value in monthlyRaw) {
        if (value is num) {
          monthlyValues.add(value.toDouble());
        }
      }
    }

    final topProducts = <String, TopProduct>{};
    final topProductRaw = json['top_products'];
    if (topProductRaw is Map<String, dynamic>) {
      topProductRaw.forEach((key, value) {
        if (value is Map<String, dynamic>) {
          topProducts[key] = TopProduct.fromJson(value);
        }
      });
    }

    final roleDashboardJson = json['role_dashboard'];

    return DashboardStats(
      products: json['products'] as int? ?? 0,
      categories: json['categories'] as int? ?? 0,
      annualEarnings: _parseDouble(json['annual_earnings']),
      monthlyEarnings: monthlyValues,
      avgMonth: _parseDouble(json['avg_month']),
      todaySales: _parseDouble(json['today_sales']),
      lowStockItems: json['low_stock_items'] as int? ?? 0,
      totalCustomers: json['total_customers'] as int? ?? 0,
      topProducts: topProducts,
      role: json['role'] as String? ?? 'Cashier',
      roleDashboard: roleDashboardJson is Map<String, dynamic>
          ? RoleDashboardData.fromJson(roleDashboardJson)
          : null,
    );
  }

  static double _parseDouble(dynamic value) {
    if (value is num) return value.toDouble();
    if (value is String) {
      return double.tryParse(value.replaceAll(',', '')) ?? 0;
    }
    return 0;
  }
}

class TopProduct {
  final String name;
  final int quantity;

  TopProduct({required this.name, required this.quantity});

  factory TopProduct.fromJson(Map<String, dynamic> json) {
    return TopProduct(
      name: json['name'] as String? ?? 'Unknown',
      quantity: json['quantity'] as int? ?? 0,
    );
  }
}

class RoleDashboardData {
  final String title;
  final String subtitle;
  final List<DashboardMetric> metrics;
  final List<DashboardAction> actions;
  final List<DashboardHighlight> highlights;
  final Map<String, List<Map<String, dynamic>>> lists;

  RoleDashboardData({
    required this.title,
    required this.subtitle,
    required this.metrics,
    required this.actions,
    required this.highlights,
    required this.lists,
  });

  factory RoleDashboardData.fromJson(Map<String, dynamic> json) {
    final rawLists = json['lists'] as Map<String, dynamic>?;
    final parsedLists = <String, List<Map<String, dynamic>>>{};

    if (rawLists != null) {
      rawLists.forEach((key, value) {
        if (value is List) {
          parsedLists[key] = value.map<Map<String, dynamic>>((item) {
            if (item is Map<String, dynamic>) {
              return Map<String, dynamic>.from(item);
            }
            return {'value': item};
          }).toList();
        }
      });
    }

    return RoleDashboardData(
      title: json['title'] as String? ?? 'Role overview',
      subtitle: json['subtitle'] as String? ?? '',
      metrics: (json['metrics'] as List?)
              ?.whereType<Map<String, dynamic>>()
              .map(DashboardMetric.fromJson)
              .toList() ??
          const [],
      actions: (json['actions'] as List?)
              ?.whereType<Map<String, dynamic>>()
              .map(DashboardAction.fromJson)
              .toList() ??
          const [],
      highlights: (json['highlights'] as List?)
              ?.whereType<Map<String, dynamic>>()
              .map(DashboardHighlight.fromJson)
              .toList() ??
          const [],
      lists: parsedLists,
    );
  }

  List<Map<String, dynamic>> getList(String key) {
    return lists[key] ?? const [];
  }
}

class DashboardMetric {
  final String id;
  final String label;
  final double value;
  final String format;
  final double change;
  final String trend;
  final String description;

  const DashboardMetric({
    required this.id,
    required this.label,
    required this.value,
    required this.format,
    required this.change,
    required this.trend,
    required this.description,
  });

  factory DashboardMetric.fromJson(Map<String, dynamic> json) {
    return DashboardMetric(
      id: json['id'] as String? ?? '',
      label: json['label'] as String? ?? '',
      value: DashboardStats._parseDouble(json['value']),
      format: json['format'] as String? ?? 'number',
      change: DashboardStats._parseDouble(json['change']),
      trend: json['trend'] as String? ?? 'flat',
      description: json['description'] as String? ?? '',
    );
  }

  bool get isCurrency => format == 'currency';
  bool get isNumber => format == 'number';
}

class DashboardAction {
  final String key;
  final String label;
  final String description;
  final String route;
  final String icon;

  const DashboardAction({
    required this.key,
    required this.label,
    required this.description,
    required this.route,
    required this.icon,
  });

  factory DashboardAction.fromJson(Map<String, dynamic> json) {
    return DashboardAction(
      key: json['key'] as String? ?? '',
      label: json['label'] as String? ?? '',
      description: json['description'] as String? ?? '',
      route: json['route'] as String? ?? '',
      icon: json['icon'] as String? ?? 'arrow-right',
    );
  }
}

class DashboardHighlight {
  final String title;
  final String value;
  final String status;
  final String description;

  const DashboardHighlight({
    required this.title,
    required this.value,
    required this.status,
    required this.description,
  });

  factory DashboardHighlight.fromJson(Map<String, dynamic> json) {
    return DashboardHighlight(
      title: json['title'] as String? ?? '',
      value: json['value']?.toString() ?? '',
      status: json['status'] as String? ?? 'info',
      description: json['description'] as String? ?? '',
    );
  }
}
