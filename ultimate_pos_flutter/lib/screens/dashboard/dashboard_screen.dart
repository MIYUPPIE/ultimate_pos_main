import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../../config/theme.dart';
import '../../models/dashboard_stats.dart';
import '../../providers/dashboard_provider.dart';
import '../../providers/auth_provider.dart';
import '../products/product_form.dart';
import '../cart/cart_screen.dart';
  }
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> with AutomaticKeepAliveClientMixin {
  final NumberFormat _currencyFormat = NumberFormat.currency(symbol: '₦', decimalDigits: 0);
  final NumberFormat _compactFormat = NumberFormat.compact();

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _refreshDashboard();
    );
  }
  Future<void> _refreshDashboard({bool force = false}) async {
    await Provider.of<DashboardProvider>(context, listen: false)
        .loadDashboard(forceRefresh: force);
  }

  String _formatCurrency(double value) {
    return _currencyFormat.format(value);
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);

    return Consumer2<DashboardProvider, AuthProvider>(
      builder: (context, dashboard, auth, _) {
        final stats = dashboard.stats;

        if (dashboard.isLoading && stats == null) {
          return const Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                CircularProgressIndicator(),
                SizedBox(height: 16),
                Text('Loading dashboard...'),
              ],
            );
          }

        if (dashboard.error != null && stats == null) {
          return Center(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.error_outline, size: 64, color: AppTheme.errorColor),
                  const SizedBox(height: 16),
                  Text(
                    dashboard.error!,
                    textAlign: TextAlign.center,
                    style: TextStyle(color: AppTheme.errorColor),
                  ),
                  const SizedBox(height: 24),
                  ElevatedButton.icon(
                    onPressed: () => _refreshDashboard(force: true),
                    icon: const Icon(Icons.refresh),
                    label: const Text('Retry'),
                  ),
                ],
              ),
            ),
          );
        }

        return RefreshIndicator(
          onRefresh: () => _refreshDashboard(force: true),
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildWelcomeHeader(auth, dashboard),
                const SizedBox(height: 24),
                if (dashboard.error != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: _buildInfoCard(
                      context,
                      'Heads up',
                      dashboard.error!,
                      Icons.warning_amber,
                      AppTheme.warningColor,
                    ),
                  ),
                if (stats != null) ...[
                  _buildStatsGrid(stats, dashboard.lastFetched),
                  const SizedBox(height: 24),
                  if (stats.roleDashboard != null)
                    _buildRoleDashboardSection(stats.roleDashboard!, stats.role),
                  if (stats.roleDashboard != null) const SizedBox(height: 24),
                  _buildTopProductsSection(stats),
                  const SizedBox(height: 24),
                  _buildLowStockSummary(stats),
                  const SizedBox(height: 24),
                  _buildMonthlyTrend(stats),
                  const SizedBox(height: 24),
                ],
                _buildTipsAndInsights(stats?.role ?? 'Team'),
              ],
            ),
          ),
        );
      },
    );
  }
                    Container(
  Widget _buildWelcomeHeader(AuthProvider auth, DashboardProvider dashboard) {
    final now = DateTime.now();
    final greeting = _getGreeting();
    final dateStr = DateFormat('EEEE, MMMM d, yyyy').format(now);
    final rawName = auth.user?.fullName?.trim();
    final email = auth.user?.email;
    final fallbackName = (email != null && email.contains('@'))
        ? email.split('@').first
        : 'User';
    final name = (rawName != null && rawName.isNotEmpty) ? rawName : fallbackName;
    final role = auth.user?.role ?? '';
    final lastUpdated = dashboard.lastFetched;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppTheme.primaryColor,
            AppTheme.primaryColor.withValues(alpha: 0.7),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: AppTheme.primaryColor.withValues(alpha: 0.3),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$greeting, $name!',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    if (role.isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          role,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => _refreshDashboard(force: true),
                icon: Icon(
                  dashboard.isLoading ? Icons.hourglass_bottom : Icons.refresh,
                  color: Colors.white,
                ),
                tooltip: 'Refresh dashboard',
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            dateStr,
            style: const TextStyle(
              color: Colors.white70,
              fontSize: 14,
            ),
          ),
          if (lastUpdated != null) ...[
            const SizedBox(height: 4),
            Text(
              'Updated ${_getTimeAgo(lastUpdated)}',
              style: const TextStyle(
                color: Colors.white70,
                fontSize: 12,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildStatsGrid(DashboardStats stats, DateTime? lastUpdated) {
    final cards = [
      {
        'title': "Today's Sales",
        'value': _formatCurrency(stats.todaySales),
        'subtitle': 'Live revenue',
        'icon': Icons.payments,
        'gradient': [AppTheme.primaryColor, AppTheme.primaryColor.withValues(alpha: 0.7)],
      },
      {
        'title': 'Annual Revenue',
        'value': _formatCurrency(stats.annualEarnings),
        'subtitle': 'Avg ${_formatCurrency(stats.avgMonth)} / mo',
        'icon': Icons.trending_up,
  'gradient': [AppTheme.accentColor, AppTheme.accentColor.withValues(alpha: 0.7)],
      },
      {
        'title': 'Customers',
        'value': _compactFormat.format(stats.totalCustomers),
        'subtitle': 'Active profiles',
        'icon': Icons.people,
        'gradient': [Colors.teal, Colors.tealAccent.shade200],
      },
      {
        'title': 'Products',
        'value': '${stats.products}',
        'subtitle': '${stats.categories} categories',
        'icon': Icons.inventory_2,
        'gradient': [Colors.deepPurple, Colors.deepPurpleAccent],
      },
      {
        'title': 'Low stock',
        'value': '${stats.lowStockItems}',
        'subtitle': 'Need restock',
        'icon': Icons.warning_amber,
        'gradient': [AppTheme.warningColor, Colors.orange.shade300],
      },
      {
        'title': 'Top product',
        'value': stats.topProducts.isNotEmpty
            ? stats.topProducts.values.first.name
            : 'N/A',
        'subtitle': stats.topProducts.isNotEmpty
            ? '${stats.topProducts.values.first.quantity} sold'
            : 'Awaiting sales',
        'icon': Icons.star,
        'gradient': [Colors.indigo, Colors.indigoAccent],
      },
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Business overview',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
            ),
            Text(
              lastUpdated != null
                  ? 'Updated ${_getTimeAgo(lastUpdated)}'
                  : 'Real-time',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textLightColor,
                  ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        GridView.count(
          crossAxisCount: 2,
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          childAspectRatio: 1.6,
          children: cards
              .map(
                (card) => _EnhancedStatCard(
                  title: card['title'] as String,
                  value: card['value'] as String,
                  subtitle: card['subtitle'] as String,
                  icon: card['icon'] as IconData,
                  gradient: (card['gradient'] as List<Color>),
                  onTap: null,
                ),
              )
              .toList(),
        ),
      ],
    );
  }

  Widget _buildRoleDashboardSection(RoleDashboardData data, String role) {
    final listEntries = data.lists.entries.toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '${data.title} · $role',
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
        ),
        if (data.subtitle.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 4.0),
            child: Text(
              data.subtitle,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textLightColor,
                  ),
            ),
          ),
        const SizedBox(height: 16),
        if (data.metrics.isNotEmpty) ...[
          _buildRoleMetrics(data.metrics),
          const SizedBox(height: 16),
        ],
        if (data.highlights.isNotEmpty) ...[
          _buildRoleHighlights(data.highlights),
          const SizedBox(height: 16),
        ],
        if (data.actions.isNotEmpty) ...[
          _buildRoleActions(data.actions),
          const SizedBox(height: 16),
        ],
        if (listEntries.isNotEmpty)
          Column(
            children: listEntries
                .map((entry) => Padding(
                      padding: const EdgeInsets.only(bottom: 12.0),
                      child: _buildListSection(entry.key, entry.value),
                    ))
                .toList(),
          ),
      ],
    );
  }

  Widget _buildRoleMetrics(List<DashboardMetric> metrics) {
    return Wrap(
      spacing: 12,
      runSpacing: 12,
      children: metrics
          .map(
            (metric) => _RoleMetricCard(
              title: metric.label,
              value: metric.format == 'currency'
                  ? _formatCurrency(metric.value)
                  : metric.format == 'percent'
                      ? '${metric.value.toStringAsFixed(1)}%'
                      : _compactFormat.format(metric.value),
              description: metric.description,
              change: metric.change,
              trend: metric.trend,
            ),
          )
          .toList(),
    );
  }

  Widget _buildRoleHighlights(List<DashboardHighlight> highlights) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: highlights
          .map(
            (highlight) => Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: _highlightColor(highlight.status).withValues(alpha: 0.3),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: _highlightColor(highlight.status).withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.local_fire_department,
                      color: _highlightColor(highlight.status),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          highlight.title,
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          highlight.description,
                          style: TextStyle(
                            color: AppTheme.textLightColor,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    highlight.value,
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 18,
                    ),
                  ),
                ],
              ),
            ),
          )
          .toList(),
    );
  }

  Widget _buildRoleActions(List<DashboardAction> actions) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Focus actions',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.bold,
              ),
        ),
        const SizedBox(height: 8),
        ...actions.map(
          (action) => Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: BorderSide(color: AppTheme.borderColor.withValues(alpha: 0.6)),
            ),
            child: ListTile(
              onTap: () => _handleActionTap(action),
              leading: Icon(Icons.play_circle_fill, color: AppTheme.primaryColor),
              title: Text(action.label),
              subtitle: Text(action.description),
              trailing: const Icon(Icons.chevron_right),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildListSection(String key, List<Map<String, dynamic>> items) {
    if (items.isEmpty) return const SizedBox.shrink();

    final titles = {
      'recent_sales': 'Recent sales',
      'focus': 'Focus items',
      'team_leaders': 'Top performers',
      'expenses': 'Expense breakdown',
      'roles': 'Role distribution',
      'top_branches': 'Top branches',
    };

    final title = titles[key] ?? key.replaceAll('_', ' ');

    if (key == 'recent_sales') {
      return _buildRecentSalesList(title, items);
    }

    return _buildGenericList(title, items);
  }

  Widget _buildRecentSalesList(String title, List<Map<String, dynamic>> items) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 12),
          ...items.map((sale) {
            final customer = sale['customer'] as String? ?? 'Walk-in customer';
            final total = sale['total'] as num? ?? 0;
            final status = (sale['status'] as String?)?.toUpperCase() ?? 'PENDING';
            final created = sale['created_at'] as String?;
            final date = created != null ? DateTime.tryParse(created) : null;

            return Padding(
              padding: const EdgeInsets.symmetric(vertical: 8.0),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          customer,
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        Text(
                          date != null ? _getTimeAgo(date) : 'moments ago',
                          style: TextStyle(
                            color: AppTheme.textLightColor,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: status == 'COMPLETED'
                          ? AppTheme.successColor.withValues(alpha: 0.15)
                          : AppTheme.warningColor.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      status,
                      style: TextStyle(
                        color: status == 'COMPLETED'
                            ? AppTheme.successColor
                            : AppTheme.warningColor,
                        fontSize: 11,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    _formatCurrency(total.toDouble()),
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            );
          }).toList(),
        ],
      ),
    );
  }

  Widget _buildGenericList(String title, List<Map<String, dynamic>> items) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 12),
          ...items.map(
            (item) => Padding(
              padding: const EdgeInsets.symmetric(vertical: 6.0),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      (item['label'] ?? item['name'] ?? item['branch'])
                              ?.toString() ??
                          '—',
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                  ),
                  Text(
                    item['value'] != null
                        ? item['value'].toString()
                        : item['meta']?.toString() ?? '',
                    style: TextStyle(color: AppTheme.textLightColor),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopProductsSection(DashboardStats stats) {
    if (stats.topProducts.isEmpty) {
      return _buildInfoCard(
        context,
        'Top products',
        'Sales data will appear once you complete transactions.',
        Icons.bar_chart,
        AppTheme.accentColor,
      );
    }

    final entries = stats.topProducts.entries.toList();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Top products',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 12),
          ...entries.map((entry) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(
                  children: [
                    CircleAvatar(
                      backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
                      child: Text(
                        '#${entries.indexOf(entry) + 1}',
                        style: TextStyle(color: AppTheme.primaryColor),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        entry.value.name,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                    ),
                    Text(
                      '${entry.value.quantity} sold',
                      style: TextStyle(color: AppTheme.textLightColor),
                    ),
                  ],
                ),
              )),
        ],
      ),
    );
  }

  Widget _buildLowStockSummary(DashboardStats stats) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.warningColor.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.warningColor.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Icon(Icons.inventory_2, color: AppTheme.warningColor),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Low stock summary',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                ),
                Text(
                  stats.lowStockItems > 0
                      ? '${stats.lowStockItems} items are below alert quantity'
                      : 'All items are well stocked',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
          ElevatedButton(
            onPressed: () => _handleActionTap(
              const DashboardAction(
                key: 'restock',
                label: 'Restock',
                description: 'Review stock',
                route: '/stock',
                icon: 'truck',
              ),
            ),
            child: const Text('View'),
          ),
        ],
      ),
    );
  }

  Widget _buildMonthlyTrend(DashboardStats stats) {
    if (stats.monthlyEarnings.isEmpty) {
      return const SizedBox.shrink();
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    final recent = stats.monthlyEarnings.take(12).toList();
    final maxValue = recent.reduce((a, b) => a > b ? a : b);
    final safeMax = maxValue <= 0 ? 1 : maxValue;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Monthly trend',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.bold,
                ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: List.generate(recent.length, (index) {
              final monthLabel = months[index % months.length];
              final value = recent[index];
              final ratio = (value / safeMax).clamp(0.1, 1.0);
              final barHeight = (ratio * 100).clamp(8, 120);
              return Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(monthLabel, style: TextStyle(color: AppTheme.textLightColor)),
                  const SizedBox(height: 6),
                  Container(
                    width: 32,
                    height: 60,
                    decoration: BoxDecoration(
                      color: AppTheme.primaryColor.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    alignment: Alignment.bottomCenter,
                    child: Container(
                      width: 32,
                      height: value <= 0 ? 6 : barHeight.toDouble(),
                      decoration: BoxDecoration(
                        color: AppTheme.primaryColor,
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    value > 0 ? _formatCurrency(value.toDouble()) : '—',
                    style: const TextStyle(fontSize: 10),
                  ),
                ],
              );
            }),
          ),
        ],
      ),
    );
  }

  Widget _buildTipsAndInsights(String role) {
    final tips = {
      'Cashier': 'Close your shift by resolving pending sales before logging out.',
      'InventoryManager': 'Schedule a weekly cycle count on the items with highest variance.',
      'BranchManager': 'Compare today’s sales with last week to coach your team early.',
      'FinanceManager': 'Tag new expenses immediately so month-end closing stays painless.',
      'Admin': 'Review role assignments monthly to keep permissions tight.',
    };

    final tip = tips[role] ?? 'Great data hygiene keeps every department in sync.';

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppTheme.primaryColor.withValues(alpha: 0.08),
            AppTheme.accentColor.withValues(alpha: 0.08),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
  borderRadius: BorderRadius.circular(12),
  border: Border.all(color: AppTheme.primaryColor.withValues(alpha: 0.15)),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              Icons.lightbulb_outline,
              color: AppTheme.primaryColor,
              size: 32,
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Pro tip for $role',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: AppTheme.primaryColor,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  tip,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _getGreeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  String _getTimeAgo(DateTime date) {
    final now = DateTime.now();
    final diff = now.difference(date);

    if (diff.inSeconds < 60) return '${diff.inSeconds}s ago';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays == 1) return 'Yesterday';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return DateFormat('MMM d').format(date);
  }

  Widget _buildInfoCard(
    BuildContext context,
    String title,
    String message,
    IconData icon,
    Color color,
  ) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 32),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: color,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  message,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Color _highlightColor(String status) {
    switch (status) {
      case 'success':
        return AppTheme.successColor;
      case 'warning':
        return AppTheme.warningColor;
      case 'info':
        return AppTheme.accentColor;
      default:
        return AppTheme.primaryColor;
    }
  }

  void _handleActionTap(DashboardAction action) {
    switch (action.key) {
      case 'start_sale':
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const CartScreen()),
        );
        break;
      case 'new_product':
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => const ProductFormScreen()),
        );
        break;
      default:
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${action.label} · Use ${action.route.isNotEmpty ? action.route : 'web app'}'),
          ),
        );
    }
  }
}

