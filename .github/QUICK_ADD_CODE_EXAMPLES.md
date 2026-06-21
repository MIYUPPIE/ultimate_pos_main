# Quick Add Product - Code Examples & Recipes

## Table of Contents
1. [Basic Examples](#basic-examples)
2. [Advanced Patterns](#advanced-patterns)
3. [Integration Recipes](#integration-recipes)
4. [Hook Patterns](#hook-patterns)
5. [Error Handling](#error-handling)
6. [State Management](#state-management)

---

## Basic Examples

### Example 1: Minimal Implementation

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function SimpleExample() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)}>Add Product</button>
      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
```

### Example 2: With Product Handling

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { toast } from "sonner";

export function ProductAdderExample() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);

  const handleProductAdded = (product: any) => {
    setProducts(prev => [...prev, product]);
    toast.success(`${product.name} added successfully!`);
  };

  return (
    <>
      <button onClick={() => setOpen(true)}>Quick Add Product</button>
      
      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onProductAdded={handleProductAdded}
      />

      <div>
        <h3>Recently Added:</h3>
        {products.map(p => (
          <div key={p.id}>{p.name} - ₦{p.price}</div>
        ))}
      </div>
    </>
  );
}
```

### Example 3: With Barcode Integration

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function BarcodeIntegrationExample() {
  const [open, setOpen] = useState(false);
  const [barcode, setBarcode] = useState("");

  const handleBarcodeScanned = (scannedBarcode: string) => {
    // Don't find product, offer quick add
    setBarcode(scannedBarcode);
    setOpen(true);
  };

  return (
    <>
      <input
        type="text"
        placeholder="Scan barcode..."
        onKeyPress={(e) => {
          if (e.key === "Enter") {
            const value = e.currentTarget.value;
            handleBarcodeScanned(value);
            e.currentTarget.value = "";
          }
        }}
      />

      <QuickAddProductModal
        isOpen={open}
        onClose={() => {
          setOpen(false);
          setBarcode("");
        }}
        defaultBarcode={barcode}
      />
    </>
  );
}
```

---

## Advanced Patterns

### Pattern 1: Context-Based State

```tsx
import { createContext, useContext, useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

// Create context
const QuickAddContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
  barcode?: string;
  setBarcode: (barcode: string) => void;
}>({
  open: false,
  setOpen: () => {},
  setBarcode: () => {},
});

// Provider
export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [barcode, setBarcode] = useState("");

  const handleProductAdded = (product: any) => {
    // Notify entire app
    window.dispatchEvent(
      new CustomEvent("productAdded", { detail: product })
    );
  };

  return (
    <QuickAddContext.Provider value={{ open, setOpen, barcode, setBarcode }}>
      {children}
      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
        defaultBarcode={barcode}
        onProductAdded={handleProductAdded}
      />
    </QuickAddContext.Provider>
  );
}

// Hook
export function useQuickAdd() {
  return useContext(QuickAddContext);
}

// Usage
export function MyComponent() {
  const { open, setOpen } = useQuickAdd();
  
  return (
    <button onClick={() => setOpen(true)}>Quick Add</button>
  );
}
```

### Pattern 2: Redux Integration

```tsx
import { useDispatch } from "react-redux";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function ReduxExample() {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);

  const handleProductAdded = (product: any) => {
    // Add to cart in Redux
    dispatch({
      type: "CART_ADD_ITEM",
      payload: product,
    });
    
    // Could also update inventory
    dispatch({
      type: "INVENTORY_UPDATE",
      payload: { productId: product.id, quantity: 0 },
    });
  };

  return (
    <>
      <button onClick={() => setOpen(true)}>Add to Cart Quick</button>
      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onProductAdded={handleProductAdded}
      />
    </>
  );
}
```

### Pattern 3: Query-Based State (React Query)

```tsx
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function ReactQueryExample() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: () => apiService.products.getAll(),
  });

  const handleProductAdded = (newProduct: any) => {
    // Update cache
    queryClient.setQueryData(
      ["products"],
      (old: any) => ({
        ...old,
        results: [newProduct, ...old.results],
      })
    );
  };

  return (
    <>
      <button onClick={() => setOpen(true)}>Quick Add Product</button>
      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onProductAdded={handleProductAdded}
      />
    </>
  );
}
```

---

## Integration Recipes

### Recipe 1: POS Cart Integration

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { useCart } from "@/context/cart-context";

export function POSCart() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const { items, addItem, removeItem } = useCart();

  const handleProductAdded = (product: any) => {
    // Add to cart with default quantity
    addItem({
      ...product,
      quantity: 1,
      lineTotal: product.price,
    });
    
    setQuickAddOpen(false);
  };

  return (
    <div className="cart">
      <div className="cart-header">
        <h2>Cart</h2>
        <button 
          onClick={() => setQuickAddOpen(true)}
          className="btn btn-primary"
        >
          + Quick Add Item
        </button>
      </div>

      <div className="cart-items">
        {items.map(item => (
          <div key={item.id} className="cart-item">
            <span>{item.name}</span>
            <span>₦{item.price}</span>
            <button 
              onClick={() => removeItem(item.id)}
              className="btn-remove"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={handleProductAdded}
      />
    </div>
  );
}
```

