"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Expense, ExpenseCategory } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";
import { toast } from "sonner";

export default function EditExpensePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    expense_name: "",
    expense_description: "",
    category: "",
    amount: "",
  });

  const { data: expense, loading } = useApi<Expense>(
    () => apiService.get(`/expenses/${params.id}/`),
    [params.id]
  );

  const { data: categories } = useApi<ExpenseCategory[]>(
    () => apiService.get("/expense-categories/"),
    []
  );

  const { mutate: updateExpense, loading: updating } = useMutation();

  useEffect(() => {
    if (expense) {
      setFormData({
        expense_name: expense.expense_name,
        expense_description: expense.expense_description || "",
        category: expense.category?.toString() || "",
        amount: expense.amount.toString(),
      });
    }
  }, [expense]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.expense_name.trim()) {
      toast.error("Expense name is required");
      return;
    }

    if (!formData.category) {
      toast.error("Please select a category");
      return;
    }

    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }

    const expenseData = {
      expense_name: formData.expense_name,
      expense_description: formData.expense_description,
      category: parseInt(formData.category),
      amount: amount,
    };

    await updateExpense(() => apiService.patch(`/expenses/${params.id}/`, expenseData), {
      onSuccess: () => {
        toast.success("Expense updated successfully");
        router.push("/expenses");
      },
      successMessage: "Expense updated successfully",
    });
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div></div>;
  if (!expense) return <div className="p-6">Expense not found</div>;

  const amount = parseFloat(formData.amount) || 0;

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <Link href="/expenses">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Expenses
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Edit Expense</h1>
        <p className="text-muted-foreground">Update expense information</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Expense Information</CardTitle>
              <CardDescription>Update the expense details</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="expense_name">
                    Expense Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="expense_name"
                    placeholder="e.g., Office Rent, Electricity Bill"
                    value={formData.expense_name}
                    onChange={(e) => setFormData({ ...formData, expense_name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expense_description">Description</Label>
                  <Textarea
                    id="expense_description"
                    placeholder="Provide details about this expense..."
                    value={formData.expense_description}
                    onChange={(e) => setFormData({ ...formData, expense_description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="category">
                      Category <span className="text-red-500">*</span>
                    </Label>
                    <select
                      id="category"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      <option value="">Select category</option>
                      {categories?.map((cat) => (
                        <option key={cat.id} value={cat.id.toString()}>
                          {cat.category_name}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                      <Link href="/expenses/categories" className="text-blue-600 hover:underline">
                        Manage categories
                      </Link>
                    </p>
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
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      required
                    />
                    {amount > 0 && (
                      <p className="text-sm text-muted-foreground">{formatNaira(amount)}</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={updating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {updating ? "Updating..." : "Update Expense"}
                  </Button>
                  <Link href="/expenses">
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
                <Receipt className="h-5 w-5" />
                Expense Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Expense Name</p>
                <p className="font-medium">{formData.expense_name || "Not set"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Category</p>
                <p className="font-medium">
                  {categories?.find((c) => c.id.toString() === formData.category)?.category_name || "Not selected"}
                </p>
              </div>
              <div className="pt-2 border-t">
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="text-2xl font-bold text-primary">{formatNaira(amount)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-sm">{new Date(expense.created_at).toLocaleDateString("en-NG")}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950 border-green-200">
            <CardHeader>
              <CardTitle className="text-sm">🇳🇬 Nigerian Naira</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p>Currency: <strong>₦ (NGN)</strong></p>
              <p className="text-muted-foreground">All amounts in Nigerian Naira</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
