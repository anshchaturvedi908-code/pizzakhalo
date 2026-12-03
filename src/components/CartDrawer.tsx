"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Tag,
  ShieldCheck,
  Truck,
  Armchair,
  ShoppingBag as PickupIcon,
  Sparkles,
} from "lucide-react";
import {
  useRestaurantStore,
} from "@/store/useRestaurantStore";
import DietaryBadge from "./DietaryBadge";
import CheckoutModal from "./CheckoutModal";

function TableUrlSync() {
  const searchParams = useSearchParams();
  const setOrderType = useRestaurantStore((s) => s.setOrderType);
  const setTableNumber = useRestaurantStore((s) => s.setTableNumber);

  useEffect(() => {
    const tableParam = searchParams.get("table");
    if (tableParam) {
      const parsed = Number(tableParam.trim());
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 15) {
        setOrderType("dine-in");
        setTableNumber(String(parsed));
      }
    }
  }, [searchParams, setOrderType, setTableNumber]);

  return null;
}

export default function CartDrawer() {
  const {
    cart,
    isCartDrawerOpen,
    closeCartDrawer,
    orderType,
    setOrderType,
    tableNumber,
    removeItem,
    updateQuantity,
    appliedCoupon,
    couponError,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getDiscount,
    getDeliveryFee,
    getCGST,
    getSGST,
    getTotalGST,
    getGrandTotal,
    getItemCount,
  } = useRestaurantStore();

  const [couponInput, setCouponInput] = useState("");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCartDrawerOpen && !isCheckoutOpen) {
        closeCartDrawer();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartDrawerOpen, isCheckoutOpen, closeCartDrawer]);

  const subtotal = getSubtotal();
  const discount = getDiscount();
  const deliveryFee = getDeliveryFee();
  const cgst = getCGST();
  const sgst = getSGST();
  const totalGST = getTotalGST();
  const grandTotal = getGrandTotal();
  const itemCount = getItemCount();

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = codeToApply || couponInput;
    if (!code.trim()) return;
    const res = applyCoupon(code);
    if (res.success) {
      setCouponInput("");
    }
  };

  return (
    <>
      <Suspense fallback={null}>
        <TableUrlSync />
      </Suspense>

      {/* Backdrop */}
      {isCartDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
          onClick={closeCartDrawer}
          aria-hidden="true"
        />
      )}

      {/* Slide-Out Drawer Panel */}
      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-md bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isCartDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Shopping Cart Drawer"
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/70">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-tomato" />
              <h2 className="text-lg font-black text-zinc-900 dark:text-white">
                Your Pizza Cart
              </h2>
              {itemCount > 0 && (
                <span className="rounded-full bg-tomato/10 text-tomato text-xs font-bold px-2 py-0.5">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={closeCartDrawer}
              className="rounded-full p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Close cart drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Order Type Switcher Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-200/70 dark:bg-zinc-800/80 rounded-2xl">
            <button
              type="button"
              onClick={() => setOrderType("delivery")}
              className={`flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-black rounded-xl transition-all ${
                orderType === "delivery"
                  ? "bg-white dark:bg-zinc-900 text-tomato shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              <span className="truncate">Delivery</span>
            </button>

            <button
              type="button"
              onClick={() => setOrderType("pickup")}
              className={`flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-black rounded-xl transition-all ${
                orderType === "pickup"
                  ? "bg-white dark:bg-zinc-900 text-tomato shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              <PickupIcon className="h-3.5 w-3.5" />
              <span className="truncate">Self-Pickup</span>
            </button>

            <button
              type="button"
              onClick={() => setOrderType("dine-in")}
              className={`flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-black rounded-xl transition-all ${
                orderType === "dine-in"
                  ? "bg-white dark:bg-zinc-900 text-tomato shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              <Armchair className="h-3.5 w-3.5" />
              <span className="truncate">
                {tableNumber ? `Table #${tableNumber}` : "Dine-In"}
              </span>
            </button>
          </div>

          {/* Locked in Table QR Notice */}
          {orderType === "dine-in" && tableNumber && (
            <div className="mt-2 text-[11px] font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-xl flex items-center justify-between border border-amber-500/20">
              <span>📍 Ordering for Table #{tableNumber} (QR Scanned)</span>
              <span className="text-[10px] uppercase font-black">Locked</span>
            </div>
          )}
        </div>

        {/* Drawer Body */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="h-20 w-20 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 mb-4">
              <ShoppingBag className="h-10 w-10" />
            </div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Your cart is hungry!
            </h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-xs">
              Explore our artisanal pizzas, cheesy garlic breads, and beverages to get started.
            </p>
            <button
              type="button"
              onClick={closeCartDrawer}
              className="mt-6 rounded-full bg-tomato px-6 py-2.5 text-xs font-bold text-white hover:bg-tomato-dark transition-colors"
            >
              Browse Khalilabad Menu
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Cart Items List */}
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {cart.map((item) => (
                <div
                  key={item.cartItemId}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <DietaryBadge isVeg={item.menuItem.isVeg} size="sm" />
                      <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white truncate">
                        {item.menuItem.name}
                      </h4>
                    </div>

                    {/* Modifiers List */}
                    {(item.selectedSize || item.selectedCrust || item.selectedToppings?.length > 0) && (
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 pl-4 space-y-0.5">
                        {item.selectedSize && <div>Size: {item.selectedSize.label}</div>}
                        {item.selectedCrust && <div>Crust: {item.selectedCrust.label}</div>}
                        {item.selectedToppings?.length > 0 && (
                          <div className="truncate">
                            + {item.selectedToppings.map((t) => t.label).join(", ")}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200 pt-0.5">
                      ₹{item.unitPrice * item.quantity}
                      {item.quantity > 1 && (
                        <span className="text-[10px] text-zinc-400 font-normal ml-1">
                          (₹{item.unitPrice} ea)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quantity and Delete */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-tomato"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2 text-xs font-black text-zinc-900 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                        className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-tomato"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.cartItemId)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Engine Box */}
            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-3.5 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                <Tag className="h-3.5 w-3.5 text-tomato" />
                <span>Offers &amp; Promo Codes</span>
              </div>

              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>&lsquo;{appliedCoupon}&rsquo; Applied (-₹{discount})</span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-xs text-red-500 hover:underline font-bold"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter promo code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      className="flex-1 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs uppercase font-mono text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon()}
                      className="rounded-xl bg-charcoal text-white dark:bg-white dark:text-charcoal px-3 py-2 text-xs font-bold hover:bg-zinc-800 transition-colors"
                    >
                      Apply
                    </button>
                  </div>

                  {couponError && (
                    <p className="text-[11px] text-red-500">{couponError}</p>
                  )}

                  {/* Quick-Click Coupon Suggestion Chips */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon("KHALILABAD20")}
                      className="rounded-lg bg-white dark:bg-zinc-800 border border-dashed border-zinc-300 dark:border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-700 dark:text-zinc-300 hover:border-tomato hover:text-tomato transition-colors"
                    >
                      🏷️ KHALILABAD20 (20% Off)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon("FIRSTPIZZA")}
                      className="rounded-lg bg-white dark:bg-zinc-800 border border-dashed border-zinc-300 dark:border-zinc-700 px-2 py-1 text-[10px] font-bold text-zinc-700 dark:text-zinc-300 hover:border-tomato hover:text-tomato transition-colors"
                    >
                      🏷️ FIRSTPIZZA (Flat ₹75)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Indian GST Bill Calculation Summary */}
            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 p-4 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <div className="flex justify-between items-center text-zinc-900 dark:text-white font-bold pb-2 border-b border-zinc-200 dark:border-zinc-700">
                <span>Bill Breakdown</span>
                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  5% GST Itemized
                </span>
              </div>

              <div className="flex justify-between">
                <span>Item Subtotal</span>
                <span className="font-semibold text-zinc-900 dark:text-white">₹{subtotal}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Coupon Savings</span>
                  <span>-₹{discount}</span>
                </div>
              )}

              {/* Exact 2.5% CGST + 2.5% SGST */}
              <div className="flex justify-between text-zinc-500">
                <span>CGST (2.5%)</span>
                <span>₹{cgst}</span>
              </div>

              <div className="flex justify-between text-zinc-500">
                <span>SGST (2.5%)</span>
                <span>₹{sgst}</span>
              </div>

              <div className="flex justify-between">
                <span>Total GST (5%)</span>
                <span>₹{totalGST}</span>
              </div>

              <div className="flex justify-between">
                <span>
                  Delivery Fee{" "}
                  {orderType === "delivery" && subtotal >= 499 && (
                    <span className="text-[10px] text-emerald-600 font-bold ml-1">
                      (Free over ₹499!)
                    </span>
                  )}
                </span>
                <span className={deliveryFee === 0 ? "text-emerald-600 font-bold" : ""}>
                  {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Drawer Sticky Footer */}
        {cart.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/80 space-y-3">
            <div className="flex justify-between items-baseline">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">
                  Grand Total
                </span>
                <span className="text-xl font-black text-zinc-900 dark:text-white">
                  ₹{grandTotal}
                </span>
              </div>

              <div className="text-right text-[11px] text-zinc-500">
                <span className="text-emerald-600 font-semibold block">Incl. 5% GST</span>
                <span>Mode: <strong className="capitalize">{orderType}</strong></span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-tomato py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-tomato/30 hover:bg-tomato-dark active:scale-95 transition-all"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>

      {/* Checkout Modal Step */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </>
  );
}

