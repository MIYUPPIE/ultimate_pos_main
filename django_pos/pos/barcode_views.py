"""
Barcode Scanner Views
Handles barcode scanning for product lookup and quick add to cart
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from products.models import Product
from inventory.models import Inventory
from products.serializers import ProductSerializer


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def scan_barcode(request):
    """
    Scan a barcode and return product details
    POST /api/pos/scan-barcode/
    
    Request body:
    {
        "barcode": "1234567890",
        "sku": "optional-sku"
    }
    
    Response:
    {
        "success": true,
        "product": {...},
        "inventory": {...},
        "message": "Product found"
    }
    """
    try:
        barcode = request.data.get('barcode', '').strip()
        sku = request.data.get('sku', '').strip()

        if not barcode and not sku:
            return Response(
                {
                    "success": False,
                    "message": "Barcode or SKU is required",
                    "error": "MISSING_CODE"
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Try to find product by barcode first, then by SKU
        product = None
        
        if barcode:
            product = Product.objects.filter(
                barcode=barcode,
                status="ACTIVE"
            ).first()

        if not product and sku:
            product = Product.objects.filter(
                get_sku=sku,
                status="ACTIVE"
            ).first()

        if not product:
            return Response(
                {
                    "success": False,
                    "message": "Product not found",
                    "error": "PRODUCT_NOT_FOUND"
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # Get inventory info if tracking is enabled
        inventory_data = None
        if product.track_inventory:
            inventory = Inventory.objects.filter(product=product).first()
            if inventory:
                inventory_data = {
                    "quantity": inventory.quantity,
                    "low_stock_level": inventory.low_stock_level,
                    "is_low_stock": inventory.quantity <= inventory.low_stock_level,
                    "reorder_quantity": inventory.reorder_quantity,
                }

        return Response(
            {
                "success": True,
                "product": ProductSerializer(product).data,
                "inventory": inventory_data,
                "message": "Product found successfully"
            },
            status=status.HTTP_200_OK
        )

    except Exception as e:
        return Response(
            {
                "success": False,
                "message": f"Error scanning barcode: {str(e)}",
                "error": "SCAN_ERROR"
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_products_by_barcode(request):
    """
    Search for products by barcode, SKU, or name
    GET /api/pos/search-products/?q=search_term&type=barcode|sku|name
    
    Query parameters:
    - q: Search query (required)
    - type: Type of search - barcode, sku, name, or all (default: all)
    - limit: Max results (default: 10)
    
    Response:
    {
        "results": [...],
        "count": 5,
        "message": "5 products found"
    }
    """
    try:
        query = request.query_params.get('q', '').strip()
        search_type = request.query_params.get('type', 'all')
        limit = int(request.query_params.get('limit', 10))

        if not query:
            return Response(
                {
                    "results": [],
                    "count": 0,
                    "message": "Search query is required"
                },
                status=status.HTTP_200_OK
            )

        if len(query) < 2:
            return Response(
                {
                    "results": [],
                    "count": 0,
                    "message": "Search query must be at least 2 characters"
                },
                status=status.HTTP_200_OK
            )

        # Build query
        products = Product.objects.filter(status="ACTIVE")

        if search_type == 'barcode':
            products = products.filter(barcode__icontains=query)
        elif search_type == 'sku':
            products = products.filter(get_sku__icontains=query)
        elif search_type == 'name':
            products = products.filter(name__icontains=query)
        else:  # all
            from django.db.models import Q
            products = products.filter(
                Q(barcode__icontains=query) |
                Q(get_sku__icontains=query) |
                Q(name__icontains=query) |
                Q(description__icontains=query)
            )

        products = products.order_by('-created_at')[:limit]

        return Response(
            {
                "results": ProductSerializer(products, many=True).data,
                "count": products.count(),
                "message": f"{products.count()} products found"
            },
            status=status.HTTP_200_OK
        )

    except ValueError:
        return Response(
            {
                "results": [],
                "count": 0,
                "message": "Invalid limit parameter"
            },
            status=status.HTTP_400_BAD_REQUEST
        )
    except Exception as e:
        return Response(
            {
                "results": [],
                "count": 0,
                "message": f"Error searching products: {str(e)}"
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def quick_add_product(request):
    """
    Quickly add a product to a sale/cart without full form
    POST /api/pos/quick-add-product/
    
    Request body:
    {
        "name": "Product Name",
        "price": 1500.00,
        "category": 1,
        "quantity": 5,
        "sku": "optional-sku",
        "barcode": "optional-barcode"
    }
    
    Response:
    {
        "success": true,
        "product": {...},
        "message": "Product created successfully"
    }
    """
    try:
        name = request.data.get('name', '').strip()
        price = request.data.get('price')
        category_id = request.data.get('category')
        barcode = request.data.get('barcode', '').strip()
        sku = request.data.get('sku', '').strip()

        # Validate required fields
        if not name:
            return Response(
                {
                    "success": False,
                    "message": "Product name is required",
                    "error": "MISSING_NAME"
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if price is None or price < 0:
            return Response(
                {
                    "success": False,
                    "message": "Valid price is required",
                    "error": "INVALID_PRICE"
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not category_id:
            return Response(
                {
                    "success": False,
                    "message": "Category is required",
                    "error": "MISSING_CATEGORY"
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if product with same barcode/SKU exists
        if barcode:
            if Product.objects.filter(barcode=barcode).exists():
                return Response(
                    {
                        "success": False,
                        "message": "Product with this barcode already exists",
                        "error": "BARCODE_EXISTS"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        if sku:
            if Product.objects.filter(get_sku=sku).exists():
                return Response(
                    {
                        "success": False,
                        "message": "Product with this SKU already exists",
                        "error": "SKU_EXISTS"
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Create product
        from products.models import Category
        
        category = get_object_or_404(Category, id=category_id, status="ACTIVE")

        product = Product.objects.create(
            name=name,
            description=f"Quick add product - {name}",
            price=float(price),
            category=category,
            status="ACTIVE",
            track_inventory=True,
            barcode=barcode if barcode else None,
        )

        # Set SKU if not provided
        if not sku:
            product.get_sku = f"{product.id:06d}"
            product.save()

        return Response(
            {
                "success": True,
                "product": ProductSerializer(product).data,
                "message": "Product created successfully"
            },
            status=status.HTTP_201_CREATED
        )

    except Exception as e:
        return Response(
            {
                "success": False,
                "message": f"Error creating product: {str(e)}",
                "error": "CREATION_ERROR"
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
