import json
from datetime import timedelta
from decimal import Decimal

from django.db.models import (
    Sum,
    FloatField,
    F,
    Count,
    DecimalField,
    ExpressionWrapper,
)
from django.db.models.functions import Coalesce
from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated


from .serializers import NotificationsSerializer
from authentication.models import CustomUser
from company.models import Branch
from customers.models import Customer
from expenses.models import Expense
from inventory.models import Inventory
from pos.models import Notifications
from products.models import Product, Category
from sales.models import SaleItem, Sale
from rest_framework.views import APIView


def _sum_decimal(queryset, field_name):
    """Aggregate decimal values safely."""
    return queryset.aggregate(
        total=Coalesce(
            Sum(
                field_name,
                output_field=DecimalField(max_digits=16, decimal_places=2),
            ),
            Decimal("0"),
        )
    )["total"]


def _to_float(value):
    if value is None:
        return 0.0
    if isinstance(value, Decimal):
        return float(value)
    return float(value)


def _percentage_change(current, previous):
    previous = previous or Decimal("0")
    if previous == 0:
        return 100.0 if current > 0 else 0.0
    return round(float(((current - previous) / previous) * 100), 2)


def _trend_direction(current, previous):
    if current > previous:
        return "up"
    if current < previous:
        return "down"
    return "flat"


def _safe_divide(total, count):
    if not count:
        return Decimal("0")
    return total / count


def _serialize_sales(queryset, limit=4):
    entries = []
    for sale in queryset.select_related("customer").order_by("-created_at")[:limit]:
        customer_name = (
            sale.customer.get_full_name()
            if getattr(sale, "customer", None)
            else "Walk-in customer"
        )
        entries.append(
            {
                "id": sale.id,
                "customer": customer_name,
                "total": _to_float(getattr(sale, "total_amount", 0)),
                "status": sale.status,
                "created_at": sale.created_at.isoformat(),
            }
        )
    return entries


def _build_role_dashboard(user, today, global_stats):
    role = getattr(user, "role", "Cashier") or "Cashier"
    builders = {
        "Admin": _build_admin_dashboard,
        "BranchManager": _build_branch_dashboard,
        "FinanceManager": _build_finance_dashboard,
        "InventoryManager": _build_inventory_dashboard,
        "Cashier": _build_cashier_dashboard,
    }
    builder = builders.get(role, _build_cashier_dashboard)
    return builder(user, today, global_stats)


def _build_cashier_dashboard(user, today, _global_stats):
    yesterday = today - timedelta(days=1)
    sales_today = Sale.objects.filter(cashier=user, created_at__date=today)
    sales_yesterday = Sale.objects.filter(cashier=user, created_at__date=yesterday)

    today_total = _sum_decimal(sales_today, "total_amount")
    yesterday_total = _sum_decimal(sales_yesterday, "total_amount")
    today_transactions = sales_today.count()
    yesterday_transactions = sales_yesterday.count()

    pending_sales = sales_today.filter(status="pending").count()
    completed_sales = sales_today.filter(status="completed").count()
    avg_ticket = _safe_divide(today_total, today_transactions)
    avg_ticket_prev = _safe_divide(yesterday_total, yesterday_transactions)

    top_items = list(
        SaleItem.objects.filter(
            sales__cashier=user, sales__created_at__date=today
        )
        .values("product__name")
        .annotate(quantity=Sum("quantity"))
        .order_by("-quantity")[:3]
    )

    highlights = []
    for idx, item in enumerate(top_items, start=1):
        highlights.append(
            {
                "title": f"#{idx} {item['product__name']}",
                "value": item["quantity"],
                "status": "info",
                "description": "Units sold today",
            }
        )

    focus_list = [
        {
            "label": "Pending sales",
            "value": pending_sales,
            "meta": "Awaiting completion",
        },
        {
            "label": "Completed today",
            "value": completed_sales,
            "meta": "Finished transactions",
        },
    ]

    metrics = [
        {
            "id": "today_sales",
            "label": "Today's Sales",
            "value": _to_float(today_total),
            "format": "currency",
            "change": _percentage_change(today_total, yesterday_total),
            "trend": _trend_direction(today_total, yesterday_total),
            "description": "vs yesterday",
        },
        {
            "id": "transactions",
            "label": "Transactions",
            "value": today_transactions,
            "format": "number",
            "change": _percentage_change(
                Decimal(today_transactions), Decimal(yesterday_transactions)
            ),
            "trend": _trend_direction(today_transactions, yesterday_transactions),
            "description": "Receipts today",
        },
        {
            "id": "avg_ticket",
            "label": "Average Ticket",
            "value": _to_float(avg_ticket),
            "format": "currency",
            "change": _percentage_change(avg_ticket, avg_ticket_prev),
            "trend": _trend_direction(avg_ticket, avg_ticket_prev),
            "description": "Per sale",
        },
        {
            "id": "pending",
            "label": "Pending",
            "value": pending_sales,
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": "Need attention",
        },
    ]

    actions = [
        {
            "key": "start_sale",
            "label": "Start new sale",
            "description": "Open the POS register",
            "route": "/pos",
            "icon": "shopping-cart",
        },
        {
            "key": "pending_sales",
            "label": "Resume pending",
            "description": "Complete saved carts",
            "route": "/sales?status=pending",
            "icon": "rotate-cw",
        },
        {
            "key": "print_receipt",
            "label": "Print receipts",
            "description": "Review receipt history",
            "route": "/sales/receipts",
            "icon": "printer",
        },
    ]

    return {
        "title": "Point-of-sale focus",
        "subtitle": "Live snapshot of your shift",
        "metrics": metrics,
        "actions": actions,
        "highlights": highlights,
        "lists": {
            "recent_sales": _serialize_sales(sales_today),
            "focus": focus_list,
        },
    }


