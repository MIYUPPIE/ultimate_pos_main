"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, FolderPlus, RefreshCw } from "lucide-react";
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
import { useMutation } from "@/lib/hooks";
import { toast } from "sonner";

export default function AddExpenseCategoryPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    category_name: "",
    category_description: "",
    is_recurring: false,
  });

  const { mutate: createCategory, loading: creating } = useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.category_name.trim()) {
      toast.error("Category name is required");
      return;
    }

    await createCategory(() => apiService.post("/expense-categories/", formData), {
      onSuccess: () => {
        toast.success("Category created successfully");
        router.push("/expenses/categories");
      },
      successMessage: "Category created successfully",
    });
  };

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
        <h1 className="text-3xl font-bold">Add Expense Category</h1>
        <p className="text-muted-foreground">
          Create a new category to organize your expenses
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Form */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Category Information</CardTitle>
              <CardDescription>
                Enter the details for the new expense category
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
                  <Button type="submit" disabled={creating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {creating ? "Creating..." : "Create Category"}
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
            </CardContent>
          </Card>

          {/* Help Card */}
          <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FolderPlus className="h-5 w-5 text-blue-600" />
                Category Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>
                <p className="font-semibold text-blue-900 dark:text-blue-100">
                  Common Categories:
                </p>
                <ul className="list-disc list-inside space-y-1 text-blue-800 dark:text-blue-200">
                  <li>Office Supplies</li>
                  <li>Utilities (Recurring)</li>
                  <li>Salaries (Recurring)</li>
                  <li>Rent (Recurring)</li>
                  <li>Equipment</li>
                  <li>Marketing</li>
                  <li>Transportation</li>
                </ul>
              </div>
              <div className="pt-2">
                <p className="font-semibold text-blue-900 dark:text-blue-100">
                  💡 Tip:
                </p>
                <p className="text-blue-800 dark:text-blue-200">
                  Mark categories as recurring if they happen regularly
                  (monthly, weekly, etc.) to help with budgeting and reporting.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
