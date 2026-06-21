"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Edit, Package, MapPin, TrendingUp, AlertTriangle, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiService } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { Inventory } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";

export default function StockDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { data: inventory, loading } = useApi<Inventory>(
    () => apiService.get(`/inventory/${params.id}/`),
    [params.id]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!inventory) {
    return (
      <div className="container mx-auto p-6">
        <p className="text-center text-muted-foreground">Stock not found</p>
      </div>
    );
  }

  const isLowStock = inventory.quantity <= inventory.alert_quantity;
  const costPrice = parseFloat(inventory.cost_price);
  const sellingPrice = parseFloat(inventory.selling_price);
  const stockValue = inventory.quantity * costPrice;
  const potentialRevenue = inventory.quantity * sellingPrice;
  const potentialProfit = potentialRevenue - stockValue;
  const profitMargin = stockValue > 0 ? ((potentialProfit / stockValue) * 100).toFixed(1) : "0";

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <Link href="/stock">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Stock
          </Button>
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold">Stock Details</h1>
            <p className="text-muted-foreground">View inventory information</p>
          </div>
          <Link href={`/stock/${params.id}/edit`}>
            <Button>
              <Edit className="mr-2 h-4 w-4" />
              Edit Stock
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Stock Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Current Quantity</p>
                  <p className="text-3xl font-bold">{inventory.quantity}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Available</p>
                  <p className="text-3xl font-bold text-green-600">
                    {inventory.available_quantity || inventory.quantity}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reserved</p>
                  <p className="text-2xl font-semibold">{inventory.reserved_quantity || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Alert Level</p>
                  <p className="text-2xl font-semibold">{inventory.alert_quantity}</p>
                </div>
              </div>

              {isLowStock && (
                <div className="flex items-center gap-2 p-3 bg-orange-50 dark:bg-orange-950 border border-orange-200 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <p className="text-sm font-medium text-orange-600">Low Stock Alert - Restock Soon</p>
                </div>
              )}

              <div className="pt-4 border-t">
                <h3 className="font-semibold mb-3">Stock Levels</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Minimum Level</p>
                    <p className="font-medium">{inventory.minimum_stock_level || "Not set"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Maximum Level</p>
                    <p className="font-medium">{inventory.maximum_stock_level || "Not set"}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Pricing & Financial
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Cost Price</p>
                  <p className="text-2xl font-bold">{formatNaira(inventory.cost_price)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Selling Price</p>
                  <p className="text-2xl font-bold text-green-600">{formatNaira(inventory.selling_price)}</p>
                </div>
              </div>

              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between">
                  <p className="text-sm text-muted-foreground">Total Stock Value</p>
                  <p className="font-semibold">{formatNaira(stockValue)}</p>
                </div>
                <div className="flex justify-between">
                  <p className="text-sm text-muted-foreground">Potential Revenue</p>
                  <p className="font-semibold">{formatNaira(potentialRevenue)}</p>
                </div>
                <div className="flex justify-between">
                  <p className="text-sm text-muted-foreground">Potential Profit</p>
                  <p className="font-semibold text-green-600">{formatNaira(potentialProfit)}</p>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <p className="text-sm font-medium">Profit Margin</p>
                  <p className="font-bold text-green-600">{profitMargin}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {(inventory.location || inventory.warehouse || inventory.batch_number || inventory.supplier_sku) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location & Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {inventory.warehouse && (
                  <div>
                    <p className="text-sm text-muted-foreground">Warehouse</p>
                    <p className="font-medium">{inventory.warehouse}</p>
                  </div>
                )}
                {inventory.location && (
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium">{inventory.location}</p>
                  </div>
                )}
                {inventory.batch_number && (
                  <div>
                    <p className="text-sm text-muted-foreground">Batch Number</p>
                    <p className="font-medium">{inventory.batch_number}</p>
                  </div>
                )}
                {inventory.supplier_sku && (
                  <div>
                    <p className="text-sm text-muted-foreground">Supplier SKU</p>
                    <p className="font-medium">{inventory.supplier_sku}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Availability</p>
                <Badge variant={inventory.is_active ? "default" : "secondary"}>
                  {inventory.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
              {inventory.is_damaged && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Condition</p>
                  <Badge variant="destructive">Damaged</Badge>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-1">Stock Status</p>
                <Badge variant={isLowStock ? "destructive" : "default"}>
                  {isLowStock ? "Low Stock" : "In Stock"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {inventory.expiry_date && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Expiry
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Expiry Date</p>
                <p className="font-medium">
                  {new Date(inventory.expiry_date).toLocaleDateString("en-NG", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </CardContent>
            </Card>
          )}

          <Card className="bg-green-50 dark:bg-green-950 border-green-200">
            <CardHeader>
              <CardTitle className="text-sm">🇳🇬 Nigerian Context</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p>All prices in <strong>₦ (NGN)</strong></p>
              <p className="text-muted-foreground">Stock value and profit in Nigerian Naira</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
