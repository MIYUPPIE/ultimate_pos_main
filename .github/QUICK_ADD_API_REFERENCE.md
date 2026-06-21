# Quick Add Product - API Reference & Troubleshooting

## API Reference

### POST /api/pos/quick-add-product/

Creates a new product for immediate use in POS operations.

#### Authentication
Required: Bearer token (obtained from `/api/auth/token/`)

```
Authorization: Bearer {access_token}
```

#### Request

**Content-Type:** `application/json`

**Body Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `name` | string | Yes | Product name (max 256 characters) |
| `price` | float | Yes | Product price in Nigerian Naira (must be > 0) |
| `category` | integer | Yes | Category ID (must be ACTIVE category) |
| `barcode` | string | No | Unique product barcode (max 100 chars) |
| `sku` | string | No | Custom SKU identifier (max 100 chars) |

#### Example Request

```bash
curl -X POST http://localhost:8000/api/pos/quick-add-product/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Coca Cola 500ml",
    "price": 250.00,
    "category": 2,
    "barcode": "5449000050127",
    "sku": "COLA-001"
  }'
```

#### Successful Response (201 Created)

```json
{
  "success": true,
  "product": {
    "id": 45,
    "name": "Coca Cola 500ml",
    "description": "Quick add product - Coca Cola 500ml",
    "price": 250.00,
    "category": 2,
    "barcode": "5449000050127",
    "custom_sku": "COLA-001",
    "status": "ACTIVE",
    "track_inventory": true,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  },
  "message": "Product created successfully"
}
```

#### Error Responses

**400 Bad Request - Missing Name:**
```json
{
  "success": false,
  "message": "Product name is required",
  "error": "MISSING_NAME"
}
```

**400 Bad Request - Invalid Price:**
```json
{
  "success": false,
  "message": "Valid price is required",
  "error": "INVALID_PRICE"
}
```

**400 Bad Request - Missing Category:**
```json
{
  "success": false,
  "message": "Category is required",
  "error": "MISSING_CATEGORY"
}
```

**400 Bad Request - Duplicate Barcode:**
```json
{
  "success": false,
  "message": "Product with this barcode already exists",
  "error": "BARCODE_EXISTS"
}
```

**400 Bad Request - Duplicate SKU:**
```json
{
  "success": false,
  "message": "Product with this SKU already exists",
  "error": "SKU_EXISTS"
}
```

**404 Not Found - Invalid Category:**
```json
{
  "success": false,
  "message": "Not found.",
  "error": "CATEGORY_NOT_FOUND"
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "message": "Error creating product: [error details]",
  "error": "CREATION_ERROR"
}
```

---

## Backend Endpoint Details

### Implementation Location
**File:** `/django_pos/pos/barcode_views.py` (lines 203-324)

### Function Signature
```python
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def quick_add_product(request):
    """
    Quickly add a product to a sale/cart without full form
    """
```

### Backend Logic Flow

1. **Extract & Validate Input**
   - Extract name, price, category, barcode, sku from request
   - Validate required fields are present
   - Trim whitespace

2. **Validate Requirements**
   - Check name is not empty
   - Check price is positive number
   - Check category ID is provided

3. **Check Duplicates**
   - Query for existing barcode (if provided)
   - Query for existing SKU (if provided)
   - Return conflict error if found

4. **Fetch Category**
   - Retrieve category from database
   - Verify category exists and is ACTIVE
   - Return 404 if not found

5. **Create Product**
   - Create Product instance with provided data
   - Set status to ACTIVE
   - Set track_inventory to True
   - Save to database

6. **Return Response**
   - Serialize product with ProductSerializer
   - Return 201 Created with product data

---

## Frontend Integration Points

### Component Path
```
/ultimate_pos_frontend/components/quick-add-product-modal.tsx
```

### Exported Component
```typescript
export function QuickAddProductModal({
  isOpen: boolean,
  onClose: () => void,
  onProductAdded?: (product: any) => void,
  defaultBarcode?: string,
})
```

### Key Methods

