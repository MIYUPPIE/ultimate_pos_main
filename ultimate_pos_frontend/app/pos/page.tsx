"use client";

import { useRouter } from "next/navigation";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductImage } from "@/components/ui/product-image";
import { Separator } from "@/components/ui/separator";
import { useCustomers, useProducts, useMutation } from "@/lib/hooks";
import { Customer, Product } from "@/lib/interfaces";
import { apiService } from "@/lib/api";
import { formatNaira, validateNigerianPhone, normalizeNigerianPhone } from "@/lib/nigerian-utils";
import { toast } from "sonner";
import { ThermalReceipt } from "@/components/thermal-receipt";
import {
  Calculator,
  CreditCard,
  DollarSign,
  Loader2,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Users,
  CheckCircle,
  Printer,
  X,
  PauseCircle,
  PlayCircle,
  Eye,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";

// Product and Customer interfaces

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  total: number;
  display_image: string | null;
}

interface Cart {
  id: string;
  items: CartItem[];
  customer: Customer | null;
  createdAt: Date;
}

interface ParkedSale {
  id: string;
  cart: Cart;
  parkedAt: Date;
}

export default function POSPage() {
  const router = useRouter();
  const thermalReceiptRef = useRef<HTMLDivElement>(null);
  
  // API hooks - use large page size to get most/all items for POS
  const {
    data: apiProducts,
    loading: productsLoading,
    error: productsError,
    loadMore: loadMoreProducts,
    paginationInfo: productsPagination,
  } = useProducts({ limit: 1000 }); // Large limit for POS
  const {
    data: apiCustomers,
    loading: customersLoading,
    loadMore: loadMoreCustomers,
    paginationInfo: customersPagination,
  } = useCustomers({ limit: 1000 }); // Large limit for POS

  // Multi-cart state management
  const [carts, setCarts] = useState<Cart[]>([
    {
      id: "cart-1",
      items: [],
      customer: null,
      createdAt: new Date(),
    },
  ]);
  const [activeCartId, setActiveCartId] = useState<string>("cart-1");
  const [parkedSales, setParkedSales] = useState<ParkedSale[]>([]);

  // Modal states
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showThermalReceipt, setShowThermalReceipt] = useState(false);
  const [showParkedSales, setShowParkedSales] = useState(false);
  const [paymentPhone, setPaymentPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"ussd" | "bank_transfer" | "pos">("ussd");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  // Calculator state
  const [calcDisplay, setCalcDisplay] = useState("0");
  const [calcPrevValue, setCalcPrevValue] = useState<number | null>(null);
  const [calcOperation, setCalcOperation] = useState<string | null>(null);
  const [calcNewNumber, setCalcNewNumber] = useState(true);

  // Sale data for thermal receipt
  const [completedSale, setCompletedSale] = useState<any>(null);
  const [completedPayments, setCompletedPayments] = useState<any[]>([]);

  // Load parked sales from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("parkedSales");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setParkedSales(
          parsed.map((p: any) => ({
            ...p,
            parkedAt: new Date(p.parkedAt),
            cart: {
              ...p.cart,
              createdAt: new Date(p.cart.createdAt),
            },
          }))
        );
      } catch (e) {
        console.error("Failed to load parked sales:", e);
      }
    }
  }, []);

  // Save parked sales to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("parkedSales", JSON.stringify(parkedSales));
  }, [parkedSales]);

  // Type the data arrays
  const products: Product[] = apiProducts || [];
  const customers: Customer[] = apiCustomers || [];

  // Get active cart
  const activeCart = carts.find((c) => c.id === activeCartId) || carts[0];
  const cartItems = activeCart.items;
  const selectedCustomer = activeCart.customer;

  // Multi-cart management functions
  const addNewCart = () => {
    const newCart: Cart = {
      id: `cart-${Date.now()}`,
      items: [],
      customer: null,
      createdAt: new Date(),
    };
    setCarts([...carts, newCart]);
    setActiveCartId(newCart.id);
    toast.success("New cart created");
  };

  const closeCart = (cartId: string) => {
    if (carts.length === 1) {
      toast.error("Cannot close the last cart");
      return;
    }
    const cartToClose = carts.find((c) => c.id === cartId);
    if (cartToClose && cartToClose.items.length > 0) {
      toast.error("Cannot close a cart with items. Complete or park the sale first.");
      return;
    }
    setCarts(carts.filter((c) => c.id !== cartId));
    if (activeCartId === cartId) {
      setActiveCartId(carts[0].id);
    }
    toast.success("Cart closed");
  };

  const updateCartCustomer = (customer: Customer | null) => {
    setCarts(
      carts.map((c) =>
        c.id === activeCartId ? { ...c, customer } : c
      )
    );
  };

  const updateCartItems = (items: CartItem[]) => {
    setCarts(
      carts.map((c) =>
        c.id === activeCartId ? { ...c, items } : c
      )
    );
  };

  // Park/Hold sale functions
  const parkCurrentSale = () => {
    if (cartItems.length === 0) {
      toast.error("Cannot park an empty cart");
      return;
    }
    const parkedSale: ParkedSale = {
      id: `parked-${Date.now()}`,
      cart: { ...activeCart },
      parkedAt: new Date(),
    };
    setParkedSales([...parkedSales, parkedSale]);
    updateCartItems([]);
    updateCartCustomer(null);
    toast.success("Sale parked successfully");
  };

  const restoreParkedSale = (parkedId: string) => {
    const parked = parkedSales.find((p) => p.id === parkedId);
    if (!parked) return;

    // Create new cart with parked data
    const restoredCart: Cart = {
      ...parked.cart,
      id: `cart-${Date.now()}`,
      createdAt: new Date(),
    };
    setCarts([...carts, restoredCart]);
    setActiveCartId(restoredCart.id);
    setParkedSales(parkedSales.filter((p) => p.id !== parkedId));
    setShowParkedSales(false);
    toast.success("Sale restored");
  };

  const deleteParkedSale = (parkedId: string) => {
    setParkedSales(parkedSales.filter((p) => p.id !== parkedId));
    toast.success("Parked sale deleted");
  };

  // Filter products based on search term and active status
  const filteredProducts = products.filter((product) => {
    const searchLower = productSearchTerm.toLowerCase();
    const isActive = product.status === "ACTIVE" || product.status === null;
    const matchesSearch =
      (product.name || "").toLowerCase().includes(searchLower) ||
      (product.description || "").toLowerCase().includes(searchLower);
    return isActive && matchesSearch;
  });

  // Filter customers based on search term and active status
  const filteredCustomers = customers.filter((customer) => {
    const searchLower = customerSearchTerm.toLowerCase();
    const fullName = `${customer.first_name || ""} ${
      customer.last_name || ""
    }`.toLowerCase();
    const matchesSearch =
      fullName.includes(searchLower) ||
      (customer.email || "").toLowerCase().includes(searchLower) ||
      (customer.phone || "").includes(searchLower);
    return customer.is_active && matchesSearch;
  });

  // Cart operations
  const addToCart = (product: Product) => {
    const existingItem = cartItems.find((item) => item.id === product.id);

    if (existingItem) {
      updateCartItems(
        cartItems.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total: (item.quantity + 1) * item.price,
              }
            : item
        )
      );
    } else {
      updateCartItems([
        ...cartItems,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          total: product.price,
          display_image: product.display_image,
        },
      ]);
    }
  };

  const updateCartItemQuantity = (id: number, change: number) => {
    const newItems = cartItems
      .map((item) => {
        if (item.id === id) {
          const newQuantity = Math.max(0, item.quantity + change);
          if (newQuantity === 0) {
            return null;
          }
          return {
            ...item,
            quantity: newQuantity,
            total: newQuantity * item.price,
          };
        }
        return item;
      })
      .filter(Boolean) as CartItem[];
    updateCartItems(newItems);
  };

  const removeFromCart = (id: number) => {
    updateCartItems(cartItems.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    updateCartItems([]);
    updateCartCustomer(null);
  };

  // Nigerian payment handler
  const handleNigerianPayment = async () => {
    if (paymentMethod === "ussd" && !paymentPhone.trim()) {
      toast.error("Please enter your phone number for USSD payment");
      return;
    }

    // Validate Nigerian phone number for USSD
    if (paymentMethod === "ussd") {
      const isValid = validateNigerianPhone(paymentPhone);
      if (!isValid) {
        toast.error("Please enter a valid Nigerian phone number (e.g., +234 803 123 4567)");
        return;
      }
    }

    try {
      setIsProcessingPayment(true);

      // Close modal first
      setShowPaymentModal(false);
      const phone = paymentPhone;
      setPaymentPhone("");

      // Process the sale with the selected payment method
      await processSale(paymentMethod, phone);

    } catch (error) {
      console.error("Payment failed:", error);
      toast.error("Failed to process payment. Please try again.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Process sale and create payment
  const processSale = async (method: string, phone?: string) => {
    try {
      // Validate cart is not empty
      if (cartItems.length === 0) {
        toast.error("Please add items to cart before creating a sale");
        return;
      }

      // Prepare sale data
      const saleData = {
        customer: selectedCustomer?.id || null,
        items: cartItems.map(item => ({
          product: item.id,
          quantity: item.quantity
        })),
        discount: 0
      };

      console.log("Creating sale with data:", JSON.stringify(saleData, null, 2));

      // Create the sale
      const saleResponse: any = await apiService.post("/sales/", saleData);
      console.log("Sale response:", saleResponse);
      const sale = saleResponse.data || saleResponse;

      if (!sale || !sale.id) {
        throw new Error("Failed to create sale");
      }

      // Prepare payment data
      const paymentData = {
        sale: sale.id,
        amount: total.toString(),
        currency: "NGN",
        payment_method: method,
        reference: `${method.toUpperCase()}-${Date.now()}`,
        status: method === "cash" ? "completed" : "pending",
        phone_number: phone || null
      };

      // Create the payment record and capture response
      const paymentResponse: any = await apiService.post("/payments/", paymentData);
      const paymentRecord = paymentResponse?.data || paymentResponse;

      // Fetch the freshest sale details (payment response already embeds sale_details)
      let refreshedSale = paymentRecord?.sale_details;
      if (!refreshedSale || !refreshedSale.id) {
        try {
          const saleDetailsResponse: any = await apiService.get(`/sales/${sale.id}/`);
          refreshedSale = saleDetailsResponse?.data || saleDetailsResponse;
        } catch (fetchError) {
          console.warn("Failed to fetch updated sale details, falling back to original sale.", fetchError);
          refreshedSale = sale;
        }
      }

      // Show success message based on payment method
      let successMessage = "Sale completed successfully!";
      if (method === "ussd") {
        successMessage = "USSD code sent! Please dial the code to complete payment.";
      } else if (method === "bank_transfer") {
        successMessage = "Sale created! Please complete the bank transfer.";
      } else if (method === "pos") {
        successMessage = "POS payment initiated! Please insert/tap card.";
      }

      toast.success(successMessage);

      // For cash payment, show thermal receipt
      if (method === "cash") {
        setCompletedSale(refreshedSale);
        setCompletedPayments([paymentRecord]);
        setShowThermalReceipt(true);
        // Don't clear cart yet - wait for user to close thermal receipt modal
      } else {
        // For non-cash payments, clear cart immediately
        updateCartItems([]);
        updateCartCustomer(null);
      }

      // Keep latest payment handy for future reference (even if modal isn't shown)
      if (method !== "cash") {
        setCompletedSale(refreshedSale);
        setCompletedPayments([paymentRecord]);
      }

      setPaymentMethod("ussd"); // Reset to ussd (default first payment method)

      // Store sale ID for navigation
      // User can navigate manually if needed
      console.log(`Sale ${sale.id} completed successfully`);

    } catch (error: any) {
      console.error("Sale processing failed:", error);
      console.error("Error response:", error?.response?.data);
      
      // Extract detailed error message
      let errorMessage = "Failed to process sale. Please try again.";
      
      if (error?.response?.data) {
        const errorData = error.response.data;
        
        // Handle various error formats
        if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else if (errorData.detail) {
          errorMessage = errorData.detail;
        } else if (errorData.message) {
          errorMessage = errorData.message;
        } else if (errorData.items) {
          errorMessage = `Items error: ${JSON.stringify(errorData.items)}`;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        } else {
          errorMessage = JSON.stringify(errorData);
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage, { duration: 5000 });
      throw error;
    }
  };

  const openPaymentModal = (method: "ussd" | "bank_transfer" | "pos") => {
    setPaymentMethod(method);
    
    // Pre-fill phone number if customer is selected and payment is USSD
    if (method === "ussd" && selectedCustomer?.phone) {
      let phone = selectedCustomer.phone.replace(/\s/g, "");
      // Normalize to +234 format
      if (phone.startsWith("0")) {
        phone = "+234" + phone.substring(1);
      } else if (!phone.startsWith("+")) {
        phone = "+" + phone;
      }
      setPaymentPhone(phone);
    }
    setShowPaymentModal(true);
  };

  // Calculator functions
  const handleCalcNumber = (num: string) => {
    if (calcNewNumber) {
      setCalcDisplay(num);
      setCalcNewNumber(false);
    } else {
      setCalcDisplay(calcDisplay === "0" ? num : calcDisplay + num);
    }
  };

  const handleCalcOperation = (op: string) => {
    const current = parseFloat(calcDisplay);
    if (calcPrevValue !== null && calcOperation && !calcNewNumber) {
      handleCalcEquals();
    } else {
      setCalcPrevValue(current);
    }
    setCalcOperation(op);
    setCalcNewNumber(true);
  };

  const handleCalcEquals = () => {
    if (calcPrevValue === null || calcOperation === null) return;
    const current = parseFloat(calcDisplay);
    let result = 0;
    switch (calcOperation) {
      case "+":
        result = calcPrevValue + current;
        break;
      case "-":
        result = calcPrevValue - current;
        break;
      case "*":
        result = calcPrevValue * current;
        break;
      case "/":
        result = current !== 0 ? calcPrevValue / current : 0;
        break;
    }
    setCalcDisplay(result.toString());
    setCalcPrevValue(null);
    setCalcOperation(null);
    setCalcNewNumber(true);
  };

  const handleCalcClear = () => {
    setCalcDisplay("0");
    setCalcPrevValue(null);
    setCalcOperation(null);
    setCalcNewNumber(true);
  };

  const handleCalcDecimal = () => {
    if (calcNewNumber) {
      setCalcDisplay("0.");
      setCalcNewNumber(false);
    } else if (!calcDisplay.includes(".")) {
      setCalcDisplay(calcDisplay + ".");
    }
  };

  const handlePrintThermalReceipt = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const receiptContent = thermalReceiptRef.current?.innerHTML || "";
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Thermal Receipt</title>
          <style>
            @page { size: 80mm auto; margin: 0; }
            body { margin: 0; padding: 0; }
          </style>
        </head>
        <body>
          ${receiptContent}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + item.total, 0);
  const tax = subtotal * 0.075; // 7.5% Nigerian VAT
  const total = subtotal + tax;

  return (
    <DashboardLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
        {/* Product Selection Area */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Point of Sale</h2>
            <div className="flex items-center space-x-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  className="pl-8"
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Product Grid */}
          <Card className="flex-1">
            <CardHeader>
              <CardTitle>Products</CardTitle>
              <CardDescription>
                Select products to add to the current sale
              </CardDescription>
            </CardHeader>
            <CardContent>
              {productsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <span className="ml-2">Loading products...</span>
                </div>
              ) : productsError ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <p className="mb-4">Failed to load products</p>
                  <p className="text-sm text-red-500">{productsError}</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <p>
                    {productSearchTerm
                      ? `No products found matching "${productSearchTerm}"`
                      : "No active products available for sale"}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[60vh] overflow-y-auto">
                  {filteredProducts.map((product: Product) => (
                    <div
                      key={product.id}
                      className="border rounded-lg p-4 hover:bg-accent/50 cursor-pointer transition-colors"
                      onClick={() => addToCart(product)}
                    >
                      <div className="h-20 bg-muted rounded-lg flex items-center justify-center mb-3 overflow-hidden">
                        {product.display_image ? (
                          <ProductImage
                            src={product.display_image}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ShoppingCart className="h-8 w-8 text-muted-foreground" />
                        )}
                      </div>
                      <h3
                        className="font-medium text-sm mb-1 truncate"
                        title={product.name}
                      >
                        {product.name}
                      </h3>
                      <p
                        className="text-xs text-muted-foreground mb-2 truncate"
                        title={product.description}
                      >
                        {product.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">
                          {formatNaira(product.price)}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          ID: {product.id}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cart and Checkout Area */}
        <div className="space-y-4">
          {/* Multi-Cart Tabs */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between mb-2">
                <CardTitle className="text-sm">Active Carts</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={addNewCart}
                  className="h-8 px-2"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  New Cart
                </Button>
              </div>
              <div className="flex items-center space-x-2 overflow-x-auto pb-2">
                {carts.map((cart) => (
                  <div
                    key={cart.id}
                    className={`flex items-center space-x-1 px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                      activeCartId === cart.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background hover:bg-accent"
                    }`}
                    onClick={() => setActiveCartId(cart.id)}
                  >
                    <ShoppingCart className="h-3 w-3" />
                    <span className="text-xs font-medium whitespace-nowrap">
                      {cart.customer
                        ? `${cart.customer.first_name} ${cart.customer.last_name}`
                        : `Cart ${carts.indexOf(cart) + 1}`}
                    </span>
                    {cart.items.length > 0 && (
                      <Badge variant="secondary" className="ml-1 h-4 px-1 text-xs">
                        {cart.items.length}
                      </Badge>
                    )}
                    {carts.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          closeCart(cart.id);
                        }}
                        className="ml-1 hover:text-red-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </CardHeader>
          </Card>

          {/* Current Sale */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Current Sale</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomerModal(true)}
                >
                  <Users className="mr-2 h-4 w-4" />
                  {selectedCustomer
                    ? `${selectedCustomer.first_name} ${selectedCustomer.last_name}`
                    : "Select Customer"}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Cart Items */}
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {cartItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Cart is empty</p>
                    <p className="text-xs">Add products to start a sale</p>
                  </div>
                ) : (
                  cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <div className="flex items-center space-x-2 flex-1">
                        <div className="h-8 w-8 bg-muted rounded flex items-center justify-center overflow-hidden">
                          {item.display_image ? (
                            <ProductImage
                              src={item.display_image}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h4 className="text-sm font-medium truncate">
                            {item.name}
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            {formatNaira(item.price)} each
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => updateCartItemQuantity(item.id, -1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="text-sm font-medium w-8 text-center">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => updateCartItemQuantity(item.id, 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <Trash2 className="h-3 w-3 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <Separator />

              {/* Totals */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span>{formatNaira(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>VAT (7.5%):</span>
                  <span>{formatNaira(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>{formatNaira(total)}</span>
                </div>
              </div>

              {/* Payment Buttons - Nigerian Methods */}
              <div className="space-y-2">
                <Button
                  className="w-full"
                  size="lg"
                  disabled={cartItems.length === 0 || isProcessingPayment}
                  onClick={() => processSale("cash")}
                >
                  <DollarSign className="mr-2 h-4 w-4" />
                  {isProcessingPayment ? "Processing..." : "Cash Payment"}
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  size="lg"
                  disabled={cartItems.length === 0}
                  onClick={() => openPaymentModal("pos")}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  POS (Card)
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  size="lg"
                  disabled={cartItems.length === 0}
                  onClick={() => openPaymentModal("ussd")}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  USSD Payment
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  size="lg"
                  disabled={cartItems.length === 0}
                  onClick={() => openPaymentModal("bank_transfer")}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  Bank Transfer
                </Button>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={parkCurrentSale}
                  disabled={cartItems.length === 0}
                >
                  <PauseCircle className="mr-2 h-4 w-4" />
                  Park Sale
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowCalculator(true)}
                >
                  <Calculator className="mr-2 h-4 w-4" />
                  Calculator
                </Button>
              </div>

              {/* Clear Sale */}
              <Button
                variant="ghost"
                className="w-full text-red-500 hover:text-red-600"
                onClick={clearCart}
                disabled={cartItems.length === 0}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Clear Sale
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => setShowCustomerModal(true)}
              >
                <Users className="mr-2 h-4 w-4" />
                {selectedCustomer ? "Change Customer" : "Add Customer"}
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => setShowCalculator(true)}
              >
                <Calculator className="mr-2 h-4 w-4" />
                Calculator
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => setShowParkedSales(true)}
                disabled={parkedSales.length === 0}
              >
                <PlayCircle className="mr-2 h-4 w-4" />
                Parked Sales ({parkedSales.length})
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Customer Selection Modal */}
      <Dialog open={showCustomerModal} onOpenChange={setShowCustomerModal}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Select Customer</DialogTitle>
            <DialogDescription>
              Choose a customer for this sale or proceed without a customer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search customers..."
                className="pl-8"
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
              />
            </div>

            {/* No Customer Option */}
            <div
              className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                selectedCustomer === null
                  ? "bg-primary/10 border-primary"
                  : "hover:bg-accent/50"
              }`}
              onClick={() => {
                updateCartCustomer(null);
                setShowCustomerModal(false);
              }}
            >
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center">
                  <Users className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <h4 className="font-medium">Walk-in Customer</h4>
                  <p className="text-sm text-muted-foreground">
                    Proceed without customer details
                  </p>
                </div>
              </div>
            </div>

            {/* Customer List */}
            <div className="max-h-96 overflow-y-auto space-y-2">
              {customersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="ml-2">Loading customers...</span>
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>
                    {customerSearchTerm
                      ? `No customers found matching "${customerSearchTerm}"`
                      : "No active customers found"}
                  </p>
                </div>
              ) : (
                filteredCustomers.map((customer) => (
                  <div
                    key={customer.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedCustomer?.id === customer.id
                        ? "bg-primary/10 border-primary"
                        : "hover:bg-accent/50"
                    }`}
                    onClick={() => {
                      updateCartCustomer(customer);
                      setShowCustomerModal(false);
                      setCustomerSearchTerm("");
                    }}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center overflow-hidden">
                        {customer.photo ? (
                          <ProductImage
                            src={customer.photo}
                            alt={`${customer.first_name} ${customer.last_name}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Users className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">
                          {customer.first_name} {customer.last_name}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {customer.email} • {customer.phone}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCustomerModal(false);
                  setCustomerSearchTerm("");
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Nigerian Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Nigerian Payment</DialogTitle>
            <DialogDescription>
              Complete your payment using Nigerian payment methods.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Order Summary */}
            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Payment Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Items:</span>
                  <span>
                    {cartItems.length} item{cartItems.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatNaira(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>VAT (7.5%):</span>
                  <span>{formatNaira(tax)}</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-1">
                  <span>Total:</span>
                  <span>{formatNaira(total)}</span>
                </div>
              </div>
            </div>

            {/* Customer Info */}
            {selectedCustomer && (
              <div className="bg-blue-50 p-3 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="font-medium text-sm">
                      {selectedCustomer.first_name} {selectedCustomer.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedCustomer.email}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Phone Number Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Phone Number for Payment
              </label>
              <Input
                type="tel"
                placeholder="+234 803 123 4567"
                value={paymentPhone}
                onChange={(e) => setPaymentPhone(e.target.value)}
                className="text-center"
                disabled={isProcessingPayment}
              />
              <p className="text-xs text-muted-foreground">
                Enter your Nigerian phone number (e.g., +234 803 123 4567)
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-2 pt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentPhone("");
                }}
                disabled={isProcessingPayment}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleNigerianPayment}
                disabled={!paymentPhone.trim() || isProcessingPayment}
              >
                {isProcessingPayment ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Complete Payment
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Calculator Modal */}
      <Dialog open={showCalculator} onOpenChange={setShowCalculator}>
        <DialogContent className="sm:max-w-[320px]">
          <DialogHeader>
            <DialogTitle>Calculator</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Display */}
            <div className="bg-muted p-4 rounded-lg text-right">
              <div className="text-sm text-muted-foreground mb-1">
                {calcOperation && calcPrevValue !== null 
                  ? `${calcPrevValue} ${calcOperation}` 
                  : ""}
              </div>
              <div className="text-3xl font-bold">{calcDisplay}</div>
            </div>

            {/* Number Pad */}
            <div className="grid grid-cols-4 gap-2">
              <Button
                variant="outline"
                onClick={handleCalcClear}
                className="col-span-2"
              >
                C
              </Button>
              <Button
                variant="outline"
                onClick={() => handleCalcOperation("/")}
              >
                ÷
              </Button>
              <Button
                variant="outline"
                onClick={() => handleCalcOperation("*")}
              >
                ×
              </Button>

              {["7", "8", "9"].map((num) => (
                <Button
                  key={num}
                  variant="outline"
                  onClick={() => handleCalcNumber(num)}
                >
                  {num}
                </Button>
              ))}
              <Button
                variant="outline"
                onClick={() => handleCalcOperation("-")}
              >
                -
              </Button>

              {["4", "5", "6"].map((num) => (
                <Button
                  key={num}
                  variant="outline"
                  onClick={() => handleCalcNumber(num)}
                >
                  {num}
                </Button>
              ))}
              <Button
                variant="outline"
                onClick={() => handleCalcOperation("+")}
              >
                +
              </Button>

              {["1", "2", "3"].map((num) => (
                <Button
                  key={num}
                  variant="outline"
                  onClick={() => handleCalcNumber(num)}
                >
                  {num}
                </Button>
              ))}
              <Button
                variant="default"
                onClick={handleCalcEquals}
                className="row-span-2"
              >
                =
              </Button>

              <Button
                variant="outline"
                onClick={() => handleCalcNumber("0")}
                className="col-span-2"
              >
                0
              </Button>
              <Button variant="outline" onClick={handleCalcDecimal}>
                .
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Parked Sales Modal */}
      <Dialog open={showParkedSales} onOpenChange={setShowParkedSales}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Parked Sales</DialogTitle>
            <DialogDescription>
              Restore a parked sale to continue working on it
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {parkedSales.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <PauseCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No parked sales</p>
              </div>
            ) : (
              parkedSales.map((parked) => (
                <div
                  key={parked.id}
                  className="p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-medium">
                        {parked.cart.customer
                          ? `${parked.cart.customer.first_name} ${parked.cart.customer.last_name}`
                          : "Walk-in Customer"}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {parked.cart.items.length} item
                        {parked.cart.items.length !== 1 ? "s" : ""} •{" "}
                        {formatNaira(
                          parked.cart.items.reduce(
                            (sum, item) => sum + item.total,
                            0
                          ) * 1.075
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Parked {new Date(parked.parkedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => restoreParkedSale(parked.id)}
                      >
                        <PlayCircle className="h-4 w-4 mr-1" />
                        Restore
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteParkedSale(parked.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {parked.cart.items.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="text-sm flex justify-between"
                      >
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span>{formatNaira(item.total)}</span>
                      </div>
                    ))}
                    {parked.cart.items.length > 3 && (
                      <p className="text-xs text-muted-foreground">
                        +{parked.cart.items.length - 3} more items
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Thermal Receipt Modal */}
      <Dialog open={showThermalReceipt} onOpenChange={setShowThermalReceipt}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Receipt Ready</DialogTitle>
            <DialogDescription>
              Print thermal receipt for this sale
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Preview */}
            <div className="max-h-[400px] overflow-y-auto border rounded-lg p-4 bg-muted/50">
              {completedSale && (
                <ThermalReceipt
                  ref={thermalReceiptRef}
                  sale={completedSale}
                  payments={completedPayments}
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col space-y-2">
              <Button
                className="w-full"
                onClick={handlePrintThermalReceipt}
              >
                <Printer className="mr-2 h-4 w-4" />
                Print Receipt
              </Button>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    // Clear the cart when continuing to sell
                    updateCartItems([]);
                    updateCartCustomer(null);
                    setShowThermalReceipt(false);
                  }}
                >
                  Continue Selling
                </Button>
                {completedSale && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      // Clear the cart when viewing sale
                      updateCartItems([]);
                      updateCartCustomer(null);
                      setShowThermalReceipt(false);
                      router.push(`/sales/${completedSale.id}`);
                    }}
                  >
                    <Eye className="mr-2 h-4 w-4" />
                    View Sale
                  </Button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
