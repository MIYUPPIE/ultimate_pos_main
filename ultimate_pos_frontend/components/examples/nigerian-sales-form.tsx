// ============================================================================
// Example: Sales Form Component with Nigerian Localization
// This demonstrates how to use the Nigerian utilities in a real component
// ============================================================================

'use client';

import { useState, useEffect } from 'react';
import { salesAPI, paymentsAPI, customersAPI, productsAPI } from '@/lib/api-service';
import { 
  formatNaira, 
  parseNaira,
  formatNigerianPhone,
  validateNigerianPhone,
  calculateVAT,
  calculateTotalWithVAT,
  NIGERIAN_PAYMENT_METHODS 
} from '@/lib/nigerian-utils';
import type { 
  Customer, 
  Product, 
  SaleFormData, 
  PaymentFormData,
  PaymentMethod 
} from '@/lib/types';

export default function NigerianSalesForm() {
  // State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [saleItems, setSaleItems] = useState<Array<{ product: number; quantity: number }>>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [loading, setLoading] = useState(false);

  // Load data
  useEffect(() => {
    loadCustomers();
    loadProducts();
  }, []);

  const loadCustomers = async () => {
    try {
      const response = await customersAPI.getAll();
      setCustomers(response.data.results);
    } catch (error) {
      console.error('Failed to load customers:', error);
    }
  };

  const loadProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      setProducts(response.data.results);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  // Calculate totals with VAT
  const calculateTotals = () => {
    const subtotal = saleItems.reduce((sum, item) => {
      const product = products.find(p => p.id === item.product);
      if (!product) return sum;
      return sum + (product.price * item.quantity);
    }, 0);

    const vat = calculateVAT(subtotal);
    const total = subtotal + vat - discount;

    return {
      subtotal,
      vat,
      discount,
      total: Math.max(0, total)
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create sale
      const saleData: SaleFormData = {
        customer: selectedCustomer,
        items: saleItems,
        discount,
        receipt_is_printed: false
      };

      const sale = await salesAPI.create(saleData);

      // Create payment
      const { total } = calculateTotals();
      const paymentData: PaymentFormData = {
        sale: sale.data.id,
        amount: total.toFixed(2),
        currency: 'NGN',
        payment_method: paymentMethod,
        reference: `TXN-${Date.now()}`,
        status: 'completed'
      };

      await paymentsAPI.create(paymentData);

      alert('Sale completed successfully!');
      
      // Reset form
      setSaleItems([]);
      setDiscount(0);
      setSelectedCustomer(null);
      
    } catch (error) {
      console.error('Failed to create sale:', error);
      alert('Failed to create sale. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const { subtotal, vat, total } = calculateTotals();

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6">New Sale 🇳🇬</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Customer (Optional)
          </label>
          <select
            value={selectedCustomer || ''}
            onChange={(e) => setSelectedCustomer(Number(e.target.value) || null)}
            className="w-full px-3 py-2 border rounded-md"
          >
            <option value="">Walk-in Customer</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.first_name} {customer.last_name}
                {customer.phone && ` - ${formatNigerianPhone(customer.phone)}`}
              </option>
            ))}
          </select>
        </div>

        {/* Product Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Products
          </label>
          <div className="space-y-2">
            {products.map(product => (
              <div key={product.id} className="flex items-center gap-4 p-3 border rounded">
                <div className="flex-1">
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-gray-500">{formatNaira(product.price)}</p>
                  {product.tax_group_details && (
                    <p className="text-xs text-green-600">
                      + {product.tax_group_details.tax_rate}% VAT
                    </p>
                  )}
                </div>
                <input
                  type="number"
                  min="0"
                  placeholder="Qty"
                  className="w-20 px-2 py-1 border rounded"
                  onChange={(e) => {
                    const quantity = parseInt(e.target.value) || 0;
                    if (quantity > 0) {
                      setSaleItems(prev => {
                        const existing = prev.find(item => item.product === product.id);
                        if (existing) {
                          return prev.map(item =>
                            item.product === product.id
                              ? { ...item, quantity }
                              : item
                          );
                        }
                        return [...prev, { product: product.id, quantity }];
                      });
                    } else {
                      setSaleItems(prev =>
                        prev.filter(item => item.product !== product.id)
                      );
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Discount */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Discount (₦)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={discount}
            onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-2 border rounded-md"
            placeholder="0.00"
          />
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Payment Method 🇳🇬
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            className="w-full px-3 py-2 border rounded-md"
            required
          >
            {NIGERIAN_PAYMENT_METHODS.map(method => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
        </div>

        {/* Summary */}
        {saleItems.length > 0 && (
          <div className="bg-gray-50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-medium">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between text-green-600">
              <span>VAT (7.5%):</span>
              <span className="font-medium">{formatNaira(vat)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-red-600">
                <span>Discount:</span>
                <span className="font-medium">-{formatNaira(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total:</span>
              <span className="text-green-600">{formatNaira(total)}</span>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || saleItems.length === 0}
          className="w-full bg-green-600 text-white py-3 rounded-md font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Processing...' : `Complete Sale - ${formatNaira(total)}`}
        </button>
      </form>

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>🇳🇬 Nigerian Localization Active</strong>
        </p>
        <ul className="text-xs text-blue-700 mt-2 space-y-1">
          <li>✓ Currency in Nigerian Naira (₦)</li>
          <li>✓ 7.5% VAT automatically applied</li>
          <li>✓ Nigerian payment methods available</li>
          <li>✓ Phone numbers in Nigerian format</li>
        </ul>
      </div>
    </div>
  );
}