#### Form Submission
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (!validateForm()) return;
  
  try {
    setLoading(true);
    
    const payload = {
      name: formData.name.trim(),
      price: parseFloat(formData.price),
      category: parseInt(formData.category),
      barcode: formData.barcode.trim() || undefined,
      sku: formData.sku.trim() || undefined,
    };
    
    const response = await apiService.post(
      "/pos/quick-add-product/",
      payload
    );
    
    if (response.data.success) {
      toast.success("Product created successfully!");
      onProductAdded?.(response.data.product);
      resetForm();
      onClose();
    }
  } catch (error) {
    // Error handling
  }
}
```

#### Form Validation
```typescript
const validateForm = (): boolean => {
  if (!formData.name.trim()) {
    toast.error("Product name is required");
    return false;
  }
  
  if (!formData.price || parseFloat(formData.price) <= 0) {
    toast.error("Valid price is required");
    return false;
  }
  
  if (!formData.category) {
    toast.error("Category is required");
    return false;
  }
  
  return true;
}
```

---

## Troubleshooting Guide

### Issue 1: "401 Unauthorized"

**Symptom:** Getting 401 error when calling the endpoint

**Causes:**
- Access token expired
- No token in localStorage
- Token not properly set in Authorization header

**Solutions:**
1. Check token is saved in localStorage:
   ```javascript
   console.log(localStorage.getItem('access_token'));
   ```

2. Refresh token if expired:
   ```javascript
   const newToken = await apiService.auth.refresh(refreshToken);
   localStorage.setItem('access_token', newToken);
   ```

3. Ensure token is included in headers:
   ```javascript
   api.interceptors.request.use(config => {
     const token = localStorage.getItem("access_token");
     if (token) {
       config.headers.Authorization = `Bearer ${token}`;
     }
     return config;
   });
   ```

### Issue 2: "Product name is required"

**Symptom:** Form validation fails even when name is entered

**Causes:**
- Form field not updating properly
- Extra whitespace in input
- Form state not synced with input

**Solutions:**
1. Check handleChange is connected to input:
   ```tsx
   <Input
     name="name"
     value={formData.name}
     onChange={handleChange}
   />
   ```

2. Verify form state updates:
   ```javascript
   const handleChange = (e) => {
     const { name, value } = e.target;
     console.log(`Setting ${name} to ${value}`);
     setFormData(prev => ({
       ...prev,
       [name]: value,
     }));
   }
   ```

3. Check trim() logic:
   ```javascript
   if (!formData.name.trim()) {
     // Fails only if empty after trimming
   }
   ```

### Issue 3: "Invalid price"

**Symptom:** Price validation fails

**Causes:**
- Price not converted to number
- Negative or zero price
- Price field is empty

**Solutions:**
1. Ensure price is number type:
   ```tsx
   <Input
     type="number"
     value={formData.price}
     min="0"
     step="0.01"
   />
   ```

2. Validate conversion:
   ```javascript
   const price = parseFloat(formData.price);
   if (isNaN(price) || price <= 0) {
     // Invalid
   }
   ```

3. Debug price value:
   ```javascript
   console.log('Price value:', formData.price);
   console.log('Price type:', typeof formData.price);
   console.log('Parsed:', parseFloat(formData.price));
   ```

### Issue 4: "Category not loading"

**Symptom:** Category dropdown is empty or says "No categories available"

**Causes:**
- `useProductCategories` hook not returning data
- API endpoint returning empty results
- Categories not marked as ACTIVE

**Solutions:**
1. Check hook is called:
   ```javascript
   const { data: categoriesData, loading, error } = useProductCategories();
   
   // Debug
   console.log('Categories:', categoriesData);
   console.log('Loading:', loading);
   console.log('Error:', error);
   ```

2. Verify API endpoint:
   ```javascript
   // Test API directly
   fetch('http://localhost:8000/api/product-categories/')
     .then(r => r.json())
     .then(data => console.log(data));
   ```

3. Check database:
   ```python
   # Django shell
   from products.models import Category
   Category.objects.filter(status='ACTIVE').count()  # Should be > 0
   ```

4. Ensure categories are ACTIVE:
   ```python
   from products.models import Category
   categories = Category.objects.all()
   for cat in categories:
       print(f"{cat.name}: {cat.status}")
   ```

### Issue 5: "Barcode already exists"

**Symptom:** Getting error when submitting form with barcode

**Causes:**
- Barcode already in database
- Not trimming whitespace properly
- Database state not synchronized

**Solutions:**
1. Check if barcode exists:
   ```python
   from products.models import Product
   Product.objects.filter(barcode='5449000050127').exists()
   ```

2. Clear duplicate barcodes (if needed):
   ```python
   # Django admin or management command
   from products.models import Product
   Product.objects.filter(barcode__isnull=False).values('barcode').annotate(
       count=Count('id')
   ).filter(count__gt=1)
   ```

3. Trim whitespace in frontend:
   ```javascript
   barcode: formData.barcode.trim() || undefined
   ```

### Issue 6: "Modal not closing after success"

**Symptom:** Modal stays open after creating product

**Causes:**
- onClose callback not called
- onProductAdded callback blocking execution
- Error in callback

**Solutions:**
1. Ensure onClose is called:
   ```javascript
   if (response.data.success) {
     toast.success("Product created successfully!");
     onProductAdded?.(response.data.product);
     resetForm();
     onClose();  // Must be called
   }
   ```

2. Check for callback errors:
   ```javascript
   onProductAdded?.((product) => {
     try {
       // Your callback logic
     } catch (error) {
       console.error("Callback error:", error);
       onClose();  // Still close modal
     }
   });
   ```

3. Use finally block:
   ```javascript
   } finally {
     setLoading(false);
     // Note: Don't close here if async
   }
   ```

### Issue 7: "Network error" or "Request timeout"

**Symptom:** Requests timing out or failing completely

**Causes:**
- Backend server not running
- Wrong API URL
- Network connectivity issues
- Request takes too long

**Solutions:**
1. Check backend is running:
   ```bash
   ps aux | grep "python manage.py"
   # Or check http://localhost:8000/api/
   ```

2. Verify API URL:
   ```javascript
   console.log(process.env.NEXT_PUBLIC_BACKEND_URL);
   // Should be http://localhost:8000 or your deployed URL
   ```

3. Check network in DevTools:
   ```javascript
   // Network tab -> check request
   // Check status code, headers, response body
   ```

4. Increase timeout:
   ```javascript
   // In lib/api.ts
   const api = axios.create({
     timeout: 60000,  // Increase from 30000
   });
   ```

5. Check CORS:
   ```javascript
   // Check if CORS error in console
   // Verify ALLOWED_HOSTS in Django settings
   ALLOWED_HOSTS = ['localhost', '127.0.0.1', 'your-domain.com']
   ```

### Issue 8: "Toast notification not showing"

**Symptom:** Success/error messages not appearing

**Causes:**
- Sonner toast provider not installed
- Toast not imported correctly
- Provider not wrapping component

**Solutions:**
1. Check Sonner is installed:
   ```bash
   npm install sonner
   ```

2. Import correctly:
   ```typescript
   import { toast } from "sonner";
   ```

3. Verify provider in layout:
   ```tsx
   // In app/layout.tsx
   import { Toaster } from "sonner";
   
   export default function Layout() {
     return (
       <html>
         <body>
           {/* Your content */}
           <Toaster />
         </body>
       </html>
     );
   }
   ```

---

## Performance Optimization

### 1. Reduce Category Loading Time

```typescript
// Memoize categories to prevent re-renders
const categories = useMemo(() => categoriesData || [], [categoriesData]);

