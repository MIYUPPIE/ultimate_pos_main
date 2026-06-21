import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/product.dart';
import '../../providers/cart_provider.dart';
import '../../services/barcode_service.dart';
import '../../widgets/barcode_scanner_widget.dart';
import '../../widgets/barcode_input_widget.dart';

/// Screen for barcode scanning with product management
class BarcodeScannerScreen extends StatefulWidget {
  const BarcodeScannerScreen({Key? key}) : super(key: key);

  @override
  State<BarcodeScannerScreen> createState() => _BarcodeScannerScreenState();
}

class _BarcodeScannerScreenState extends State<BarcodeScannerScreen> {
  bool _useCameraScanner = true;
  String? _lastScannedBarcode;
  Product? _scannedProduct;
  String? _errorMessage;
  int _quantity = 1;
  bool _isAddingToCart = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Barcode Scanner'),
        elevation: 0,
        actions: [
          IconButton(
            icon: Icon(_useCameraScanner ? Icons.camera_alt : Icons.keyboard),
            onPressed: () {
              setState(() {
                _useCameraScanner = !_useCameraScanner;
                _lastScannedBarcode = null;
                _scannedProduct = null;
                _errorMessage = null;
              });
            },
            tooltip: _useCameraScanner ? 'Switch to Manual Input' : 'Switch to Camera',
          ),
        ],
      ),
      body: Column(
        children: [
          // Scanner or Input section
          Expanded(
            flex: 3,
            child: Container(
              color: Colors.grey[900],
              child: _useCameraScanner
                  ? _buildCameraScanner()
                  : _buildManualInput(),
            ),
          ),

          // Result section
          Expanded(
            flex: 2,
            child: Container(
              color: Colors.grey[50],
              child: _buildResultSection(),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCameraScanner() {
    return BarcodeScannerWidget(
      onBarcodeScanned: _handleBarcodeScanned,
      onError: _handleScannerError,
      autoFocus: true,
      useFlash: false,
    );
  }

  Widget _buildManualInput() {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          BarcodeInputWidget(
            onBarcodeEntered: _handleBarcodeScanned,
            onError: _handleScannerError,
          ),
          const SizedBox(height: 32),
          Text(
            'Or scan barcode with camera',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: AppTheme.textLightColor,
                ),
          ),
          const SizedBox(height: 16),
          ElevatedButton.icon(
            onPressed: () {
              setState(() {
                _useCameraScanner = true;
                _lastScannedBarcode = null;
                _scannedProduct = null;
                _errorMessage = null;
              });
            },
            icon: const Icon(Icons.camera_alt),
            label: const Text('Use Camera'),
          ),
        ],
      ),
    );
  }

  Widget _buildResultSection() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Error message
          if (_errorMessage != null)
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppTheme.errorColor.withOpacity(0.1),
                border: Border.all(color: AppTheme.errorColor),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                children: [
                  Icon(Icons.error, color: AppTheme.errorColor),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      _errorMessage!,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.errorColor,
                          ),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () {
                      setState(() {
                        _errorMessage = null;
                      });
                    },
                  ),
                ],
              ),
            ),

          // Product found
          if (_scannedProduct != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppTheme.successColor.withOpacity(0.1),
                border: Border.all(color: AppTheme.successColor),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.check_circle, color: AppTheme.successColor),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _scannedProduct!.name,
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                color: AppTheme.successColor,
                              ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Barcode: ${_lastScannedBarcode}',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppTheme.textLightColor,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Price',
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: AppTheme.textLightColor,
                                ),
                          ),
                          Text(
                            '₦${_scannedProduct!.price.toStringAsFixed(2)}',
                            style: Theme.of(context).textTheme.headlineSmall,
                          ),
                        ],
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            'Stock',
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: AppTheme.textLightColor,
                                ),
                          ),
                          Text(
                            '${_scannedProduct!.stock}',
                            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                                  color: _scannedProduct!.isLowStock
                                      ? AppTheme.warningColor
                                      : AppTheme.successColor,
                                ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  if (_scannedProduct!.isLowStock)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Row(
                        children: [
                          Icon(Icons.warning, size: 16, color: AppTheme.warningColor),
                          const SizedBox(width: 8),
                          Text(
                            'Low stock warning',
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: AppTheme.warningColor,
                                ),
                          ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Quantity',
                              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                    color: AppTheme.textLightColor,
                                  ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                IconButton(
                                  onPressed: _quantity > 1
                                      ? () {
                                          setState(() {
                                            _quantity--;
                                          });
                                        }
                                      : null,
                                  icon: const Icon(Icons.remove_circle),
                                  iconSize: 28,
                                ),
                                Expanded(
                                  child: TextField(
                                    textAlign: TextAlign.center,
                                    keyboardType: TextInputType.number,
                                    controller: TextEditingController(
                                      text: _quantity.toString(),
                                    ),
                                    onChanged: (value) {
                                      setState(() {
                                        _quantity = int.tryParse(value) ?? 1;
                                        if (_quantity < 1) _quantity = 1;
                                      });
                                    },
                                    decoration: InputDecoration(
                                      border: OutlineInputBorder(
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      contentPadding: const EdgeInsets.symmetric(
                                        vertical: 8,
                                      ),
                                    ),
                                  ),
                                ),
                                IconButton(
                                  onPressed: () {
                                    setState(() {
                                      _quantity++;
                                    });
                                  },
                                  icon: const Icon(Icons.add_circle),
                                  iconSize: 28,
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 16),
                      ElevatedButton(
                        onPressed: _isAddingToCart ? null : _addToCart,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.primaryColor,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 24,
                            vertical: 16,
                          ),
                        ),
                        child: _isAddingToCart
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  valueColor: AlwaysStoppedAnimation<Color>(
                                    Colors.white,
                                  ),
                                ),
                              )
                            : const Text('Add to Cart'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],

          // Empty state
          if (_scannedProduct == null && _errorMessage == null)
            Padding(
              padding: const EdgeInsets.all(32),
              child: Center(
                child: Column(
                  children: [
                    Icon(
                      Icons.barcode_reader,
                      size: 64,
                      color: AppTheme.textLightColor,
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'No barcode scanned',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            color: AppTheme.textLightColor,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _useCameraScanner
                          ? 'Point camera at a barcode'
                          : 'Enter a barcode to search',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.textLightColor,
                          ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Future<void> _handleBarcodeScanned(String barcode) async {
    setState(() {
      _lastScannedBarcode = barcode;
      _errorMessage = null;
    });

    try {
      final result = await BarcodeService.scanBarcode(barcode);

      if (mounted) {
        setState(() {
          if (result['success'] == true) {
            _scannedProduct = result['product'];
            _quantity = 1;
            _errorMessage = null;
          } else {
            _scannedProduct = null;
            _errorMessage = 'Product not found. Scan or enter another barcode.';
          }
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _scannedProduct = null;
          _errorMessage = 'Error: $e';
        });
      }
    }
  }

  void _handleScannerError(String error) {
    setState(() {
      _errorMessage = error;
      _scannedProduct = null;
    });
  }

  Future<void> _addToCart() async {
    if (_scannedProduct == null) return;

    setState(() {
      _isAddingToCart = true;
    });

    try {
      final cart = context.read<CartProvider>();
      cart.addItem(_scannedProduct!, quantity: _quantity);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Added ${_quantity}x ${_scannedProduct!.name} to cart'),
            duration: const Duration(seconds: 2),
            behavior: SnackBarBehavior.floating,
            backgroundColor: AppTheme.successColor,
          ),
        );

        setState(() {
          _scannedProduct = null;
          _lastScannedBarcode = null;
          _quantity = 1;
          _errorMessage = null;
          _isAddingToCart = false;
        });

        // Reset scanner
        if (_useCameraScanner) {
          // Camera scanner will continue listening
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Error adding to cart: $e';
          _isAddingToCart = false;
        });
      }
    }
  }
}
