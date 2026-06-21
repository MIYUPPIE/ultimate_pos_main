"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Search, Filter, Download, Check, X, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { apiService } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { Payment } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";
import { toast } from "sonner";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  pos: "POS Terminal",
  ussd: "USSD",
  online: "Online Payment",
};

const PAYMENT_STATUS_COLORS: Record<string, "default" | "secondary" | "destructive"> = {
  completed: "default",
  pending: "secondary",
  failed: "destructive",
  refunded: "secondary",
};

export default function PaymentsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMethod, setFilterMethod] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  const { data: payments, loading, refetch } = useApi<Payment[]>(
    () => apiService.get("/payments/"),
    []
  );

  const filteredPayments = payments?.filter((payment) => {
    const matchesSearch = 
      payment.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.sale?.toString().includes(searchTerm) ||
      payment.amount.includes(searchTerm);

    const matchesMethod = filterMethod === "all" || payment.payment_method === filterMethod;
    const matchesStatus = filterStatus === "all" || payment.status === filterStatus;

    return matchesSearch && matchesMethod && matchesStatus;
  }) || [];

  const stats = {
    total: payments?.length || 0,
    completed: payments?.filter(p => p.status === "completed").length || 0,
    pending: payments?.filter(p => p.status === "pending").length || 0,
    totalAmount: payments
      ?.filter(p => p.status === "completed")
      .reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0,
  };

  const handleExport = () => {
    toast.info("Export feature coming soon");
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <Check className="h-4 w-4" />;
      case "failed":
        return <X className="h-4 w-4" />;
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "refunded":
        return <RefreshCw className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Payments</h1>
        <p className="text-muted-foreground">Manage and track all payment transactions</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Check className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <span className="text-xl">₦</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNaira(stats.totalAmount)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by reference, sale ID, or amount..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
                <Filter className="mr-2 h-4 w-4" />
                Filters
              </Button>
              <Button variant="outline" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>

            {showFilters && (
              <div className="grid gap-4 md:grid-cols-2 pt-4 border-t">
                <div className="space-y-2">
                  <Label htmlFor="filterMethod">Payment Method</Label>
                  <select
                    id="filterMethod"
                    value={filterMethod}
                    onChange={(e) => setFilterMethod(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="all">All Methods</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="pos">POS Terminal</option>
                    <option value="ussd">USSD</option>
                    <option value="online">Online Payment</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="filterStatus">Status</Label>
                  <select
                    id="filterStatus"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="all">All Statuses</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Payments List */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Transactions</CardTitle>
          <CardDescription>
            Showing {filteredPayments.length} of {stats.total} payments
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
              <p className="text-muted-foreground">No payments found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <Badge variant={PAYMENT_STATUS_COLORS[payment.status]} className="flex items-center gap-1">
                        {getStatusIcon(payment.status)}
                        {payment.status}
                      </Badge>
                      <span className="font-medium capitalize">
                        {PAYMENT_METHOD_LABELS[payment.payment_method] || payment.payment_method}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      {payment.reference && (
                        <p>Reference: <span className="font-mono">{payment.reference}</span></p>
                      )}
                      {payment.sale && (
                        <p>
                          Sale: <Link href={`/sales/${payment.sale}`} className="text-blue-600 hover:underline">
                            #{payment.sale}
                          </Link>
                        </p>
                      )}
                      <p>
                        {new Date(payment.created_at).toLocaleDateString("en-NG", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">{formatNaira(parseFloat(payment.amount))}</p>
                    <p className="text-xs text-muted-foreground">{payment.currency}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nigerian Context Card */}
      <Card className="mt-6 bg-green-50 dark:bg-green-950 border-green-200">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-2">🇳🇬 Nigerian Payment Methods</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Supports all major Nigerian payment methods including Cash, Bank Transfer, POS terminals, USSD, and online payments.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-medium">💵</span>
              <span>Cash</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">🏦</span>
              <span>Transfer</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">💳</span>
              <span>POS</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">📱</span>
              <span>USSD</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">🌐</span>
              <span>Online</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
