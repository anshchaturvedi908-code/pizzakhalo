"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  Clock,
  ChefHat,
  PackageCheck,
  Bike,
  MapPin,
  UtensilsCrossed,
  Phone,
  Sparkles,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react";
import {
  useRestaurantStore,
  type OrderStatus,
  type OrderRecord,
} from "@/store/useRestaurantStore";
import DietaryBadge from "@/components/DietaryBadge";
import { STORE_INFO } from "@/data/khalilabad-config";
import { maskAddress, maskPhoneNumber } from "@/lib/security";

const TRACKER_STAGES = [
  {
    status: "Order Placed" as OrderStatus,
    title: "Order Placed",
    desc: "Order confirmed & sent to Khalilabad kitchen",
    icon: CheckCircle2,
  },
  {
    status: "Preparing & In the Oven" as OrderStatus,
    title: "Preparing & In the Oven",
    desc: "Hand-stretched crust, loaded cheese & clay oven baking",
    icon: ChefHat,
  },
  {
    status: "Quality Check & Packing" as OrderStatus,
    title: "Quality Check & Packing",
    desc: "Insulated thermal bag packing & oregano sprinkle",
    icon: PackageCheck,
  },
  {
    status: "Out for Delivery / Served at Table" as OrderStatus,
    title: "Out for Delivery / Served at Table",
    desc: "Rider moving across Khalilabad or server delivering to table",
    icon: Bike,
  },
];

function getStageState(orderStatus: OrderStatus, stageIndex: number): {
  isDone: boolean;
  isActive: boolean;
} {
  const statusRank: Record<OrderStatus, number> = {
    "Order Placed": 0,
    "Preparing & In the Oven": 1,
    "Quality Check & Packing": 2,
    "Out for Delivery / Served at Table": 3,
    "Completed": 4,
    "Cancelled": -1,
  };

  const currentRank = statusRank[orderStatus] ?? 0;

  if (orderStatus === "Cancelled") {
    return { isDone: false, isActive: false };
  }

  if (currentRank > stageIndex) {
    return { isDone: true, isActive: false };
  }
  if (currentRank === stageIndex) {
    return { isDone: false, isActive: true };
  }
  return { isDone: false, isActive: false };
}

