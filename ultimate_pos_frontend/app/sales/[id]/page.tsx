"use client";

import { useState, useRef, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Printer, Download, Share2, Check, X, CreditCard, Receipt as ReceiptIcon, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiService } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { Sale, Payment } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";
import { ThermalReceipt } from "@/components/thermal-receipt";
import { toast } from "sonner";

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export default function SaleInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  // Unwrap params for Next.js 15
  const { id } = use(params);
  
  const router = useRouter();
  const printRef = useRef<HTMLDivElement>(null);
  
  const { data: sale, loading: saleLoading } = useApi<Sale>(
    () => apiService.get(`/sales/${id}/`),
    [id]
  );

  const { data: paymentsResponse, loading: paymentsLoading } = useApi<PaginatedResponse<Payment> | Payment[]>(
    () => apiService.get(`/payments/?sale=${id}`),
    [id]
  );

  // Handle both paginated and array responses
  const payments = Array.isArray(paymentsResponse)
    ? paymentsResponse
    : paymentsResponse?.results || [];

  const [showThermalReceipt, setShowThermalReceipt] = useState(false);
  const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank_transfer" | "pos" | "ussd">("cash");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const thermalReceiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const handlePrintThermalReceipt = () => {
    const printWindow = window.open("", "_blank");
    if (printWindow && thermalReceiptRef.current) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt - SALE-${id}</title>
            <style>
              @media print {
                body { margin: 0; padding: 0; }
                @page { margin: 0; size: 80mm auto; }
              }
            </style>
          </head>
          <body>
            ${thermalReceiptRef.current.innerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
      printWindow.close();
    }
  };

  const handleDownloadPDF = () => {
    toast.info("PDF download feature coming soon");
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Invoice #${sale?.id}`,
        text: `Sale invoice for ₦${formatNaira(sale?.grand_total || 0)}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Invoice link copied to clipboard");
    }
  };

  const handleMarkAsPaid = async () => {
    if (!sale) return;

    const amount = parseFloat(paymentAmount) || balance;
    
    if (amount <= 0) {
      toast.error("Payment amount must be greater than zero");
      return;
    }

    if (amount > balance) {
      toast.error(`Payment amount cannot exceed balance (${formatNaira(balance)})`);
      return;
    }

    try {
      setIsProcessingPayment(true);

      const paymentData = {
        sale: sale.id,
        amount: amount.toString(),
        currency: "NGN",
        payment_method: paymentMethod,
        reference: `${paymentMethod.toUpperCase()}-${Date.now()}`,
        status: "completed",
      };

      await apiService.post("/payments/", paymentData);

      toast.success("Payment recorded successfully");
      setShowMarkAsPaidModal(false);
      setPaymentAmount("");
      
      // Refresh the page to show updated payment
      window.location.reload();

    } catch (error: any) {
      console.error("Payment failed:", error);
      
      let errorMessage = "Failed to record payment. Please try again.";
      if (error?.response?.data) {
        const errorData = error.response.data;
        if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else if (errorData.detail) {
          errorMessage = errorData.detail;
        }
      }
      
      toast.error(errorMessage, { duration: 5000 });
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (saleLoading || paymentsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="container mx-auto p-6">
        <p className="text-center text-muted-foreground">Sale not found</p>
      </div>
    );
  }

  const totalPaid = payments.reduce((sum, payment) => {
    return sum + (payment.status === "completed" ? parseFloat(payment.amount) : 0);
  }, 0);

  const balance = (sale.grand_total || 0) - totalPaid;
  const isPaid = balance <= 0;

  return (
    <div className="container mx-auto p-6 max-w-5xl">
      {/* Action Bar - Hidden when printing */}
      <div className="mb-6 print:hidden">
        <Link href="/sales">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Sales
          </Button>
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Invoice #{sale.id}</h1>
            <p className="text-muted-foreground">
              {new Date(sale.created_at).toLocaleDateString("en-NG", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isPaid && (
              <Link href={`/pos?edit_sale=${id}`}>
                <Button 
                  variant="outline"
                  className="border-blue-600 text-blue-600 hover:bg-blue-50"
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit in POS
                </Button>
              </Link>
            )}
            {balance > 0 && (
              <Button 
                onClick={() => {
                  setPaymentAmount(balance.toString());
                  setShowMarkAsPaidModal(true);
                }}
                className="bg-green-600 hover:bg-green-700"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                {isPaid ? "Add Payment" : `Mark as Paid (${formatNaira(balance)})`}
              </Button>
            )}
            {balance <= 0 && (
              <Button 
                onClick={() => {
                  setPaymentAmount("");
                  setShowMarkAsPaidModal(true);
                }}
                variant="outline"
                className="border-green-600 text-green-600 hover:bg-green-50"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Add Additional Payment
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => setShowThermalReceipt(true)}
            >
              <ReceiptIcon className="mr-2 h-4 w-4" />
              Thermal Receipt
            </Button>
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
            <Button variant="outline" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-4 w-4" />
              PDF
            </Button>
            <Button onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          </div>
        </div>
      </div>

      {/* Invoice Content - Printable */}
      <div ref={printRef} className="space-y-6">
        {/* Header */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold">INVOICE</h2>
                <p className="text-muted-foreground">Invoice #: {sale.id}</p>
                <p className="text-muted-foreground">
                  Date: {new Date(sale.created_at).toLocaleDateString("en-NG")}
                </p>
              </div>
              <div className="text-right">
                <Badge variant={isPaid ? "default" : "destructive"} className="text-lg py-1 px-3">
                  {isPaid ? "PAID" : "UNPAID"}
                </Badge>
              </div>
            </div>

            <Separator className="my-6" />

            {/* Customer Info */}
            {sale.customer_details && (
              <div className="mb-6">
                <h3 className="font-semibold mb-2">Bill To:</h3>
                <p className="font-medium">
                  {sale.customer_details.first_name} {sale.customer_details.last_name}
                </p>
                {sale.customer_details.phone && (
                  <p className="text-sm text-muted-foreground">{sale.customer_details.phone}</p>
                )}
                {sale.customer_details.email && (
                  <p className="text-sm text-muted-foreground">{sale.customer_details.email}</p>
                )}
                {sale.customer_details.address && (
                  <p className="text-sm text-muted-foreground">{sale.customer_details.address}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Items Table */}
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b">
                  <tr className="text-left">
                    <th className="pb-2">#</th>
                    <th className="pb-2">Product</th>
                    <th className="pb-2 text-right">Qty</th>
                    <th className="pb-2 text-right">Price</th>
                    <th className="pb-2 text-right">Tax</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {sale.items.map((item, index) => (
                    <tr key={item.id} className="border-b">
                      <td className="py-3">{index + 1}</td>
                      <td className="py-3">
                        {item.product_details?.name || `Product #${item.product}`}
                      </td>
                      <td className="py-3 text-right">{item.quantity}</td>
                      <td className="py-3 text-right">
                        {formatNaira(item.product_details?.price || 0)}
                      </td>
                      <td className="py-3 text-right">
                        {item.tax_amount ? formatNaira(item.tax_amount) : "-"}
                      </td>
                      <td className="py-3 text-right font-medium">
                        {item.total ? formatNaira(item.total) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Separator className="my-6" />

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-64 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span>{formatNaira(sale.sub_total || 0)}</span>
                </div>
                {sale.total_tax && sale.total_tax > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT (7.5%):</span>
                    <span>{formatNaira(sale.total_tax)}</span>
                  </div>
                )}
                {sale.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount:</span>
                    <span>-{formatNaira(sale.discount)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>{formatNaira(sale.grand_total || 0)}</span>
                </div>
                {!isPaid && (
                  <>
                    <div className="flex justify-between text-green-600">
                      <span>Paid:</span>
                      <span>{formatNaira(totalPaid)}</span>
                    </div>
                    <div className="flex justify-between text-red-600 font-bold">
                      <span>Balance Due:</span>
                      <span>{formatNaira(balance)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payments */}
        {payments && payments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <div>
                      <p className="font-medium capitalize">{payment.payment_method.replace("_", " ")}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(payment.created_at).toLocaleDateString("en-NG")}
                      </p>
                      {payment.reference && (
                        <p className="text-xs text-muted-foreground">Ref: {payment.reference}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatNaira(parseFloat(payment.amount))}</p>
                      <Badge variant={payment.status === "completed" ? "default" : "secondary"} className="text-xs">
                        {payment.status === "completed" && <Check className="w-3 h-3 mr-1" />}
                        {payment.status === "failed" && <X className="w-3 h-3 mr-1" />}
                        {payment.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <Card className="bg-green-50 dark:bg-green-950 border-green-200 print:hidden">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold mb-1">🇳🇬 Nigerian Business</h3>
                <p className="text-sm text-muted-foreground">
                  All amounts in Nigerian Naira (₦). VAT at 7.5% where applicable.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Thermal Receipt Modal */}
      <Dialog open={showThermalReceipt} onOpenChange={setShowThermalReceipt}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Thermal Receipt</DialogTitle>
            <DialogDescription>
              58mm/80mm thermal printer format
            </DialogDescription>
          </DialogHeader>
          
          <div className="max-h-[600px] overflow-y-auto bg-gray-100 p-4 rounded">
            <div style={{ display: showThermalReceipt ? "block" : "none" }}>
              <ThermalReceipt ref={thermalReceiptRef} sale={sale} payments={payments} />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowThermalReceipt(false)}>
              Close
            </Button>
            <Button onClick={handlePrintThermalReceipt}>
              <Printer className="mr-2 h-4 w-4" />
              Print Receipt
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Mark as Paid Modal */}
      <Dialog open={showMarkAsPaidModal} onOpenChange={setShowMarkAsPaidModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record a payment for this sale
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex justify-between mb-2">
                <span className="text-sm text-muted-foreground">Total Amount:</span>
                <span className="font-bold">{formatNaira(sale.grand_total || 0)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-muted-foreground">Amount Paid:</span>
                <span className="font-bold text-green-600">{formatNaira(totalPaid)}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between">
                <span className="font-medium">Balance Due:</span>
                <span className="text-xl font-bold text-red-600">{formatNaira(balance)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Payment Amount</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="Enter payment amount"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
              >
                <option value="cash">Cash</option>
                <option value="pos">POS/Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="ussd">USSD</option>
              </select>
            </div>

            <div className="flex gap-2">
              <Button
                className="flex-1 bg-green-600 hover:bg-green-700"
                onClick={handleMarkAsPaid}
                disabled={isProcessingPayment}
              >
                {isProcessingPayment ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Record Payment
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowMarkAsPaidModal(false)}
                disabled={isProcessingPayment}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .container, .container * {
            visibility: visible;
          }
          .container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
