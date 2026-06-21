"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Inventory, Branch } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";
import { toast } from "sonner";

export default function EditStockPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    quantity: "",
    alert_quantity: "",
    cost_price: "",
    selling_price: "",
    minimum_stock_level: "",
    maximum_stock_level: "",
    location: "",
    warehouse: "",
    batch_number: "",
    supplier_sku: "",
    is_active: true,
  });

  const { data: inventory, loading } = useApi<Inventory>(
    () => apiService.get(`/inventory/${params.id}/`),
    [params.id]
  );

  const { mutate: updateInventory, loading: updating } = useMutation();

  useEffect(() => {
    if (inventory) {
      setFormData({
        quantity: inventory.quantity.toString(),
        alert_quantity: inventory.alert_quantity.toString(),
        cost_price: inventory.cost_price.toString(),
        selling_price: inventory.selling_price.toString(),
        minimum_stock_level: inventory.minimum_stock_level.toString(),
        maximum_stock_level: inventory.maximum_stock_level?.toString() || "",
        location: inventory.location || "",
        warehouse: inventory.warehouse || "",
        batch_number: inventory.batch_number || "",
        supplier_sku: inventory.supplier_sku || "",
        is_active: inventory.is_active ?? true,
      });
    }
  }, [inventory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const quantity = parseInt(formData.quantity);
    if (isNaN(quantity) || quantity < 0) {
      toast.error("Please enter a valid quantity");
      return;
    }

    const inventoryData = {
      quantity: quantity,
      alert_quantity: parseFloat(formData.alert_quantity),
      cost_price: parseFloat(formData.cost_price),
      selling_price: parseFloat(formData.selling_price),
      available_quantity: quantity - (inventory?.reserved_quantity || 0),
      minimum_stock_level: parseInt(formData.minimum_stock_level),
      maximum_stock_level: formData.maximum_stock_level ? parseInt(formData.maximum_stock_level) : null,
      location: formData.location,
      warehouse: formData.warehouse,
      batch_number: formData.batch_number,
      supplier_sku: formData.supplier_sku,
      is_active: formData.is_active,
    };

    await updateInventory(() => apiService.patch(`/inventory/${params.id}/`, inventoryData), {
      onSuccess: () => {
        toast.success("Stock updated successfully");
        router.push("/stock");
      },
      successMessage: "Stock updated successfully",
    });
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>;
  if (!inventory) return <div className="p-6">Stock not found</div>;

  const quantity = parseInt(formData.quantity) || 0;
  const costPrice = parseFloat(formData.cost_price) || 0;
  const sellingPrice = parseFloat(formData.selling_price) || 0;
  const totalValue = quantity * costPrice;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <Link href="/stock">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Stock
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Adjust Stock</h1>
        <p className="text-muted-foreground">Update stock levels and information</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Stock Information</CardTitle>
              <CardDescription>Update stock levels and pricing</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity <span className="text-red-500">*</span></Label>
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
                    <Label htmlFor="minimum_stock_level">Min Level</Label>
                    <Input
                      id="minimum_stock_level"
                      type="number"
                      min="0"
                      value={formData.minimum_stock_level}
                      onChange={(e) => setFormData({ ...formData, minimum_stock_level: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="alert_quantity">Alert Qty</Label>
                    <Input
                      id="alert_quantity"
                      type="number"
                      step="0.1"
                      min="0"
                      value={formData.alert_quantity}
                      onChange={(e) => setFormData({ ...formData, alert_quantity: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="cost_price">Cost Price (₦)</Label>
                    <Input
                      id="cost_price"
                      type="number"
                      step="0.01"
                      min="0"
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
                      value={formData.selling_price}
                      onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                    />
                    {sellingPrice > 0 && (
                      <p className="text-sm text-muted-foreground">{formatNaira(sellingPrice)}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="warehouse">Warehouse</Label>
                    <Input
                      id="warehouse"
                      value={formData.warehouse}
                      onChange={(e) => setFormData({ ...formData, warehouse: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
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
                      value={formData.batch_number}
                      onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="supplier_sku">Supplier SKU</Label>
                    <Input
                      id="supplier_sku"
                      value={formData.supplier_sku}
                      onChange={(e) => setFormData({ ...formData, supplier_sku: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="is_active" className="cursor-pointer">Active Stock</Label>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={updating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {updating ? "Updating..." : "Update Stock"}
                  </Button>
                  <Link href="/stock">
                    <Button type="button" variant="outline">Cancel</Button>
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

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
                <p className="text-sm text-muted-foreground">Current Quantity</p>
                <p className="text-2xl font-bold">{quantity}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Reserved</p>
                <p className="font-medium">{inventory.reserved_quantity || 0}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Available</p>
                <p className="font-medium text-green-600">{quantity - (inventory.reserved_quantity || 0)}</p>
              </div>
              <div className="pt-2 border-t">
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="font-bold text-lg">{formatNaira(totalValue)}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950 border-green-200">
            <CardHeader>
              <CardTitle className="text-sm">🇳🇬 Nigerian Naira</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p>All prices in <strong>₦ (NGN)</strong></p>
              <p className="text-muted-foreground">Cost and selling prices in Naira</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