def _build_inventory_dashboard(user, today, _global_stats):
    branch = getattr(user, "branch", None)
    inventory_qs = Inventory.objects.all()
    if branch:
        inventory_qs = inventory_qs.filter(branch=branch)

    low_stock_qs = inventory_qs.filter(quantity__lte=F("alert_quantity"))
    out_of_stock = inventory_qs.filter(quantity__lte=0).count()
    expiring_soon = inventory_qs.filter(
        expiry_date__isnull=False,
        expiry_date__lte=today + timedelta(days=30),
    ).count()

    stock_value_expr = ExpressionWrapper(
        F("quantity") * F("cost_price"),
        output_field=DecimalField(max_digits=16, decimal_places=2),
    )
    stock_value = inventory_qs.aggregate(
        total=Coalesce(Sum(stock_value_expr), Decimal("0"))
    )["total"]

    critical_items = [
        {
            "label": item.product.name,
            "value": item.quantity,
            "meta": f"Alert at {item.alert_quantity}",
        }
        for item in low_stock_qs.select_related("product").order_by("quantity")[:5]
    ]

    metrics = [
        {
            "id": "low_stock",
            "label": "Low stock",
            "value": low_stock_qs.count(),
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": "Below alert level",
        },
        {
            "id": "out_stock",
            "label": "Out of stock",
            "value": out_of_stock,
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": "Needs replenishment",
        },
        {
            "id": "expiring",
            "label": "Expiring soon",
            "value": expiring_soon,
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": "Next 30 days",
        },
        {
            "id": "stock_value",
            "label": "Stock value",
            "value": _to_float(stock_value),
            "format": "currency",
            "change": 0.0,
            "trend": "flat",
            "description": "On-hand",
        },
    ]

    actions = [
        {
            "key": "restock",
            "label": "Restock items",
            "description": "Create a purchase order",
            "route": "/stock/restock",
            "icon": "truck",
        },
        {
            "key": "inventory_audit",
            "label": "Stock audit",
            "description": "Review adjustments",
            "route": "/stock/audit",
            "icon": "clipboard-list",
        },
        {
            "key": "new_product",
            "label": "Add product",
            "description": "Expand catalog",
            "route": "/products/add",
            "icon": "plus",
        },
    ]

    highlights = [
        {
            "title": "Critical SKUs",
            "value": len(critical_items),
            "status": "warning" if critical_items else "success",
            "description": "Need immediate action" if critical_items else "All good",
        }
    ]

    return {
        "title": "Inventory pulse",
        "subtitle": "Key stock signals",
        "metrics": metrics,
        "actions": actions,
        "highlights": highlights,
        "lists": {"focus": critical_items},
    }


