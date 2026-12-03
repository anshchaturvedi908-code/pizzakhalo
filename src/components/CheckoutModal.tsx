"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  X,
  CheckCircle2,
  QrCode,
  Banknote,
  MessageSquare,
  ArrowRight,
  MapPin,
  Clock,
  User,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import {
  useRestaurantStore,
  type PaymentMethod,
} from "@/store/useRestaurantStore";
import {
  DELIVERY_LANDMARKS,
  type DeliveryLandmark,
} from "@/data/khalilabad-config";
import { env, formatUpiUri, formatWhatsAppUrl } from "@/lib/env";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const router = useRouter();
  const {
    cart,
    orderType,
    tableNumber,
    setTableNumber,
    deliveryLandmark,
    setDeliveryLandmark,
    deliveryAddress,
    setDeliveryAddress,
    appliedCoupon,
    getSubtotal,
    getDiscount,
    getDeliveryFee,
    getCGST,
    getSGST,
    getTotalGST,
    getGrandTotal,
    createOrder,
    recordOrder,
  } = useRestaurantStore();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const deliveryFee = getDeliveryFee();
  const cgst = getCGST();
  const sgst = getSGST();
  const totalGST = getTotalGST();
  const grandTotal = getGrandTotal();

  // Dynamic UPI URI
  const upiUri = formatUpiUri(grandTotal, "Order Payment");

  // Generate QR Code when UPI tab is active or total changes
  useEffect(() => {
    if (isOpen && paymentMethod === "upi" && grandTotal > 0) {
      QRCode.toDataURL(upiUri, {
        width: 220,
        margin: 2,
        color: {
          dark: "#1E1E1E",
          light: "#FFFFFF",
        },
      })
        .then((url) => setQrCodeDataUrl(url))
        .catch(() => setQrCodeDataUrl(""));
    }
  }, [isOpen, paymentMethod, grandTotal, upiUri]);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!name.trim()) {
      errors.name = "Customer name is required";
    }

    // 10-digit Indian phone validation: ^[6-9]\d{9}$
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone.trim())) {
      errors.phone = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210)";
    }

    if (orderType === "delivery") {
      if (!deliveryAddress.trim()) {
        errors.address = "House / Street address is required for delivery";
      }
    }

    if (orderType === "dine-in") {
      const tableNum = parseInt(tableNumber, 10);
      if (!tableNumber || isNaN(tableNum) || tableNum < 1 || tableNum > 15) {
        errors.table = "Please select or enter Table Number (1 to 15)";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(env.merchantUpiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmitOrder = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    setSubmitError(null);

    // If payment method is WhatsApp, prepare formatted message
    if (paymentMethod === "whatsapp") {
      const itemDetails = cart
        .map((item, idx) => {
          let line = `${idx + 1}. ${item.menuItem.name} x${item.quantity} - ₹${item.unitPrice * item.quantity}`;
          const mods: string[] = [];
          if (item.selectedSize) mods.push(`Size: ${item.selectedSize.label}`);
          if (item.selectedCrust) mods.push(`Crust: ${item.selectedCrust.label}`);
          if (item.selectedToppings?.length) {
            mods.push(`Toppings: ${item.selectedToppings.map((t) => t.label).join(", ")}`);
          }
          if (mods.length > 0) line += `\n   (${mods.join(" | ")})`;
          return line;
        })
        .join("\n");

      let locationInfo = "";
      if (orderType === "delivery") {
        locationInfo = `📍 Delivery Landmark: ${deliveryLandmark}\n🏠 Address: ${deliveryAddress}`;
      } else if (orderType === "dine-in") {
        locationInfo = `🍽️ Table Number: Table #${tableNumber}`;
      } else {
        locationInfo = `🛍️ Self-Pickup from Khalilabad Outlet`;
      }

      const orderMsg =
        `🍕 *NEW ORDER - PIZZA KHALO (Khalilabad)*\n` +
        `-----------------------------------------\n` +
        `👤 *Customer:* ${name} (${phone})\n` +
        `📦 *Order Mode:* ${orderType.toUpperCase()}\n` +
        `${locationInfo}\n\n` +
        `📋 *Items Ordered:*\n${itemDetails}\n\n` +
        `-----------------------------------------\n` +
        `🧾 *Bill Summary:*\n` +
        `Subtotal: ₹${subtotal}\n` +
        (discount > 0 ? `Discount (${appliedCoupon}): -₹${discount}\n` : "") +
        `CGST (2.5%): ₹${cgst}\n` +
        `SGST (2.5%): ₹${sgst}\n` +
        `Delivery Fee: ₹${deliveryFee}\n` +
        `*Grand Total: ₹${grandTotal}*\n` +
        `Payment: WhatsApp Confirmation\n` +
        `-----------------------------------------\n` +
        `_Please confirm my order and start baking!_`;

      const whatsappUrl = formatWhatsAppUrl(orderMsg);
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }

    let createdOrder;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          customerPhone: phone.trim(),
          orderType,
          paymentMethod,
          appliedCoupon,
          items: cart,
          tableNumber: orderType === "dine-in" ? tableNumber : undefined,
          deliveryLandmark: orderType === "delivery" ? deliveryLandmark : undefined,
          deliveryAddress: orderType === "delivery" ? deliveryAddress.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Failed to place order. Please review your details.");
        setIsSubmitting(false);
        return;
      }
      createdOrder = data.order;
      recordOrder(createdOrder);
    } catch {
      // Fallback to hardened client store (recomputes prices authoritatively)
      createdOrder = createOrder({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        paymentMethod,
        tableNumber: orderType === "dine-in" ? tableNumber : undefined,
        deliveryLandmark: orderType === "delivery" ? deliveryLandmark : undefined,
        deliveryAddress: orderType === "delivery" ? deliveryAddress.trim() : undefined,
      });
    }

    onClose();
    const phoneLast4 = phone.trim().slice(-4);
    router.push(`/track?orderId=${encodeURIComponent(createdOrder.orderId)}&phoneLast4=${encodeURIComponent(phoneLast4)}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden z-10">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-tomato bg-tomato/10 px-2.5 py-0.5 rounded-full">
              Checkout &amp; Bill
            </span>
            <h2 className="text-xl font-black text-zinc-900 dark:text-white mt-1">
              Complete Your Pizza Order
            </h2>
            <p className="text-xs text-zinc-500">
              Khalilabad Local Delivery &bull; Sant Kabir Nagar (PIN: 272175)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {submitError && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}
          {/* Customer Details */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white mb-3 flex items-center gap-1.5">
              <User className="h-4 w-4 text-tomato" />
              <span>1. Contact Information</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Chandra"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name) setFormErrors((p) => ({ ...p, name: "" }));
                  }}
                  className={`w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border p-3 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese ${
                    formErrors.name
                      ? "border-red-500 focus:border-red-500"
                      : "border-zinc-200 dark:border-zinc-700"
                  }`}
                />
                {formErrors.name && (
                  <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    <span>{formErrors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  10-Digit Mobile Number *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      setPhone(val);
                      if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: "" }));
                    }}
                    className={`w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border pl-11 pr-3 py-3 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese font-mono ${
                      formErrors.phone
                        ? "border-red-500 focus:border-red-500"
                        : "border-zinc-200 dark:border-zinc-700"
                    }`}
                  />
                </div>
                {formErrors.phone && (
                  <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    <span>{formErrors.phone}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Conditional Delivery / Dine-In Fields */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white mb-3 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-cheese" />
              <span>
                2. {orderType === "delivery" ? "Delivery Address" : orderType === "dine-in" ? "Dine-In Table Details" : "Self-Pickup Details"}
              </span>
            </h3>

            {orderType === "delivery" && (
              <div className="space-y-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 p-4 border border-zinc-200 dark:border-zinc-800">
                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Khalilabad Local Landmark *
                  </label>
                  <select
                    value={deliveryLandmark}
                    onChange={(e) => setDeliveryLandmark(e.target.value as DeliveryLandmark)}
                    className="w-full rounded-xl bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 p-2.5 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                  >
                    {DELIVERY_LANDMARKS.map((landmark) => (
                      <option key={landmark} value={landmark}>
                        {landmark}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                    House / Shop / Street Address *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Near SBI Bank, Main Road, Shop #12"
                    value={deliveryAddress}
                    onChange={(e) => {
                      setDeliveryAddress(e.target.value);
                      if (formErrors.address) setFormErrors((p) => ({ ...p, address: "" }));
                    }}
                    className={`w-full rounded-xl bg-white dark:bg-zinc-800 border p-2.5 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese ${
                      formErrors.address ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"
                    }`}
                  />
                  {formErrors.address && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      <span>{formErrors.address}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {orderType === "dine-in" && (
              <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 p-4 border border-zinc-200 dark:border-zinc-800 space-y-3">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                  Select Table Number (1 – 15) *
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {Array.from({ length: 15 }, (_, i) => String(i + 1)).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setTableNumber(num);
                        if (formErrors.table) setFormErrors((p) => ({ ...p, table: "" }));
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                        tableNumber === num
                          ? "border-tomato bg-tomato text-white shadow-sm"
                          : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400"
                      }`}
                    >
                      T-{num}
                    </button>
                  ))}
                </div>
                {formErrors.table && (
                  <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    <span>{formErrors.table}</span>
                  </p>
                )}
              </div>
            )}

            {orderType === "pickup" && (
              <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 p-4 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                <Clock className="h-5 w-5 text-cheese shrink-0" />
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  <p className="font-bold text-zinc-900 dark:text-white">
                    Ready for Pickup in 15–20 minutes
                  </p>
                  <p>Collect from Pizza Khalo Outlet, Near Gola Bazar, Khalilabad.</p>
                </div>
              </div>
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white mb-3 flex items-center gap-1.5">
              <span>3. Choose Payment Method</span>
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("upi")}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === "upi"
                    ? "border-tomato bg-tomato/10 text-tomato ring-1 ring-tomato"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400"
                }`}
              >
                <QrCode className="h-5 w-5" />
                <span className="text-xs font-bold">UPI QR / App</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === "cod"
                    ? "border-tomato bg-tomato/10 text-tomato ring-1 ring-tomato"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400"
                }`}
              >
                <Banknote className="h-5 w-5" />
                <span className="text-xs font-bold">
                  {orderType === "delivery" ? "Cash on Delivery" : "Pay at Counter"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("whatsapp")}
                className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                  paymentMethod === "whatsapp"
                    ? "border-emerald-600 bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-600"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400"
                }`}
              >
                <MessageSquare className="h-5 w-5 text-emerald-600" />
                <span className="text-xs font-bold">Order on WhatsApp</span>
              </button>
            </div>

            {/* UPI QR Display View */}
            {paymentMethod === "upi" && (
              <div className="mt-4 rounded-3xl bg-zinc-50 dark:bg-zinc-800/50 p-5 border border-zinc-200 dark:border-zinc-800 text-center">
                <p className="text-xs font-bold text-zinc-900 dark:text-white mb-2">
                  Scan &amp; Pay with Any UPI App (GPay, PhonePe, Paytm)
                </p>

                {qrCodeDataUrl ? (
                  <div className="inline-block p-2 bg-white rounded-2xl shadow-md border border-zinc-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrCodeDataUrl}
                      alt="UPI QR Code"
                      className="w-44 h-44 object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-44 h-44 bg-zinc-200 dark:bg-zinc-700 animate-pulse rounded-2xl mx-auto flex items-center justify-center text-xs text-zinc-500">
                    Generating QR...
                  </div>
                )}

                <div className="mt-3 flex items-center justify-center gap-2">
                  <span className="text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300">
                    {env.merchantUpiId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="p-1 text-zinc-500 hover:text-tomato transition-colors"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>

                <div className="mt-2">
                  <a
                    href={upiUri}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-tomato hover:underline sm:hidden"
                  >
                    <span>Tap to Pay Directly with UPI App</span>
                    <ArrowRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Quick Bill Recap */}
          <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/30 p-4 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1.5 text-zinc-600 dark:text-zinc-400">
            <div className="flex justify-between">
              <span>Items Total ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span>₹{subtotal}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Coupon Discount ({appliedCoupon})</span>
                <span>-₹{discount}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>GST (2.5% CGST + 2.5% SGST)</span>
              <span>₹{totalGST}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}</span>
            </div>
            <div className="flex justify-between font-black text-sm text-zinc-900 dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-700">
              <span>Total Payable</span>
              <span>₹{grandTotal}</span>
            </div>
          </div>
        </div>

        {/* Modal Footer CTA */}
        <div className="p-4 sm:p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/80 flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] text-zinc-400 block font-medium">Grand Total</span>
            <span className="text-xl font-black text-zinc-900 dark:text-white">
              ₹{grandTotal}
            </span>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmitOrder}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-tomato py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-tomato/30 hover:bg-tomato-dark active:scale-95 transition-all disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Placing Order...</span>
            ) : paymentMethod === "whatsapp" ? (
              <>
                <MessageSquare className="h-4 w-4" />
                <span>Send Order via WhatsApp</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm &amp; Place Order</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

