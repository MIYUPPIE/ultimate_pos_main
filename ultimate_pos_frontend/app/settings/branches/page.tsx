"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search, Building2, Star, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Branch } from "@/lib/types";
import { toast } from "sonner";

export default function BranchesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: branches, loading, refetch } = useApi<Branch[]>(
    () => apiService.get("/branch/"),
    []
  );

  const { mutate: deleteBranch, loading: deleting } = useMutation();

  const filteredBranches = branches?.filter((branch) =>
    branch.branch_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    branch.phone_number?.includes(searchTerm) ||
    branch.email?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const stats = {
    total: branches?.length || 0,
    headquarter: branches?.filter(b => b.is_headquarter).length || 0,
    regular: branches?.filter(b => !b.is_headquarter).length || 0,
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete branch "${name}"? This action cannot be undone.`)) {
      return;
    }

    await deleteBranch(() => apiService.delete(`/branch/${id}/`), {
      onSuccess: () => {
        toast.success("Branch deleted successfully");
        refetch();
      },
    });
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-3xl font-bold">Branch Management</h1>
            <p className="text-muted-foreground">Manage company branches and locations</p>
          </div>
          <Link href="/settings/branches/add">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Branch
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Branches</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Headquarter</CardTitle>
            <Star className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.headquarter}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Regular Branches</CardTitle>
            <Building2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.regular}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, address, phone, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Branches Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      ) : filteredBranches.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No branches found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? "Try adjusting your search" : "Get started by adding your first branch"}
              </p>
              {!searchTerm && (
                <Link href="/settings/branches/add">
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Branch
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredBranches.map((branch) => (
            <Card key={branch.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      {branch.is_headquarter && <Star className="h-5 w-5 text-yellow-600 fill-yellow-600" />}
                      {branch.branch_name}
                    </CardTitle>
                    {branch.is_headquarter && (
                      <Badge variant="default" className="mt-2">Headquarter</Badge>
                    )}
                  </div>
                  {branch.logo && (
                    <img src={branch.logo} alt={branch.branch_name} className="h-12 w-12 rounded object-cover" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {branch.address && (
                  <div className="text-sm">
                    <p className="text-muted-foreground mb-1">Address</p>
                    <p className="font-medium">{branch.address}</p>
                  </div>
                )}

                {branch.phone_number && (
                  <div className="text-sm">
                    <p className="text-muted-foreground mb-1">Phone</p>
                    <p className="font-medium">{branch.phone_number}</p>
                  </div>
                )}

                {branch.email && (
                  <div className="text-sm">
                    <p className="text-muted-foreground mb-1">Email</p>
                    <p className="font-medium">{branch.email}</p>
                  </div>
                )}

                <div className="flex gap-2 pt-3 border-t">
                  <Link href={`/settings/branches/${branch.id}/edit`} className="flex-1">
                    <Button variant="outline" className="w-full">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(branch.id, branch.branch_name)}
                    disabled={deleting}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Nigerian Context Card */}
      <Card className="mt-6 bg-green-50 dark:bg-green-950 border-green-200">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-2">🇳🇬 Nigerian Business Locations</h3>
          <p className="text-sm text-muted-foreground">
            Manage multiple branches across Nigeria. Track inventory, sales, and operations for each location separately.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
