// ============================================================================
// Type Definitions for Ultimate POS - Synced with Django Backend Models
// ============================================================================

// Common Types
export type Status = "ACTIVE" | "INACTIVE";

export interface TimestampedModel {
  created_at: string;
  updated_at: string;
}

// ============================================================================
// Company & Branch Models
// ============================================================================

export interface Company {
  id: number;
  phone_number?: string;
  email?: string;
  city?: string;
  address?: string;
  logo?: string;
  company_name: string;
  currency_symbol: string; // Default: "₦" for Nigeria
  tax_registration_number?: string;
}

export interface Branch {
  id: number;
  company: Company;
  branch_name: string;
  phone_number?: string;
  email?: string;
  address?: string;
  is_headquarter: boolean;
  logo?: string;
}

// ============================================================================
// Product Models
// ============================================================================

export interface Category extends TimestampedModel {
  id: number;
  name: string;
  description: string;
  status: Status;
}

export interface TaxGroup extends TimestampedModel {
  id: number;
  name: string;
  description?: string;
  tax_rate: number; // e.g., 7.5 for Nigeria VAT
  status: Status;
}

export interface Photo {
  id: number;
  image: string;
  uploaded_at?: string;
}

export type ProductType = "1" | "2" | "3"; // Raw Material, Finished Product, Service

export interface Product extends TimestampedModel {
  id: number;
  supplier?: number;
  supplier_details?: Supplier;
  name: string;
  description: string;
  track_inventory: boolean;
  photos: Photo[];
  display_image?: string;
  status?: Status;
  category: number;
  category_details?: Category;
  price: number;
  tax_group?: number;
  tax_group_details?: TaxGroup;
  product_type?: ProductType;
}

// ============================================================================
// Customer Model
// ============================================================================

export interface Customer extends TimestampedModel {
  id: number;
  first_name: string;
  last_name?: string;
  address?: string;
  email?: string;
  phone?: string; // Nigerian format: +234XXXXXXXXXX
  tax_number?: string;
  is_active: boolean;
  photo?: string;
}

// ============================================================================
// Supplier Model
// ============================================================================

export interface Supplier extends TimestampedModel {
  id: number;
  name: string;
  address?: string;
  phone?: string; // Nigerian format: +234XXXXXXXXXX
  email?: string;
  tax_id?: string;
  website?: string;
  logo?: string;
  additional_notes?: string;
}

// ============================================================================
// Inventory Model
// ============================================================================

export interface Inventory extends TimestampedModel {
  id: number;
  product: number;
  product_details?: Product;
  quantity: number;
  alert_quantity: number;
  branch?: number;
  branch_details?: Branch;
  
  // Cost tracking
  cost_price: string; // Decimal field
  selling_price: string; // Decimal field
  
  // Stock management
  reserved_quantity: number;
  available_quantity: number;
  minimum_stock_level: number;
  maximum_stock_level?: number;
  
  // Location tracking
  location?: string;
  warehouse?: string;
  
  // Batch/Serial tracking
  batch_number?: string;
  serial_number?: string;
  expiry_date?: string;
  manufacturing_date?: string;
  
  // Status
  is_active: boolean;
  is_damaged: boolean;
  is_expired: boolean;
  
  // Supplier info
  supplier_sku?: string;
  
  // Notes
  notes?: string;
  
  // Movement tracking
  last_restocked_date?: string;
  last_sold_date?: string;
  
  // Computed properties
  is_low_stock?: boolean;
  stock_value?: number;
}

// ============================================================================
// Sales Models
// ============================================================================

export interface SaleItem {
  id: number;
  product: number;
  product_details?: Product;
  quantity: number;
  
  // Computed properties
  tax_percentage?: number;
  tax_amount?: number;
  total?: number;
}

export interface Sale extends TimestampedModel {
  id: number;
  customer?: number;
  customer_details?: Customer;
  items: SaleItem[];
  discount: number;
  
  // Computed properties
  sub_total?: number;
  grand_total?: number;
  total_tax?: number;
  receipt_is_printed: boolean;
}

