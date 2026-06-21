"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiService } from "@/lib/api";
import { useApi, useMutation } from "@/lib/hooks";
import { Company } from "@/lib/types";
import { validateNigerianPhone, normalizeNigerianPhone } from "@/lib/nigerian-utils";
import { toast } from "sonner";

export default function AddBranchPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    branch_name: "",
    phone_number: "",
    email: "",
    address: "",
    is_headquarter: false,
  });

  const { data: companies } = useApi<Company[]>(() => apiService.get("/company/"), []);
  const { mutate: createBranch, loading: creating } = useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.branch_name.trim()) {
      toast.error("Please enter a branch name");
      return;
    }

    if (formData.phone_number && !validateNigerianPhone(formData.phone_number)) {
      toast.error("Please enter a valid Nigerian phone number (+234XXXXXXXXXX)");
      return;
    }

    const defaultCompanyId = companies?.[0]?.id;
    if (!defaultCompanyId) {
      toast.error("No company found. Please create a company first.");
      return;
    }

    const branchData = {
      company: defaultCompanyId,
      branch_name: formData.branch_name.trim(),
      phone_number: formData.phone_number ? normalizeNigerianPhone(formData.phone_number) : "",
      email: formData.email.trim(),
      address: formData.address.trim(),
      is_headquarter: formData.is_headquarter,
    };

    await createBranch(() => apiService.post("/branch/", branchData), {
      onSuccess: () => {
        toast.success("Branch created successfully");
        router.push("/settings/branches");
      },
      successMessage: "Branch created successfully",
    });
  };

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      <div className="mb-6">
        <Link href="/settings/branches">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Branches
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Add New Branch</h1>
        <p className="text-muted-foreground">Create a new branch location</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Branch Information</CardTitle>
              <CardDescription>Enter the details for the new branch</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="branch_name">Branch Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="branch_name"
                    value={formData.branch_name}
                    onChange={(e) => setFormData({ ...formData, branch_name: e.target.value })}
                    placeholder="e.g., Lagos Main Branch"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="e.g., 123 Allen Avenue, Ikeja, Lagos"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="phone_number">Phone Number</Label>
                    <Input
                      id="phone_number"
                      type="tel"
                      value={formData.phone_number}
                      onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                      placeholder="+234XXXXXXXXXX"
                    />
                    <p className="text-xs text-muted-foreground">Format: +234XXXXXXXXXX</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="branch@company.com"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="is_headquarter"
                    checked={formData.is_headquarter}
                    onChange={(e) => setFormData({ ...formData, is_headquarter: e.target.checked })}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="is_headquarter" className="cursor-pointer">
                    Mark as Headquarter
                  </Label>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" disabled={creating} className="flex-1">
                    <Save className="mr-2 h-4 w-4" />
                    {creating ? "Creating..." : "Create Branch"}
                  </Button>
                  <Link href="/settings/branches">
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
                <Building2 className="h-5 w-5" />
                Branch Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{formData.branch_name || "Not set"}</p>
              </div>
              {formData.address && (
                <div>
                  <p className="text-sm text-muted-foreground">Address</p>
                  <p className="font-medium text-sm">{formData.address}</p>
                </div>
              )}
              {formData.phone_number && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{formData.phone_number}</p>
                </div>
              )}
              {formData.is_headquarter && (
                <div className="pt-2 border-t">
                  <p className="text-sm font-medium text-yellow-600">⭐ Headquarter Branch</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-green-50 dark:bg-green-950 border-green-200">
            <CardHeader>
              <CardTitle className="text-sm">🇳🇬 Nigerian Format</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p>Phone: <strong>+234</strong> format</p>
              <p className="text-muted-foreground">Example: +2348012345678</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
