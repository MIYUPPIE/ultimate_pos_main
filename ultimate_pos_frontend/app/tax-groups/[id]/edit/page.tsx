"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Percent, Info } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { TaxGroup } from "@/lib/types";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";

export default function EditTaxGroupPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    tax_rate: "7.5",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });

  const {
    data: taxGroup,
    loading,
  } = useApi<TaxGroup>(
    () => apiService.get(`/tax-groups/${params.id}/`),
    [params.id]
  );

  const { mutate: updateTaxGroup, loading: updating } = useMutation();

  useEffect(() => {
    if (taxGroup) {
      setFormData({
        name: taxGroup.name,
        description: taxGroup.description || "",
        tax_rate: taxGroup.tax_rate.toString(),
        status: taxGroup.status,
      });
    }
  }, [taxGroup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      toast.error("Tax group name is required");
      return;
    }

    const taxRate = parseFloat(formData.tax_rate);
    if (isNaN(taxRate) || taxRate < 0 || taxRate > 100) {
      toast.error("Tax rate must be between 0 and 100");
      return;
    }

    await updateTaxGroup(
      () =>
        apiService.patch(`/tax-groups/${params.id}/`, {
          ...formData,
          tax_rate: taxRate,
        }),
      {
        onSuccess: () => {
          toast.success("Tax group updated successfully");
          router.push("/tax-groups");
        },
        successMessage: "Tax group updated successfully",
      }
    );
  };

  const taxRate = parseFloat(formData.tax_rate) || 0;
  const examplePrice = 10000; // ₦10,000
  const taxAmount = (examplePrice * taxRate) / 100;
  const totalPrice = examplePrice + taxAmount;

  if (loading) {
    return <LoadingIndicator />;
  }

  if (!taxGroup) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Tax group not found
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <Link href="/tax-groups">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tax Groups
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Edit Tax Group</h1>
        <p className="text-muted-foreground">
          Update the tax rate configuration
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Form */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Tax Group Information</CardTitle>
              <CardDescription>
                Update the details for this tax group
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Tax Group Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    placeholder="e.g., Standard VAT, Zero-Rated, Exempt"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    A unique name to identify this tax rate
                  </p>
                </div>

                {/* Tax Rate */}
                <div className="space-y-2">
                  <Label htmlFor="tax_rate">
                    Tax Rate (%) <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="tax_rate"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="7.5"
                      value={formData.tax_rate}
                      onChange={(e) =>
                        setFormData({ ...formData, tax_rate: e.target.value })
                      }
                      required
                      className="pr-8"
                    />
                    <Percent className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    🇳🇬 Nigerian standard VAT is 7.5%
                  </p>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe when this tax rate should be used..."
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground">
                    Optional description to clarify when to use this tax rate
                  </p>
                </div>

                {/* Status */}
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: "ACTIVE" | "INACTIVE") =>
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Only active tax groups can be applied to products
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={updating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {updating ? "Updating..." : "Update Tax Group"}
                  </Button>
                  <Link href="/tax-groups">
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tax Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{formData.name || "Not set"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tax Rate</p>
                <p className="font-medium flex items-center gap-1">
                  <Percent className="h-4 w-4" />
                  {taxRate.toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="font-medium">{formData.status}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-sm">
                  {new Date(taxGroup.created_at).toLocaleDateString("en-NG")}
                </p>
              </div>
              <div className="pt-2 border-t">
                <p className="text-sm font-semibold mb-2">Example Calculation:</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base Price:</span>
                    <span>
                      ₦{examplePrice.toLocaleString("en-NG")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax ({taxRate}%):</span>
                    <span>₦{taxAmount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 border-t">
                    <span>Total:</span>
                    <span>₦{totalPrice.toLocaleString("en-NG", { maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Help Card */}
          <Card className="bg-yellow-50 dark:bg-yellow-950 border-yellow-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Info className="h-5 w-5 text-yellow-600" />
                Edit Warning
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>
                <p className="font-semibold text-yellow-900 dark:text-yellow-100">
                  ⚠️ Important:
                </p>
                <p className="text-yellow-800 dark:text-yellow-200">
                  Changing the tax rate will affect all products using this tax group.
                </p>
              </div>
              <div className="pt-2">
                <p className="font-semibold text-yellow-900 dark:text-yellow-100">
                  💡 Tip:
                </p>
                <p className="text-yellow-800 dark:text-yellow-200">
                  If you need a different tax rate, consider creating a new tax group instead
                  to preserve historical pricing.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