### Recipe 2: Barcode Scanner with Fallback

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { apiService } from "@/lib/api";
import { toast } from "sonner";

export function SmartBarcodeScanner() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [currentBarcode, setCurrentBarcode] = useState("");
  const [scanning, setScanning] = useState(false);

  const handleBarcodeScan = async (barcode: string) => {
    setScanning(true);
    try {
      // Try to find product
      const response = await apiService.post("/pos/scan-barcode/", {
        barcode,
      });

      if (response.data.success) {
        // Product found
        toast.success("Product found!");
        // Add to cart
        window.dispatchEvent(
          new CustomEvent("addToCart", { detail: response.data.product })
        );
      }
    } catch (error) {
      // Product not found - offer quick add
      toast.info("Product not found. Quick add it?");
      setCurrentBarcode(barcode);
      setQuickAddOpen(true);
    } finally {
      setScanning(false);
    }
  };

  return (
    <>
      <div className="scanner-input">
        <input
          type="text"
          placeholder="Scan barcode..."
          disabled={scanning}
          onKeyPress={(e) => {
            if (e.key === "Enter" && e.currentTarget.value) {
              handleBarcodeScan(e.currentTarget.value);
              e.currentTarget.value = "";
            }
          }}
        />
      </div>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        defaultBarcode={currentBarcode}
        onProductAdded={() => {
          // Product created and ready to add to cart
          handleBarcodeScan(currentBarcode);
        }}
      />
    </>
  );
}
```

### Recipe 3: Search with Quick Add Fallback

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { useApi } from "@/lib/hooks";
import { apiService } from "@/lib/api";

export function ProductSearch() {
  const [query, setQuery] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const { data: results, loading } = useApi(
    () => apiService.get("/pos/search-products/", { q: query }),
    [query],
    query ? `search_${query}` : undefined
  );

  const hasNoResults = !loading && results?.results?.length === 0 && query;

  return (
    <>
      <div className="search-container">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products..."
          className="search-input"
        />

        {loading && <div className="loader">Searching...</div>}

        {hasNoResults && (
          <div className="no-results">
            <p>No products found for "{query}"</p>
            <button 
              onClick={() => setQuickAddOpen(true)}
              className="btn btn-primary"
            >
              Quick Add "{query}" as Product
            </button>
          </div>
        )}

        {results?.results?.map(product => (
          <div key={product.id} className="product-result">
            {product.name} - ₦{product.price}
          </div>
        ))}
      </div>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </>
  );
}
```

---

## Hook Patterns

