import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/cart_item.dart';
import '../../providers/cart_provider.dart';
import 'barcode_scanner_screen.dart';

/// POS screen with integrated barcode scanner and cart
class POSScreen extends StatefulWidget {
  const POSScreen({Key? key}) : super(key: key);

  @override
  State<POSScreen> createState() => _POSScreenState();
}

class _POSScreenState extends State<POSScreen> {
  late PageController _pageController;
  int _currentPage = 0;

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Point of Sale'),
        elevation: 0,
        actions: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Center(
              child: Badge(
                label: Consumer<CartProvider>(
                  builder: (context, cart, child) {
                    return Text('${cart.itemCount}');
                  },
                ),
                child: Icon(
                  Icons.shopping_cart,
                  color: AppTheme.primaryColor,
                ),
              ),
            ),
          ),
        ],
      ),
      body: Row(
        children: [
          // Scanner and product browser on the left
          Expanded(
            flex: 2,
            child: PageView(
              controller: _pageController,
              onPageChanged: (page) {
                setState(() {
                  _currentPage = page;
                });
              },
              children: [
                const BarcodeScannerScreen(),
                _buildProductBrowser(),
              ],
            ),
          ),

          // Cart on the right
          Expanded(
            flex: 1,
            child: _buildCartSummary(),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showCheckoutDialog,
        label: const Text('Checkout'),
        icon: const Icon(Icons.payment),
        backgroundColor: AppTheme.primaryColor,
      ),
    );
  }

  Widget _buildProductBrowser() {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Browse Products'),
        elevation: 0,
        automaticallyImplyLeading: false,
      ),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.grid_view,
              size: 64,
              color: AppTheme.textLightColor,
            ),
            const SizedBox(height: 16),
            Text(
              'Product Browser',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text(
              'Coming soon',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textLightColor,
                  ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCartSummary() {
    return Consumer<CartProvider>(
      builder: (context, cart, child) {
        return Container(
          color: Colors.grey[50],
          child: Column(
            children: [
              // Header
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppTheme.primaryColor,
                  borderRadius: const BorderRadius.only(
                    bottomLeft: Radius.circular(16),
                    bottomRight: Radius.circular(16),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Order Summary',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            color: Colors.white,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${cart.itemCount} items',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: Colors.white70,
                          ),
                    ),
                  ],
                ),
              ),

              // Cart items list
              Expanded(
                child: cart.items.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              Icons.shopping_cart_checkout,
                              size: 48,
                              color: AppTheme.textLightColor,
                            ),
                            const SizedBox(height: 16),
                            Text(
                              'Cart is empty',
                              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                    color: AppTheme.textLightColor,
                                  ),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(12),
                        itemCount: cart.items.length,
                        itemBuilder: (context, index) {
                          final item = cart.items[index];
                          return _buildCartItemTile(context, item, cart);
                        },
                      ),
              ),

              // Summary
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(
                      color: Colors.grey[300]!,
                    ),
                  ),
                ),
                child: Column(
                  children: [
                    _buildSummaryRow(
                      'Subtotal',
                      '₦${cart.subtotal.toStringAsFixed(2)}',
                    ),
                    const SizedBox(height: 8),
                    _buildSummaryRow(
                      'Tax (${(cart.taxRate * 100).toStringAsFixed(1)}%)',
                      '₦${cart.tax.toStringAsFixed(2)}',
                    ),
                    const SizedBox(height: 12),
                    Divider(
                      color: Colors.grey[300],
                    ),
                    const SizedBox(height: 12),
                    _buildSummaryRow(
                      'Total',
                      '₦${cart.total.toStringAsFixed(2)}',
                      isBold: true,
                    ),
                    const SizedBox(height: 16),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: cart.items.isEmpty ? null : _showCheckoutDialog,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.primaryColor,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                        ),
                        child: const Text('Proceed to Checkout'),
                      ),
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        onPressed: cart.items.isEmpty ? null : cart.clear,
                        child: const Text('Clear Cart'),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildCartItemTile(
    BuildContext context,
    CartItem item,
    CartProvider cart,
  ) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey[300]!),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.product.name,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '₦${item.product.price.toStringAsFixed(2)} x ${item.quantity}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.textLightColor,
                          ),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => cart.removeItem(item.product.id),
                icon: const Icon(Icons.delete_outline),
                iconSize: 20,
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Subtotal: ₦${item.subtotal.toStringAsFixed(2)}',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
              ),
              Row(
                children: [
                  SizedBox(
                    height: 28,
                    width: 28,
                    child: IconButton(
                      onPressed: () {
                        if (item.quantity > 1) {
                          cart.updateItem(
                            item.product.id,
                            item.quantity - 1,
                          );
                        }
                      },
                      icon: const Icon(Icons.remove),
                      iconSize: 16,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 30,
                    child: TextField(
                      textAlign: TextAlign.center,
                      keyboardType: TextInputType.number,
                      controller: TextEditingController(
                        text: item.quantity.toString(),
                      ),
                      onChanged: (value) {
                        final qty = int.tryParse(value) ?? item.quantity;
                        if (qty > 0) {
                          cart.updateItem(item.product.id, qty);
                        }
                      },
                      decoration: InputDecoration(
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(4),
                        ),
                        contentPadding: const EdgeInsets.all(4),
                      ),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    height: 28,
                    width: 28,
                    child: IconButton(
                      onPressed: () {
                        cart.updateItem(
                          item.product.id,
                          item.quantity + 1,
                        );
                      },
                      icon: const Icon(Icons.add),
                      iconSize: 16,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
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

  Widget _buildSummaryRow(
    String label,
    String value, {
    bool isBold = false,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                fontWeight: isBold ? FontWeight.bold : null,
                color: isBold ? AppTheme.primaryColor : AppTheme.textLightColor,
              ),
        ),
        Text(
          value,
          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                fontWeight: isBold ? FontWeight.bold : null,
                color: isBold ? AppTheme.primaryColor : null,
              ),
        ),
      ],
    );
  }

  void _showCheckoutDialog() {
    final cart = context.read<CartProvider>();

    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Checkout'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Order Total: ₦${cart.total.toStringAsFixed(2)}',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 16),
              Text(
                'Select Payment Method',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppTheme.textLightColor,
                    ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Payment processing... (Not implemented)'),
                    duration: Duration(seconds: 2),
                  ),
                );
              },
              child: const Text('Cash'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Payment processing... (Not implemented)'),
                    duration: Duration(seconds: 2),
                  ),
                );
              },
              child: const Text('Card'),
            ),
          ],
        );
      },
    );
  }
}