def _build_branch_dashboard(user, today, _global_stats):
    branch = getattr(user, "branch", None)
    branch_filter = {}
    if branch:
        branch_filter["branch"] = branch

    start_of_month = today.replace(day=1)
    previous_month_end = start_of_month - timedelta(days=1)
    previous_month_start = previous_month_end.replace(day=1)

    branch_sales_today = Sale.objects.filter(created_at__date=today, **branch_filter)
    branch_sales_month = Sale.objects.filter(
        created_at__date__gte=start_of_month,
        created_at__date__lte=today,
        **branch_filter,
    )
    branch_sales_prev_month = Sale.objects.filter(
        created_at__date__gte=previous_month_start,
        created_at__date__lte=previous_month_end,
        **branch_filter,
    )

    today_total = _sum_decimal(branch_sales_today, "total_amount")
    month_total = _sum_decimal(branch_sales_month, "total_amount")
    prev_month_total = _sum_decimal(branch_sales_prev_month, "total_amount")

    team_qs = CustomUser.objects.filter(**branch_filter)
    team_size = team_qs.count()
    active_cashiers = team_qs.filter(role="Cashier", is_active=True).count()

    top_cashiers = list(
        branch_sales_month.values("cashier__first_name", "cashier__last_name")
        .annotate(total=Sum("total_amount"))
        .order_by("-total")[:3]
    )
    top_cashier_entries = [
        {
            "label": f"{entry['cashier__first_name'] or ''} {entry['cashier__last_name'] or ''}".strip()
            or "Unassigned",
            "value": _to_float(entry["total"]),
            "meta": "This month",
        }
        for entry in top_cashiers
    ]

    low_stock_items = list(
        Inventory.objects.filter(**branch_filter)
        .filter(quantity__lte=F("alert_quantity"))
        .select_related("product")
        .order_by("quantity")[:4]
    )
    low_stock_entries = [
        {
            "label": item.product.name,
            "value": item.quantity,
            "meta": f"Alert {item.alert_quantity}",
        }
        for item in low_stock_items
    ]

    metrics = [
        {
            "id": "branch_today",
            "label": "Today's sales",
            "value": _to_float(today_total),
            "format": "currency",
            "change": _percentage_change(today_total, prev_month_total),
            "trend": _trend_direction(today_total, prev_month_total),
            "description": "vs last month avg",
        },
        {
            "id": "branch_month",
            "label": "Month to date",
            "value": _to_float(month_total),
            "format": "currency",
            "change": _percentage_change(month_total, prev_month_total),
            "trend": _trend_direction(month_total, prev_month_total),
            "description": "vs last month",
        },
        {
            "id": "team_size",
            "label": "Team members",
            "value": team_size,
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": f"{active_cashiers} cashiers",
        },
        {
            "id": "low_stock_branch",
            "label": "Low stock",
            "value": len(low_stock_entries),
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": "Critical items",
        },
    ]

    actions = [
        {
            "key": "branch_report",
            "label": "View branch report",
            "description": "Export daily summary",
            "route": "/reports/branch",
            "icon": "file-text",
        },
        {
            "key": "assign_shift",
            "label": "Assign shifts",
            "description": "Manage cashier coverage",
            "route": "/settings/team",
            "icon": "users",
        },
        {
            "key": "branch_inventory",
            "label": "Inventory health",
            "description": "Review low stock",
            "route": "/stock",
            "icon": "package",
        },
    ]

    highlights = []
    if top_cashier_entries:
        highlights.append(
            {
                "title": "Top performer",
                "value": top_cashier_entries[0]["label"],
                "status": "success",
                "description": f"₦{top_cashier_entries[0]['value']:,} this month",
            }
        )

    return {
        "title": f"{branch.branch_name if branch else 'Branch'} overview",
        "subtitle": "Keep your outlet aligned",
        "metrics": metrics,
        "actions": actions,
        "highlights": highlights,
        "lists": {
            "team_leaders": top_cashier_entries,
            "focus": low_stock_entries,
        },
    }