class _EnhancedStatCard extends StatelessWidget {
  final String title;
  final String value;
  final String subtitle;
  final IconData icon;
  final List<Color> gradient;
  final VoidCallback? onTap;

  const _EnhancedStatCard({
    required this.title,
    required this.value,
    required this.subtitle,
    required this.icon,
    required this.gradient,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: gradient,
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(12),
            boxShadow: [
              BoxShadow(
                color: gradient.first.withValues(alpha: 0.3),
                blurRadius: 8,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Icon(icon, color: Colors.white, size: 18),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 10,
                        height: 1.0,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Text(
                        value,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          height: 1.0,
                        ),
                      ),
                    ),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 9,
                        height: 1.0,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
class _RoleMetricCard extends StatelessWidget {
  final String title;
  final String value;
  final String description;
  final double change;
  final String trend;

  const _RoleMetricCard({
    required this.title,
    required this.value,
    required this.description,
    required this.change,
    required this.trend,
  });

  @override
  Widget build(BuildContext context) {
    final isPositive = trend == 'up';
    final trendColor = isPositive ? AppTheme.successColor : AppTheme.warningColor;
    final screenWidth = MediaQuery.of(context).size.width;
    final isWide = screenWidth > 520;
    final cardWidth = isWide ? (screenWidth / 2) - 32 : screenWidth - 32;

    return Container(
      width: cardWidth,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.borderColor),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontWeight: FontWeight.w600,
              fontSize: 12,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            value,
            style: const TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 20,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            description,
            style: TextStyle(
              color: AppTheme.textLightColor,
              fontSize: 12,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Icon(
                isPositive ? Icons.trending_up : Icons.trending_down,
                color: trendColor,
                size: 16,
              ),
              const SizedBox(width: 4),
              Text(
                '${change.abs().toStringAsFixed(1)}%',
                style: TextStyle(
                  color: trendColor,
                  fontWeight: FontWeight.bold,
                  fontSize: 12,
                ),
              ),
              const SizedBox(width: 4),
              Text(
                isPositive ? 'vs last period' : 'needs attention',
                style: TextStyle(
                  color: AppTheme.textLightColor,
                  fontSize: 11,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
