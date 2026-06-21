"use client";

import React, { useState } from "react";
import { ShoppingCart, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BarcodeScanner } from "@/components/barcode-scanner";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { toast } from "sonner";

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
  barcode?: string;
}

/**
 * POS Example Page
 * Demonstrates integration of:
 * - Barcode Scanner
 * - Quick Add Product Modal
 * - Shopping Cart
 * - Complete checkout flow
 */
export default function POSExample() {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddBarcode, setQuickAddBarcode] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [scannedBarcode, setScannedBarcode] = useState("");

  // Handle product scanned
  const handleProductScanned = (product: any) => {
    // Check if product already in cart
    const existingItem = cartItems.find((item) => item.id === product.id);

    if (existingItem) {
      // Increase quantity
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                lineTotal: (item.quantity + 1) * item.price,
              }
            : item
        )
      );
      toast.success(
        `Added another ${product.name}. Quantity: ${existingItem.quantity + 1}`
      );
    } else {
      // Add new item to cart
      setCartItems((prev) => [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          lineTotal: product.price,
          barcode: product.barcode,
        },
      ]);
      toast.success(`Added ${product.name} to cart`);
    }

    // Keep scanner open for continuous scanning
    setScannerOpen(true);
  };

  // Handle product not found
  const handleProductNotFound = (barcode: string) => {
    setScannedBarcode(barcode);
    setQuickAddBarcode(barcode);
    setScannerOpen(false);
    setQuickAddOpen(true);
  };

  // Handle product added via quick add
  const handleQuickProductAdded = (product: any) => {
    handleProductScanned(product);
    setScannerOpen(true); // Re-open scanner
  };

  // Remove item from cart
  const removeFromCart = (productId: number) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
    toast.info("Item removed from cart");
  };

  // Update item quantity
  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...item,
              quantity,
              lineTotal: quantity * item.price,
            }
          : item
      )
    );
  };

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const tax = subtotal * 0.075; // 7.5% VAT
  const total = subtotal + tax;

  // Handle checkout
  const handleCheckout = () => {
    if (cartItems.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    toast.success(`Checkout: ₦${total.toFixed(2)}`, {
      duration: 3000,
    });

    // Here you would typically:
    // 1. Create order
    // 2. Process payment
    // 3. Print receipt
    // 4. Clear cart

    setCartItems([]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="grid grid-cols-12 gap-4 p-4 max-w-7xl mx-auto">
        {/* Left Section: Scanner */}
        <div className="col-span-12 lg:col-span-8 space-y-4">
          {/* Scanner Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span className="text-2xl">📱</span>
              Barcode Scanner
            </h2>

            <div className="space-y-4">
              {/* Scanner Button */}
              <Button
                onClick={() => setScannerOpen(true)}
                className="w-full"
                size="lg"
              >
                <span className="text-xl mr-2">📷</span>
                Open Barcode Scanner
              </Button>

              {/* Last Scanned */}
              {scannedBarcode && (
                <div className="p-3 bg-blue-50 rounded border border-blue-200">
                  <p className="text-sm text-gray-600">Last scanned:</p>
                  <p className="font-mono text-lg">{scannedBarcode}</p>
                </div>
              )}
            </div>
          </div>

          {/* Manual Entry Alternative */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-bold mb-3">Or Use Quick Add</h3>
            <Button
              onClick={() => setQuickAddOpen(true)}
              variant="outline"
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Quick Add Product
            </Button>
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-bold text-blue-900 mb-2">How to use:</h3>
            <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
              <li>Click "Open Barcode Scanner"</li>
              <li>Scan product barcode with scanner device</li>
              <li>Product will be added to cart automatically</li>
              <li>If product not found, it will offer quick add</li>
              <li>Continue scanning for more items</li>
              <li>Proceed to checkout when done</li>
            </ol>
          </div>
        </div>

        {/* Right Section: Cart */}
        <div className="col-span-12 lg:col-span-4">
          <div className="bg-white rounded-lg shadow p-6 sticky top-4">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Shopping Cart
            </h2>

            {cartItems.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">Cart is empty</p>
              </div>
            ) : (
              <>
                {/* Cart Items */}
                <div className="space-y-3 mb-6 max-h-96 overflow-y-auto">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded border"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{item.name}</h4>
                        <p className="text-xs text-gray-500">
                          ₦{item.price.toFixed(2)} × {item.quantity}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center border rounded">
                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            className="px-2 py-1 text-xs hover:bg-gray-200"
                          >
                            −
                          </button>
                          <span className="px-2 py-1 text-xs min-w-8 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="px-2 py-1 text-xs hover:bg-gray-200"
                          >
                            +
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="text-right ml-2 min-w-20">
                        <p className="font-bold text-sm">
                          ₦{item.lineTotal.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary */}
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span>₦{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax (7.5%):</span>
                    <span>₦{tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg bg-blue-50 p-3 rounded">
                    <span>Total:</span>
                    <span>₦{total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-6">
                  <Button
                    onClick={() => setCartItems([])}
                    variant="outline"
                    className="flex-1"
                  >
                    Clear
                  </Button>
                  <Button
                    onClick={handleCheckout}
                    className="flex-1"
                  >
                    Checkout
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Barcode Scanner Modal */}
      <BarcodeScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onProductScanned={handleProductScanned}
        onProductNotFound={handleProductNotFound}
        soundEnabled={true}
      />

      {/* Quick Add Modal */}
      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={handleQuickProductAdded}
        defaultBarcode={quickAddBarcode}
      />
    </div>
  );
}
