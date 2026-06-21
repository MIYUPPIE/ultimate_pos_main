"use client";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Category, TaxGroup } from "@/lib/interfaces";
import { formatNaira } from "@/lib/nigerian-utils";
import {
  ArrowLeft,
  Check,
  Loader2,
  Package,
  Plus,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export default function AddProductPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    tax_group: "",
    track_inventory: true,
    status: "ACTIVE",
  });

  const [pricePreview, setPricePreview] = useState({
    basePrice: 0,
    vat: 0,
    total: 0,
  });

  // Fetch categories and tax groups
  const { data: categories, loading: categoriesLoading } = useApi<{
    results: Category[];
  }>(() => apiService.get("/product-categories/"), []);

  const { data: taxGroups, loading: taxGroupsLoading } = useApi<{
    results: TaxGroup[];
  }>(() => apiService.get("/tax-groups/"), []);

  const { mutate: createProduct, loading: creating } = useMutation();

  const categoryList = categories?.results || [];
  const taxGroupList = taxGroups?.results || [];

  // Update price preview when price or tax changes
  const updatePricePreview = (price: string, taxGroupId: string) => {
    const basePrice = parseFloat(price) || 0;
    const selectedTax = taxGroupList.find(
      (tg) => tg.id.toString() === taxGroupId
    );
    const taxRate = selectedTax?.tax_rate || 0;
    const vat = (basePrice * taxRate) / 100;
    const total = basePrice + vat;

    setPricePreview({ basePrice, vat, total });
  };

  const handleInputChange = (field: string, value: any) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    // Update price preview if price or tax changes
    if (field === "price" || field === "tax_group") {
      updatePricePreview(
        field === "price" ? value : newFormData.price,
        field === "tax_group" ? value : newFormData.tax_group
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      toast.error("Product name is required");
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    if (!formData.category) {
      toast.error("Please select a category");
      return;
    }

    try {
      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        category: parseInt(formData.category),
        tax_group: formData.tax_group ? parseInt(formData.tax_group) : null,
        track_inventory: formData.track_inventory,
        status: formData.status,
      };

      await createProduct(() => apiService.products.create(productData), {
        onSuccess: (data) => {
          toast.success("Product created successfully!");
          router.push("/products");
        },
        successMessage: "Product created successfully",
      });
    } catch (error: any) {
      console.error("Error creating product:", error);
      toast.error(
        error.response?.data?.detail || "Failed to create product"
      );
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/products")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-3xl font-bold tracking-tight">
                Add New Product
              </h2>
            </div>
            <p className="text-muted-foreground">
              Create a new product for your Nigerian business
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 md:grid-cols-3">
            {/* Main Form */}
            <div className="md:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Enter the basic details of your product
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Product Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="e.g., Samsung Galaxy A54"
                      value={formData.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Product description..."
                      value={formData.description}
                      onChange={(e) =>
                        handleInputChange("description", e.target.value)
                      }
                      rows={4}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="category">
                        Category <span className="text-red-500">*</span>
                      </Label>
                      <select
                        id="category"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        value={formData.category}
                        onChange={(e) =>
                          handleInputChange("category", e.target.value)
                        }
                        required
                      >
                        <option value="">Select category</option>
                        {categoriesLoading ? (
                          <option disabled>Loading categories...</option>
                        ) : categoryList.length === 0 ? (
                          <option disabled>No categories found</option>
                        ) : (
                          categoryList.map((category) => (
                            <option key={category.id} value={category.id.toString()}>
                              {category.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <select
                        id="status"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        value={formData.status}
                        onChange={(e) =>
                          handleInputChange("status", e.target.value)
                        }
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Pricing & Tax */}
              <Card>
                <CardHeader>
                  <CardTitle>Pricing & Tax (Nigerian VAT)</CardTitle>
                  <CardDescription>
                    Set the price and tax information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="price">
                        Base Price (₦) <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={formData.price}
                        onChange={(e) =>
                          handleInputChange("price", e.target.value)
                        }
                        required
                      />
                      {formData.price && (
                        <p className="text-sm text-muted-foreground">
                          {formatNaira(parseFloat(formData.price) || 0)}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tax_group">Tax Group (VAT)</Label>
                      <select
                        id="tax_group"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        value={formData.tax_group}
                        onChange={(e) =>
                          handleInputChange("tax_group", e.target.value)
                        }
                      >
                        <option value="">No Tax</option>
                        {taxGroupsLoading ? (
                          <option disabled>Loading tax groups...</option>
                        ) : taxGroupList.length === 0 ? (
                          <option disabled>No tax groups found</option>
                        ) : (
                          taxGroupList.map((taxGroup) => (
                            <option key={taxGroup.id} value={taxGroup.id.toString()}>
                              {taxGroup.name} ({taxGroup.tax_rate}%)
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Price Preview */}
                  {pricePreview.basePrice > 0 && (
                    <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
                      <h4 className="text-sm font-medium">Price Breakdown</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Base Price:
                          </span>
                          <span>{formatNaira(pricePreview.basePrice)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            VAT ({((pricePreview.vat / pricePreview.basePrice) * 100).toFixed(1)}%):
                          </span>
                          <span>{formatNaira(pricePreview.vat)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-base border-t pt-2">
                          <span>Total Price:</span>
                          <span className="text-green-600">
                            {formatNaira(pricePreview.total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Inventory Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Inventory Settings</CardTitle>
                  <CardDescription>
                    Configure inventory tracking for this product
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="track_inventory"
                      checked={formData.track_inventory}
                      onChange={(e) =>
                        handleInputChange("track_inventory", e.target.checked)
                      }
                      className="h-4 w-4"
                    />
                    <Label htmlFor="track_inventory" className="cursor-pointer">
                      Track inventory for this product
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Enable this to track stock levels and receive low stock
                    alerts
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Summary */}
            <div className="space-y-6">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Product Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <Badge
                        variant={
                          formData.status === "ACTIVE" ? "default" : "secondary"
                        }
                        className="mt-1"
                      >
                        {formData.status === "ACTIVE" ? (
                          <Check className="h-3 w-3 mr-1" />
                        ) : (
                          <X className="h-3 w-3 mr-1" />
                        )}
                        {formData.status}
                      </Badge>
                    </div>

                    {formData.name && (
                      <div>
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="font-medium">{formData.name}</p>
                      </div>
                    )}

                    {formData.category && (
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Category
                        </p>
                        <p className="font-medium">
                          {
                            categoryList.find(
                              (c) => c.id.toString() === formData.category
                            )?.name
                          }
                        </p>
                      </div>
                    )}

                    {pricePreview.total > 0 && (
                      <div>
                        <p className="text-sm text-muted-foreground">
                          Selling Price (incl. VAT)
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          {formatNaira(pricePreview.total)}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-sm text-muted-foreground">
                        Inventory Tracking
                      </p>
                      <p className="font-medium">
                        {formData.track_inventory ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 space-y-2">
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={creating}
                    >
                      {creating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Product...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Create Product
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => router.push("/products")}
                      disabled={creating}
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Nigerian Business Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">🇳🇬 Nigerian VAT Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>• Standard VAT rate: 7.5%</p>
                  <p>• Prices shown in Nigerian Naira (₦)</p>
                  <p>• VAT automatically calculated</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
