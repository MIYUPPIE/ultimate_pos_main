# Quick Add Product Modal - Integration Guide

## Quick Start

### 1. Basic Integration in POS Page

```tsx
"use client";

import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export default function POSPage() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [defaultBarcode, setDefaultBarcode] = useState("");

  const handleProductAdded = (product: any) => {
    // Handle the newly created product
    console.log("Product added:", product);
    
    // Example: Add to cart
    // addToCart(product);
  };

  const handleQuickAdd = (barcode?: string) => {
    if (barcode) {
      setDefaultBarcode(barcode);
    }
    setQuickAddOpen(true);
  };

  return (
    <div>
      {/* Your POS interface */}
      <button onClick={() => handleQuickAdd()}>
        Quick Add Product
      </button>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={handleProductAdded}
        defaultBarcode={defaultBarcode}
      />
    </div>
  );
}
```

### 2. Integration with Barcode Scanner

```tsx
import { useEffect, useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { apiService } from "@/lib/api";

export function BarcodeScanner() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [currentBarcode, setCurrentBarcode] = useState("");

  const handleBarcodeScan = async (barcode: string) => {
    try {
      // Try to find existing product
      const response = await apiService.post("/pos/scan-barcode/", {
        barcode,
      });

      if (response.data.success) {
        // Product found - add to cart
        console.log("Product found:", response.data.product);
        // addToCart(response.data.product);
      }
    } catch (error) {
      // Product not found - offer quick add
      setCurrentBarcode(barcode);
      setQuickAddOpen(true);
    }
  };

  const handleProductAdded = (product: any) => {
    // Auto-add newly created product to cart
    console.log("Product created and ready to use:", product);
    setCurrentBarcode("");
    // addToCart(product);
  };

  return (
    <>
      <input
        type="text"
        placeholder="Scan barcode..."
        onBlur={(e) => {
          if (e.currentTarget.value) {
            handleBarcodeScan(e.currentTarget.value);
            e.currentTarget.value = "";
          }
        }}
      />

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={handleProductAdded}
        defaultBarcode={currentBarcode}
      />
    </>
  );
}
```

### 3. Integration in Product Search Component

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { useApi } from "@/lib/hooks";
import { apiService } from "@/lib/api";

export function ProductSearch() {
  const [searchQuery, setSearchQuery] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const { data: searchResults, loading } = useApi(
    () => apiService.get("/pos/search-products/", { q: searchQuery }),
    [searchQuery]
  );

  const handleNoResults = () => {
    // If no results found, offer quick add
    if (searchResults?.results?.length === 0) {
      setQuickAddOpen(true);
    }
  };

  return (
    <>
      <div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search products..."
        />

        {searchResults?.results?.length === 0 && !loading && (
          <button onClick={() => setQuickAddOpen(true)}>
            Quick Add New Product
          </button>
        )}

        {/* Display search results */}
      </div>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </>
  );
}
```

## Integration Scenarios

### Scenario 1: POS Cart - Item Not Found

```tsx
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function CartItemSearch() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const handleItemNotFound = () => {
    // When user searches for item that doesn't exist
    setQuickAddOpen(true);
  };

  return (
    <>
      <input
        placeholder="Search for item..."
        onChange={(e) => {
          setSearchTerm(e.currentTarget.value);
          // If no results found after search
          handleItemNotFound();
        }}
      />

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={(product) => {
          // Add the new product to cart
          addToCart(product);
        }}
      />
    </>
  );
}
```

### Scenario 2: Inventory Management - Quick Stock Addition

```tsx
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function InventoryPage() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  return (
    <>
      <div>
        {/* Inventory list */}
      </div>

      <button 
        onClick={() => setQuickAddOpen(true)}
        className="bg-blue-500 text-white px-4 py-2 rounded"
      >
        + New Product
      </button>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={(product) => {
          // Refresh inventory list
          refetchInventory();
        }}
      />
    </>
  );
}
```

### Scenario 3: Multi-Step Flow

```tsx
import { useState } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { useCart } from "@/context/cart-context";

export function CheckoutFlow() {
  const [step, setStep] = useState("search"); // search | add
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const { addItem } = useCart();

  const handleProductNotFound = () => {
    setStep("add");
    setQuickAddOpen(true);
  };

  const handleProductAdded = (product: any) => {
    // Add to cart immediately
    addItem(product);
    
    // Clear form
    setQuickAddOpen(false);
    setStep("search");
  };

  return (
    <>
      {step === "search" && (
        <div>
          {/* Search interface */}
          <button onClick={handleProductNotFound}>
            Product not in system? Add it quickly
          </button>
        </div>
      )}

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setStep("search");
        }}
        onProductAdded={handleProductAdded}
      />
    </>
  );
}
```

## Advanced Integration

### With Real-time Product Updates

```tsx
import { useState, useCallback } from "react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

