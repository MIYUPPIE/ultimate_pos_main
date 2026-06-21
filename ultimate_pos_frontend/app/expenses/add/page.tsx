"use client";

import DashboardLayout from "@/components/layout/dashboard-layout";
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
import { formatNaira } from "@/lib/nigerian-utils";
import {
  ArrowLeft,
  DollarSign,
  Loader2,
  Plus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface ExpenseCategory {
  id: number;
  category_name: string;
  category_description?: string;
  is_recurring: boolean;
}

export default function AddExpensePage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    expense_name: "",
    expense_description: "",
    category: "",
    amount: "",
  });

  // Fetch categories
  const {
    data: categoriesResponse,
    loading: categoriesLoading,
  } = useApi<{ results: ExpenseCategory[] }>(
    () => apiService.get("/expense-categories/"),
    []
  );

  const { mutate: createExpense, loading: creating } = useMutation();

  const categories = categoriesResponse?.results || [];

  const handleInputChange = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.expense_name.trim()) {
      toast.error("Expense name is required");
      return;
    }

    if (!formData.category) {
      toast.error("Please select a category");
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    try {
      const expenseData = {
        expense_name: formData.expense_name,
        expense_description: formData.expense_description || null,
        category: parseInt(formData.category),
        amount: parseFloat(formData.amount),
      };

      await createExpense(() => apiService.post("/expenses/", expenseData), {
        onSuccess: (data) => {
          toast.success("Expense created successfully!");
          router.push("/expenses");
        },
        successMessage: "Expense created successfully",
      });
    } catch (error: any) {
      console.error("Error creating expense:", error);
      toast.error(
        error.response?.data?.detail || "Failed to create expense"
      );
    }
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(cat => cat.id.toString() === categoryId);
    return category?.category_name || "";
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
                onClick={() => router.push("/expenses")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-3xl font-bold tracking-tight">
                Add New Expense
              </h2>
            </div>
            <p className="text-muted-foreground">
              Record a new business expense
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
                  <CardTitle>Expense Details</CardTitle>
                  <CardDescription>
                    Enter the expense information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="expense_name">
                      Expense Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="expense_name"
                      placeholder="e.g., Office Rent, Electricity Bill"
                      value={formData.expense_name}
                      onChange={(e) =>
                        handleInputChange("expense_name", e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expense_description">Description</Label>
                    <Textarea
                      id="expense_description"
                      placeholder="Additional details about this expense..."
                      value={formData.expense_description}
                      onChange={(e) =>
                        handleInputChange("expense_description", e.target.value)
                      }
                      rows={4}
                    />
                  </div>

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
                      ) : categories.length === 0 ? (
                        <option disabled>No categories found</option>
                      ) : (
                        categories.map((category) => (
                          <option key={category.id} value={category.id.toString()}>
                            {category.category_name}
                            {category.is_recurring && " (Recurring)"}
                          </option>
                        ))
                      )}
                    </select>
                    {categories.length === 0 && !categoriesLoading && (
                      <p className="text-sm text-muted-foreground">
                        No categories available. Please create a category first.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">
                      Amount (₦) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) =>
                        handleInputChange("amount", e.target.value)
                      }
                      required
                    />
                    {formData.amount && (
                      <p className="text-sm text-red-600 font-medium">
                        {formatNaira(parseFloat(formData.amount) || 0)}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Summary */}
            <div className="space-y-6">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Expense Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {formData.expense_name && (
                      <div>
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="font-medium">{formData.expense_name}</p>
                      </div>
                    )}

                    {formData.category && (
                      <div>
                        <p className="text-sm text-muted-foreground">Category</p>
                        <p className="font-medium">{getCategoryName(formData.category)}</p>
                      </div>
                    )}

                    {formData.amount && (
                      <div>
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="text-2xl font-bold text-red-600">
                          {formatNaira(parseFloat(formData.amount) || 0)}
                        </p>
                      </div>
                    )}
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
                          Creating Expense...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Create Expense
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => router.push("/expenses")}
                      disabled={creating}
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Help Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">🇳🇬 Nigerian Expenses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>• Amounts in Nigerian Naira (₦)</p>
                  <p>• Category required</p>
                  <p>• Track all business expenses</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
