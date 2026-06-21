// Sales type definition based on API structure
export interface Sale {
  id: number;
  created_at: string;
  updated_at?: string;
  customer: number;
  customer_details?: {
    id: number;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  sub_total: number;
  grand_total: number;
  tax_amount: number;
  total_tax: number;
  receipt_is_printed: boolean;
  discount: number;
  items?: Array<{
    id: number;
    product: number;
    product_name?: string;
    quantity: number;
    price: number;
    unit_price?: number;
    total_price: number;
  }>;
  payment_status?: "paid" | "unpaid" | "partial";
  balance?: number;
}
