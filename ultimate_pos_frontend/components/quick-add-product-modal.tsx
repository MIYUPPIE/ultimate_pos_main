"use client";

import React, { useState, useEffect } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { apiService } from "@/lib/api";
import { useProductCategories } from "@/lib/hooks";

interface QuickAddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductAdded?: (product: any) => void;
  defaultBarcode?: string;
}

/**
 * Quick Add Product Modal
 * Allows cashiers to quickly create products during POS operations
 * Features:
 * - Fast product creation
 * - Barcode input
 * - Category selection
 * - Price input
 */
export function QuickAddProductModal({
  isOpen,
  onClose,
  onProductAdded,
  defaultBarcode,
}: QuickAddProductModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    category: "",
    barcode: defaultBarcode || "",
    sku: "",
  });

  const { data: categoriesData } = useProductCategories();
  const categories = categoriesData || [];

  useEffect(() => {
    if (defaultBarcode) {
      setFormData((prev) => ({
        ...prev,
        barcode: defaultBarcode,
      }));
    }
  }, [defaultBarcode]);

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      price: "",
      category: "",
      barcode: "",
      sku: "",
    });
  };

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle category select
  const handleCategoryChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      category: value,
    }));
  };

  // Validate form
  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      toast.error("Product name is required");
      return false;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      toast.error("Valid price is required");
      return false;
    }

    if (!formData.category) {
      toast.error("Category is required");
      return false;
    }

    return true;
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const payload = {
        name: formData.name.trim(),
        price: parseFloat(formData.price),
        category: parseInt(formData.category),
        barcode: formData.barcode.trim() || undefined,
        sku: formData.sku.trim() || undefined,
      };

      const response = await apiService.post("/pos/quick-add-product/", payload);

      if (response.data.success) {
        toast.success("Product created successfully!");
        onProductAdded?.(response.data.product);
        resetForm();
        onClose();
      } else {
        toast.error(response.data.message || "Failed to create product");
      }
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Error creating product";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Quick Add Product
          </DialogTitle>
          <DialogDescription>
            Create a new product for the POS system
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product Name */}
          <div>
            <Label htmlFor="name">Product Name *</Label>
            <Input
              id="name"
              name="name"
              placeholder="Enter product name"
              value={formData.name}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Price */}
          <div>
            <Label htmlFor="price">Price (₦) *</Label>
            <Input
              id="price"
              name="price"
              type="number"
              placeholder="0.00"
              value={formData.price}
              onChange={handleChange}
              disabled={loading}
              min="0"
              step="0.01"
              required
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category">Category *</Label>
            <Select value={formData.category} onValueChange={handleCategoryChange}>
              <SelectTrigger disabled={loading}>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {Array.isArray(categories) && categories.length > 0 ? (
                  categories.map((category: any) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="" disabled>
                    No categories available
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Barcode */}
          <div>
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              name="barcode"
              placeholder="Optional barcode"
              value={formData.barcode}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          {/* SKU */}
          <div>
            <Label htmlFor="sku">SKU</Label>
            <Input
              id="sku"
              name="sku"
              placeholder="Optional custom SKU"
              value={formData.sku}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? "Creating..." : "Create Product"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