export function POSWithRealTimeUpdates() {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);

  const handleProductAdded = useCallback((product: any) => {
    // Add new product to local state
    setProducts(prev => [product, ...prev]);
    
    // Optionally sync to parent component or global state
    // dispatch(addProduct(product));
    
    setQuickAddOpen(false);
  }, []);

  return (
    <>
      {/* POS interface */}
      <button onClick={() => setQuickAddOpen(true)}>
        Add New Item
      </button>

      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={handleProductAdded}
      />

      {/* Display newly added products */}
      <div>
        {products.map((product) => (
          <div key={product.id}>{product.name} - ₦{product.price}</div>
        ))}
      </div>
    </>
  );
}
```

### With Global State Management

```tsx
import { useDispatch } from "react-redux";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";
import { addProduct } from "@/store/products-slice";

export function POSWithRedux() {
  const dispatch = useDispatch();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const handleProductAdded = (product: any) => {
    // Dispatch to Redux store
    dispatch(addProduct(product));
    setQuickAddOpen(false);
  };

  return (
    <>
      <button onClick={() => setQuickAddOpen(true)}>Quick Add</button>
      
      <QuickAddProductModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onProductAdded={handleProductAdded}
      />
    </>
  );
}
```

## Component Props

```typescript
interface QuickAddProductModalProps {
  // Controls modal visibility
  isOpen: boolean;
  
  // Called when modal closes (required)
  onClose: () => void;
  
  // Called when product is successfully created (optional)
  onProductAdded?: (product: {
    id: number;
    name: string;
    price: number;
    category: number;
    barcode?: string;
    custom_sku?: string;
    status: "ACTIVE" | "INACTIVE";
    [key: string]: any;
  }) => void;
  
  // Pre-populated barcode value (optional)
  defaultBarcode?: string;
}
```

## Error Handling Patterns

```tsx
const handleProductAdded = (product: any) => {
  try {
    // Validate product data
    if (!product.id || !product.name || !product.price) {
      throw new Error("Invalid product data");
    }

    // Add to cart with validation
    if (product.price < 0) {
      throw new Error("Invalid price");
    }

    // Process the product
    addToCart(product);

  } catch (error) {
    console.error("Error handling added product:", error);
    toast.error("Failed to add product to cart");
  }
};
```

## Styling & Customization

The modal uses shadcn/ui components which can be customized via:

1. **Tailwind CSS classes** - Modify the component directly
2. **Theme configuration** - Edit `/components/ui` components
3. **CSS variables** - Update theme colors in your global CSS

Example customization:

```tsx
// In your global CSS
:root {
  --primary: #2563eb;
  --primary-foreground: #ffffff;
  --destructive: #ef4444;
  --background: #ffffff;
  --foreground: #000000;
}
```

## Testing the Integration

```tsx
// Example test setup
import { render, screen, fireEvent } from "@testing-library/react";
import { QuickAddProductModal } from "@/components/quick-add-product-modal";

describe("QuickAddProductModal Integration", () => {
  test("should call onProductAdded when form is submitted", async () => {
    const mockOnAdded = jest.fn();
    
    render(
      <QuickAddProductModal
        isOpen={true}
        onClose={jest.fn()}
        onProductAdded={mockOnAdded}
      />
    );

    // Fill form
    fireEvent.change(screen.getByPlaceholderText("Enter product name"), {
      target: { value: "Test Product" },
    });
    // ... fill other fields

    // Submit
    fireEvent.click(screen.getByText("Create Product"));

    // Assert callback was called
    expect(mockOnAdded).toHaveBeenCalled();
  });
});
```

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Categories not loading | Check `useProductCategories` hook and API endpoint |
| Form not resetting | Ensure `resetForm()` is called in success handler |
| Modal not closing | Pass `onClose` callback and call it on success |
| Validation not working | Check form state updates and validation logic |
| API errors not showing | Check toast notifications and error handling |

## Performance Considerations

1. **Caching**: Categories are cached for 5 minutes to reduce API calls
2. **Debouncing**: Consider adding debounce to category search if many categories exist
3. **Lazy Loading**: Load modal content only when opened
4. **Memoization**: Use React.memo for child components to prevent unnecessary re-renders

## Accessibility

The modal includes:
- Proper ARIA labels from shadcn/ui components
- Keyboard navigation (ESC to close)
- Form validation announcements
- Focus management
- Screen reader support

---

**Need Help?** Check the implementation documentation at `.github/QUICK_ADD_PRODUCT_IMPLEMENTATION.md`
