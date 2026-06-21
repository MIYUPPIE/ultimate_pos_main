"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DollarSign,
  Package,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
  AlertTriangle,
} from "lucide-react";
import { apiService } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { Sale, Inventory, Product } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";

interface DashboardStats {
  products: number;
  categories: number;
  annual_earnings: string;
  monthly_earnings: string;
  avg_month: string;
  today_sales: string;
  low_stock_items: number;
  total_customers: number;
  top_products: Record<string, { name: string; quantity: number }>;
}

export default function DashboardPage() {
  // Fetch dashboard stats
  const { data: stats, loading: statsLoading } = useApi<DashboardStats>(
    () => apiService.get("/pos/dashboard/"),
    []
  );

  // Fetch recent sales (last 5)
  const { data: recentSales, loading: salesLoading } = useApi<Sale[]>(
    () => apiService.get("/sales/?ordering=-created_at&limit=5"),
    []
  );

  // Fetch low stock items
  const { data: lowStockItems, loading: lowStockLoading } = useApi<Inventory[]>(
    () => apiService.get("/inventory/?low_stock=true&limit=3"),
    []
  );

  // Calculate time ago
  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return `${seconds} seconds ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Welcome back! Here's what's happening with your business today.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Today's Revenue */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Sales</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="animate-pulse h-8 bg-gray-200 rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {stats?.today_sales ? formatNaira(parseFloat(stats.today_sales)) : formatNaira(0)}
                  </div>
                  <p className="text-xs text-muted-foreground">Revenue from today</p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Annual Earnings */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Annual Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="animate-pulse h-8 bg-gray-200 rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {stats?.annual_earnings ? formatNaira(parseFloat(stats.annual_earnings)) : formatNaira(0)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Avg: {stats?.avg_month ? formatNaira(parseFloat(stats.avg_month)) : formatNaira(0)}/month
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Total Customers */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="animate-pulse h-8 bg-gray-200 rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.total_customers || 0}</div>
                  <p className="text-xs text-muted-foreground">Registered customers</p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Products in Stock */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="animate-pulse h-8 bg-gray-200 rounded"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.products || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.categories || 0} categories
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {/* Recent Sales */}
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Recent Sales</CardTitle>
              <CardDescription>
                Latest transactions from your store
              </CardDescription>
            </CardHeader>
            <CardContent>
              {salesLoading ? (
                <div className="space-y-4">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center justify-between">
                      <div className="space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-32"></div>
                        <div className="h-3 bg-gray-200 rounded w-24"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-20"></div>
                    </div>
                  ))}
                </div>
              ) : recentSales && recentSales.length > 0 ? (
                <div className="space-y-4">
                  {recentSales.map((sale) => (
                    <Link 
                      key={sale.id}
                      href={`/sales/${sale.id}`}
                      className="flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-900 p-2 rounded-lg transition-colors"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">
                          {sale.customer_details 
                            ? `${sale.customer_details.first_name} ${sale.customer_details.last_name || ''}`.trim()
                            : 'Walk-in Customer'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {getTimeAgo(sale.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={sale.receipt_is_printed ? "default" : "secondary"}>
                          {sale.receipt_is_printed ? "Completed" : "Pending"}
                        </Badge>
                        <div className="text-sm font-medium">
                          {formatNaira(sale.grand_total || 0)}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">No recent sales</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions & Top Products */}
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks you can perform</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Link href="/pos">
                  <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer transition-colors">
                    <div>
                      <p className="text-sm font-medium">New Sale</p>
                      <p className="text-xs text-muted-foreground">
                        Process a new transaction
                      </p>
                    </div>
                    <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
                <Link href="/products/add">
                  <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer transition-colors">
                    <div>
                      <p className="text-sm font-medium">Add Product</p>
                      <p className="text-xs text-muted-foreground">
                        Add new product to inventory
                      </p>
                    </div>
                    <Package className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
                <Link href="/customers/add">
                  <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer transition-colors">
                    <div>
                      <p className="text-sm font-medium">Add Customer</p>
                      <p className="text-xs text-muted-foreground">
                        Register a new customer
                      </p>
                    </div>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>

                {/* Top Products Section */}
                {stats?.top_products && Object.keys(stats.top_products).length > 0 && (
                  <div className="pt-3 border-t">
                    <h4 className="text-sm font-semibold mb-2">Top Products</h4>
                    <div className="space-y-2">
                      {Object.entries(stats.top_products).map(([id, product]) => (
                        <div key={id} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground truncate flex-1">{product.name}</span>
                          <Badge variant="secondary">{product.quantity} sold</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Low Stock Alert */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <span>Low Stock Alert</span>
              {stats && stats.low_stock_items > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {stats.low_stock_items}
                </Badge>
              )}
            </CardTitle>
            <CardDescription>Products that need restocking</CardDescription>
          </CardHeader>
          <CardContent>
            {lowStockLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse flex items-center justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                  </div>
                ))}
              </div>
            ) : lowStockItems && lowStockItems.length > 0 ? (
              <div className="space-y-3">
                {lowStockItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/stock/${item.id}`}
                    className="flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-900 p-2 rounded-lg transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {item.product_details?.name || `Product #${item.product}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Only {item.quantity} items left • Alert at {item.alert_quantity}
                      </p>
                    </div>
                    <Badge variant="destructive">Low Stock</Badge>
                  </Link>
                ))}
                {stats && stats.low_stock_items > 3 && (
                  <Link 
                    href="/stock"
                    className="block text-center text-sm text-blue-600 hover:underline pt-2"
                  >
                    View all {stats.low_stock_items} low stock items →
                  </Link>
                )}
              </div>
            ) : (
              <div className="text-center py-6">
                <Package className="mx-auto h-12 w-12 text-green-600 mb-2" />
                <p className="text-sm font-medium text-green-600">All products well stocked!</p>
                <p className="text-xs text-muted-foreground">No items below alert quantity</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Nigerian Business Context */}
        <Card className="bg-green-50 dark:bg-green-950 border-green-200">
          <CardContent className="pt-6">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <span>🇳🇬</span>
              <span>Nigerian Business Dashboard</span>
            </h3>
            <p className="text-sm text-muted-foreground mb-3">
              All revenue displayed in Nigerian Naira (₦). Track your business performance with real-time data.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="flex flex-col">
                <span className="font-medium">Currency</span>
                <span className="text-muted-foreground">Nigerian Naira (₦)</span>
              </div>
              <div className="flex flex-col">
                <span className="font-medium">VAT Rate</span>
                <span className="text-muted-foreground">7.5%</span>
              </div>
              <div className="flex flex-col">
                <span className="font-medium">Data Period</span>
                <span className="text-muted-foreground">Current Year</span>
              </div>
              <div className="flex flex-col">
                <span className="font-medium">Updates</span>
                <span className="text-muted-foreground">Real-time</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
