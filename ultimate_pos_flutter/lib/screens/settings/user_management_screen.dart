import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../config/theme.dart';
import '../../models/user.dart';
import '../../providers/user_management_provider.dart';

class UserManagementScreen extends StatelessWidget {
  const UserManagementScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => UserManagementProvider()..initialize(),
      child: const _UserManagementView(),
    );
  }
}

class _UserManagementView extends StatefulWidget {
  const _UserManagementView();

  @override
  State<_UserManagementView> createState() => _UserManagementViewState();
}

class _UserManagementViewState extends State<_UserManagementView> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openForm({User? user}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom,
        ),
        child: _UserFormSheet(user: user),
      ),
    );
  }

  Future<void> _confirmDelete(User user) async {
    final provider = context.read<UserManagementProvider>();
    final shouldDelete = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete user'),
        content: Text(
          'Are you sure you want to delete ${user.fullName}? This cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );

    if (shouldDelete == true) {
      final success = await provider.deleteUser(user.id);
      if (mounted) {
        final snackBar = SnackBar(
          content: Text(
            success ? 'User removed successfully' : provider.error ?? 'Failed to remove user',
          ),
        );
        ScaffoldMessenger.of(context).showSnackBar(snackBar);
      }
    }
  }

  Future<void> _showResetPassword(User user) async {
    final provider = context.read<UserManagementProvider>();
    final controller = TextEditingController();
    final formKey = GlobalKey<FormState>();

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Reset password for ${user.fullName}'),
        content: Form(
          key: formKey,
          child: TextFormField(
            controller: controller,
            decoration: const InputDecoration(
              labelText: 'Temporary password',
            ),
            obscureText: true,
            validator: (value) {
              if (value == null || value.length < 6) {
                return 'Password must be at least 6 characters';
              }
              return null;
            },
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              if (formKey.currentState?.validate() ?? false) {
                Navigator.of(ctx).pop(true);
              }
            },
            child: const Text('Reset'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      final success = await provider.resetPassword(user.id, controller.text.trim());
      if (mounted) {
        final snackBar = SnackBar(
          content: Text(
            success ? 'Password reset successfully' : provider.error ?? 'Failed to reset password',
          ),
        );
        ScaffoldMessenger.of(context).showSnackBar(snackBar);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<UserManagementProvider>(
      builder: (context, provider, _) {
        return Scaffold(
          appBar: AppBar(
            title: const Text('User Management'),
            actions: [
              IconButton(
                icon: const Icon(Icons.refresh),
                onPressed: provider.refreshUsers,
                tooltip: 'Refresh',
              ),
              IconButton(
                icon: const Icon(Icons.person_add_alt_1),
                onPressed: () => _openForm(),
                tooltip: 'Add user',
              ),
            ],
          ),
          floatingActionButton: FloatingActionButton(
            onPressed: () => _openForm(),
            child: const Icon(Icons.add),
          ),
          body: Column(
            children: [
              _buildSearchBar(provider),
              if (provider.stats != null)
                _UserStatsCard(stats: provider.stats!),
              Expanded(
                child: RefreshIndicator(
                  onRefresh: provider.refreshUsers,
                  child: provider.isLoading && provider.users.isEmpty
                      ? const Center(child: CircularProgressIndicator())
                      : provider.error != null && provider.users.isEmpty
                          ? _buildError(provider)
                          : _buildUserList(provider),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildSearchBar(UserManagementProvider provider) {
    return Padding(
      padding: const EdgeInsets.all(16.0),
      child: TextField(
        controller: _searchController,
        decoration: InputDecoration(
          prefixIcon: const Icon(Icons.search),
          hintText: 'Search by name, email, or role',
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          suffixIcon: _searchController.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () {
                    _searchController.clear();
                    provider.searchUsers('');
                    setState(() {});
                  },
                )
              : null,
        ),
        onChanged: (value) {
          provider.searchUsers(value);
          setState(() {});
        },
      ),
    );
  }

  Widget _buildError(UserManagementProvider provider) {
    return ListView(
      children: [
        Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            children: [
              Icon(Icons.error_outline, color: AppTheme.errorColor, size: 48),
              const SizedBox(height: 16),
              Text(
                provider.error ?? 'Something went wrong',
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              ElevatedButton.icon(
                onPressed: provider.refreshUsers,
                icon: const Icon(Icons.refresh),
                label: const Text('Try again'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildUserList(UserManagementProvider provider) {
    if (provider.users.isEmpty) {
      return ListView(
        children: const [
          Padding(
            padding: EdgeInsets.all(24.0),
            child: Center(child: Text('No users found. Create one to get started.')),
          ),
        ],
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      itemCount: provider.users.length + (provider.hasMore ? 1 : 0),
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        if (index >= provider.users.length) {
          provider.loadMore();
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 24.0),
            child: Center(child: CircularProgressIndicator()),
          );
        }

        final user = provider.users[index];
        return Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ListTile(
            contentPadding: const EdgeInsets.all(16),
            title: Text(user.fullName.isNotEmpty ? user.fullName : user.email),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 4),
                Text(user.email),
                if (user.phone != null && user.phone!.isNotEmpty)
                  Text(user.phone!),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    Chip(
                      label: Text(user.roleDisplay ?? user.role ?? 'No role'),
                      backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
                    ),
                    Chip(
                      label: Text(user.statusDisplay ?? user.status ?? (user.isActive ? 'Active' : 'Inactive')),
                      backgroundColor: (user.isActive ? Colors.green : Colors.red)
                          .withOpacity(0.1),
                    ),
                    if (user.branchName != null && user.branchName!.isNotEmpty)
                      Chip(
                        label: Text(user.branchName!),
                        backgroundColor: Colors.blueGrey.withOpacity(0.1),
                      ),
                  ],
                ),
              ],
            ),
            trailing: PopupMenuButton<String>(
              icon: const Icon(Icons.more_vert),
              onSelected: (value) {
                switch (value) {
                  case 'edit':
                    _openForm(user: user);
                    break;
                  case 'toggle':
                    provider.toggleStatus(user);
                    break;
                  case 'reset':
                    _showResetPassword(user);
                    break;
                  case 'delete':
                    _confirmDelete(user);
                    break;
                }
              },
              itemBuilder: (_) => [
                PopupMenuItem(
                  value: 'edit',
                  child: Row(
                    children: const [
                      Icon(Icons.edit, size: 18),
                      SizedBox(width: 12),
                      Text('Edit user'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: 'toggle',
                  child: Row(
                    children: [
                      Icon(user.isActive ? Icons.pause_circle : Icons.play_circle, size: 18),
                      const SizedBox(width: 12),
                      Text(user.isActive ? 'Deactivate' : 'Activate'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: 'reset',
                  child: Row(
                    children: const [
                      Icon(Icons.lock_reset, size: 18),
                      SizedBox(width: 12),
                      Text('Reset password'),
                    ],
                  ),
                ),
                PopupMenuItem(
                  value: 'delete',
                  child: Row(
                    children: const [
                      Icon(Icons.delete_outline, size: 18),
                      SizedBox(width: 12),
                      Text('Delete user'),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _UserStatsCard extends StatelessWidget {
  final Map<String, dynamic> stats;
  const _UserStatsCard({required this.stats});

  @override
  Widget build(BuildContext context) {
    final byRole = stats['by_role'] as Map<String, dynamic>? ?? {};
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Team snapshot',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 12,
                runSpacing: 12,
                children: [
                  _StatChip(label: 'Total', value: stats['total']?.toString() ?? '0'),
                  _StatChip(label: 'Active', value: stats['active']?.toString() ?? '0'),
                  _StatChip(label: 'Inactive', value: stats['inactive']?.toString() ?? '0'),
                  _StatChip(label: 'Suspended', value: stats['suspended']?.toString() ?? '0'),
                  ...byRole.entries.map(
                    (entry) => _StatChip(
                      label: entry.key,
                      value: entry.value.toString(),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatChip extends StatelessWidget {
  final String label;
  final String value;
  const _StatChip({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final background = Theme.of(context).colorScheme.surfaceVariant.withOpacity(0.5);
    return Chip(
      label: Text('$label · $value'),
      backgroundColor: background,
    );
  }
}

class _UserFormSheet extends StatefulWidget {
  final User? user;
  const _UserFormSheet({this.user});

  @override
  State<_UserFormSheet> createState() => _UserFormSheetState();
}

class _UserFormSheetState extends State<_UserFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _username;
  late final TextEditingController _email;
  late final TextEditingController _firstName;
  late final TextEditingController _lastName;
  late final TextEditingController _phone;
  late final TextEditingController _password;
  String _role = 'Admin';
  String _status = 'active';

  @override
  void initState() {
    super.initState();
    _username = TextEditingController(text: widget.user?.username ?? '');
    _email = TextEditingController(text: widget.user?.email ?? '');
    _firstName = TextEditingController(text: widget.user?.firstName ?? '');
    _lastName = TextEditingController(text: widget.user?.lastName ?? '');
    _phone = TextEditingController(text: widget.user?.phone ?? '');
    _password = TextEditingController();
    _role = widget.user?.role ?? 'Admin';
    _status = widget.user?.status ?? (widget.user?.isActive ?? true ? 'active' : 'inactive');
  }

  @override
  void dispose() {
    _username.dispose();
    _email.dispose();
    _firstName.dispose();
    _lastName.dispose();
    _phone.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit(BuildContext context) async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final provider = context.read<UserManagementProvider>();
    final created = await provider.saveUser(
      id: widget.user?.id,
      username: _username.text.trim().isEmpty
          ? _email.text.trim().split('@').first
          : _username.text.trim(),
      email: _email.text.trim(),
      firstName: _firstName.text.trim(),
      lastName: _lastName.text.trim(),
      role: _role,
      phone: _phone.text.trim().isEmpty ? null : _phone.text.trim(),
      status: _status,
      password: _password.text.trim().isEmpty ? null : _password.text.trim(),
    );

    if (mounted) {
      final snackBar = SnackBar(
        content: Text(created ? 'User saved successfully' : provider.error ?? 'Unable to save user'),
      );
      ScaffoldMessenger.of(context).showSnackBar(snackBar);
      if (created) {
        Navigator.of(context).pop();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<UserManagementProvider>();
    final roleOptions = provider.roles.isNotEmpty
        ? provider.roles.map((r) => r.name).toList()
        : const ['Admin', 'BranchManager', 'InventoryManager', 'Cashier', 'FinanceManager'];

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 24, 16, 16),
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    widget.user == null ? 'Add new user' : 'Edit user',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _username,
                decoration: const InputDecoration(labelText: 'Username'),
                validator: (value) => value == null || value.isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _email,
                decoration: const InputDecoration(labelText: 'Email'),
                keyboardType: TextInputType.emailAddress,
                validator: (value) => value != null && value.contains('@') ? null : 'Enter valid email',
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _firstName,
                      decoration: const InputDecoration(labelText: 'First name'),
                      validator: (value) => value == null || value.isEmpty ? 'Required' : null,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: TextFormField(
                      controller: _lastName,
                      decoration: const InputDecoration(labelText: 'Last name'),
                      validator: (value) => value == null || value.isEmpty ? 'Required' : null,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _phone,
                decoration: const InputDecoration(labelText: 'Phone (optional)'),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                decoration: const InputDecoration(labelText: 'Role'),
                value: roleOptions.contains(_role) ? _role : roleOptions.first,
                items: roleOptions
                    .map(
                      (role) => DropdownMenuItem(
                        value: role,
                        child: Text(role.replaceAll('_', ' ')),
                      ),
                    )
                    .toList(),
                onChanged: (value) {
                  if (value != null) {
                    setState(() => _role = value);
                  }
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                decoration: const InputDecoration(labelText: 'Status'),
                value: _status,
                items: const [
                  DropdownMenuItem(value: 'active', child: Text('Active')),
                  DropdownMenuItem(value: 'inactive', child: Text('Inactive')),
                  DropdownMenuItem(value: 'suspended', child: Text('Suspended')),
                  DropdownMenuItem(value: 'on_leave', child: Text('On leave')),
                ],
                onChanged: (value) {
                  if (value != null) setState(() => _status = value);
                },
              ),
              const SizedBox(height: 12),
              if (widget.user == null)
                TextFormField(
                  controller: _password,
                  decoration: const InputDecoration(labelText: 'Temporary password'),
                  obscureText: true,
                  validator: (value) {
                    if (widget.user == null && (value == null || value.length < 6)) {
                      return 'Password must be at least 6 characters';
                    }
                    return null;
                  },
                )
              else
                TextFormField(
                  controller: _password,
                  decoration: const InputDecoration(labelText: 'Update password (optional)'),
                  obscureText: true,
                ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  icon: provider.isSaving
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.save),
                  label: Text(provider.isSaving ? 'Saving...' : 'Save user'),
                  onPressed: provider.isSaving ? null : () => _handleSubmit(context),
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }
}
