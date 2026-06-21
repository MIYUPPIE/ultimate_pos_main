"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trash2, Edit, Plus, Percent, CheckCircle2, XCircle } from "lucide-react";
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
import { TaxGroup } from "@/lib/types";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";

export default function TaxGroupsPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: taxGroups,
    loading,
    refetch,
  } = useApi<TaxGroup[]>(() => apiService.get("/tax-groups/"), []);

  const { mutate: deleteTaxGroup, loading: deleting } = useMutation();

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete tax group "${name}"?`)) return;

    await deleteTaxGroup(() => apiService.delete(`/tax-groups/${id}/`), {
      onSuccess: () => {
        toast.success("Tax group deleted successfully");
        refetch();
      },
      successMessage: "Tax group deleted",
    });
  };

  const filteredTaxGroups = taxGroups?.filter((group) =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCount = taxGroups?.filter((g) => g.status === "ACTIVE").length || 0;
  const inactiveCount = taxGroups?.filter((g) => g.status === "INACTIVE").length || 0;

  if (loading) {
    return <LoadingIndicator />;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Tax Groups</h1>
          <p className="text-muted-foreground">
            Manage VAT and tax rates for your products
          </p>
        </div>
        <Link href="/tax-groups/add">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Tax Group
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Tax Groups
            </CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taxGroups?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              All tax configurations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeCount}</div>
            <p className="text-xs text-muted-foreground">
              Currently in use
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inactive</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inactiveCount}</div>
            <p className="text-xs text-muted-foreground">
              Not being used
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Tax Groups</CardTitle>
          <CardDescription>
            Search and manage your tax rate configurations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Input
              placeholder="Search tax groups..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>

          {/* Tax Groups List */}
          <div className="space-y-3">
            {filteredTaxGroups && filteredTaxGroups.length > 0 ? (
              filteredTaxGroups.map((group) => (
                <div
                  key={group.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{group.name}</h3>
                      <Badge
                        variant={group.status === "ACTIVE" ? "default" : "secondary"}
                        className="flex items-center gap-1"
                      >
                        {group.status === "ACTIVE" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {group.status}
                      </Badge>
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Percent className="h-3 w-3" />
                        {group.tax_rate}%
                      </Badge>
                    </div>
                    {group.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {group.description}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Created: {new Date(group.created_at).toLocaleDateString("en-NG")}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/tax-groups/${group.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(group.id, group.name)}
                      disabled={deleting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <Percent className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No tax groups found</h3>
                <p className="text-muted-foreground">
                  {searchTerm
                    ? "Try adjusting your search"
                    : "Get started by creating your first tax group"}
                </p>
                {!searchTerm && (
                  <Link href="/tax-groups/add">
                    <Button className="mt-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Tax Group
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
