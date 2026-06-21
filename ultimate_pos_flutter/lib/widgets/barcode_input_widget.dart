import 'package:flutter/material.dart';
import '../config/theme.dart';
import '../models/product.dart';
import '../services/barcode_service.dart';

/// Manual barcode input widget with validation
class BarcodeInputWidget extends StatefulWidget {
  final Function(String barcode) onBarcodeEntered;
  final Function(String error) onError;
  final bool readOnly;

  const BarcodeInputWidget({
    Key? key,
    required this.onBarcodeEntered,
    required this.onError,
    this.readOnly = false,
  }) : super(key: key);

  @override
  State<BarcodeInputWidget> createState() => _BarcodeInputWidgetState();
}

class _BarcodeInputWidgetState extends State<BarcodeInputWidget> {
  late TextEditingController _controller;
  bool _isProcessing = false;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _handleBarcodeSubmit() async {
    final barcode = _controller.text.trim();

    if (barcode.isEmpty) {
      widget.onError('Please enter a barcode');
      return;
    }

    if (!BarcodeService.checkBarcode(barcode)) {
      widget.onError('Invalid barcode format');
      return;
    }

    setState(() {
      _isProcessing = true;
    });

    try {
      final formatted = BarcodeService.formatBarcode(barcode);
      widget.onBarcodeEntered(formatted);
      _controller.clear();
    } catch (e) {
      widget.onError('Error processing barcode: $e');
    } finally {
      setState(() {
        _isProcessing = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Barcode',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _controller,
          readOnly: widget.readOnly || _isProcessing,
          enabled: !_isProcessing,
          decoration: InputDecoration(
            hintText: 'Scan or enter barcode',
            prefixIcon: const Icon(Icons.barcode_reader),
            suffixIcon: _isProcessing
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: Center(
                      child: SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                        ),
                      ),
                    ),
                  )
                : (_controller.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.close),
                        onPressed: () {
                          _controller.clear();
                          setState(() {});
                        },
                      )
                    : null),
          ),
          keyboardType: TextInputType.number,
          onSubmitted: (_) => _handleBarcodeSubmit(),
          onChanged: (_) {
            setState(() {});
          },
        ),
        if (_controller.text.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: _isProcessing ? null : _handleBarcodeSubmit,
                    icon: const Icon(Icons.check),
                    label: const Text('Submit'),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// Product lookup result widget
class ProductLookupWidget extends StatefulWidget {
  final String barcode;
  final Function(Product) onProductFound;
  final Function() onProductNotFound;
  final Function(String) onError;

  const ProductLookupWidget({
    Key? key,
    required this.barcode,
    required this.onProductFound,
    required this.onProductNotFound,
    required this.onError,
  }) : super(key: key);

  @override
  State<ProductLookupWidget> createState() => _ProductLookupWidgetState();
}

class _ProductLookupWidgetState extends State<ProductLookupWidget> {
  late Future<Map<String, dynamic>> _scanFuture;

  @override
  void initState() {
    super.initState();
    _scanFuture = BarcodeService.scanBarcode(widget.barcode);
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>>(
      future: _scanFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return _buildLoadingState();
        }

        if (snapshot.hasError) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            widget.onError('Error: ${snapshot.error}');
          });
          return _buildErrorState(snapshot.error.toString());
        }

        final result = snapshot.data ?? {};

        if (result['success'] == true) {
          final product = result['product'] as Product;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            widget.onProductFound(product);
          });
          return _buildProductFound(product, result['inventory']);
        } else {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            widget.onProductNotFound();
          });
          return _buildProductNotFound(widget.barcode);
        }
      },
    );
  }

  Widget _buildLoadingState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const CircularProgressIndicator(),
          const SizedBox(height: 16),
          Text(
            'Scanning...',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 8),
          Text(
            'Looking up barcode: ${widget.barcode}',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: AppTheme.textLightColor,
                ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductFound(Product product, dynamic inventory) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.successColor.withOpacity(0.1),
        border: Border.all(color: AppTheme.successColor),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.check_circle,
                color: AppTheme.successColor,
              ),
              const SizedBox(width: 8),
              Text(
                'Product Found',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: AppTheme.successColor,
                    ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            product.name,
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: 8),
          Text(
            product.description,
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 12),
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
                    '₦${product.price.toStringAsFixed(2)}',
                    style: Theme.of(context).textTheme.titleLarge,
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
                    '${product.stock}',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          color: product.isLowStock
                              ? AppTheme.warningColor
                              : AppTheme.successColor,
                        ),
                  ),
                  if (product.isLowStock)
                    Text(
                      'Low Stock',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.warningColor,
                          ),
                    ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildProductNotFound(String barcode) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.warningColor.withOpacity(0.1),
        border: Border.all(color: AppTheme.warningColor),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.warning_amber,
                color: AppTheme.warningColor,
              ),
              const SizedBox(width: 8),
              Text(
                'Product Not Found',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: AppTheme.warningColor,
                    ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            'Barcode: $barcode',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppTheme.textLightColor,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'This product is not in the system. Would you like to add it?',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: AppTheme.textLightColor,
                ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState(String error) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.errorColor.withOpacity(0.1),
        border: Border.all(color: AppTheme.errorColor),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.error,
                color: AppTheme.errorColor,
              ),
              const SizedBox(width: 8),
              Text(
                'Scan Error',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: AppTheme.errorColor,
                    ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            error,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: AppTheme.textLightColor,
                ),
          ),
        ],
      ),
    );
  }
}