function LiveOrderTrackerContent() {
  const searchParams = useSearchParams();
  const orders = useRestaurantStore((s) => s.orders);

  const urlOrderId = searchParams.get("orderId")?.trim().toUpperCase() || "";
  const urlPhoneLast4 = searchParams.get("phoneLast4")?.replace(/\D/g, "").slice(-4) || "";

  const [orderIdInput, setOrderIdInput] = useState(urlOrderId);
  const [phoneLast4Input, setPhoneLast4Input] = useState(urlPhoneLast4);
  const [submittedLookup, setSubmittedLookup] = useState<{
    orderId: string;
    phoneLast4: string;
  } | null>(
    urlOrderId && urlPhoneLast4.length === 4
      ? { orderId: urlOrderId, phoneLast4: urlPhoneLast4 }
      : null
  );
  const [serverOrder, setServerOrder] = useState<OrderRecord | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [prevUrlParams, setPrevUrlParams] = useState(`${urlOrderId}|${urlPhoneLast4}`);
  const currentUrlKey = `${urlOrderId}|${urlPhoneLast4}`;
  if (currentUrlKey !== prevUrlParams) {
    setPrevUrlParams(currentUrlKey);
    if (urlOrderId) setOrderIdInput(urlOrderId);
    if (urlPhoneLast4) setPhoneLast4Input(urlPhoneLast4);
    if (urlOrderId && urlPhoneLast4.length === 4) {
      setSubmittedLookup({ orderId: urlOrderId, phoneLast4: urlPhoneLast4 });
    }
  }

  useEffect(() => {
    if (!submittedLookup) return;
    let active = true;

    const verifyOrder = async () => {
      setIsSearching(true);
      setLookupError(null);
      try {
        const res = await fetch(
          `/api/orders/track?orderId=${encodeURIComponent(
            submittedLookup.orderId
          )}&phoneLast4=${encodeURIComponent(submittedLookup.phoneLast4)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (active && data.order) {
            setServerOrder(data.order);
            setIsSearching(false);
            return;
          }
        }
      } catch {
        // Fallback to exact local verification below
      }

      if (!active) return;
      const localMatch = orders.find(
        (o) =>
          o.orderId.toUpperCase() === submittedLookup.orderId.toUpperCase() &&
          o.customerPhone.replace(/\D/g, "").slice(-4) === submittedLookup.phoneLast4
      );
      if (localMatch) {
        setServerOrder({
          ...localMatch,
          customerName: `${localMatch.customerName.split(" ")[0]} ***`,
          customerPhone: maskPhoneNumber(localMatch.customerPhone),
          deliveryAddress: maskAddress(localMatch.deliveryAddress),
        });
      } else {
        setServerOrder(null);
        setLookupError(
          "No order matched that exact Order ID and last 4 phone digits."
        );
      }
      setIsSearching(false);
    };

    verifyOrder();
    return () => {
      active = false;
    };
  }, [submittedLookup, orders]);

  const currentOrder = serverOrder;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = orderIdInput.trim().toUpperCase();
    const cleanLast4 = phoneLast4Input.replace(/\D/g, "").slice(-4);
    if (!cleanId || cleanLast4.length !== 4) {
      setLookupError(
        "Enter your full Order ID and the last 4 digits of your mobile number."
      );
      return;
    }
    setSubmittedLookup({ orderId: cleanId, phoneLast4: cleanLast4 });
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-10 px-4 sm:px-6 lg:px-8 pb-28">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-tomato/10 px-3.5 py-1 text-xs font-black text-tomato mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Khalilabad Live Kitchen Telemetry</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-zinc-900 dark:text-white tracking-tight">
            Live Pizza Tracker
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Enter your exact <strong>Order ID</strong> and the <strong>last 4 digits of your phone number</strong> to verify and track your order privately.
          </p>
        </div>

        {/* Two-Factor Verified Lookup Bar */}
        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value.toUpperCase())}
                placeholder="Exact Order ID (e.g. PK-3620)"
                className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 pl-11 pr-4 py-3 text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-cheese font-mono uppercase"
              />
            </div>
            <div className="sm:w-44">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={phoneLast4Input}
                onChange={(e) => setPhoneLast4Input(e.target.value.replace(/\D/g, ""))}
                placeholder="Last 4 digits (3210)"
                className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-4 py-3 text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-cheese font-mono text-center"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-tomato px-6 py-3 text-xs sm:text-sm font-bold text-white hover:bg-tomato-dark active:scale-95 transition-all shadow-md shadow-tomato/20 disabled:opacity-60"
            >
              <span>{isSearching ? "Checking..." : "Track"}</span>
            </button>
          </form>

          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>Protected lookup: customer address and mobile number remain masked for privacy.</span>
          </div>
        </div>

        {/* Current Order View */}
        {currentOrder ? (
          <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 shadow-sm space-y-8">
            {/* Top Status Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base sm:text-lg font-black text-tomato">
                    {currentOrder.orderId}
                  </span>
                  <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-[10px] font-black uppercase text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                    {currentOrder.orderType}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Placed on {new Date(currentOrder.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} at{" "}
                  {new Date(currentOrder.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 px-3.5 py-1 text-xs font-black">
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  <span>{currentOrder.status}</span>
                </span>
              </div>
            </div>

            {/* 4-Stage Animated Pizza Tracker Timeline */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-cheese" />
                  <span>Kitchen Cooking Stages</span>
                </h3>
                <span className="text-[11px] text-zinc-400 font-medium">Auto-refreshed</span>
              </div>

              <div className="relative pl-6 space-y-7 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-zinc-200 dark:before:bg-zinc-800">
                {TRACKER_STAGES.map((stage, idx) => {
                  const Icon = stage.icon;
                  const { isDone, isActive } = getStageState(currentOrder.status, idx);

                  return (
                    <div key={stage.title} className="relative flex items-start gap-4">
                      {/* Node Icon */}
                      <div
                        className={`absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full text-white text-xs transition-all duration-300 ${
                          isDone
                            ? "bg-emerald-600 shadow-md shadow-emerald-500/30 scale-105"
                            : isActive
                            ? "bg-tomato ring-4 ring-tomato/20 shadow-lg shadow-tomato/30 animate-pulse scale-110"
                            : "bg-zinc-200 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Icon className="h-3.5 w-3.5" />
                        )}
                      </div>

                      {/* Stage Info */}
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <h4
                            className={`text-sm font-black ${
                              isDone || isActive
                                ? "text-zinc-900 dark:text-white"
                                : "text-zinc-400 dark:text-zinc-600"
                            }`}
                          >
                            {stage.title}
                          </h4>
                          {isActive && (
                            <span className="text-[10px] font-black uppercase tracking-wider text-tomato bg-tomato/10 px-2 py-0.5 rounded-full">
                              In Progress
                            </span>
                          )}
                          {isDone && (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              ✓ Completed
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {stage.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Destination / Customer Card */}
            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 p-4 border border-zinc-200 dark:border-zinc-800 text-xs space-y-2">
              <div className="flex justify-between items-center text-zinc-900 dark:text-white font-bold">
                <span>Customer &bull; {currentOrder.customerName}</span>
                <span className="font-mono text-zinc-500">+91 {currentOrder.customerPhone}</span>
              </div>

              {currentOrder.orderType === "delivery" && (
                <div className="text-zinc-600 dark:text-zinc-400 flex items-start gap-1.5 pt-1 border-t border-zinc-200 dark:border-zinc-700">
                  <MapPin className="h-3.5 w-3.5 text-tomato shrink-0 mt-0.5" />
                  <span>
                    Delivery Landmark: <strong>{currentOrder.deliveryLandmark}</strong> &bull; Address: {currentOrder.deliveryAddress}
                  </span>
                </div>
              )}

              {currentOrder.orderType === "dine-in" && (
                <div className="text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5 pt-1 border-t border-zinc-200 dark:border-zinc-700">
                  <UtensilsCrossed className="h-3.5 w-3.5 text-cheese shrink-0" />
                  <span>Serving Hot at <strong>Table #{currentOrder.tableNumber}</strong> in Khalilabad Hall</span>
                </div>
              )}

              {currentOrder.orderType === "pickup" && (
                <div className="text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5 pt-1 border-t border-zinc-200 dark:border-zinc-700">
                  <ShoppingBag className="h-3.5 w-3.5 text-cheese shrink-0" />
                  <span>Self-Pickup from Outlet near Gola Bazar &bull; {STORE_INFO.phone}</span>
                </div>
              )}
            </div>

            {/* Itemized Receipt */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white">
                Itemized Order Receipt
              </h4>

              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
                {currentOrder.items.map((item) => (
                  <div key={item.cartItemId} className="p-3.5 flex items-start justify-between gap-3 text-xs bg-white dark:bg-zinc-900">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <DietaryBadge isVeg={item.menuItem.isVeg} size="sm" />
                        <span className="font-bold text-zinc-900 dark:text-white">
                          {item.menuItem.name} <span className="text-tomato font-black">x{item.quantity}</span>
                        </span>
                      </div>

                      {(item.selectedSize || item.selectedCrust || item.selectedToppings?.length > 0) && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 pl-4 space-y-0.5">
                          {item.selectedSize && <div>Size: {item.selectedSize.label}</div>}
                          {item.selectedCrust && <div>Crust: {item.selectedCrust.label}</div>}
                          {item.selectedToppings?.length > 0 && (
                            <div>Toppings: {item.selectedToppings.map((t) => t.label).join(", ")}</div>
                          )}
                        </div>
                      )}
                    </div>

                    <span className="font-black text-zinc-900 dark:text-white shrink-0">
                      ₹{item.unitPrice * item.quantity}
                    </span>
                  </div>
                ))}

                {/* Bill Breakdown */}
                <div className="p-4 bg-zinc-50/70 dark:bg-zinc-800/40 text-xs space-y-1.5 text-zinc-600 dark:text-zinc-400">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{currentOrder.subtotal}</span>
                  </div>
                  {currentOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Promo Savings ({currentOrder.appliedCoupon})</span>
                      <span>-₹{currentOrder.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-500">
                    <span>CGST (2.5%)</span>
                    <span>₹{currentOrder.cgst}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>SGST (2.5%)</span>
                    <span>₹{currentOrder.sgst}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span>{currentOrder.deliveryFee === 0 ? "FREE" : `₹${currentOrder.deliveryFee}`}</span>
                  </div>
                  <div className="flex justify-between font-black text-sm text-zinc-900 dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-700">
                    <span>Total Paid ({currentOrder.paymentMethod.toUpperCase()})</span>
                    <span>₹{currentOrder.grandTotal}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Helpline Footer */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-zinc-500">Need instant assistance?</span>
              <a
                href={`tel:${STORE_INFO.phone}`}
                className="inline-flex items-center gap-1.5 font-bold text-tomato hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Kitchen: {STORE_INFO.phone}</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 text-center shadow-sm">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              {lookupError ||
                (orderIdInput
                  ? `Enter your Order ID & last 4 phone digits to view "${orderIdInput}"`
                  : "Verify Your Order to Track Live Progress")}
            </h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
              Enter your exact Order ID (e.g. PK-3620) and the last 4 digits of the mobile number used at checkout.
            </p>
            <div className="mt-5">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2 rounded-full bg-tomato px-6 py-2.5 text-xs font-bold text-white hover:bg-tomato-dark"
              >
                <span>Browse Menu &amp; Order</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tomato" />
        </div>
      }
    >
      <LiveOrderTrackerContent />
    </Suspense>
  );
}
