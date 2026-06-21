"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Package, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Product, Branch } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";
import { toast } from "sonner";

export default function AddStockPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    product: "",
    quantity: "",
    alert_quantity: "10",
    branch: "",
    cost_price: "",
    selling_price: "",
    minimum_stock_level: "10",
    maximum_stock_level: "",
    location: "",
    warehouse: "",
    batch_number: "",
    supplier_sku: "",
    notes: "",
  });

  const { data: products } = useApi<Product[]>(
    () => apiService.get("/products/"),
    []
  );

  const { data: branches } = useApi<Branch[]>(
    () => apiService.get("/branch/"),
    []
  );

  const { mutate: createInventory, loading: creating } = useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.product) {
      toast.error("Please select a product");
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (isNaN(quantity) || quantity < 0) {
      toast.error("Please enter a valid quantity");
      return;
    }

    const inventoryData = {
      product: parseInt(formData.product),
      quantity: quantity,
      alert_quantity: parseFloat(formData.alert_quantity) || 10,
      branch: formData.branch ? parseInt(formData.branch) : null,
      cost_price: parseFloat(formData.cost_price) || 0,
      selling_price: parseFloat(formData.selling_price) || 0,
      reserved_quantity: 0,
      available_quantity: quantity,
      minimum_stock_level: parseInt(formData.minimum_stock_level) || 10,
      maximum_stock_level: formData.maximum_stock_level ? parseInt(formData.maximum_stock_level) : null,
      location: formData.location,
      warehouse: formData.warehouse,
      batch_number: formData.batch_number,
      supplier_sku: formData.supplier_sku,
      is_active: true,
    };

    await createInventory(() => apiService.post("/inventory/", inventoryData), {
      onSuccess: () => {
        toast.success("Stock added successfully");
        router.push("/stock");
      },
      successMessage: "Stock added successfully",
    });
  };

  const quantity = parseInt(formData.quantity) || 0;
  const costPrice = parseFloat(formData.cost_price) || 0;
  const sellingPrice = parseFloat(formData.selling_price) || 0;
  const totalCost = quantity * costPrice;
  const potentialRevenue = quantity * sellingPrice;
  const potentialProfit = potentialRevenue - totalCost;

  return (
    <div className="container mx-auto p-6 max-w-5xl">
      <div className="mb-6">
        <Link href="/stock">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Stock
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Add Stock</h1>
        <p className="text-muted-foreground">Add new inventory to your stock</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            {/* Product Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Product Information</CardTitle>
                <CardDescription>Select the product and branch</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="product">Product <span className="text-red-500">*</span></Label>
                  <select
                    id="product"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.product}
                    onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                    required
                  >
                    <option value="">Select product</option>
                    {products?.map((product) => (
                      <option key={product.id} value={product.id.toString()}>
                        {product.name} - {formatNaira(product.price)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="branch">Branch</Label>
                  <select
                    id="branch"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                  >
                    <option value="">Default Branch</option>
                    {branches?.map((branch) => (
                      <option key={branch.id} value={branch.id.toString()}>
                        {branch.branch_name}
                      </option>
                    ))}
                  </select>
                </div>
              </CardContent>
            </Card>

            {/* Stock Levels */}
            <Card>
              <CardHeader>
                <CardTitle>Stock Levels</CardTitle>
                <CardDescription>Set quantities and thresholds</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Initial Quantity <span className="text-red-500">*</span></Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="0"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minimum_stock_level">Minimum Level</Label>
                    <Input
                      id="minimum_stock_level"
                      type="number"
                      min="0"
                      value={formData.minimum_stock_level}
                      onChange={(e) => setFormData({ ...formData, minimum_stock_level: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maximum_stock_level">Maximum Level</Label>
                    <Input
                      id="maximum_stock_level"
                      type="number"
                      min="0"
                      value={formData.maximum_stock_level}
                      onChange={(e) => setFormData({ ...formData, maximum_stock_level: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="alert_quantity">Alert Quantity</Label>
                  <Input
                    id="alert_quantity"
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.alert_quantity}
                    onChange={(e) => setFormData({ ...formData, alert_quantity: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">Get alerts when stock falls below this level</p>
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Pricing (Nigerian Naira)</CardTitle>
                <CardDescription>Set cost and selling prices</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="cost_price">Cost Price (₦)</Label>
                    <Input
                      id="cost_price"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.cost_price}
                      onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                    />
                    {costPrice > 0 && (
                      <p className="text-sm text-muted-foreground">{formatNaira(costPrice)}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="selling_price">Selling Price (₦)</Label>
                    <Input
                      id="selling_price"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.selling_price}
                      onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                    />
                    {sellingPrice > 0 && (
                      <p className="text-sm text-muted-foreground">{formatNaira(sellingPrice)}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location & Tracking */}
            <Card>
              <CardHeader>
                <CardTitle>Location & Tracking</CardTitle>
                <CardDescription>Warehouse and batch information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="warehouse">Warehouse</Label>
                    <Input
                      id="warehouse"
                      placeholder="e.g., Main Warehouse"
                      value={formData.warehouse}
                      onChange={(e) => setFormData({ ...formData, warehouse: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="e.g., Shelf A3, Bin 12"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="batch_number">Batch Number</Label>
                    <Input
                      id="batch_number"
                      placeholder="e.g., BATCH-2025-001"
                      value={formData.batch_number}
                      onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="supplier_sku">Supplier SKU</Label>
                    <Input
                      id="supplier_sku"
                      placeholder="Supplier product code"
                      value={formData.supplier_sku}
                      onChange={(e) => setFormData({ ...formData, supplier_sku: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button type="submit" disabled={creating} className="flex-1">
                <Save className="mr-2 h-4 w-4" />
                {creating ? "Adding Stock..." : "Add Stock"}
              </Button>
              <Link href="/stock">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Stock Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Initial Quantity</p>
                  <p className="text-2xl font-bold">{quantity}</p>
                </div>
                <div className="pt-2 border-t">
                  <p className="text-sm text-muted-foreground">Total Cost</p>
                  <p className="font-bold text-lg">{formatNaira(totalCost)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Potential Revenue</p>
                  <p className="font-bold text-lg text-green-600">{formatNaira(potentialRevenue)}</p>
                </div>
                {potentialProfit > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground">Potential Profit</p>
                    <p className="font-bold text-lg text-blue-600">{formatNaira(potentialProfit)}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Stock Tips
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <div>
                  <p className="font-semibold text-blue-900 dark:text-blue-100">Alert Quantity:</p>
                  <p className="text-blue-800 dark:text-blue-200">
                    Set this to get notifications when stock is running low
                  </p>
                </div>
                <div className="pt-2">
                  <p className="font-semibold text-blue-900 dark:text-blue-100">Min/Max Levels:</p>
                  <p className="text-blue-800 dark:text-blue-200">
                    Help maintain optimal stock levels for reordering
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
