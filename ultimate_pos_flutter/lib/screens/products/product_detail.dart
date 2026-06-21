import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/product.dart';
import '../../providers/cart_provider.dart';
import 'product_form.dart';

class ProductDetailScreen extends StatelessWidget {
  final Product product;

  const ProductDetailScreen({Key? key, required this.product}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Product Details'),
        elevation: 1,
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => ProductFormScreen(product: product),
                ),
              );
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Product Image
            if (product.image != null)
              Container(
                width: double.infinity,
                height: 300,
                color: AppTheme.borderColor,
                child: Image.network(
                  product.image!,
                  fit: BoxFit.cover,
                  errorBuilder: (context, error, stackTrace) {
                    return const Center(
                      child: Icon(Icons.inventory_2, size: 80),
                    );
                  },
                ),
              )
            else
              Container(
                width: double.infinity,
                height: 300,
                color: AppTheme.borderColor,
                child: const Center(
                  child: Icon(Icons.inventory_2, size: 80),
                ),
              ),

            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Product Name
                  Text(
                    product.name,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 8),

                  // Price
                  Text(
                    '₦${product.price.toStringAsFixed(2)}',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                          color: AppTheme.primaryColor,
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 16),

                  // Stock Status
                  _buildInfoRow(
                    context,
                    'Stock',
                    '${product.stock} units',
                    statusColor: product.isLowStock
                        ? AppTheme.errorColor
                        : AppTheme.successColor,
                  ),
                  const Divider(height: 24),

                  // SKU
                  if (product.sku != null)
                    _buildInfoRow(context, 'SKU', product.sku!),
                  if (product.sku != null) const Divider(height: 24),

                  // Barcode
                  if (product.barcode != null)
                    _buildInfoRow(context, 'Barcode', product.barcode!),
                  if (product.barcode != null) const Divider(height: 24),

                  // Category
                  if (product.category != null)
                    _buildInfoRow(context, 'Category', product.category!),
                  if (product.category != null) const Divider(height: 24),

                  // Status
                  _buildInfoRow(
                    context,
                    'Status',
                    product.isActive ? 'Active' : 'Inactive',
                    statusColor:
                        product.isActive ? AppTheme.successColor : AppTheme.errorColor,
                  ),
                  const Divider(height: 24),

                  // Description
                  if (product.description.isNotEmpty) ...[
                    Text(
                      'Description',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      product.description,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 24),
                  ],

                  // Dates
                  Text(
                    'Created: ${_formatDate(product.createdAt)}',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppTheme.textLightColor,
                        ),
                  ),
                  if (product.updatedAt != null)
                    Text(
                      'Updated: ${_formatDate(product.updatedAt!)}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppTheme.textLightColor,
                          ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Consumer<CartProvider>(
            builder: (context, cartProvider, _) {
              final isInCart = cartProvider.isInCart(product.id);
              
              return ElevatedButton(
                onPressed: product.stock > 0
                    ? () {
                        try {
                          cartProvider.addItem(product);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('${product.name} added to cart'),
                              backgroundColor: AppTheme.successColor,
                              duration: const Duration(seconds: 2),
                            ),
                          );
                        } catch (e) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(e.toString()),
                              backgroundColor: AppTheme.errorColor,
                            ),
                          );
                        }
                      }
                    : null,
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  backgroundColor: isInCart ? AppTheme.successColor : AppTheme.primaryColor,
                ),
                child: Text(
                  product.stock > 0
                      ? (isInCart ? 'Add More to Cart' : 'Add to Cart')
                      : 'Out of Stock',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _buildInfoRow(BuildContext context, String label, String value,
      {Color? statusColor}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w500,
              ),
        ),
        Text(
          value,
          style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: statusColor,
                fontWeight: statusColor != null ? FontWeight.bold : null,
              ),
        ),
      ],
    );
  }

  String _formatDate(DateTime date) {
    return '${date.day}/${date.month}/${date.year}';
  }
}
