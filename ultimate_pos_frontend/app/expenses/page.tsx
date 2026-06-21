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
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { formatNaira } from "@/lib/nigerian-utils";
import {
  DollarSign,
  Filter,
  Loader2,
  Plus,
  Search,
  Trash2,
  TrendingDown,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

interface ExpenseCategory {
  id: number;
  category_name: string;
  category_description?: string;
  is_recurring: boolean;
  created_at: string;
  updated_at: string;
}

interface Expense {
  id: number;
  expense_name: string;
  expense_description?: string;
  category: number;
  amount: number;
  created_at: string;
  updated_at: string;
}

export default function ExpensesPage() {
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch expenses
  const {
    data: expensesResponse,
    loading: expensesLoading,
    error: expensesError,
    refetch: refetchExpenses,
  } = useApi<{ results: Expense[] }>(() => apiService.get("/expenses/"), []);

  // Fetch categories
  const {
    data: categoriesResponse,
    loading: categoriesLoading,
  } = useApi<{ results: ExpenseCategory[] }>(
    () => apiService.get("/expense-categories/"),
    []
  );

  const { mutate: deleteExpense, loading: deleting } = useMutation();

  const expenses = expensesResponse?.results || [];
  const categories = categoriesResponse?.results || [];

  // Calculate stats
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const expensesThisMonth = expenses.filter(exp => {
    const date = new Date(exp.created_at);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
  const monthlyTotal = expensesThisMonth.reduce((sum, exp) => sum + exp.amount, 0);

  // Filter expenses
  const filteredExpenses = expenses.filter((expense) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      expense.expense_name.toLowerCase().includes(searchLower) ||
      (expense.expense_description || "").toLowerCase().includes(searchLower)
    );
  });

  const handleDeleteExpense = async (expenseId: number) => {
    if (!confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    try {
      await deleteExpense(() => apiService.delete(`/expenses/${expenseId}/`), {
        onSuccess: () => {
          refetchExpenses();
          toast.success("Expense deleted successfully");
        },
        successMessage: "Expense deleted successfully",
      });
    } catch (error) {
      toast.error("Failed to delete expense");
    }
  };

  const getCategoryName = (categoryId: number) => {
    const category = categories.find(cat => cat.id === categoryId);
    return category?.category_name || "Unknown Category";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Expenses</h2>
            <p className="text-muted-foreground">
              Manage your business expenses and categories
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/expenses/categories">
              <Button variant="outline">
                <Filter className="mr-2 h-4 w-4" />
                Manage Categories
              </Button>
            </Link>
            <Link href="/expenses/add">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Expense
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Expenses
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatNaira(totalExpenses)}
              </div>
              <p className="text-xs text-muted-foreground">
                {expenses.length} expenses recorded
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                This Month
              </CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatNaira(monthlyTotal)}
              </div>
              <p className="text-xs text-muted-foreground">
                {expensesThisMonth.length} expenses this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Categories
              </CardTitle>
              <Filter className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{categories.length}</div>
              <p className="text-xs text-muted-foreground">
                Expense categories
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Expenses List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Expense Records</CardTitle>
                <CardDescription>
                  A list of all your business expenses
                </CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search expenses..."
                    className="pl-8 w-64"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {expensesLoading || categoriesLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span className="ml-2">Loading expenses...</span>
              </div>
            ) : expensesError ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <p className="mb-4">Failed to load expenses</p>
                <p className="text-sm text-red-500 mb-4">{expensesError}</p>
                <Button variant="outline" size="sm" onClick={refetchExpenses}>
                  Retry
                </Button>
              </div>
            ) : expenses.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <p>No expenses found. Add your first expense to get started.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredExpenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div>
                          <h4 className="text-sm font-medium">{expense.expense_name}</h4>
                          <p className="text-xs text-muted-foreground">
                            {expense.expense_description}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline">
                              {getCategoryName(expense.category)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(expense.created_at)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-lg font-bold text-red-600">
                          {formatNaira(expense.amount)}
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteExpense(expense.id)}
                        disabled={deleting}
                      >
                        {deleting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
