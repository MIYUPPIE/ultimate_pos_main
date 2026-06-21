# Ultimate POS Flutter App

A complete mobile Point of Sale (POS) application built with Flutter for the Ultimate POS system. This app enables cashiers and sales staff to process transactions, scan barcodes, and manage inventory on mobile devices.

## Features

- 📱 **Cross-Platform**: Works on iOS and Android
- 📷 **Real-time Barcode Scanning**: Integrated camera-based barcode scanning
- 🛒 **Shopping Cart**: Dynamic cart management with quantity adjustments
- 💳 **Checkout & Payments**: Process transactions with support for multiple payment methods
- 📊 **Sales History**: View past transactions and reports
- 🔐 **Secure Authentication**: Token-based authentication with the Django backend
- 📡 **API Integration**: Seamless connection to Django REST API backend
- 💾 **Local Storage**: Caching and offline support
- 🔔 **Notifications**: Real-time notifications for order updates
- 🖨️ **Receipt Printing**: Generate and print receipt documents

## Project Structure

```
lib/
├── main.dart                 # App entry point
├── config/
│   ├── app_config.dart      # App configuration constants
│   ├── theme.dart           # Theme and styling
│   └── api_endpoints.dart   # API endpoints configuration
├── models/
│   ├── product.dart
│   ├── cart_item.dart
│   ├── order.dart
│   ├── user.dart
│   └── inventory.dart
├── services/
│   ├── api_service.dart
│   ├── auth_service.dart
│   ├── product_service.dart
│   ├── order_service.dart
│   ├── storage_service.dart
│   └── barcode_service.dart
├── providers/
│   ├── auth_provider.dart
│   ├── cart_provider.dart
│   ├── product_provider.dart
│   └── order_provider.dart
├── screens/
│   ├── auth/
│   │   ├── login_screen.dart
│   │   └── splash_screen.dart
│   ├── home/
│   │   ├── home_screen.dart
│   │   └── dashboard.dart
│   ├── pos/
│   │   ├── pos_screen.dart
│   │   ├── barcode_scanner_screen.dart
│   │   ├── product_search_screen.dart
│   │   └── checkout_screen.dart
│   ├── products/
│   │   ├── products_screen.dart
│   │   ├── product_detail_screen.dart
│   │   └── quick_add_product_screen.dart
│   ├── sales/
│   │   ├── sales_history_screen.dart
│   │   └── order_detail_screen.dart
│   └── settings/
│       ├── settings_screen.dart
│       └── profile_screen.dart
├── widgets/
│   ├── cart_item_widget.dart
│   ├── product_card.dart
│   ├── barcode_scanner_widget.dart
│   ├── payment_method_selector.dart
│   └── receipt_view.dart
└── utils/
    ├── constants.dart
    ├── validators.dart
    ├── formatters.dart
    └── permissions.dart
```

## Getting Started

### Prerequisites

- Flutter SDK (>=3.0.0)
- Android Studio or Xcode
- Android device/emulator or iOS device/simulator
- Dart SDK

### Installation

1. **Clone the repository**
```bash
cd ultimate_pos-main
```

2. **Get Flutter dependencies**
```bash
cd ultimate_pos_flutter
flutter pub get
```

3. **Configure API endpoints**
Edit `lib/config/api_endpoints.dart` with your backend URL:
```dart
const String API_BASE_URL = 'http://your-backend-url:8000/api';
```

4. **Run the app**
```bash
flutter run
```

### For Android

```bash
flutter run -d android
```

### For iOS

```bash
flutter run -d ios
```

## Configuration

### API Setup

Update the backend API URL in `lib/config/api_endpoints.dart`:

```dart
class ApiEndpoints {
  static const String baseUrl = 'http://192.168.x.x:8000/api';
  static const String login = '$baseUrl/auth/login/';
  static const String products = '$baseUrl/products/';
  static const String scanBarcode = '$baseUrl/pos/scan-barcode/';
  // ... more endpoints
}
```

### Authentication

The app uses token-based authentication:
1. User logs in with email/password
2. Backend returns authentication token
3. Token is stored securely in local storage
4. Token is sent in Authorization header for all API requests

## Usage

### Barcode Scanning

1. Navigate to POS screen
2. Tap "Scan Barcode" button
3. Point camera at barcode
4. Product automatically added to cart
5. Continue scanning or proceed to checkout

### Adding Products

1. Search products by name, barcode, or SKU
2. Adjust quantity in cart
3. View product details for more information
4. Remove items as needed

### Checkout

1. Review cart items and quantities
2. Select payment method
3. Enter customer information (optional)
4. Process payment
5. Generate receipt

## Features in Detail

### Shopping Cart Management
- Add/remove products
- Adjust quantities
- View item totals
- Real-time total calculation
- Cart persistence

### Barcode Scanner
- Real-time camera feed
- Automatic barcode detection
- Support for various barcode formats
- Manual barcode entry fallback
- Product not found handling

### Authentication
- Secure login/logout
- Token refresh mechanism
- Session management
- Biometric authentication (optional)

### Product Management
- Browse product catalog
- Search by name/barcode/SKU
- Quick add new products
- Product image caching
- Inventory tracking

### Sales & Reports
- Sales history view
- Order details and receipts
- Daily/weekly/monthly reports
- Export sales data

## API Integration

The app connects to the Django backend at `/api` endpoints:

### Key Endpoints

- `POST /auth/login/` - User login
- `GET /products/` - List products
- `POST /pos/scan-barcode/` - Scan product barcode
- `POST /pos/quick-add-product/` - Create new product
- `GET /inventory/` - Check stock
- `POST /sales/orders/` - Create order
- `GET /sales/orders/` - Get sales history

## State Management

The app uses `Provider` pattern for state management:

```dart
// Access cart provider
final cartProvider = Provider.of<CartProvider>(context);

// Add to cart
cartProvider.addItem(product);

// Update cart item
cartProvider.updateQuantity(productId, newQuantity);

// Get total
final total = cartProvider.total;
```

## Building for Release

### Android Release Build

```bash
flutter build apk --release
flutter build appbundle --release
```

### iOS Release Build

```bash
flutter build ios --release
```

## Troubleshooting

### Barcode Scanner Not Working
- Check camera permissions
- Ensure good lighting
- Try adjusting camera angle
- Use manual barcode entry as fallback

### API Connection Issues
- Verify backend is running
- Check API_BASE_URL configuration
- Verify network connectivity
- Check firewall settings

### Authentication Failed
- Verify credentials
- Check backend authentication service
- Clear app cache and retry
- Check token expiration

## Performance Tips

1. **Image Caching**: Product images are cached locally
2. **Lazy Loading**: Products loaded on demand
3. **Minimal Rebuilds**: Use Provider efficiently
4. **Local Storage**: Offline cart persistence

## Security Considerations

- Tokens stored securely using platform keychain
- No sensitive data in local storage
- HTTPS enforced for API calls
- Input validation on all forms
- Encrypted shared preferences

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md)

## License

See [LICENSE](../LICENSE)

## Support

For issues or questions, please create an issue in the repository.

## Roadmap

- [ ] Biometric authentication
- [ ] Multiple payment gateway integration
- [ ] Advanced analytics and reporting
- [ ] Inventory management dashboard
- [ ] Customer loyalty program
- [ ] Multi-user support
- [ ] Offline mode enhancements
- [ ] Receipt customization