### Custom Hook: useQuickAddModal

```typescript
import { useState } from "react";

export function useQuickAddModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [defaultBarcode, setDefaultBarcode] = useState("");

  const open = (barcode?: string) => {
    if (barcode) setDefaultBarcode(barcode);
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    setDefaultBarcode("");
  };

  return {
    isOpen,
    open,
    close,
    defaultBarcode,
  };
}

// Usage
export function MyComponent() {
  const { isOpen, open, close, defaultBarcode } = useQuickAddModal();

  return (
    <>
      <button onClick={() => open()}>Quick Add</button>
      <QuickAddProductModal
        isOpen={isOpen}
        onClose={close}
        defaultBarcode={defaultBarcode}
      />
    </>
  );
}
```

### Custom Hook: useQuickAddWithCallback

```typescript
import { useState, useCallback } from "react";
import { toast } from "sonner";

export function useQuickAddWithCallback(onSuccess?: (product: any) => void) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleProductAdded = useCallback(
    async (product: any) => {
      try {
        setIsLoading(true);
        
        // Execute callback
        if (onSuccess) {
          await onSuccess(product);
        }
        
        toast.success("Product added successfully!");
        setIsOpen(false);
      } catch (error) {
        toast.error("Error processing product");
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    },
    [onSuccess]
  );

  return {
    isOpen,
    setIsOpen,
    handleProductAdded,
    isLoading,
  };
}
```

---

## Error Handling

### Comprehensive Error Handler

```tsx
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { toast } from "sonner";

export function SafeQuickAdd() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleProductAdded = (product: any) => {
    try {
      // Validate product
      if (!product.id || !product.name || product.price === undefined) {
        throw new Error("Invalid product data received");
      }

      // Validate price
      if (typeof product.price !== "number" || product.price < 0) {
        throw new Error("Invalid price");
      }

      // Process product
      console.log("Processing valid product:", product);
      
      // Clear error
      setError(null);
      
      // Emit event for other parts of app
      window.dispatchEvent(
        new CustomEvent("productCreated", { detail: product })
      );

      setOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      toast.error(`Error: ${message}`);
      console.error("Product handler error:", err);
    }
  };

  return (
    <>
      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      <button onClick={() => setOpen(true)}>Add Product</button>

      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onProductAdded={handleProductAdded}
      />
    </>
  );
}
```

---

## State Management

### Local Storage Persistence

```tsx
import { useEffect, useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function PersistentQuickAdd() {
  const [open, setOpen] = useState(false);
  const [recentProducts, setRecentProducts] = useState<any[]>([]);

  // Load recent products
  useEffect(() => {
    const saved = localStorage.getItem("recentQuickAddedProducts");
    if (saved) {
      setRecentProducts(JSON.parse(saved));
    }
  }, []);

  const handleProductAdded = (product: any) => {
    const updated = [product, ...recentProducts].slice(0, 10);
    setRecentProducts(updated);
    localStorage.setItem("recentQuickAddedProducts", JSON.stringify(updated));
  };

  return (
    <>
      <button onClick={() => setOpen(true)}>Add Product</button>

      {recentProducts.length > 0 && (
        <div className="recent">
          <h4>Recently Added:</h4>
          {recentProducts.map(p => (
            <div key={p.id}>{p.name}</div>
          ))}
        </div>
      )}

      <QuickAddProductModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onProductAdded={handleProductAdded}
      />
    </>
  );
}
```

### Global Event Broadcasting

```tsx
import { useEffect, useState } from "react";

// Broadcast product creation to entire app
export function useProductCreated(callback: (product: any) => void) {
  useEffect(() => {
    const handleProductCreated = (event: Event) => {
      const customEvent = event as CustomEvent;
      callback(customEvent.detail);
    };

    window.addEventListener("productCreated", handleProductCreated);
    return () => {
      window.removeEventListener("productCreated", handleProductCreated);
    };
  }, [callback]);
}

// Usage
export function InventoryListener() {
  useProductCreated((product) => {
    console.log("New product created:", product);
    // Update inventory, refresh list, etc.
  });

  return null;
}
```

