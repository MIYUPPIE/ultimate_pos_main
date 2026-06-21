"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { apiService } from "@/lib/api";
import {
  useApi,
  useMutation,
  usePermissions,
  useRoles,
  useUsers,
  User as ProfileUser,
} from "@/lib/hooks";
import {
  AlertCircle,
  CheckCircle2,
  Filter,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  MoreHorizontal,
  Phone,
  RefreshCcw,
  Search,
  Shield,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Suspended", value: "suspended" },
  { label: "On Leave", value: "on_leave" },
];

const STATUS_BADGE_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  active: "default",
  inactive: "outline",
  suspended: "destructive",
  on_leave: "secondary",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
  on_leave: "On Leave",
};

const NO_BRANCH_VALUE = "none";

interface RoleOption {
  id: number;
  name: string;
  description?: string | null;
}

interface PermissionOption {
  id: number;
  code: string;
  name: string;
  module?: string;
  description?: string | null;
}

interface BranchOption {
  id: number;
  branch_name: string;
}

interface UserStats {
  total: number;
  active: number;
  inactive: number;
  suspended: number;
  by_role: Record<string, number>;
}

interface AdminUser extends ProfileUser {
  branch: number | null;
  branch_name?: string | null;
  custom_permissions?: number[];
  permissions?: PermissionOption[];
  status?: string;
  status_display?: string;
  last_activity?: string | null;
  last_login_ip?: string | null;
  hire_date?: string | null;
}

interface UserFormState {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  status: string;
  phone_number: string;
  address: string;
  branch: string;
  employee_id: string;
  department: string;
  hire_date: string;
  salary_grade: string;
  password: string;
  custom_permissions: number[];
}

interface UserPayload {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  status: string;
  is_active: boolean;
  phone_number: string | null;
  address: string | null;
  employee_id: string | null;
  department: string | null;
  hire_date: string | null;
  salary_grade: string | null;
  custom_permissions: number[];
  branch?: number;
  password?: string;
}

const INITIAL_FORM_STATE: UserFormState = {
  username: "",
  email: "",
  first_name: "",
  last_name: "",
  role: "",
  status: "active",
  phone_number: "",
  address: "",
  branch: NO_BRANCH_VALUE,
  employee_id: "",
  department: "",
  hire_date: "",
  salary_grade: "",
  password: "",
  custom_permissions: [],
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
};

const unwrapList = <T,>(payload: unknown): T[] => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as T[];
  if (
    typeof payload === "object" &&
    payload !== null &&
    "results" in payload &&
    Array.isArray((payload as { results: unknown }).results)
  ) {
    return (payload as { results: T[] }).results;
  }
  return [];
};

const moduleLabel = (module?: string) => {
  if (!module) return "General";
  const map: Record<string, string> = {
    sales: "Sales",
    inventory: "Inventory",
    reports: "Reports",
    users: "Users",
    settings: "Settings",
    payments: "Payments",
  };
  return map[module] || module;
};