def _build_finance_dashboard(_user, today, _global_stats):
    start_of_month = today.replace(day=1)
    previous_month_end = start_of_month - timedelta(days=1)
    previous_month_start = previous_month_end.replace(day=1)

    sales_month = Sale.objects.filter(
        created_at__date__gte=start_of_month, created_at__date__lte=today
    )
    sales_prev_month = Sale.objects.filter(
        created_at__date__gte=previous_month_start,
        created_at__date__lte=previous_month_end,
    )

    expenses_month = Expense.objects.filter(
        created_at__date__gte=start_of_month, created_at__date__lte=today
    )
    expenses_prev_month = Expense.objects.filter(
        created_at__date__gte=previous_month_start,
        created_at__date__lte=previous_month_end,
    )

    revenue_month = _sum_decimal(sales_month, "total_amount")
    revenue_prev_month = _sum_decimal(sales_prev_month, "total_amount")
    tax_month = _sum_decimal(sales_month, "tax_amount")
    expenses_total = _sum_decimal(expenses_month, "amount")
    expenses_prev_total = _sum_decimal(expenses_prev_month, "amount")
    profit = revenue_month - expenses_total

    sale_count = sales_month.count()
    avg_order_value = _safe_divide(revenue_month, sale_count)

    expense_breakdown = list(
        expenses_month.values("category__category_name")
        .annotate(total=Sum("amount"))
        .order_by("-total")[:5]
    )
    expense_entries = [
        {
            "label": item["category__category_name"] or "Uncategorized",
            "value": round(item["total"], 2) if item["total"] is not None else 0,
            "meta": "This month",
        }
        for item in expense_breakdown
    ]

    metrics = [
        {
            "id": "revenue",
            "label": "Revenue",
            "value": _to_float(revenue_month),
            "format": "currency",
            "change": _percentage_change(revenue_month, revenue_prev_month),
            "trend": _trend_direction(revenue_month, revenue_prev_month),
            "description": "Month to date",
        },
        {
            "id": "expenses",
            "label": "Expenses",
            "value": _to_float(expenses_total),
            "format": "currency",
            "change": _percentage_change(expenses_total, expenses_prev_total),
            "trend": _trend_direction(expenses_total, expenses_prev_total),
            "description": "Month to date",
        },
        {
            "id": "profit",
            "label": "Net profit",
            "value": _to_float(profit),
            "format": "currency",
            "change": 0.0,
            "trend": "up" if profit >= 0 else "down",
            "description": "Revenue - expenses",
        },
        {
            "id": "aov",
            "label": "Avg order value",
            "value": _to_float(avg_order_value),
            "format": "currency",
            "change": 0.0,
            "trend": "flat",
            "description": "Per sale",
        },
        {
            "id": "tax",
            "label": "Tax collected",
            "value": _to_float(tax_month),
            "format": "currency",
            "change": 0.0,
            "trend": "flat",
            "description": "Month to date",
        },
    ]

    actions = [
        {
            "key": "download_finance_report",
            "label": "Download statements",
            "description": "Export monthly finance report",
            "route": "/reports/financial",
            "icon": "download",
        },
        {
            "key": "manage_expenses",
            "label": "Review expenses",
            "description": "Categorize latest spend",
            "route": "/expenses",
            "icon": "credit-card",
        },
        {
            "key": "configure_tax",
            "label": "Tax settings",
            "description": "Ensure compliance",
            "route": "/settings/tax",
            "icon": "file-text",
        },
    ]

    highlights = [
        {
            "title": "Net margin",
            "value": f"{round((_safe_divide(profit, revenue_month) * 100) if revenue_month else Decimal('0'), 2)}%",
            "status": "success" if profit >= 0 else "danger",
            "description": "Profitability this month",
        }
    ]

    return {
        "title": "Financial health",
        "subtitle": "Revenue, expenses & tax",
        "metrics": metrics,
        "actions": actions,
        "highlights": highlights,
        "lists": {"expenses": expense_entries},
    }