---

## Complete Real-World Example

```tsx
import { useState, useCallback } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { useCart } from "@/context/cart-context";
import { useProducts } from "@/lib/hooks";
import { toast } from "sonner";

/**
 * Real-world example: Complete POS checkout flow
 * with smart barcode scanning and quick product add
 */
export function CheckoutWithQuickAdd() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState(true);
  const [currentBarcode, setCurrentBarcode] = useState("");
  const { addItem } = useCart();
  const { refetch: refreshProducts } = useProducts();

  const handleBarcodeInput = useCallback(async (barcode: string) => {
    try {
      // Simulate barcode lookup (in real app, call API)
      // If not found, offer quick add
      setCurrentBarcode(barcode);
      setQuickAddOpen(true);
    } catch (error) {
      toast.error("Error processing barcode");
    }
  }, []);

  const handleProductAdded = useCallback(
    (product: any) => {
      try {
        // Add to cart
        addItem({
          ...product,
          quantity: 1,
          lineTotal: product.price,
        });

        // Refresh product list in background
        refreshProducts();

        // Show success
        toast.success(`${product.name} added to cart!`);

        // Reset scanner
        setCurrentBarcode("");
        setQuickAddOpen(false);
      } catch (error) {
        toast.error("Failed to add product to cart");
        console.error(error);
      }
    },
    [addItem, refreshProducts]
  );

  return (
    <div className="checkout">
      <div className="scanner-section">
        {scannerMode && (
          <input
            type="text"
            autoFocus
            placeholder="Scan item barcode..."
            onKeyPress={(e) => {
              if (e.key === "Enter" && e.currentTarget.value) {
                handleBarcodeInput(e.currentTarget.value);
                e.currentTarget.value = "";
              }
            }}
            className="barcode-input"
          />
        )}

        <button 
          onClick={() => setScannerMode(!scannerMode)}
          className="toggle-btn"
        >
          {scannerMode ? "Manual Entry" : "Scan Mode"}
        </button>
      </div>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setCurrentBarcode("");
        }}
        defaultBarcode={currentBarcode}
        onProductAdded={handleProductAdded}
      />
    </div>
  );
}
```

---

## Testing Examples

```typescript
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

describe("Quick Add Product Modal", () => {
  test("should create product with valid form data", async () => {
    const user = userEvent.setup();
    const mockOnAdded = jest.fn();

    render(
      <QuickAddProductModal
        isOpen={true}
        onClose={jest.fn()}
        onProductAdded={mockOnAdded}
      />
    );

    // Fill form
    await user.type(
      screen.getByLabelText(/product name/i),
      "Test Product"
    );
    await user.type(
      screen.getByLabelText(/price/i),
      "100"
    );

    // Select category
    const categorySelect = screen.getByRole("combobox", { name: /category/i });
    await user.click(categorySelect);
    await user.click(screen.getByText(/beverages/i));

    // Submit
    await user.click(screen.getByRole("button", { name: /create/i }));

    // Assert
    await waitFor(() => {
      expect(mockOnAdded).toHaveBeenCalled();
    });
  });

  test("should show error for invalid price", async () => {
    const user = userEvent.setup();

    render(
      <QuickAddProductModal
        isOpen={true}
        onClose={jest.fn()}
      />
    );

    await user.type(
      screen.getByLabelText(/product name/i),
      "Test"
    );
    await user.type(
      screen.getByLabelText(/price/i),
      "-100"
    );

    await user.click(screen.getByRole("button", { name: /create/i }));

    expect(screen.getByText(/valid price required/i)).toBeInTheDocument();
  });
});
```

---

**Ready to use!** Choose the pattern that best fits your needs.
