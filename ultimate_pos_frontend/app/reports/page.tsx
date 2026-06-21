"use client";

import { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Calendar,
  DollarSign,
  Download,
  FileText,
  PieChart,
  ShoppingCart,
  TrendingUp,
  Users,
  Package,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { apiService } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatNaira } from "@/lib/nigerian-utils";

// Types
interface DashboardStats {
  today_sales: number;
  annual_revenue: number;
  total_customers: number;
  products_count: number;
}

interface Sale {
  id: number;
  sale_id: string;
  customer: any;
  grand_total: string;
  created_at: string;
}

interface Product {
  id: number;
  name: string;
  price: string;
  stock: number;
  category: any;
}

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
}

interface Inventory {
  id: number;
  product: Product;
  quantity: number;
  alert_level: number;
}

export default function ReportsPage() {
  // Fetch dashboard stats
  const { data: dashboardStats, loading: statsLoading } = useApi<DashboardStats>(
    () => apiService.get("/pos/dashboard/"),
    []
  );

  // Fetch recent sales
  const { data: recentSales, loading: salesLoading } = useApi<Sale[]>(
    () => apiService.get("/sales/?ordering=-created_at&limit=20"),
    []
  );

  // Fetch all products for top sellers analysis
  const { data: products, loading: productsLoading } = useApi<Product[]>(
    () => apiService.get("/products/"),
    []
  );

  // Fetch customers
  const { data: customers, loading: customersLoading } = useApi<Customer[]>(
    () => apiService.get("/customers/"),
    []
  );

  // Fetch low stock items
  const { data: lowStockItems, loading: inventoryLoading } = useApi<Inventory[]>(
    () => apiService.get("/inventory/?low_stock=true"),
    []
  );

  // Calculate top selling products from recent sales
  const getTopProducts = () => {
    if (!recentSales || recentSales.length === 0) return [];
    
    // In a real scenario, this would come from sale items
    // For now, we'll return top products by stock movement
    if (!products) return [];
    
    return products
      .sort((a, b) => parseFloat(b.price) * (100 - b.stock) - parseFloat(a.price) * (100 - a.stock))
      .slice(0, 5)
      .map(product => ({
        name: product.name,
        sales: 100 - product.stock,
        revenue: formatNaira(parseFloat(product.price) * (100 - product.stock)),
        category: product.category?.name || "Uncategorized"
      }));
  };

  const topProducts = getTopProducts();

  // Calculate metrics
  const todaySales = dashboardStats?.today_sales || 0;
  const annualRevenue = dashboardStats?.annual_revenue || 0;
  const totalCustomers = dashboardStats?.total_customers || 0;
  const totalProducts = dashboardStats?.products_count || 0;

  // Calculate weekly sales (last 7 days from recent sales)
  const weeklySales = recentSales
    ? recentSales
        .filter(sale => {
          const saleDate = new Date(sale.created_at);
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return saleDate >= weekAgo;
        })
        .reduce((sum, sale) => sum + parseFloat(sale.grand_total), 0)
    : 0;

  // Calculate monthly sales (last 30 days)
  const monthlySales = recentSales
    ? recentSales
        .filter(sale => {
          const saleDate = new Date(sale.created_at);
          const monthAgo = new Date();
          monthAgo.setDate(monthAgo.getDate() - 30);
          return saleDate >= monthAgo;
        })
        .reduce((sum, sale) => sum + parseFloat(sale.grand_total), 0)
    : 0;

  const salesReports = [
    {
      id: "RPT-001",
      title: "Today's Sales",
      description: "Sales performance for today",
      type: "Sales",
      value: formatNaira(todaySales),
      count: recentSales?.filter(s => {
        const saleDate = new Date(s.created_at);
        const today = new Date();
        return saleDate.toDateString() === today.toDateString();
      }).length || 0,
      trend: "up",
    },
    {
      id: "RPT-002",
      title: "Weekly Revenue",
      description: "Revenue for the last 7 days",
      type: "Revenue",
      value: formatNaira(weeklySales),
      count: recentSales?.filter(s => {
        const saleDate = new Date(s.created_at);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return saleDate >= weekAgo;
      }).length || 0,
      trend: "up",
    },
    {
      id: "RPT-003",
      title: "Total Customers",
      description: "Registered customers in system",
      type: "Customers",
      value: totalCustomers.toString(),
      count: totalCustomers,
      trend: "up",
    },
    {
      id: "RPT-004",
      title: "Low Stock Items",
      description: "Products below alert level",
      type: "Inventory",
      value: (lowStockItems?.length || 0).toString(),
      count: lowStockItems?.length || 0,
      trend: lowStockItems && lowStockItems.length > 0 ? "down" : "up",
    },
  ];

  const isLoading = statsLoading || salesLoading || productsLoading || customersLoading;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              Reports & Analytics
            </h2>
            <p className="text-muted-foreground">
              Business insights and performance analytics
            </p>
          </div>
          <Button>
            <FileText className="mr-2 h-4 w-4" />
            Generate Report
          </Button>
        </div>

        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {salesReports.map((report) => {
            const Icon =
              report.type === "Sales"
                ? ShoppingCart
                : report.type === "Revenue"
                ? DollarSign
                : report.type === "Customers"
                ? Users
                : BarChart;

            return (
              <Card key={report.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {report.title}
                  </CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="space-y-2">
                      <div className="h-8 w-32 bg-muted animate-pulse rounded" />
                      <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                    </div>
                  ) : (
                    <>
                      <div className="text-2xl font-bold">{report.value}</div>
                      <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                        {report.trend === "up" ? (
                          <TrendingUp className="h-3 w-3 text-green-500" />
                        ) : (
                          <TrendingUp className="h-3 w-3 text-red-500 rotate-180" />
                        )}
                        <span>
                          {report.count} {report.type === "Customers" ? "customers" : report.type === "Inventory" ? "items" : "transactions"}
                        </span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Top Products */}
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart className="h-5 w-5" />
                <span>Top Selling Products</span>
              </CardTitle>
              <CardDescription>
                Best performing products this month
              </CardDescription>
            </CardHeader>
            <CardContent>
              {productsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="h-8 w-8 bg-muted animate-pulse rounded-full" />
                        <div className="space-y-2">
                          <div className="h-4 w-32 bg-muted animate-pulse rounded" />
                          <div className="h-3 w-20 bg-muted animate-pulse rounded" />
                        </div>
                      </div>
                      <div className="h-4 w-16 bg-muted animate-pulse rounded" />
                    </div>
                  ))}
                </div>
              ) : topProducts.length > 0 ? (
                <div className="space-y-4">
                  {topProducts.map((product, index) => (
                    <div
                      key={product.name}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-sm font-medium text-primary">
                          {index + 1}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{product.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {product.sales} units • {product.category}
                          </p>
                        </div>
                      </div>
                      <div className="text-sm font-medium">{product.revenue}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Package className="h-12 w-12 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">No product data available</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <PieChart className="h-5 w-5" />
                <span>Quick Reports</span>
              </CardTitle>
              <CardDescription>Generate common reports</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button variant="outline" className="w-full justify-start">
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Sales Summary
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Users className="mr-2 h-4 w-4" />
                  Customer Report
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <BarChart className="mr-2 h-4 w-4" />
                  Inventory Analysis
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <DollarSign className="mr-2 h-4 w-4" />
                  Financial Report
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Calendar className="mr-2 h-4 w-4" />
                  Monthly Overview
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Sales Transactions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <ShoppingCart className="h-5 w-5" />
              <span>Recent Sales Transactions</span>
            </CardTitle>
            <CardDescription>
              Latest sales activities in the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            {salesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 bg-muted animate-pulse rounded-lg" />
                      <div className="space-y-2">
                        <div className="h-4 w-32 bg-muted animate-pulse rounded" />
                        <div className="h-3 w-48 bg-muted animate-pulse rounded" />
                      </div>
                    </div>
                    <div className="h-6 w-20 bg-muted animate-pulse rounded" />
                  </div>
                ))}
              </div>
            ) : recentSales && recentSales.length > 0 ? (
              <div className="space-y-4">
                {recentSales.slice(0, 10).map((sale) => {
                  const saleDate = new Date(sale.created_at);
                  const customerName = sale.customer?.name || "Walk-in Customer";
                  
                  return (
                    <div
                      key={sale.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                      onClick={() => window.location.href = `/sales/${sale.id}`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                          <ShoppingCart className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h4 className="text-sm font-medium">Sale #{sale.sale_id}</h4>
                          <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                            <span>{customerName}</span>
                            <span>•</span>
                            <span>{saleDate.toLocaleDateString('en-NG')}</span>
                            <span>•</span>
                            <span>{saleDate.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Badge variant="default">Completed</Badge>
                        <span className="text-sm font-bold">{formatNaira(parseFloat(sale.grand_total))}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">No sales transactions found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Start making sales to see transaction history
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
