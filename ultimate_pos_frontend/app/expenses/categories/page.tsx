"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trash2, Edit, Plus, FolderOpen, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { ExpenseCategory } from "@/lib/types";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";

export default function ExpenseCategoriesPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: categories,
    loading,
    refetch,
  } = useApi<ExpenseCategory[]>(() => apiService.get("/expense-categories/"), []);

  const { mutate: deleteCategory, loading: deleting } = useMutation();

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete category "${name}"?`)) return;

    await deleteCategory(() => apiService.delete(`/expense-categories/${id}/`), {
      onSuccess: () => {
        toast.success("Category deleted successfully");
        refetch();
      },
      successMessage: "Category deleted",
    });
  };

  const filteredCategories = categories?.filter((category) =>
    category.category_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const recurringCount = categories?.filter((c) => c.is_recurring).length || 0;
  const oneTimeCount = categories?.filter((c) => !c.is_recurring).length || 0;

  if (loading) {
    return <LoadingIndicator />;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Expense Categories</h1>
          <p className="text-muted-foreground">
            Manage expense categories for your business
          </p>
        </div>
        <Link href="/expenses/categories/add">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Categories
            </CardTitle>
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              All expense categories
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Recurring Expenses
            </CardTitle>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recurringCount}</div>
            <p className="text-xs text-muted-foreground">
              Regular expense categories
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">One-Time</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{oneTimeCount}</div>
            <p className="text-xs text-muted-foreground">
              Non-recurring categories
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>
            Search and manage your expense categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Input
              placeholder="Search categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>

          {/* Categories List */}
          <div className="space-y-3">
            {filteredCategories && filteredCategories.length > 0 ? (
              filteredCategories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{category.category_name}</h3>
                      {category.is_recurring && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <RefreshCw className="h-3 w-3" />
                          Recurring
                        </Badge>
                      )}
                    </div>
                    {category.category_description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {category.category_description}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Created: {new Date(category.created_at).toLocaleDateString("en-NG")}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/expenses/categories/${category.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(category.id, category.category_name)}
                      disabled={deleting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <FolderOpen className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No categories found</h3>
                <p className="text-muted-foreground">
                  {searchTerm
                    ? "Try adjusting your search"
                    : "Get started by creating your first expense category"}
                </p>
                {!searchTerm && (
                  <Link href="/expenses/categories/add">
                    <Button className="mt-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Category
                    </Button>
                  </Link>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