def _build_admin_dashboard(_user, _today, global_stats):
    annual_total = global_stats.get("annual_total", Decimal("0"))
    monthly_totals = global_stats.get("monthly_totals", [])

    branch_count = Branch.objects.count()
    active_staff = CustomUser.objects.filter(is_active=True).count()
    new_staff_30 = CustomUser.objects.filter(
        date_joined__gte=timezone.now() - timedelta(days=30)
    ).count()

    role_distribution = list(
        CustomUser.objects.values("role").annotate(total=Count("id"))
    )
    role_entries = [
        {
            "label": entry["role"],
            "value": entry["total"],
            "meta": "Active users",
        }
        for entry in role_distribution
    ]

    top_branches = list(
        Sale.objects.values("branch__branch_name")
        .annotate(total=Sum("total_amount"))
        .order_by("-total")[:5]
    )
    branch_entries = [
        {
            "label": entry["branch__branch_name"] or "Unassigned",
            "value": _to_float(entry["total"]),
            "meta": "All time",
        }
        for entry in top_branches
    ]

    metrics = [
        {
            "id": "annual_revenue",
            "label": "Annual revenue",
            "value": _to_float(annual_total),
            "format": "currency",
            "change": 0.0,
            "trend": "flat",
            "description": "Year-to-date",
        },
        {
            "id": "avg_month",
            "label": "Avg monthly",
            "value": _to_float(
                _safe_divide(annual_total, len(monthly_totals) or 1)
            ),
            "format": "currency",
            "change": 0.0,
            "trend": "flat",
            "description": "12-month average",
        },
        {
            "id": "branches",
            "label": "Branches",
            "value": branch_count,
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": "Active locations",
        },
        {
            "id": "staff",
            "label": "Active staff",
            "value": active_staff,
            "format": "number",
            "change": 0.0,
            "trend": "flat",
            "description": f"{new_staff_30} joined last 30d",
        },
    ]

    actions = [
        {
            "key": "manage_users",
            "label": "Manage users",
            "description": "Invite or suspend team members",
            "route": "/settings/users",
            "icon": "shield",
        },
        {
            "key": "configure_branch",
            "label": "Configure branches",
            "description": "Update outlets & targets",
            "route": "/settings/branches",
            "icon": "map-pin",
        },
        {
            "key": "system_settings",
            "label": "System settings",
            "description": "Taxes, payments & more",
            "route": "/settings/system",
            "icon": "settings",
        },
    ]

    highlights = []
    if branch_entries:
        highlights.append(
            {
                "title": "Best branch",
                "value": branch_entries[0]["label"],
                "status": "success",
                "description": f"₦{branch_entries[0]['value']:,} total",
            }
        )

    return {
        "title": "Executive summary",
        "subtitle": "Company-wide view",
        "metrics": metrics,
        "actions": actions,
        "highlights": highlights,
        "lists": {
            "roles": role_entries,
            "top_branches": branch_entries,
        },
    }


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard(request) -> Response:
    """
    Dashboard view to get various statistics.
    """
    now = timezone.now()
    today = now.date()
    year = today.year

    monthly_totals_decimal = []
    monthly_earnings = []

    for month in range(1, 13):
        month_total = _sum_decimal(
            Sale.objects.filter(created_at__year=year, created_at__month=month),
            "total_amount",
        )
        monthly_totals_decimal.append(month_total)
        monthly_earnings.append(_to_float(month_total))

    annual_total = sum(monthly_totals_decimal, Decimal("0"))
    annual_earnings = format(_to_float(annual_total), ".2f")
    avg_month = (
        format(_to_float(annual_total) / 12, ".2f")
        if monthly_totals_decimal
        else "0.00"
    )

    today_sales_decimal = _sum_decimal(
        Sale.objects.filter(created_at__date=today), "total_amount"
    )
    today_sales = format(_to_float(today_sales_decimal), ".2f")

    low_stock_items = Inventory.objects.filter(
        quantity__lte=F("alert_quantity")
    ).count()
    total_customers = Customer.objects.count()

    top_items = (
        SaleItem.objects.values("product_id", "product__name")
        .annotate(quantity=Sum("quantity"))
        .order_by("-quantity")[:3]
    )
    top_prods = {
        str(item["product_id"]): {
            "name": item["product__name"],
            "quantity": item["quantity"],
        }
        for item in top_items
    }

    global_stats = {
        "annual_total": annual_total,
        "monthly_totals": monthly_totals_decimal,
        "today_total": today_sales_decimal,
    }

    role_dashboard = _build_role_dashboard(request.user, today, global_stats)

    context = {
        "products": Product.objects.count(),
        "categories": Category.objects.count(),
        "annual_earnings": annual_earnings,
        "monthly_earnings": json.dumps(monthly_earnings),
        "avg_month": avg_month,
        "today_sales": today_sales,
        "low_stock_items": low_stock_items,
        "total_customers": total_customers,
        "top_products": top_prods,
        "role": getattr(request.user, "role", "Cashier"),
        "role_dashboard": role_dashboard,
    }
    return Response(context)


class NotificationsView(APIView):

    def get_object(self, id):
        return get_object_or_404(Notifications, id=id, user=self.request.user)

    def get(self, request, id=None):
        if id:
            notification = self.get_object(id)
            notification.read = True
            notification.save()
            return Response(
                NotificationsSerializer(notification).data,
            )
        else:
            notifications = Notifications.objects.filter(
                read=False, user=request.user
            ).order_by("date")
            return Response(
                NotificationsSerializer(notifications, many=True).data,
            )

    def post(self, request):
        serializer = NotificationsSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=201)
        return Response(serializer.errors, status=400)

    def put(self, request, id):
        notification = self.get_object(id)
        serializer = NotificationsSerializer(
            notification, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)
