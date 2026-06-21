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
  User,
  Phone,
  Mail,
  MapPin,
  Check,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export default function AddCustomerPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    tax_number: "",
    is_active: true,
  });

  const [phoneError, setPhoneError] = useState("");

  const { mutate: createCustomer, loading: creating } = useMutation();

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
    if (!formData.first_name.trim()) {
      toast.error("First name is required");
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
      const customerData = {
        first_name: formData.first_name,
        last_name: formData.last_name || "",
        email: formData.email || null,
        phone: formData.phone ? normalizeNigerianPhone(formData.phone) : null,
        address: formData.address || null,
        tax_number: formData.tax_number || null,
        is_active: formData.is_active,
      };

      await createCustomer(() => apiService.post("/customers/", customerData), {
        onSuccess: (data) => {
          toast.success("Customer created successfully!");
          router.push("/customers");
        },
        successMessage: "Customer created successfully",
      });
    } catch (error: any) {
      console.error("Error creating customer:", error);
      toast.error(
        error.response?.data?.detail || "Failed to create customer"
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
                onClick={() => router.push("/customers")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-3xl font-bold tracking-tight">
                Add New Customer
              </h2>
            </div>
            <p className="text-muted-foreground">
              Add a new customer to your Nigerian business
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
                    Enter the customer's basic details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="first_name">
                        First Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="first_name"
                        placeholder="John"
                        value={formData.first_name}
                        onChange={(e) =>
                          handleInputChange("first_name", e.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="last_name">Last Name</Label>
                      <Input
                        id="last_name"
                        placeholder="Doe"
                        value={formData.last_name}
                        onChange={(e) =>
                          handleInputChange("last_name", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      <Mail className="inline h-4 w-4 mr-1" />
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john.doe@example.com"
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
                    <Label htmlFor="address">
                      <MapPin className="inline h-4 w-4 mr-1" />
                      Address
                    </Label>
                    <Textarea
                      id="address"
                      placeholder="123 Lagos Street, Lagos, Nigeria"
                      value={formData.address}
                      onChange={(e) =>
                        handleInputChange("address", e.target.value)
                      }
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tax_number">Tax Registration Number</Label>
                    <Input
                      id="tax_number"
                      placeholder="12345678-0001"
                      value={formData.tax_number}
                      onChange={(e) =>
                        handleInputChange("tax_number", e.target.value)
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      Nigerian Tax Identification Number (TIN)
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Status */}
              <Card>
                <CardHeader>
                  <CardTitle>Status</CardTitle>
                  <CardDescription>
                    Set the customer's account status
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={formData.is_active}
                      onChange={(e) =>
                        handleInputChange("is_active", e.target.checked)
                      }
                      className="h-4 w-4"
                    />
                    <Label htmlFor="is_active" className="cursor-pointer">
                      Active customer
                    </Label>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Inactive customers cannot make purchases
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar - Summary */}
            <div className="space-y-6">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Customer Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      {formData.is_active ? (
                        <div className="flex items-center gap-2 mt-1">
                          <Check className="h-4 w-4 text-green-600" />
                          <span className="text-green-600 font-medium">Active</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 mt-1">
                          <X className="h-4 w-4 text-red-600" />
                          <span className="text-red-600 font-medium">Inactive</span>
                        </div>
                      )}
                    </div>

                    {formData.first_name && (
                      <div>
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="font-medium">
                          {formData.first_name} {formData.last_name}
                        </p>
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
                          Creating Customer...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Create Customer
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => router.push("/customers")}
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
                  <CardTitle className="text-sm">🇳🇬 Nigerian Customer Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>• Phone: Use +234 format</p>
                  <p>• Tax No: TIN format (12345678-0001)</p>
                  <p>• All fields optional except first name</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
