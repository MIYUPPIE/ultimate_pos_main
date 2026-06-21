"use client";

import { forwardRef } from "react";
import { Sale, Payment } from "@/lib/types";
import { formatNaira } from "@/lib/nigerian-utils";

interface ThermalReceiptProps {
  sale: Sale;
  payments: Payment[];
}

/**
 * Thermal Receipt Component
 * Designed for 58mm/80mm thermal printers
 * Optimized for small printing size with compact layout
 */
export const ThermalReceipt = forwardRef<HTMLDivElement, ThermalReceiptProps>(
  ({ sale, payments }, ref) => {
    const totalPaid = payments.reduce((sum, payment) => {
      return sum + (payment.status === "completed" ? parseFloat(payment.amount) : 0);
    }, 0);

    const balance = (sale.grand_total || 0) - totalPaid;

    return (
      <div
        ref={ref}
        className="thermal-receipt"
        style={{
          width: "80mm", // Standard thermal printer width
          maxWidth: "80mm",
          margin: "0 auto",
          padding: "8mm",
          fontFamily: "'Courier New', monospace",
          fontSize: "10px",
          lineHeight: "1.4",
          color: "#000",
          backgroundColor: "#fff",
        }}
      >
        {/* Business Header */}
        <div style={{ textAlign: "center", marginBottom: "4mm" }}>
          <div style={{ fontSize: "14px", fontWeight: "bold", marginBottom: "2mm" }}>
            ULTIMATE POS
          </div>
          <div style={{ fontSize: "9px", marginBottom: "1mm" }}>
            Your Business Address Here
          </div>
          <div style={{ fontSize: "9px", marginBottom: "1mm" }}>
            Tel: +234 XXX XXX XXXX
          </div>
          <div style={{ fontSize: "9px" }}>
            Email: sales@yourpos.com
          </div>
        </div>

        {/* Dashed Line Separator */}
        <div style={{ borderTop: "1px dashed #000", margin: "3mm 0" }} />

        {/* Receipt Info */}
        <div style={{ fontSize: "10px", marginBottom: "3mm" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
            <span>Receipt #:</span>
            <span style={{ fontWeight: "bold" }}>SALE-{sale.id}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
            <span>Date:</span>
            <span>{new Date(sale.created_at).toLocaleDateString("en-NG", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
            <span>Time:</span>
            <span>{new Date(sale.created_at).toLocaleTimeString("en-NG", {
              hour: "2-digit",
              minute: "2-digit",
            })}</span>
          </div>
          {sale.customer && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Customer:</span>
              <span>ID #{sale.customer}</span>
            </div>
          )}
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "3mm 0" }} />

        {/* Items Header */}
        <div style={{ fontSize: "9px", fontWeight: "bold", marginBottom: "2mm" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ flex: 2 }}>ITEM</span>
            <span style={{ flex: 1, textAlign: "center" }}>QTY</span>
            <span style={{ flex: 1, textAlign: "right" }}>PRICE</span>
            <span style={{ flex: 1, textAlign: "right" }}>TOTAL</span>
          </div>
        </div>

        {/* Items */}
        <div style={{ fontSize: "9px", marginBottom: "3mm" }}>
          {sale.items && sale.items.length > 0 ? (
            sale.items.map((item: any, index: number) => (
              <div key={index} style={{ marginBottom: "2mm" }}>
                <div style={{ fontWeight: "600", marginBottom: "1mm" }}>
                  {item.product_name || item.name || `Product #${item.product || item.id}`}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ flex: 2 }}></span>
                  <span style={{ flex: 1, textAlign: "center" }}>
                    {item.quantity}
                  </span>
                  <span style={{ flex: 1, textAlign: "right" }}>
                    {formatNaira(item.price || item.unit_price || 0)}
                  </span>
                  <span style={{ flex: 1, textAlign: "right", fontWeight: "bold" }}>
                    {formatNaira(item.total_price || (item.quantity * (item.price || item.unit_price || 0)))}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div style={{ textAlign: "center", padding: "4mm", fontStyle: "italic", color: "#666" }}>
              No items in this sale
            </div>
          )}
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "3mm 0" }} />

        {/* Totals */}
        <div style={{ fontSize: "10px", marginBottom: "3mm" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
            <span>Subtotal:</span>
            <span>{formatNaira(sale.sub_total || 0)}</span>
          </div>
          
          {sale.discount && sale.discount > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
              <span>Discount:</span>
              <span>-{formatNaira(sale.discount)}</span>
            </div>
          )}
          
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
            <span>VAT (7.5%):</span>
            <span>{formatNaira(sale.total_tax || 0)}</span>
          </div>
          
          <div style={{ borderTop: "2px solid #000", paddingTop: "2mm", marginTop: "2mm" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: "bold" }}>
              <span>TOTAL:</span>
              <span>{formatNaira(sale.grand_total || 0)}</span>
            </div>
          </div>
        </div>

        {/* Payment Info */}
        {payments.length > 0 && (
          <>
            <div style={{ borderTop: "1px dashed #000", margin: "3mm 0" }} />
            <div style={{ fontSize: "10px", marginBottom: "3mm" }}>
              <div style={{ fontWeight: "bold", marginBottom: "2mm" }}>
                PAYMENT DETAILS
              </div>
              {payments.map((payment, index) => (
                <div key={index} style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
                  <span style={{ textTransform: "capitalize" }}>
                    {payment.payment_method.replace("_", " ")}:
                  </span>
                  <span>{formatNaira(parseFloat(payment.amount))}</span>
                </div>
              ))}
              <div style={{ borderTop: "1px solid #000", paddingTop: "2mm", marginTop: "2mm" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                  <span>Paid:</span>
                  <span>{formatNaira(totalPaid)}</span>
                </div>
              </div>
              {balance > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1mm", color: "#ff0000" }}>
                  <span>Balance Due:</span>
                  <span style={{ fontWeight: "bold" }}>{formatNaira(balance)}</span>
                </div>
              )}
              {balance < 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1mm" }}>
                  <span>Change:</span>
                  <span style={{ fontWeight: "bold" }}>{formatNaira(Math.abs(balance))}</span>
                </div>
              )}
            </div>
          </>
        )}

        <div style={{ borderTop: "1px dashed #000", margin: "3mm 0" }} />

        {/* Footer */}
        <div style={{ textAlign: "center", fontSize: "9px", marginTop: "4mm" }}>
          <div style={{ marginBottom: "2mm" }}>
            Thank you for your business!
          </div>
          <div style={{ marginBottom: "2mm" }}>
            Powered by Ultimate POS
          </div>
          <div style={{ fontSize: "8px", fontStyle: "italic" }}>
            This is a valid tax invoice
          </div>
        </div>

        {/* Barcode/QR Code Placeholder */}
        <div style={{ textAlign: "center", marginTop: "4mm" }}>
          <div style={{ 
            fontSize: "20px", 
            fontFamily: "'Libre Barcode 39', monospace",
            letterSpacing: "2px",
            marginBottom: "2mm"
          }}>
            *SALE{sale.id}*
          </div>
        </div>
      </div>
    );
  }
);

ThermalReceipt.displayName = "ThermalReceipt";
