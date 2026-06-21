# Swagger API Documentation

## Overview

Your Ultimate POS application now has comprehensive API documentation using **drf-spectacular** (OpenAPI 3.0).

## Access Documentation

The Django server is running at: **http://127.0.0.1:8000/**

### Available Documentation URLs:

1. **Swagger UI (Modern - Recommended)** 
   - URL: http://127.0.0.1:8000/api/swagger/
   - Interactive API documentation with try-it-out functionality
   - Clean, modern interface with full OpenAPI 3.0 support

2. **ReDoc (Alternative View)**
   - URL: http://127.0.0.1:8000/api/redoc/
   - Beautiful, responsive documentation
   - Better for reading and sharing

3. **OpenAPI Schema (Raw JSON)**
   - URL: http://127.0.0.1:8000/api/schema/
   - Raw OpenAPI 3.0 schema in JSON format
   - Use for code generation, testing tools, or importing into Postman

4. **Legacy Swagger UI (Old)**
   - URL: http://127.0.0.1:8000/api/docs/
   - Old drf-yasg documentation (kept for backwards compatibility)

## Features

### 🔐 Authentication
- The API supports multiple authentication methods:
  - **JWT Bearer Token** (recommended)
  - **Token Authentication**
  - **Session Authentication**

### 🎯 Interactive Testing
- Try out API endpoints directly from the Swagger UI
- Authorize once and test all endpoints
- See request/response examples
- View response schemas

### 📚 Complete Documentation
All your endpoints are automatically documented including:
- **Sales** - Create sales, print receipts, view sales history
- **Products** - Manage products, categories, inventory
- **Customers** - Customer management
- **Inventory** - Stock tracking and management
- **Reports** - Sales reports, financial data
- **Authentication** - Login, register, user management
- **RBAC** - Role-based permissions (5 roles)
- **Receipt Printing** - Print, reprint, track print history

## How to Use

### 1. Authorize Your Session

Click the **"Authorize"** button (🔒) in the top-right corner of Swagger UI:

```
Authorization: Bearer <your-jwt-token>
```

Or use Token Authentication:
```
Authorization: Token <your-auth-token>
```

### 2. Get Your Authentication Token

#### Option A: JWT Token (Recommended)
```bash
curl -X POST http://127.0.0.1:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "your_username",
    "password": "your_password"
  }'
```

Response:
```json
{
  "access": "eyJ0eXAiOiJKV1QiLC...",
  "refresh": "eyJ0eXAiOiJKV1QiLC...",
  "user": {...}
}
```

Use the `access` token as your Bearer token.

#### Option B: Token Authentication
```bash
curl -X POST http://127.0.0.1:8000/api-auth/token/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "your_username",
    "password": "your_password"
  }'
```

### 3. Test Endpoints

Once authorized, you can:
- Click on any endpoint to expand it
- Click **"Try it out"**
- Fill in the parameters
- Click **"Execute"**
- See the response

## Configuration

The Swagger configuration is in `django_pos/settings.py`:

```python
SPECTACULAR_SETTINGS = {
    "TITLE": "Ultimate POS API",
    "DESCRIPTION": "Complete Point of Sale System API with RBAC and Receipt Printing",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SWAGGER_UI_SETTINGS": {
        "deepLinking": True,
        "persistAuthorization": True,  # Remember authorization after refresh
        "displayOperationId": True,
    },
    "COMPONENT_SPLIT_REQUEST": True,
    "SCHEMA_PATH_PREFIX": r"/api/v[0-9]",
}
```

## API Endpoints Overview

### Authentication
- `POST /api/auth/login/` - Login and get JWT tokens
- `POST /api/auth/register/` - Register new user
- `POST /api/auth/logout/` - Logout
- `GET /api/auth/user/` - Get current user info

### Sales
- `GET /api/sales/` - List sales (filtered by role)
- `POST /api/sales/` - Create new sale
- `GET /api/sales/{id}/` - Get sale details
- `POST /api/sales/{id}/print_receipt/` - Print receipt
- `POST /api/sales/{id}/refund/` - Process refund
- `GET /api/sales/daily_sales/` - Daily sales report
- `GET /api/sales/branch_sales/` - Branch sales report

