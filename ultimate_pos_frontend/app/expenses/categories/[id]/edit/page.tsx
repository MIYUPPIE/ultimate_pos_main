"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, FolderEdit, RefreshCw } from "lucide-react";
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
import { ExpenseCategory } from "@/lib/types";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";

export default function EditExpenseCategoryPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    category_name: "",
    category_description: "",
    is_recurring: false,
  });

  const {
    data: category,
    loading,
  } = useApi<ExpenseCategory>(
    () => apiService.get(`/expense-categories/${params.id}/`),
    [params.id]
  );

  const { mutate: updateCategory, loading: updating } = useMutation();

  useEffect(() => {
    if (category) {
      setFormData({
        category_name: category.category_name,
        category_description: category.category_description || "",
        is_recurring: category.is_recurring,
      });
    }
  }, [category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.category_name.trim()) {
      toast.error("Category name is required");
      return;
    }

    await updateCategory(
      () => apiService.patch(`/expense-categories/${params.id}/`, formData),
      {
        onSuccess: () => {
          toast.success("Category updated successfully");
          router.push("/expenses/categories");
        },
        successMessage: "Category updated successfully",
      }
    );
  };

  if (loading) {
    return <LoadingIndicator />;
  }

  if (!category) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Category not found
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
        <Link href="/expenses/categories">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Categories
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Edit Expense Category</h1>
        <p className="text-muted-foreground">
          Update the category information
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Form */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Category Information</CardTitle>
              <CardDescription>
                Update the details for this expense category
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Category Name */}
                <div className="space-y-2">
                  <Label htmlFor="category_name">
                    Category Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="category_name"
                    placeholder="e.g., Office Supplies, Utilities, Salaries"
                    value={formData.category_name}
                    onChange={(e) =>
                      setFormData({ ...formData, category_name: e.target.value })
                    }
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    A unique name for this expense category
                  </p>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="category_description">Description</Label>
                  <Textarea
                    id="category_description"
                    placeholder="Describe what expenses belong in this category..."
                    value={formData.category_description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        category_description: e.target.value,
                      })
                    }
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground">
                    Optional description to clarify the category purpose
                  </p>
                </div>

                {/* Is Recurring */}
                <div className="flex items-start space-x-3 rounded-lg border p-4">
                  <input
                    type="checkbox"
                    id="is_recurring"
                    checked={formData.is_recurring}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        is_recurring: e.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4"
                  />
                  <div className="space-y-1 leading-none">
                    <Label
                      htmlFor="is_recurring"
                      className="text-sm font-medium flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Recurring Expense Category
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Check this if expenses in this category occur regularly
                      (e.g., monthly rent, salaries, utilities)
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={updating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {updating ? "Updating..." : "Update Category"}
                  </Button>
                  <Link href="/expenses/categories">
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
              <CardTitle className="text-lg">Category Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">
                  {formData.category_name || "Not set"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Type</p>
                <p className="font-medium flex items-center gap-2">
                  {formData.is_recurring ? (
                    <>
                      <RefreshCw className="h-4 w-4 text-blue-500" />
                      Recurring
                    </>
                  ) : (
                    "One-Time"
                  )}
                </p>
              </div>
              {formData.category_description && (
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="text-sm">{formData.category_description}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-sm">
                  {new Date(category.created_at).toLocaleDateString("en-NG")}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Help Card */}
          <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FolderEdit className="h-5 w-5 text-blue-600" />
                Edit Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>
                <p className="font-semibold text-blue-900 dark:text-blue-100">
                  💡 Tip:
                </p>
                <p className="text-blue-800 dark:text-blue-200">
                  Changing the category name will affect all existing expenses
                  in this category.
                </p>
              </div>
              <div className="pt-2">
                <p className="font-semibold text-blue-900 dark:text-blue-100">
                  ⚠️ Note:
                </p>
                <p className="text-blue-800 dark:text-blue-200">
                  Make sure the recurring flag is set correctly to help with
                  budgeting and financial reports.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
