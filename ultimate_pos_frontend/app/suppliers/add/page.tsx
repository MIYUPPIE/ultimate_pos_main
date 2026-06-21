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
import { useMutation } from "@/lib/hooks";
import { formatNigerianPhone, validateNigerianPhone, normalizeNigerianPhone } from "@/lib/nigerian-utils";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Truck,
  Phone,
  Mail,
  MapPin,
  Globe,
  FileText,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export default function AddSupplierPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    tax_id: "",
    website: "",
    additional_notes: "",
  });

  const [phoneError, setPhoneError] = useState("");

  const { mutate: createSupplier, loading: creating } = useMutation();

  const handleInputChange = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });

    // Validate phone on change
    if (field === "phone") {
      if (value && !validateNigerianPhone(value)) {
        setPhoneError("Please enter a valid Nigerian phone number");
      } else {
        setPhoneError("");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      toast.error("Supplier name is required");
      return;
    }

    if (formData.phone && !validateNigerianPhone(formData.phone)) {
      toast.error("Please enter a valid Nigerian phone number");
      return;
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    try {
      const supplierData = {
        name: formData.name,
        email: formData.email || null,
        phone: formData.phone ? normalizeNigerianPhone(formData.phone) : null,
        address: formData.address || null,
        tax_id: formData.tax_id || null,
        website: formData.website || null,
        additional_notes: formData.additional_notes || null,
      };

      await createSupplier(() => apiService.post("/suppliers/", supplierData), {
        onSuccess: (data) => {
          toast.success("Supplier created successfully!");
          router.push("/suppliers");
        },
        successMessage: "Supplier created successfully",
      });
    } catch (error: any) {
      console.error("Error creating supplier:", error);
      toast.error(
        error.response?.data?.detail || "Failed to create supplier"
      );
    }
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
                onClick={() => router.push("/suppliers")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-3xl font-bold tracking-tight">
                Add New Supplier
              </h2>
            </div>
            <p className="text-muted-foreground">
              Add a new supplier to your Nigerian business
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
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Enter the supplier's basic details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Supplier Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="ABC Suppliers Ltd"
                      value={formData.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      <Mail className="inline h-4 w-4 mr-1" />
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="supplier@example.com"
                      value={formData.email}
                      onChange={(e) =>
                        handleInputChange("email", e.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      <Phone className="inline h-4 w-4 mr-1" />
                      Phone Number (Nigerian)
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+234 803 123 4567"
                      value={formData.phone}
                      onChange={(e) =>
                        handleInputChange("phone", e.target.value)
                      }
                    />
                    {phoneError && (
                      <p className="text-sm text-red-500">{phoneError}</p>
                    )}
                    {formData.phone && !phoneError && (
                      <p className="text-sm text-green-600">
                        ✓ {formatNigerianPhone(formData.phone)}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">
                      <Globe className="inline h-4 w-4 mr-1" />
                      Website
                    </Label>
                    <Input
                      id="website"
                      type="url"
                      placeholder="https://supplier.com"
                      value={formData.website}
                      onChange={(e) =>
                        handleInputChange("website", e.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">
                      <MapPin className="inline h-4 w-4 mr-1" />
                      Address
                    </Label>
                    <Textarea
                      id="address"
                      placeholder="123 Industrial Road, Lagos, Nigeria"
                      value={formData.address}
                      onChange={(e) =>
                        handleInputChange("address", e.target.value)
                      }
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tax_id">Tax ID</Label>
                    <Input
                      id="tax_id"
                      placeholder="12345678-0001"
                      value={formData.tax_id}
                      onChange={(e) =>
                        handleInputChange("tax_id", e.target.value)
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      Nigerian Tax Identification Number (TIN)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="additional_notes">
                      <FileText className="inline h-4 w-4 mr-1" />
                      Additional Notes
                    </Label>
                    <Textarea
                      id="additional_notes"
                      placeholder="Any additional information about this supplier..."
                      value={formData.additional_notes}
                      onChange={(e) =>
                        handleInputChange("additional_notes", e.target.value)
                      }
                      rows={4}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Summary */}
            <div className="space-y-6">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    Supplier Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {formData.name && (
                      <div>
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="font-medium">{formData.name}</p>
                      </div>
                    )}

                    {formData.phone && !phoneError && (
                      <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="font-medium">
                          {formatNigerianPhone(formData.phone)}
                        </p>
                      </div>
                    )}

                    {formData.email && (
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium text-sm break-words">{formData.email}</p>
                      </div>
                    )}

                    {formData.website && (
                      <div>
                        <p className="text-sm text-muted-foreground">Website</p>
                        <p className="font-medium text-sm break-words text-blue-600">{formData.website}</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 space-y-2">
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={creating || !!phoneError}
                    >
                      {creating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Supplier...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Create Supplier
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => router.push("/suppliers")}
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
                  <CardTitle className="text-sm">🇳🇬 Nigerian Supplier Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>• Phone: Use +234 format</p>
                  <p>• Tax ID: TIN format</p>
                  <p>• All fields optional except name</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