### Receipts
- `GET /api/receipts/` - List all receipts
- `GET /api/receipts/{id}/` - Get receipt details
- `GET /api/receipts/print_history/` - Get print history

### Products
- `GET /api/products/` - List products
- `POST /api/products/` - Create product
- `GET /api/products/{id}/` - Get product details
- `PUT /api/products/{id}/` - Update product
- `DELETE /api/products/{id}/` - Delete product

### Inventory
- `GET /api/inventory/` - List inventory items
- `POST /api/inventory/` - Add inventory
- `GET /api/inventory/stock_levels/` - Check stock levels

### Reports
- `GET /api/reports/sales/` - Sales reports
- `GET /api/reports/inventory/` - Inventory reports
- `GET /api/reports/financial/` - Financial reports

## Role-Based Access Control

The API implements 5 user roles with different permissions:

1. **Cashier** 🧑‍💼
   - Create and view own sales
   - Print receipts
   - Process payments

2. **Inventory Manager** 📦
   - Manage products
   - Track inventory
   - Update stock levels

3. **Branch Manager** 🏢
   - View all branch sales
   - Manage branch staff
   - Access branch reports

4. **Finance Manager** 💰
   - View all financial data
   - Access all reports
   - Process refunds

5. **Admin** 👑
   - Full system access
   - Manage all users
   - System configuration

## Export & Import

### Export OpenAPI Schema
```bash
# JSON format
curl http://127.0.0.1:8000/api/schema/ > openapi-schema.json

# YAML format (if configured)
curl http://127.0.0.1:8000/api/schema/?format=yaml > openapi-schema.yaml
```

### Import to Postman
1. Open Postman
2. Click **Import**
3. Paste the schema URL: `http://127.0.0.1:8000/api/schema/`
4. Click **Import**
5. All endpoints will be imported automatically

### Generate Client Code
Use the OpenAPI schema to generate client SDKs:
```bash
# Install openapi-generator
npm install @openapitools/openapi-generator-cli -g

# Generate JavaScript/TypeScript client
openapi-generator-cli generate \
  -i http://127.0.0.1:8000/api/schema/ \
  -g typescript-axios \
  -o ./generated-client

# Generate Python client
openapi-generator-cli generate \
  -i http://127.0.0.1:8000/api/schema/ \
  -g python \
  -o ./python-client
```

## Troubleshooting

### Issue: "Authentication credentials were not provided"
**Solution:** Click the Authorize button and enter your token

### Issue: Schema not loading
**Solution:** Check that the server is running and visit http://127.0.0.1:8000/api/schema/ directly

### Issue: Endpoints not showing
**Solution:** 
1. Make sure all ViewSets are registered in `django_pos/router.py`
2. Restart the Django server
3. Clear browser cache

## Best Practices

1. **Always authenticate** before testing endpoints that require authentication
2. **Use JWT tokens** for mobile/frontend applications
3. **Use Session Auth** for browser-based admin tools
4. **Check response schemas** to understand data structures
5. **Test error cases** - try invalid data to see error responses
6. **Use filters and pagination** for large datasets

## Next Steps

1. ✅ Swagger documentation is now live
2. 🔐 Get your authentication token
3. 🧪 Test endpoints in Swagger UI
4. 📱 Integrate with Flutter app
5. 🚀 Deploy to production

## Production Deployment

For production, consider:
- Disabling Swagger UI in production (set `SERVE_INCLUDE_SCHEMA = False`)
- Using ReDoc for public documentation (lighter weight)
- Hosting OpenAPI schema separately
- Adding rate limiting to API endpoints

## Support

For issues or questions:
- Check Django logs for errors
- Review API responses in Swagger UI
- Verify authentication tokens are valid
- Check user permissions and roles

---

**Server Status:** ✅ Running at http://127.0.0.1:8000/

**Access Swagger UI:** http://127.0.0.1:8000/api/swagger/

**Happy API Testing! 🚀**
