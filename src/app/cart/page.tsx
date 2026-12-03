"use client";

import { useState } from "react";
import Link from "next/link";
import { useMounted } from "@/hooks/useMounted";
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
  MapPin,
  Clock,
} from "lucide-react";
import { useRestaurantStore } from "@/store/useRestaurantStore";
import {
  DELIVERY_LANDMARKS,
  type DeliveryLandmark,
  STORE_INFO,
} from "@/data/khalilabad-config";
import DietaryBadge from "@/components/DietaryBadge";
import CheckoutModal from "@/components/CheckoutModal";

export default function CartPage() {
  const mounted = useMounted();
  const {
    cart,
    removeItem,
    updateQuantity,
    clearCart,
    orderType,
    setOrderType,
    getSubtotal,
    getDiscount,
    getCGST,
    getSGST,
    getTotalGST,
    getDeliveryFee,
    getGrandTotal,
  } = useRestaurantStore();

  const [selectedLandmark, setSelectedLandmark] = useState<DeliveryLandmark>(DELIVERY_LANDMARKS[0]);
  const [tableNumber, setTableNumber] = useState("");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tomato" />
      </div>
    );
  }

  const sub = getSubtotal();
  const discount = getDiscount();
  const cg = getCGST();
  const sg = getSGST();
  const gst = getTotalGST();
  const deliveryFee = getDeliveryFee();
  const finalPayable = getGrandTotal();

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    setIsCheckoutOpen(true);
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-400 mb-4">
            <ShoppingBag className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-black text-zinc-900 dark:text-white">
            Your Cart is Empty
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Looks like you haven&apos;t added any hot slices or sides yet.
          </p>
          <div className="mt-6">
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-tomato px-6 py-3 text-sm font-bold text-white hover:bg-tomato-dark shadow-md transition-colors"
            >
              <span>Explore Pizza Menu</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-10 px-4 sm:px-6 lg:px-8 pb-28">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
              Order Checkout
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              Review your items, apply Khalilabad delivery landmark, and place order.
            </p>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-zinc-500 hover:text-red-600 transition-colors"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Cart Items & Delivery Settings */}
          <div className="lg:col-span-7 space-y-6">
            {/* Service Mode Selector */}
            <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block mb-3">
                Select Service Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setOrderType("delivery")}
                  className={`rounded-2xl p-3 text-center text-xs font-bold border transition-all ${
                    orderType === "delivery"
                      ? "border-tomato bg-tomato/10 text-tomato"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Home Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("pickup")}
                  className={`rounded-2xl p-3 text-center text-xs font-bold border transition-all ${
                    orderType === "pickup"
                      ? "border-tomato bg-tomato/10 text-tomato"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Self-Pickup
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("dine-in")}
                  className={`rounded-2xl p-3 text-center text-xs font-bold border transition-all ${
                    orderType === "dine-in"
                      ? "border-tomato bg-tomato/10 text-tomato"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Dine-In (QR)
                </button>
              </div>

              {/* Landmark Selection for Delivery */}
              {orderType === "delivery" && (
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5 mb-2">
                    <MapPin className="h-3.5 w-3.5 text-tomato" />
                    <span>Khalilabad Delivery Landmark (PIN: 272175)</span>
                  </label>
                  <select
                    value={selectedLandmark}
                    onChange={(e) => setSelectedLandmark(e.target.value as DeliveryLandmark)}
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 p-3 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                  >
                    {DELIVERY_LANDMARKS.map((landmark) => (
                      <option key={landmark} value={landmark}>
                        {landmark}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Dine-In Table Input */}
              {orderType === "dine-in" && (
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 block mb-2">
                    Enter Table Number (from Table QR sticker)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Table 4"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 p-3 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                  />
                </div>
              )}
            </div>

            {/* Cart Items List */}
            <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-sm divide-y divide-zinc-100 dark:divide-zinc-800">
              {cart.map((item) => (
                <div key={item.cartItemId} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <DietaryBadge isVeg={item.menuItem.isVeg} size="sm" />
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                        {item.menuItem.name}
                      </h4>
                    </div>

                    {/* Modifiers display */}
                    {(item.selectedSize || item.selectedCrust || (item.selectedToppings && item.selectedToppings.length > 0)) && (
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 pl-5 space-y-0.5">
                        {item.selectedSize && <div>Size: {item.selectedSize.label}</div>}
                        {item.selectedCrust && <div>Crust: {item.selectedCrust.label}</div>}
                        {item.selectedToppings && item.selectedToppings.length > 0 && (
                          <div>
                            Toppings: {item.selectedToppings.map((t) => t.label).join(", ")}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 pt-1">
                      ₹{item.unitPrice} each
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Quantity controls */}
                    <div className="flex items-center rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-tomato transition-colors"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-black text-zinc-900 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                        className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-tomato transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.cartItemId)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Bill Details (Strict 5% GST Breakdown) */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm sticky top-24 space-y-5">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center justify-between">
                <span>Bill Summary</span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  FSSAI Bill
                </span>
              </h3>

              <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                <div className="flex justify-between">
                  <span>Item Subtotal</span>
                  <span className="font-semibold text-zinc-900 dark:text-white">₹{sub}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Coupon Savings</span>
                    <span>-₹{discount}</span>
                  </div>
                )}

                {/* Strict 5% GST Split: 2.5% CGST + 2.5% SGST */}
                <div className="flex justify-between text-zinc-500">
                  <span>CGST (2.5%)</span>
                  <span>₹{cg}</span>
                </div>
                <div className="flex justify-between text-zinc-500">
                  <span>SGST (2.5%)</span>
                  <span>₹{sg}</span>
                </div>
                <div className="flex justify-between font-medium text-zinc-700 dark:text-zinc-300">
                  <span>Total GST (5%)</span>
                  <span>₹{gst}</span>
                </div>

                {orderType === "delivery" && (
                  <div className="flex justify-between text-zinc-700 dark:text-zinc-300">
                    <span>
                      Delivery Fee{" "}
                      {sub >= 499 && (
                        <span className="text-[10px] text-emerald-600 font-bold ml-1">
                          (Free over ₹499!)
                        </span>
                      )}
                    </span>
                    <span className={deliveryFee === 0 ? "text-emerald-600 font-bold" : ""}>
                      {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-baseline pt-1">
                <div>
                  <span className="text-xs text-zinc-500 block">Grand Total</span>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    (Inclusive of all taxes)
                  </span>
                </div>
                <span className="text-2xl font-black text-zinc-900 dark:text-white">
                  ₹{finalPayable}
                </span>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-tomato px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-tomato/30 hover:bg-tomato-dark active:scale-95 transition-all"
              >
                <span>Confirm &amp; Place Order</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="text-[11px] text-zinc-400 text-center flex items-center justify-center gap-1.5 pt-1">
                <Clock className="h-3.5 w-3.5 text-cheese" />
                <span>Operating hours: {STORE_INFO.openingTime} – {STORE_INFO.closingTime}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </div>
  );
}
