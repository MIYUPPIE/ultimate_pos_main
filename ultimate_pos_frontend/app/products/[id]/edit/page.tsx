"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Product, Category, TaxGroup } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";
import { toast } from "sonner";

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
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

  const { data: product, loading, error } = useApi<Product>(
    () => apiService.get(`/products/${id}/`),
    [id]
  );

  const { data: categoriesData, loading: categoriesLoading } = useApi<{
    results: Category[];
  }>(() => apiService.get("/product-categories/"), []);

  const { data: taxGroupsData, loading: taxGroupsLoading } = useApi<{
    results: TaxGroup[];
  }>(() => apiService.get("/tax-groups/"), []);

  const categories = categoriesData?.results || [];
  const taxGroups = taxGroupsData?.results || [];

  const { mutate: updateProduct, loading: updating } = useMutation();

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        description: product.description || "",
        price: product.price.toString(),
        category: product.category?.toString() || "",
        tax_group: product.tax_group?.toString() || "",
        track_inventory: product.track_inventory || true,
        status: product.status || "ACTIVE",
      });
    }
  }, [product]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Product name is required");
      return;
    }

    const productData = {
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      category: parseInt(formData.category),
      tax_group: formData.tax_group ? parseInt(formData.tax_group) : null,
      track_inventory: formData.track_inventory,
      status: formData.status,
    };

    await updateProduct(() => apiService.patch(`/products/${id}/`, productData), {
      onSuccess: () => {
        toast.success("Product updated successfully");
        router.push("/products");
      },
      successMessage: "Product updated successfully",
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
        <p className="text-muted-foreground">Loading product...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-600">Error Loading Product</CardTitle>
            <CardDescription>
              There was a problem loading the product details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Error: {error}
            </p>
            <div className="flex gap-3">
              <Link href="/products">
                <Button variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Products
                </Button>
              </Link>
              <Button onClick={() => window.location.reload()}>
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Product Not Found</CardTitle>
            <CardDescription>
              The product with ID {id} could not be found.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              This product may have been deleted or the ID is incorrect.
            </p>
            <Link href="/products">
              <Button>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Products
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedTax = taxGroups?.find((tg) => tg.id.toString() === formData.tax_group);
  const taxRate = selectedTax?.tax_rate || 0;
  const basePrice = parseFloat(formData.price) || 0;
  const vat = (basePrice * taxRate) / 100;
  const total = basePrice + vat;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <Link href="/products">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Products
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Edit Product</h1>
        <p className="text-muted-foreground">Update product information</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Product Information</CardTitle>
              <CardDescription>Update the product details</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="price">Base Price (₦) <span className="text-red-500">*</span></Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category <span className="text-red-500">*</span></Label>
                    <select
                      id="category"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      <option value="">Select category</option>
                      {categories?.map((cat) => (
                        <option key={cat.id} value={cat.id.toString()}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="tax_group">Tax Group (VAT)</Label>
                    <select
                      id="tax_group"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.tax_group}
                      onChange={(e) => setFormData({ ...formData, tax_group: e.target.value })}
                    >
                      <option value="">No Tax</option>
                      {taxGroups?.map((tg) => (
                        <option key={tg.id} value={tg.id.toString()}>
                          {tg.name} ({tg.tax_rate}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="track_inventory"
                    checked={formData.track_inventory}
                    onChange={(e) => setFormData({ ...formData, track_inventory: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="track_inventory" className="cursor-pointer">Track Inventory</Label>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={updating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {updating ? "Updating..." : "Update Product"}
                  </Button>
                  <Link href="/products">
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
              <CardTitle className="text-lg">Price Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Base Price:</span>
                <span className="font-medium">{formatNaira(basePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT ({taxRate}%):</span>
                <span className="font-medium">{formatNaira(vat)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t">
                <span>Total:</span>
                <span>{formatNaira(total)}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950 border-green-200">
            <CardHeader>
              <CardTitle className="text-sm">🇳🇬 Nigerian VAT</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p>Standard VAT rate: <strong>7.5%</strong></p>
              <p className="text-muted-foreground">Applied to most goods and services</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