// ============================================================================
// Payment Models
// ============================================================================

export type PaymentMethod = "cash" | "bank_transfer" | "pos" | "ussd" | "online";
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";

export interface Payment extends TimestampedModel {
  id: number;
  sale?: number;
  sale_details?: Sale;
  amount: string; // Decimal field
  currency: string; // "NGN" for Nigeria
  payment_method: PaymentMethod;
  reference: string;
  status: PaymentStatus;
}

// ============================================================================
// Expense Models
// ============================================================================

export interface ExpenseCategory extends TimestampedModel {
  id: number;
  category_name: string;
  category_description?: string;
  is_recurring: boolean;
}

export interface Expense extends TimestampedModel {
  id: number;
  expense_name: string;
  expense_description?: string;
  category: number;
  category_details?: ExpenseCategory;
  amount: number;
}

// ============================================================================
// Authentication & User Models
// ============================================================================

export interface User {
  id: string;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  branch?: number;
  branch_details?: Branch;
  profile_pic?: string;
  is_active: boolean;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

// ============================================================================
// Notification Model
// ============================================================================

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: "info" | "warning" | "error" | "success";
  is_read: boolean;
  created_at: string;
}

// ============================================================================
// Dashboard & Reports Types
// ============================================================================

export interface DashboardStats {
  total_sales: number;
  total_revenue: string;
  total_customers: number;
  total_products: number;
  low_stock_items: number;
  pending_orders: number;
  recent_sales: Sale[];
  top_products: Product[];
}

export interface SalesReport {
  period: string;
  total_sales: number;
  total_revenue: string;
  total_tax: string;
  total_discount: string;
  sales_by_payment_method: Record<PaymentMethod, number>;
  sales_by_day: Array<{ date: string; count: number; revenue: string }>;
}

export interface InventoryReport {
  total_products: number;
  total_stock_value: string;
  low_stock_items: Inventory[];
  out_of_stock_items: Inventory[];
  expired_items: Inventory[];
  damaged_items: Inventory[];
}

// ============================================================================
// API Response Types
// ============================================================================

export interface PaginatedResponse<T> {
  count: number;
  next?: string;
  previous?: string;
  results: T[];
}

export interface ApiError {
  detail?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

// ============================================================================
// Form Types (for create/update operations)
// ============================================================================

export type ProductFormData = Omit<Product, "id" | "created_at" | "updated_at" | "category_details" | "tax_group_details" | "supplier_details">;
export type CustomerFormData = Omit<Customer, "id" | "created_at" | "updated_at">;
export type SupplierFormData = Omit<Supplier, "id" | "created_at" | "updated_at">;
export type SaleFormData = Omit<Sale, "id" | "created_at" | "updated_at" | "customer_details" | "sub_total" | "grand_total" | "total_tax">;
export type PaymentFormData = Omit<Payment, "id" | "created_at" | "updated_at" | "sale_details">;
export type ExpenseFormData = Omit<Expense, "id" | "created_at" | "updated_at" | "category_details">;
export type InventoryFormData = Omit<Inventory, "id" | "created_at" | "updated_at" | "product_details" | "branch_details" | "is_low_stock" | "stock_value">;

// ============================================================================
// Nigeria-Specific Types
// ============================================================================

export interface NigerianPhoneFormat {
  countryCode: "+234";
  number: string; // 10 digits
}

export interface NigerianBankAccount {
  bank_name: string;
  account_number: string; // 10 digits (NUBAN)
  account_name: string;
}

export interface NigerianTaxInfo {
  vat_rate: 7.5; // Current Nigeria VAT rate
  tax_identification_number?: string; // TIN
}

// Currency formatting for Nigeria
export const NIGERIAN_CURRENCY = {
  symbol: "₦",
  code: "NGN",
  name: "Nigerian Naira",
  decimal_places: 2,
} as const;

// Common Nigeria payment methods
export const NIGERIAN_PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "pos", label: "POS (Card)" },
  { value: "ussd", label: "USSD" },
  { value: "online", label: "Online Payment" },
] as const;