// Cache categories for longer period
const { data: categoriesData } = useProductCategories({
  limit: 100,  // Load all at once
});
```

### 2. Optimize Form Re-renders

```typescript
// Separate input handlers to prevent full component re-render
const handleNameChange = useCallback((e) => {
  setFormData(prev => ({ ...prev, name: e.target.value }));
}, []);
```

### 3. Debounce Category Search

```typescript
import { useDebouncedValue } from "@/lib/hooks";

const debouncedSearch = useDebouncedValue(categorySearch, 300);
```

---

## Security Considerations

### 1. Input Validation
All inputs are validated on both frontend and backend:
- XSS protection via React's default escaping
- SQL injection protection via Django ORM
- Field length limits enforced

### 2. Authentication
- All endpoints require authentication
- JWT token in Authorization header
- Token refresh handled automatically

### 3. Authorization
- Users can only create products (no permission restrictions currently)
- All operations logged with user ID
- Consider adding role-based permissions if needed

### 4. Data Sanitization
```python
# Backend sanitization
name = request.data.get('name', '').strip()
# Removes leading/trailing whitespace and XSS attempts
```

---

## Monitoring & Debugging

### Enable Debug Logging

```javascript
// In components
console.log('Quick Add Modal Props:', { isOpen, onClose, onProductAdded });
console.log('Form Data:', formData);
console.log('Loading:', loading);
```

### Check API Logs

```bash
# Django logs
tail -f logs/django.log | grep "quick_add_product"

# Or enable in Django settings
LOGGING = {
    'version': 1,
    'handlers': {
        'console': {'class': 'logging.StreamHandler'},
    },
    'loggers': {
        'pos.barcode_views': {'handlers': ['console'], 'level': 'DEBUG'},
    },
}
```

### Browser DevTools

1. **Network Tab**
   - Check request/response payloads
   - Verify status codes
   - Check headers

2. **Console**
   - Check for JavaScript errors
   - View console.log outputs
   - Check API responses

3. **Application Tab**
   - Check localStorage tokens
   - Verify cookies
   - Check IndexedDB if used

---

## Common Response Codes

| Code | Meaning | Action |
|------|---------|--------|
| 201 | Created successfully | Product is ready to use |
| 400 | Bad request | Check error field in response |
| 401 | Unauthorized | Refresh token or login again |
| 403 | Forbidden | Check user permissions |
| 404 | Not found | Check category ID exists |
| 500 | Server error | Check server logs |

---

**For additional help, contact the development team or check the main implementation documentation.**