export default function UsersSettingsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedRole, setSelectedRole] = useState("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [passwordTarget, setPasswordTarget] = useState<AdminUser | null>(null);
  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null);
  const [roleDialogSelection, setRoleDialogSelection] = useState<string>("");
  const [passwordForm, setPasswordForm] = useState({ password: "", confirm: "" });
  const [formState, setFormState] = useState<UserFormState>(INITIAL_FORM_STATE);

  const {
    data: stats,
    loading: statsLoading,
    refetch: refetchStats,
  } = useApi<UserStats>(() => apiService.users.stats(), [], "user_stats");

  const {
    data: users,
    loading: usersLoading,
    error: usersError,
    paginationInfo,
    refetch,
    loadMore,
    updateParams,
  } = useUsers();

  const updateParamsRef = useRef(updateParams);

  useEffect(() => {
    updateParamsRef.current = updateParams;
  }, [updateParams]);

  const { data: rolesData } = useRoles();
  const { data: permissionsData } = usePermissions();
  const { data: branchesData } = useApi<BranchOption[]>(
    () => apiService.get("/branch/"),
    [],
    "branches_list"
  );

  const { mutate: saveUser, loading: savingUser } = useMutation();
  const { mutate: statusMutation, loading: statusUpdating } = useMutation();
  const { mutate: passwordMutation, loading: passwordUpdating } = useMutation();
  const { mutate: roleMutation, loading: roleUpdating } = useMutation();
  const { mutate: deleteMutation, loading: deletingUser } = useMutation();

  const adminUsers = (users as AdminUser[]) || [];
  const roles = unwrapList<RoleOption>(rolesData);
  const permissions = unwrapList<PermissionOption>(permissionsData);
  const branches = unwrapList<BranchOption>(branchesData);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (selectedRole !== "all") params.role = selectedRole;
    if (selectedStatus !== "all") params.status = selectedStatus;
    updateParamsRef.current(params);
  }, [debouncedSearch, selectedRole, selectedStatus]);

  const roleFilterOptions = useMemo(() => {
    return [
      { label: "All roles", value: "all" },
      ...roles.map((role) => ({ value: role.name, label: role.name })),
    ];
  }, [roles]);

  const roleBadges = useMemo(() => {
    if (!stats?.by_role) return [] as [string, number][];
    return Object.entries(stats.by_role);
  }, [stats]);

  const handleOpenCreate = () => {
    const fallbackRole = roles[0]?.name || "Cashier";
    setEditingUser(null);
    setFormState({
      ...INITIAL_FORM_STATE,
      role: fallbackRole,
      status: "active",
      branch: NO_BRANCH_VALUE,
    });
    setIsFormOpen(true);
  };

  const handleEditUser = (user: AdminUser) => {
    setEditingUser(user);
    setFormState({
      username: user.username || "",
      email: user.email || "",
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      role: user.role || roles[0]?.name || "Cashier",
      status: user.status || (user.is_active ? "active" : "inactive"),
      phone_number: user.phone_number || "",
      address: user.address || "",
  branch: user.branch ? String(user.branch) : NO_BRANCH_VALUE,
      employee_id: user.employee_id || "",
      department: user.department || "",
      hire_date: user.hire_date || "",
      salary_grade: user.salary_grade || "",
      password: "",
      custom_permissions:
        user.custom_permissions ||
        (Array.isArray(user.permissions)
          ? user.permissions
              .map((permission: PermissionOption) => permission?.id)
              .filter(Boolean)
          : []),
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingUser(null);
    setFormState(INITIAL_FORM_STATE);
  };

  const handleFormChange = (field: keyof UserFormState, value: string | number) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const togglePermission = (permissionId: number, checked: boolean) => {
    setFormState((prev) => {
      const current = prev.custom_permissions || [];
      return {
        ...prev,
        custom_permissions: checked
          ? Array.from(new Set([...current, permissionId]))
          : current.filter((id) => id !== permissionId),
      };
    });
  };

  const handleSubmitUser = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!formState.username.trim()) {
      toast.error("Username is required");
      return;
    }

    if (!formState.email.trim()) {
      toast.error("Email is required");
      return;
    }

    if (!formState.role) {
      toast.error("Please assign a role");
      return;
    }

    if (!editingUser && !formState.password.trim()) {
      toast.error("Temporary password is required for new users");
      return;
    }

    const payload: UserPayload = {
      username: formState.username.trim(),
      email: formState.email.trim(),
      first_name: formState.first_name.trim(),
      last_name: formState.last_name.trim(),
      role: formState.role,
      status: formState.status,
      is_active: formState.status === "active",
      phone_number: formState.phone_number.trim() || null,
      address: formState.address.trim() || null,
      employee_id: formState.employee_id.trim() || null,
      department: formState.department.trim() || null,
      hire_date: formState.hire_date || null,
      salary_grade: formState.salary_grade.trim() || null,
      custom_permissions: formState.custom_permissions,
    };

    if (formState.branch && formState.branch !== NO_BRANCH_VALUE) {
      payload.branch = Number(formState.branch);
    }

    if (formState.password.trim()) {
      payload.password = formState.password.trim();
    }

    const apiCall = () =>
      editingUser
        ? apiService.users.update(editingUser.id, payload)
        : apiService.users.create(payload);

    saveUser(apiCall, {
      successMessage: editingUser ? "User updated" : "User created",
      onSuccess: () => {
        refetch();
        refetchStats();
        closeForm();
      },
    });
  };

  const handleStatusChange = (user: AdminUser, nextStatus: string) => {
    statusMutation(
  () => apiService.users.updateStatus(user.id, { status: nextStatus }),
      {
        successMessage: `Status updated to ${STATUS_LABEL[nextStatus] || nextStatus}`,
        onSuccess: () => {
          refetch();
          refetchStats();
        },
      }
    );
  };

  const handleResetPassword = (user: AdminUser) => {
    setPasswordTarget(user);
    setPasswordForm({ password: "", confirm: "" });
    setIsPasswordDialogOpen(true);
  };

  const closePasswordDialog = () => {
    setIsPasswordDialogOpen(false);
    setPasswordForm({ password: "", confirm: "" });
    setPasswordTarget(null);
  };

  const handleChangeRole = (user: AdminUser) => {
    if (roles.length === 0) {
      toast.error("No roles available");
      return;
    }
  setRoleTarget(user);
  setRoleDialogSelection(user.role || roles[0]?.name || "");
    setIsRoleDialogOpen(true);
  };

  const closeRoleDialog = () => {
  setIsRoleDialogOpen(false);
  setRoleTarget(null);
  setRoleDialogSelection("");
  };

  const submitPasswordReset = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!passwordTarget) return;

    if (passwordForm.password.length < 6) {
      toast.error("Password should be at least 6 characters");
      return;
    }

    if (passwordForm.password !== passwordForm.confirm) {
      toast.error("Passwords do not match");
      return;
    }

    passwordMutation(
      () =>
        apiService.users.resetPassword(passwordTarget.id, {
          password: passwordForm.password,
        }),
      {
        successMessage: "Password reset",
        onSuccess: () => {
          closePasswordDialog();
        },
      }
    );
  };

  const submitRoleChange = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!roleTarget || !roleDialogSelection) {
      toast.error("Select a role");
      return;
    }

    roleMutation(
      () =>
        apiService.users.assignRole(roleTarget.id, {
          role: roleDialogSelection,
        }),
      {
        successMessage: "Role updated",
        onSuccess: () => {
          closeRoleDialog();
          refetch();
          refetchStats();
        },
      }
    );
  };

  const handleDeleteUser = (user: AdminUser) => {
    if (!confirm(`Remove ${user.first_name || user.username}? This cannot be undone.`)) {
      return;
    }

  deleteMutation(() => apiService.users.delete(user.id), {
      successMessage: "User removed",
      onSuccess: () => {
        refetch();
        refetchStats();
      },
    });
  };

  const filtersActive =
    debouncedSearch.length > 0 || selectedRole !== "all" || selectedStatus !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedRole("all");
    setSelectedStatus("all");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Manage Team</h1>
            <p className="text-muted-foreground">
              Invite staff, assign roles, and control permissions across branches.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                refetch();
                refetchStats();
              }}
            >
              <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button onClick={handleOpenCreate}>
              <UserPlus className="mr-2 h-4 w-4" /> Add team member
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <Card key={`stats-skeleton-${index}`}>
                <CardHeader className="space-y-2">
                  <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-16 animate-pulse rounded bg-muted" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-20 animate-pulse rounded bg-muted" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.total ?? 0}</div>
                  <p className="text-xs text-muted-foreground">All registered staff</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active</CardTitle>
                  <ShieldCheck className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.active ?? 0}</div>
                  <p className="text-xs text-muted-foreground">Able to login</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                  <ShieldOff className="h-4 w-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.inactive ?? 0}</div>
                  <p className="text-xs text-muted-foreground">Temporarily blocked</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Suspended</CardTitle>
                  <Shield className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.suspended ?? 0}</div>
                  <p className="text-xs text-muted-foreground">Require review</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {roleBadges.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {roleBadges.map(([roleName, count]) => (
              <Badge key={roleName} variant="secondary">
                {roleName}: {count}
              </Badge>
            ))}
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Filters</CardTitle>
              <CardDescription>Search by name, email, role or status</CardDescription>
            </div>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative grow md:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search users"
                  className="pl-9"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>
              <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  {roleFilterOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedStatus} onValueChange={(value) => setSelectedStatus(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle>Team Directory</CardTitle>
              <CardDescription>
                {paginationInfo.count} total • Showing {adminUsers.length}
              </CardDescription>
            </div>
            <Badge variant="outline" className="inline-flex items-center gap-1">
              <Filter className="h-3 w-3" />
              {filtersActive ? "Filters applied" : "No filters"}
            </Badge>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading team members...
              </div>
            ) : usersError ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <AlertCircle className="h-10 w-10 text-red-500" />
                <p className="text-sm text-muted-foreground">{usersError}</p>
                <Button variant="outline" onClick={() => refetch()}>
                  Retry
                </Button>
              </div>
            ) : adminUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-muted-foreground">
                <UserMinus className="h-10 w-10" />
                <p>
                  {filtersActive
                    ? "No users matched your filters"
                    : "No team members yet. Invite your first staff."}
                </p>
                {!filtersActive && (
                  <Button onClick={handleOpenCreate}>
                    <UserPlus className="mr-2 h-4 w-4" /> Add team member
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Role & Branch</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last login</TableHead>
                        <TableHead className="w-[80px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {adminUsers.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar>
                                {user.profile_pic ? (
                                  <AvatarImage src={user.profile_pic} alt={user.username} />
                                ) : (
                                  <AvatarFallback>
                                    {user.first_name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || "U"}
                                  </AvatarFallback>
                                )}
                              </Avatar>
                              <div>
                                <p className="font-medium">
                                  {user.first_name || user.last_name
                                    ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
                                    : user.username}
                                </p>
                                <p className="text-xs text-muted-foreground">@{user.username}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-sm">
                              {user.email && (
                                <div className="flex items-center gap-1">
                                  <Mail className="h-3 w-3 text-muted-foreground" />
                                  <span>{user.email}</span>
                                </div>
                              )}
                              {user.phone_number && (
                                <div className="flex items-center gap-1">
                                  <Phone className="h-3 w-3 text-muted-foreground" />
                                  <span>{user.phone_number}</span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-2">
                              <Badge variant="secondary">{user.role_display || user.role}</Badge>
                              {user.branch_name ? (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <MapPin className="h-3 w-3" />
                                  {user.branch_name}
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground">No branch</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-2">
                              <Badge variant={STATUS_BADGE_VARIANT[user.status || "active"]}>
                                {STATUS_LABEL[user.status || "active"]}
                              </Badge>
                              <div className="flex flex-wrap gap-1">
                                {user.is_verified && (
                                  <Badge variant="outline" className="text-xs text-green-600">
                                    <CheckCircle2 className="mr-1 h-3 w-3" /> Verified
                                  </Badge>
                                )}
                                {user.permissions && user.permissions.length > 0 && (
                                  <Badge variant="outline" className="text-xs">
                                    {user.permissions.length} permissions
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs">
                              <p>{formatDateTime(user.last_login)}</p>
                              {user.last_login_ip && (
                                <p className="text-muted-foreground">IP {user.last_login_ip}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuItem onSelect={() => handleEditUser(user)}>
                                  <UserCheck className="h-4 w-4" /> Edit user
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() =>
                                    handleStatusChange(
                                      user,
                                      user.status === "active" ? "inactive" : "active"
                                    )
                                  }
                                    disabled={statusUpdating}
                                >
                                  <ShieldCheck className="h-4 w-4" />
                                  {user.status === "active" ? "Mark inactive" : "Mark active"}
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => handleChangeRole(user)}>
                                  <Shield className="h-4 w-4" /> Change role
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => handleResetPassword(user)}>
                                  <LockKeyhole className="h-4 w-4" /> Reset password
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onSelect={() => handleDeleteUser(user)}
                                  disabled={deletingUser}
                                >
                                  <UserMinus className="h-4 w-4" /> Remove
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {paginationInfo.hasNext && (
                  <div className="flex justify-center">
                    <Button variant="outline" onClick={loadMore} disabled={usersLoading}>
                      {usersLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
                        </>
                      ) : (
                        "Load more"
                      )}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isFormOpen} onOpenChange={(open) => (open ? setIsFormOpen(true) : closeForm())}>
        <DialogContent className="max-w-4xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingUser ? "Update team member" : "Invite team member"}
            </DialogTitle>
            <DialogDescription>
              Capture the essentials—role, branch access, and optional permissions.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitUser} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="first_name">First name</Label>
                <Input
                  id="first_name"
                  value={formState.first_name}
                  onChange={(event) => handleFormChange("first_name", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="last_name">Last name</Label>
                <Input
                  id="last_name"
                  value={formState.last_name}
                  onChange={(event) => handleFormChange("last_name", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  required
                  value={formState.username}
                  onChange={(event) => handleFormChange("username", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formState.email}
                  onChange={(event) => handleFormChange("email", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formState.phone_number}
                  onChange={(event) => handleFormChange("phone_number", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="role">Role *</Label>
                <Select
                  value={formState.role}
                  onValueChange={(value) => handleFormChange("role", value)}
                  disabled={savingUser}
                >
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.name}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="status">Status *</Label>
                <Select
                  value={formState.status}
                  onValueChange={(value) => handleFormChange("status", value)}
                  disabled={savingUser}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.filter((option) => option.value !== "all").map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="branch">Branch</Label>
                <Select
                  value={formState.branch}
                  onValueChange={(value) => handleFormChange("branch", value)}
                  disabled={savingUser || branches.length === 0}
                >
                  <SelectTrigger id="branch">
                    <SelectValue placeholder={branches.length ? "Select branch" : "No branches"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_BRANCH_VALUE}>No branch</SelectItem>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={String(branch.id)}>
                        {branch.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="employee_id">Employee ID</Label>
                <Input
                  id="employee_id"
                  value={formState.employee_id}
                  onChange={(event) => handleFormChange("employee_id", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={formState.department}
                  onChange={(event) => handleFormChange("department", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="hire_date">Hire date</Label>
                <Input
                  id="hire_date"
                  type="date"
                  value={formState.hire_date}
                  onChange={(event) => handleFormChange("hire_date", event.target.value)}
                  disabled={savingUser}
                />
              </div>
              <div>
                <Label htmlFor="salary_grade">Salary grade</Label>
                <Input
                  id="salary_grade"
                  value={formState.salary_grade}
                  onChange={(event) => handleFormChange("salary_grade", event.target.value)}
                  disabled={savingUser}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                rows={2}
                value={formState.address}
                onChange={(event) => handleFormChange("address", event.target.value)}
                disabled={savingUser}
              />
            </div>

            {!editingUser && (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="password">Temporary password *</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={formState.password}
                    onChange={(event) => handleFormChange("password", event.target.value)}
                    disabled={savingUser}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Share this password with the staff member on first login.
                  </p>
                </div>
              </div>
            )}

            {permissions.length > 0 && (
              <details className="rounded-lg border p-4" open={!!(editingUser && formState.custom_permissions.length)}>
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium">
                  Advanced: Custom permissions
                </summary>
                <p className="mt-2 text-xs text-muted-foreground">
                  Use custom permissions to fine-tune access beyond the selected role.
                </p>
                <div className="mt-4 grid max-h-56 gap-3 overflow-y-auto pr-2 sm:grid-cols-2">
                  {permissions.map((permission) => (
                    <label key={permission.id} className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={formState.custom_permissions.includes(permission.id)}
                        onChange={(event) => togglePermission(permission.id, event.target.checked)}
                        disabled={savingUser}
                      />
                      <span>
                        <span className="font-medium">{permission.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {moduleLabel(permission.module)} • {permission.code}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </details>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeForm}
                disabled={savingUser}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingUser}>
                {savingUser ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving
                  </>
                ) : editingUser ? (
                  "Save changes"
                ) : (
                  "Invite user"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isPasswordDialogOpen} onOpenChange={(open) => (open ? setIsPasswordDialogOpen(true) : closePasswordDialog())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Set a new password for {passwordTarget?.first_name || passwordTarget?.username}.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitPasswordReset}>
            <div>
              <Label htmlFor="new_password">New password</Label>
              <Input
                id="new_password"
                type="password"
                required
                value={passwordForm.password}
                onChange={(event) => setPasswordForm((prev) => ({ ...prev, password: event.target.value }))}
                disabled={passwordUpdating}
              />
            </div>
            <div>
              <Label htmlFor="confirm_password">Confirm password</Label>
              <Input
                id="confirm_password"
                type="password"
                required
                value={passwordForm.confirm}
                onChange={(event) => setPasswordForm((prev) => ({ ...prev, confirm: event.target.value }))}
                disabled={passwordUpdating}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closePasswordDialog} disabled={passwordUpdating}>
                Cancel
              </Button>
              <Button type="submit" disabled={passwordUpdating}>
                {passwordUpdating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating
                  </>
                ) : (
                  "Update password"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isRoleDialogOpen} onOpenChange={(open) => (open ? setIsRoleDialogOpen(true) : closeRoleDialog())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change role</DialogTitle>
            <DialogDescription>
              Assign a new role to {roleTarget?.first_name || roleTarget?.username}.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitRoleChange}>
            <div>
              <Label htmlFor="role_select">Role</Label>
              <Select
                value={roleDialogSelection}
                onValueChange={(value) => setRoleDialogSelection(value)}
                disabled={roleUpdating || roles.length === 0}
              >
                <SelectTrigger id="role_select">
                  <SelectValue placeholder="Choose role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.name}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeRoleDialog} disabled={roleUpdating}>
                Cancel
              </Button>
              <Button type="submit" disabled={roleUpdating || !roleDialogSelection}>
                {roleUpdating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving
                  </>
                ) : (
                  "Update role"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
