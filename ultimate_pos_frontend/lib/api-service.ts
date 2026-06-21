// ============================================================================
// Complete API Service for Ultimate POS
// Fully synced with Django backend endpoints
// ============================================================================

import api from "./api";
import type {
  Product,
  ProductFormData,
  Customer,
  CustomerFormData,
  Supplier,
  SupplierFormData,
  Sale,
  SaleFormData,
  Payment,
  PaymentFormData,
  Inventory,
  InventoryFormData,
  Expense,
  ExpenseFormData,
  ExpenseCategory,
  Category,
  TaxGroup,
  Company,
  Branch,
  User,
  Notification,
  DashboardStats,
  SalesReport,
  InventoryReport,
  PaginatedResponse,
  Photo,
} from "./types";

// ============================================================================
// Products API
// ============================================================================

export const productsAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Product>>("/api/products/", { params }),
  
  getById: (id: number) =>
    api.get<Product>(`/api/products/${id}/`),
  
  create: (data: ProductFormData) =>
    api.post<Product>("/api/products/", data),
  
  update: (id: number, data: Partial<ProductFormData>) =>
    api.put<Product>(`/api/products/${id}/`, data),
  
  patch: (id: number, data: Partial<ProductFormData>) =>
    api.patch<Product>(`/api/products/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/products/${id}/`),
  
  uploadImage: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("display_image", file);
    return api.patch<Product>(`/api/products/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ============================================================================
// Product Categories API
// ============================================================================

export const categoriesAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Category>>("/api/product-categories/", { params }),
  
  getById: (id: number) =>
    api.get<Category>(`/api/product-categories/${id}/`),
  
  create: (data: Omit<Category, "id" | "created_at" | "updated_at">) =>
    api.post<Category>("/api/product-categories/", data),
  
  update: (id: number, data: Partial<Category>) =>
    api.put<Category>(`/api/product-categories/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/product-categories/${id}/`),
};

// ============================================================================
// Tax Groups API
// ============================================================================

export const taxGroupsAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<TaxGroup>>("/api/tax-groups/", { params }),
  
  getById: (id: number) =>
    api.get<TaxGroup>(`/api/tax-groups/${id}/`),
  
  create: (data: Omit<TaxGroup, "id" | "created_at" | "updated_at">) =>
    api.post<TaxGroup>("/api/tax-groups/", data),
  
  update: (id: number, data: Partial<TaxGroup>) =>
    api.put<TaxGroup>(`/api/tax-groups/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/tax-groups/${id}/`),
};

// ============================================================================
// Customers API
// ============================================================================

export const customersAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Customer>>("/api/customers/", { params }),
  
  getById: (id: number) =>
    api.get<Customer>(`/api/customers/${id}/`),
  
  create: (data: CustomerFormData) =>
    api.post<Customer>("/api/customers/", data),
  
  update: (id: number, data: Partial<CustomerFormData>) =>
    api.put<Customer>(`/api/customers/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/customers/${id}/`),
  
  uploadPhoto: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("photo", file);
    return api.patch<Customer>(`/api/customers/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ============================================================================
// Suppliers API
// ============================================================================

export const suppliersAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Supplier>>("/api/suppliers/", { params }),
  
  getById: (id: number) =>
    api.get<Supplier>(`/api/suppliers/${id}/`),
  
  create: (data: SupplierFormData) =>
    api.post<Supplier>("/api/suppliers/", data),
  
  update: (id: number, data: Partial<SupplierFormData>) =>
    api.put<Supplier>(`/api/suppliers/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/suppliers/${id}/`),
  
  uploadLogo: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("logo", file);
    return api.patch<Supplier>(`/api/suppliers/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ============================================================================
// Sales API
// ============================================================================

export const salesAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Sale>>("/api/sales/", { params }),
  
  getById: (id: number) =>
    api.get<Sale>(`/api/sales/${id}/`),
  
  create: (data: SaleFormData) =>
    api.post<Sale>("/api/sales/", data),
  
  update: (id: number, data: Partial<SaleFormData>) =>
    api.put<Sale>(`/api/sales/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/sales/${id}/`),
  
  downloadReceipt: (saleId: string) =>
    api.get(`/api/sales/pdf/${saleId}/`, { responseType: "blob" }),
};

// ============================================================================
// Payments API
// ============================================================================

export const paymentsAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Payment>>("/api/payments/", { params }),
  
  getById: (id: number) =>
    api.get<Payment>(`/api/payments/${id}/`),
  
  create: (data: PaymentFormData) =>
    api.post<Payment>("/api/payments/", data),
  
  update: (id: number, data: Partial<PaymentFormData>) =>
    api.put<Payment>(`/api/payments/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/payments/${id}/`),
};

// ============================================================================
// Inventory API
// ============================================================================

export const inventoryAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Inventory>>("/api/inventory/", { params }),
  
  getById: (id: number) =>
    api.get<Inventory>(`/api/inventory/${id}/`),
  
  create: (data: InventoryFormData) =>
    api.post<Inventory>("/api/inventory/", data),
  
  update: (id: number, data: Partial<InventoryFormData>) =>
    api.put<Inventory>(`/api/inventory/${id}/`, data),
  
  patch: (id: number, data: Partial<InventoryFormData>) =>
    api.patch<Inventory>(`/api/inventory/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/inventory/${id}/`),
  
  getLowStock: (params = {}) =>
    api.get<PaginatedResponse<Inventory>>("/api/inventory/", {
      params: { ...params, low_stock: true },
    }),
};

// ============================================================================
// Expenses API
// ============================================================================

export const expensesAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Expense>>("/api/expenses/", { params }),
  
  getById: (id: number) =>
    api.get<Expense>(`/api/expenses/${id}/`),
  
  create: (data: ExpenseFormData) =>
    api.post<Expense>("/api/expenses/", data),
  
  update: (id: number, data: Partial<ExpenseFormData>) =>
    api.put<Expense>(`/api/expenses/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/expenses/${id}/`),
};

// ============================================================================
// Expense Categories API
// ============================================================================

export const expenseCategoriesAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<ExpenseCategory>>("/api/expense-categories/", { params }),
  
  getById: (id: number) =>
    api.get<ExpenseCategory>(`/api/expense-categories/${id}/`),
  
  create: (data: Omit<ExpenseCategory, "id" | "created_at" | "updated_at">) =>
    api.post<ExpenseCategory>("/api/expense-categories/", data),
  
  update: (id: number, data: Partial<ExpenseCategory>) =>
    api.put<ExpenseCategory>(`/api/expense-categories/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/expense-categories/${id}/`),
};

// ============================================================================
// Company API
// ============================================================================

export const companyAPI = {
  get: () =>
    api.get<Company>("/api/company/"),
  
  getById: (id: number) =>
    api.get<Company>(`/api/company/${id}/`),
  
  create: (data: Omit<Company, "id">) =>
    api.post<Company>("/api/company/", data),
  
  update: (id: number, data: Partial<Company>) =>
    api.put<Company>(`/api/company/${id}/`, data),
  
  uploadLogo: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("logo", file);
    return api.patch<Company>(`/api/company/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ============================================================================
// Branch API
// ============================================================================

export const branchAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Branch>>("/api/branch/", { params }),
  
  getById: (id: number) =>
    api.get<Branch>(`/api/branch/${id}/`),
  
  create: (data: Omit<Branch, "id">) =>
    api.post<Branch>("/api/branch/", data),
  
  update: (id: number, data: Partial<Branch>) =>
    api.put<Branch>(`/api/branch/${id}/`, data),
  
  delete: (id: number) =>
    api.delete(`/api/branch/${id}/`),
};

// ============================================================================
// Photos API
// ============================================================================

export const photosAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Photo>>("/api/photos/", { params }),
  
  getById: (id: number) =>
    api.get<Photo>(`/api/photos/${id}/`),
  
  upload: (file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    return api.post<Photo>("/api/photos/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  
  delete: (id: number) =>
    api.delete(`/api/photos/${id}/`),
};

// ============================================================================
// Dashboard API
// ============================================================================

export const dashboardAPI = {
  getStats: (params = {}) =>
    api.get<DashboardStats>("/api/pos/dashboard/", { params }),
};

// ============================================================================
// Notifications API
// ============================================================================

export const notificationsAPI = {
  getAll: (params = {}) =>
    api.get<PaginatedResponse<Notification>>("/api/notifications/", { params }),
  
  getById: (id: number) =>
    api.get<Notification>(`/api/notifications/${id}/`),
  
  markAsRead: (id: number) =>
    api.patch<Notification>(`/api/notifications/${id}/`, { is_read: true }),
  
  markAllAsRead: () =>
    api.post("/api/notifications/mark-all-read/"),
  
  delete: (id: number) =>
    api.delete(`/api/notifications/${id}/`),
};

// ============================================================================
// User/Profile API
// ============================================================================

export const profileAPI = {
  get: () =>
    api.get<User>("/api/auth/profile/"),
  
  update: (data: Partial<User>) =>
    api.put<User>("/api/auth/profile/", data),
  
  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append("profile_pic", file);
    return api.patch<User>("/api/auth/profile/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// ============================================================================
// Reports API
// ============================================================================

export const reportsAPI = {
  sales: (params = {}) =>
    api.get<SalesReport>("/api/reports/sales/", { params }),
  
  inventory: (params = {}) =>
    api.get<InventoryReport>("/api/reports/inventory/", { params }),
  
  customers: (params = {}) =>
    api.get("/api/reports/customers/", { params }),
  
  financial: (params = {}) =>
    api.get("/api/reports/financial/", { params }),
};

// ============================================================================
// Export all APIs
// ============================================================================

export const apiService = {
  products: productsAPI,
  categories: categoriesAPI,
  taxGroups: taxGroupsAPI,
  customers: customersAPI,
  suppliers: suppliersAPI,
  sales: salesAPI,
  payments: paymentsAPI,
  inventory: inventoryAPI,
  expenses: expensesAPI,
  expenseCategories: expenseCategoriesAPI,
  company: companyAPI,
  branch: branchAPI,
  photos: photosAPI,
  dashboard: dashboardAPI,
  notifications: notificationsAPI,
  profile: profileAPI,
  reports: reportsAPI,
};

export default apiService;
