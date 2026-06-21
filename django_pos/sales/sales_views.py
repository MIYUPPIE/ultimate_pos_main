from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import datetime, timedelta
from decimal import Decimal

from sales.models import Sale, SaleItem, Receipt
from sales.serializers import SaleSerializer, ReceiptSerializer, SaleDetailSerializer
from pos.permissions import IsCashier, IsBranchManager, IsFinanceManager, IsAdmin


class SaleViewSet(viewsets.ModelViewSet):
    """
    ViewSet for sales management with role-based permissions
    """
    queryset = Sale.objects.all()
    serializer_class = SaleSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'sale_number'

    def get_queryset(self):
        """Filter sales based on user role and branch"""
        user = self.request.user
        queryset = Sale.objects.all()

        # Restrict access based on role
        if user.role == 'Cashier':
            # Cashiers can only see their own sales
            queryset = queryset.filter(cashier=user)
        elif user.role == 'BranchManager':
            # Branch managers can see sales from their branch
            queryset = queryset.filter(branch=user.branch)
        elif user.role == 'InventoryManager':
            # Inventory managers can see all sales (read-only)
            pass
        elif user.role == 'FinanceManager':
            # Finance managers can see all sales
            pass
        elif user.role != 'Admin':
            # Others cannot see sales
            queryset = queryset.none()

        return queryset

    def get_serializer_class(self):
        """Use detailed serializer for retrieve"""
        if self.action == 'retrieve':
            return SaleDetailSerializer
        return SaleSerializer

    def perform_create(self, serializer):
        """Create sale with current user as cashier"""
        user = self.request.user
        
        # Only cashiers can create sales
        if not user.has_permission('make_sales'):
            raise permissions.PermissionDenied("You don't have permission to create sales")
        
        # Generate sale number
        today = datetime.now().strftime('%Y%m%d')
        last_sale = Sale.objects.filter(
            sale_number__startswith=today,
            branch=user.branch
        ).order_by('-created_at').first()
        
        if last_sale:
            last_number = int(last_sale.sale_number.split('-')[-1])
            new_number = last_number + 1
        else:
            new_number = 1
        
        sale_number = f"{today}-{user.branch.code}-{new_number:05d}"
        
        serializer.save(
            cashier=user,
            branch=user.branch,
            sale_number=sale_number,
            status='completed'
        )

    def perform_update(self, serializer):
        """Update sale with restrictions"""
        sale = self.get_object()
        user = self.request.user

        # Only allow updates to pending sales
        if sale.status != 'pending':
            raise permissions.PermissionDenied("Cannot update completed or cancelled sales")

        # Check permission
        if sale.cashier != user and user.role not in ['BranchManager', 'Admin']:
            raise permissions.PermissionDenied("You can only update your own sales")

        serializer.save()

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def print_receipt(self, request, sale_number=None):
        """
        Print receipt for a sale
        """
        sale = self.get_object()
        user = request.user

        # Check permission to print
        if not user.has_permission('print_receipt'):
            return Response(
                {'detail': "You don't have permission to print receipts"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Create receipt record
        receipt_number = f"RCP-{sale.id}-{sale.print_count + 1}"
        receipt = Receipt.objects.create(
            sale=sale,
            receipt_number=receipt_number,
            printed_by=user,
            receipt_type='original' if sale.print_count == 0 else 'reprint',
            printer_name=request.data.get('printer_name')
        )

        # Mark sale as printed
        sale.mark_as_printed(user)

        return Response({
            'receipt_number': receipt.receipt_number,
            'sale_number': sale.sale_number,
            'print_count': sale.print_count,
            'message': 'Receipt printed successfully'
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def receipt_data(self, request, sale_number=None):
        """
        Get detailed receipt data for printing
        """
        sale = self.get_object()
        serializer = SaleDetailSerializer(sale)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def refund(self, request, sale_number=None):
        """
        Create refund for a sale
        """
        sale = self.get_object()
        user = request.user

        # Check permission
        if not user.has_permission('process_refunds'):
            return Response(
                {'detail': "You don't have permission to process refunds"},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if sale can be refunded
        if not sale.can_be_refunded():
            return Response(
                {'detail': 'Sale cannot be refunded (30-day limit or already refunded)'},
                status=status.HTTP_400_BAD_REQUEST
            )

        refund_amount = request.data.get('amount', sale.total_amount)
        reason = request.data.get('reason', '')

        sale.status = 'refunded'
        sale.notes = f"Refunded: {reason}"
        sale.save()

        return Response({
            'sale_number': sale.sale_number,
            'refund_amount': float(refund_amount),
            'status': 'refunded',
            'message': 'Sale refunded successfully'
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def daily_sales(self, request):
        """
        Get daily sales summary for authenticated user
        """
        user = request.user
        today = timezone.now().date()

        sales = self.get_queryset().filter(
            created_at__date=today
        )

        total_sales = sales.count()
        total_revenue = sum(s.total_amount for s in sales)
        total_items = sum(s.items.count() for s in sales)

        return Response({
            'date': today,
            'total_sales': total_sales,
            'total_revenue': float(total_revenue),
            'total_items': total_items,
            'average_transaction': float(total_revenue / total_sales) if total_sales > 0 else 0,
            'sales': SaleSerializer(sales, many=True).data
        })

    @action(detail=False, methods=['get'])
    def branch_sales(self, request):
        """
        Get sales for authenticated user's branch
        """
        user = request.user
        
        if not user.branch:
            return Response(
                {'detail': 'User not assigned to a branch'},
                status=status.HTTP_400_BAD_REQUEST
            )

        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')

        sales = Sale.objects.filter(branch=user.branch)

        if date_from:
            sales = sales.filter(created_at__gte=date_from)
        if date_to:
            sales = sales.filter(created_at__lte=date_to)

        return Response({
            'branch': str(user.branch),
            'total_sales': sales.count(),
            'total_revenue': float(sum(s.total_amount for s in sales)),
            'sales': SaleSerializer(sales, many=True).data
        })


class ReceiptViewSet(viewsets.ModelViewSet):
    """
    ViewSet for receipt management
    """
    queryset = Receipt.objects.all()
    serializer_class = ReceiptSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'receipt_number'

    def get_queryset(self):
        """Filter receipts based on user role"""
        user = self.request.user
        queryset = Receipt.objects.all()

        if user.role == 'Cashier':
            # Cashiers can only see receipts they printed
            queryset = queryset.filter(printed_by=user)
        elif user.role == 'BranchManager':
            # Branch managers can see receipts from their branch
            queryset = queryset.filter(sale__branch=user.branch)
        elif user.role not in ['FinanceManager', 'Admin']:
            queryset = queryset.none()

        return queryset

    @action(detail=False, methods=['get'])
    def print_history(self, request):
        """
        Get print history for current user
        """
        user = request.user
        receipts = self.get_queryset().filter(printed_by=user)

        return Response({
            'total_printed': receipts.count(),
            'today_printed': receipts.filter(
                printed_at__date=timezone.now().date()
            ).count(),
            'receipts': ReceiptSerializer(receipts[:20], many=True).data
        })
