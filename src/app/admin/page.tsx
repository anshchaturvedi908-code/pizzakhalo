"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Lock,
  Unlock,
  ChefHat,
  Armchair,
  UtensilsCrossed,
  BarChart3,
  Printer,
  CheckCircle2,
  Clock,
  Flame,
  Bike,
  AlertCircle,
  Calendar,
  DollarSign,
  TrendingUp,
  CreditCard,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import {
  useRestaurantStore,
  type OrderRecord,
} from "@/store/useRestaurantStore";
import type { OrderStatus, TableBooking, TableBookingStatus } from "@/types/restaurant";
import { MENU_ITEMS, STORE_INFO } from "@/data/khalilabad-config";
import DietaryBadge from "@/components/DietaryBadge";

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [isSubmittingPin, setIsSubmittingPin] = useState(false);
  const [serverOrders, setServerOrders] = useState<OrderRecord[] | null>(null);
  const [serverBookings, setServerBookings] = useState<TableBooking[] | null>(null);

  // Active Admin Tabs
  const [activeTab, setActiveTab] = useState<"kds" | "reservations" | "menu" | "analytics">("kds");

  // Selected Order for 80mm KOT Print Modal
  const [kotOrder, setKotOrder] = useState<OrderRecord | null>(null);

  // Filter for reservations
  const [reservationDateFilter, setReservationDateFilter] = useState<string>("All");

  // Price editor state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editPriceInput, setEditPriceInput] = useState<number>(0);

  // Store state
  const localOrders = useRestaurantStore((s) => s.orders);
  const updateOrderStatus = useRestaurantStore((s) => s.updateOrderStatus);
  const localBookings = useRestaurantStore((s) => s.tableBookings);
  const updateBookingStatus = useRestaurantStore((s) => s.updateBookingStatus);
  const itemOverrides = useRestaurantStore((s) => s.itemOverrides);
  const toggleItemStock = useRestaurantStore((s) => s.toggleItemStock);
  const updateItemPrice = useRestaurantStore((s) => s.updateItemPrice);

  const orders = useMemo(() => {
    if (!serverOrders) return localOrders;
    const map = new Map<string, OrderRecord>();
    for (const o of serverOrders) map.set(o.orderId, o);
    for (const o of localOrders) {
      if (!map.has(o.orderId)) map.set(o.orderId, o);
    }
    return Array.from(map.values());
  }, [serverOrders, localOrders]);

  const tableBookings = useMemo(() => {
    if (!serverBookings) return localBookings;
    const map = new Map<string, TableBooking>();
    for (const b of serverBookings) map.set(b.bookingId, b);
    for (const b of localBookings) {
      if (!map.has(b.bookingId)) map.set(b.bookingId, b);
    }
    return Array.from(map.values());
  }, [serverBookings, localBookings]);

  const fetchKdsData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/kds", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) setServerOrders(data.orders);
        if (Array.isArray(data.bookings)) setServerBookings(data.bookings);
      }
    } catch {
      // Offline / local fallback handled by Zustand store
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data) => {
        if (!active) return;
        if (data.authenticated) {
          setIsAuthenticated(true);
          fetchKdsData();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, [fetchKdsData]);

  // Server-verified PIN submission
  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim() || isSubmittingPin) return;
    setIsSubmittingPin(true);
    setPinError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setIsAuthenticated(true);
        setPinError(null);
        setPinInput("");
        fetchKdsData();
      } else {
        setPinError(data.error || "Incorrect staff passcode.");
        setPinInput("");
      }
    } catch {
      setPinError("Unable to reach authentication service.");
    } finally {
      setIsSubmittingPin(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // Ignore network errors on logout
    }
    setIsAuthenticated(false);
    setServerOrders(null);
    setServerBookings(null);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    updateOrderStatus(orderId, status);
    setServerOrders((prev) =>
      prev ? prev.map((o) => (o.orderId === orderId ? { ...o, status } : o)) : prev
    );
    try {
      await fetch("/api/admin/kds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_order_status", orderId, status }),
      });
    } catch {
      // Local optimistic update remains
    }
  };

  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: TableBookingStatus
  ) => {
    updateBookingStatus(bookingId, status);
    setServerBookings((prev) =>
      prev ? prev.map((b) => (b.bookingId === bookingId ? { ...b, status } : b)) : prev
    );
    try {
      await fetch("/api/admin/kds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_booking_status",
          bookingId,
          status,
        }),
      });
    } catch {
      // Local optimistic update remains
    }
  };

  const handleToggleStock = async (itemId: string) => {
    toggleItemStock(itemId);
    try {
      await fetch("/api/admin/kds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_stock", itemId }),
      });
    } catch {
      // Local optimistic update remains
    }
  };

  const handleUpdatePrice = async (itemId: string, newPrice: number) => {
    updateItemPrice(itemId, newPrice);
    try {
      await fetch("/api/admin/kds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_price", itemId, newPrice }),
      });
    } catch {
      // Local optimistic update remains
    }
  };

  // KDS Column Segregation
  const newOrders = useMemo(
    () => orders.filter((o) => o.status === "Order Placed"),
    [orders]
  );
  const inOvenOrders = useMemo(
    () => orders.filter((o) => o.status === "Preparing & In the Oven"),
    [orders]
  );
  const outOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === "Quality Check & Packing" ||
          o.status === "Out for Delivery / Served at Table"
      ),
    [orders]
  );
  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === "Completed"),
    [orders]
  );

  // Analytics Computations
  const analytics = useMemo(() => {
    const totalSales = orders.reduce((sum, o) => sum + o.grandTotal, 0);
    const orderCount = orders.length;
    const aov = orderCount > 0 ? Math.round(totalSales / orderCount) : 0;

    const deliveryCount = orders.filter((o) => o.orderType === "delivery").length;
    const dineInCount = orders.filter((o) => o.orderType === "dine-in" || o.orderType === "dine_in").length;
    const pickupCount = orders.filter((o) => o.orderType === "pickup").length;

    const upiSales = orders
      .filter((o) => o.paymentMethod === "upi")
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const codSales = orders
      .filter((o) => o.paymentMethod === "cod")
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const waSales = orders
      .filter((o) => o.paymentMethod === "whatsapp")
      .reduce((sum, o) => sum + o.grandTotal, 0);

    return {
      totalSales,
      orderCount,
      aov,
      deliveryCount,
      dineInCount,
      pickupCount,
      upiSales,
      codSales,
      waSales,
    };
  }, [orders]);

  // Filtered reservations
  const filteredBookings = useMemo(() => {
    if (reservationDateFilter === "All") return tableBookings;
    return tableBookings.filter((b) => b.date === reservationDateFilter);
  }, [tableBookings, reservationDateFilter]);

  const uniqueBookingDates = useMemo(() => {
    const set = new Set(tableBookings.map((b) => b.date));
    return ["All", ...Array.from(set)];
  }, [tableBookings]);

  // Handle thermal print
  const handlePrintKOT = () => {
    window.print();
  };

  // -------------------------------------------------------------
  // Passcode Protection Gate (Server-Verified HTTP-Only Cookie Session)
  // -------------------------------------------------------------
  if (authChecking) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <div className="animate-pulse text-zinc-400 text-xs font-bold">
          Verifying staff session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-8 text-center shadow-2xl space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-tomato/20 text-tomato">
            <Lock className="h-8 w-8" />
          </div>

          <div>
            <h1 className="text-2xl font-black text-white">Owner &amp; KDS Portal</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Authorized Pizza Khalo kitchen &amp; management staff only
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div className="relative">
              <input
                type="password"
                maxLength={32}
                autoComplete="current-password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter Staff Passcode"
                className="w-full rounded-2xl bg-zinc-800 border border-zinc-700 py-3.5 px-4 text-center text-lg font-mono tracking-widest text-white placeholder-zinc-500 focus:outline-none focus:border-cheese"
                autoFocus
              />
            </div>

            {pinError && (
              <p className="text-xs text-red-500 font-bold flex items-center justify-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{pinError}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmittingPin}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-tomato py-3 px-6 text-sm font-bold text-white shadow-lg shadow-tomato/30 hover:bg-tomato-dark active:scale-95 transition-all disabled:opacity-60"
            >
              <Unlock className="h-4 w-4" />
              <span>{isSubmittingPin ? "Verifying..." : "Unlock Admin Panel"}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // Authenticated Owner & KDS Dashboard
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-24">
      {/* Admin Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-zinc-900 border-b border-zinc-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tomato text-white">
              <ChefHat className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white leading-none">
                Pizza <span className="text-cheese">Khalo</span> Admin KDS
              </h1>
              <span className="text-[10px] text-zinc-400 font-medium">
                Khalilabad Kitchen Display &bull; Outlet Manager
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab("kds")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === "kds"
                  ? "bg-tomato text-white shadow"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <ChefHat className="h-3.5 w-3.5" />
              <span>Kitchen KDS ({orders.filter((o) => o.status !== "Completed").length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("reservations")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === "reservations"
                  ? "bg-tomato text-white shadow"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <Armchair className="h-3.5 w-3.5" />
              <span>Reservations ({tableBookings.filter((b) => b.status === "Confirmed").length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("menu")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === "menu"
                  ? "bg-tomato text-white shadow"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              <span>Menu &amp; Stock</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("analytics")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === "analytics"
                  ? "bg-tomato text-white shadow"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Daily Revenue</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-2.5 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors ml-2"
              title="Lock & Sign Out Admin Portal"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* ========================================================= */}
        {/* TAB 1: KITCHEN DISPLAY SYSTEM (KDS KANBAN) */}
        {/* ========================================================= */}
        {activeTab === "kds" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">Live Kitchen Orders Queue</h2>
                <p className="text-xs text-zinc-400">
                  Advance orders with 1-click status updates &bull; Changes reflect live on customer tracker
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 font-bold">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>Realtime Kitchen Feed</span>
                </span>
              </div>
            </div>

            {/* 4 Kanban Columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Column 1: New Orders */}
              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                  <span className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    <span>New Orders</span>
                  </span>
                  <span className="text-xs font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full">
                    {newOrders.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {newOrders.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic py-6 text-center">No new orders waiting</p>
                  ) : (
                    newOrders.map((order) => (
                      <KdsCard
                        key={order.orderId}
                        order={order}
                        onPrintKot={() => setKotOrder(order)}
                        nextLabel="Send to Clay Oven ➔"
                        onNext={() => handleUpdateOrderStatus(order.orderId, "Preparing & In the Oven")}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Column 2: In Oven */}
              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                  <span className="text-xs font-black uppercase text-tomato flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 animate-pulse" />
                    <span>In Oven Baking</span>
                  </span>
                  <span className="text-xs font-bold bg-tomato/20 text-tomato px-2 py-0.5 rounded-full">
                    {inOvenOrders.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {inOvenOrders.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic py-6 text-center">No pizzas currently in oven</p>
                  ) : (
                    inOvenOrders.map((order) => (
                      <KdsCard
                        key={order.orderId}
                        order={order}
                        onPrintKot={() => setKotOrder(order)}
                        nextLabel="Pack &amp; Check ➔"
                        onNext={() => handleUpdateOrderStatus(order.orderId, "Quality Check & Packing")}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Column 3: Ready / Out */}
              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                  <span className="text-xs font-black uppercase text-sky-400 flex items-center gap-1.5">
                    <Bike className="h-3.5 w-3.5" />
                    <span>Out / Ready</span>
                  </span>
                  <span className="text-xs font-bold bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full">
                    {outOrders.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {outOrders.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic py-6 text-center">No orders awaiting dispatch</p>
                  ) : (
                    outOrders.map((order) => (
                      <KdsCard
                        key={order.orderId}
                        order={order}
                        onPrintKot={() => setKotOrder(order)}
                        nextLabel="Mark Delivered / Served ✓"
                        onNext={() => handleUpdateOrderStatus(order.orderId, "Completed")}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Column 4: Completed */}
              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                  <span className="text-xs font-black uppercase text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Completed</span>
                  </span>
                  <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                    {completedOrders.length}
                  </span>
                </div>

                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                  {completedOrders.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic py-6 text-center">No completed orders yet</p>
                  ) : (
                    completedOrders.map((order) => (
                      <KdsCard
                        key={order.orderId}
                        order={order}
                        onPrintKot={() => setKotOrder(order)}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: SEAT RESERVATIONS MANAGER */}
        {/* ========================================================= */}
        {activeTab === "reservations" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-white">Dining Hall Reservations</h2>
                <p className="text-xs text-zinc-400">
                  Manage guest arrivals or cancel reservations to immediately free up tables on the floor map
                </p>
              </div>

              {/* Date Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-bold flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-cheese" /> Filter Date:
                </span>
                <select
                  value={reservationDateFilter}
                  onChange={(e) => setReservationDateFilter(e.target.value)}
                  className="rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-cheese"
                >
                  {uniqueBookingDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reservations Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBookings.map((b) => (
                <div
                  key={b.bookingId}
                  className="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-4 shadow-md flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs font-black text-tomato block">
                          {b.bookingId}
                        </span>
                        <h3 className="text-base font-black text-white">
                          Table #{b.tableNumber} &bull; {b.zone}
                        </h3>
                      </div>

                      <span
                        className={`text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full ${
                          b.status === "Confirmed"
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            : b.status === "Seated"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-red-500/20 text-red-400 border border-red-500/30"
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-zinc-800/50 p-3 text-xs space-y-1.5 text-zinc-300">
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Date &amp; Slot:</span>
                        <strong className="text-white">
                          {b.date} &bull; {b.timeSlot}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Guest:</span>
                        <span className="font-semibold">{b.customerName} ({b.customerPhone})</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Party Size:</span>
                        <span>{b.guestCount} Guests ({b.occasion})</span>
                      </div>
                      {b.specialRequests && (
                        <div className="pt-1 border-t border-zinc-700/60 text-[11px] text-zinc-400 italic">
                          &ldquo;{b.specialRequests}&rdquo;
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                    {b.status === "Confirmed" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateBookingStatus(b.bookingId, "Seated")}
                          className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 transition-all active:scale-95"
                        >
                          Mark Seated ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateBookingStatus(b.bookingId, "Cancelled")}
                          className="rounded-xl border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-bold px-3 py-2 transition-all"
                          title="Cancel and free table"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {b.status === "Seated" && (
                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4" /> Guest Currently Dining
                      </span>
                    )}
                    {b.status === "Cancelled" && (
                      <span className="text-xs text-red-400 font-bold flex items-center gap-1">
                        <XCircle className="h-4 w-4" /> Reservation Cancelled (Table Free)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: MENU & STOCK CONTROLLER */}
        {/* ========================================================= */}
        {activeTab === "menu" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-black text-white">Menu &amp; Stock Controller</h2>
              <p className="text-xs text-zinc-400">
                1-click stock status switches &bull; Edit live base prices
              </p>
            </div>

            <div className="rounded-3xl bg-zinc-900 border border-zinc-800 overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-800/70 text-zinc-400 uppercase font-black border-b border-zinc-800">
                    <tr>
                      <th className="p-4">Item Details</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Base Price</th>
                      <th className="p-4 text-center">Stock Availability</th>
                      <th className="p-4 text-right">Quick Price Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 text-zinc-200">
                    {MENU_ITEMS.map((item) => {
                      const inStock = itemOverrides[item.id]?.inStock ?? true;
                      const currentPrice = itemOverrides[item.id]?.customPrice ?? item.basePrice;

                      return (
                        <tr key={item.id} className="hover:bg-zinc-800/40 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-2.5">
                              <DietaryBadge isVeg={item.isVeg} size="sm" />
                              <div>
                                <span className="font-bold text-white block text-sm">
                                  {item.name}
                                </span>
                                <span className="text-[11px] text-zinc-500 line-clamp-1">
                                  {item.description}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-[10px] font-bold text-zinc-400">
                              {item.category}
                            </span>
                          </td>

                          <td className="p-4">
                            <span className="font-black text-white text-sm">
                              ₹{currentPrice}
                            </span>
                          </td>

                          {/* 1-Click Stock Switch */}
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleStock(item.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black transition-all ${
                                inStock
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30"
                                  : "bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30"
                              }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  inStock ? "bg-emerald-400" : "bg-red-400"
                                }`}
                              />
                              <span>{inStock ? "In Stock" : "Out of Stock"}</span>
                            </button>
                          </td>

                          {/* Live Edit Price */}
                          <td className="p-4 text-right">
                            {editingItemId === item.id ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <span className="text-xs font-bold text-zinc-400">₹</span>
                                <input
                                  type="number"
                                  value={editPriceInput}
                                  onChange={(e) => setEditPriceInput(Number(e.target.value))}
                                  className="w-20 rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-1 text-xs text-white text-right focus:outline-none focus:border-cheese"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleUpdatePrice(item.id, editPriceInput);
                                    setEditingItemId(null);
                                  }}
                                  className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-500"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingItemId(null)}
                                  className="text-zinc-500 hover:text-zinc-300 text-xs px-1"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItemId(item.id);
                                  setEditPriceInput(currentPrice);
                                }}
                                className="text-xs font-bold text-cheese hover:underline"
                              >
                                Edit Price
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: DAILY REVENUE ANALYTICS */}
        {/* ========================================================= */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-black text-white">Daily Revenue &amp; Order Analytics</h2>
              <p className="text-xs text-zinc-400">
                Performance metrics for Khalilabad outlet (PIN: 272175)
              </p>
            </div>

            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-1">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Today&apos;s Sales</span>
                  <DollarSign className="h-4 w-4 text-emerald-400" />
                </span>
                <p className="text-2xl sm:text-3xl font-black text-white">
                  ₹{analytics.totalSales}
                </p>
                <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  <span>Realtime Gross Revenue</span>
                </p>
              </div>

              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-1">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Total Orders</span>
                  <BarChart3 className="h-4 w-4 text-cheese" />
                </span>
                <p className="text-2xl sm:text-3xl font-black text-white">
                  {analytics.orderCount}
                </p>
                <p className="text-[11px] text-zinc-400">
                  Avg Order Value: <strong className="text-white">₹{analytics.aov}</strong>
                </p>
              </div>

              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-1">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Service Split</span>
                  <Truck className="h-4 w-4 text-sky-400" />
                </span>
                <div className="text-xs space-y-1 pt-1 text-zinc-300">
                  <div className="flex justify-between">
                    <span>Delivery:</span>
                    <strong className="text-white">{analytics.deliveryCount} orders</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Dine-In:</span>
                    <strong className="text-white">{analytics.dineInCount} orders</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Pickup:</span>
                    <strong className="text-white">{analytics.pickupCount} orders</strong>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-1">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Payment Modes</span>
                  <CreditCard className="h-4 w-4 text-purple-400" />
                </span>
                <div className="text-xs space-y-1 pt-1 text-zinc-300">
                  <div className="flex justify-between">
                    <span>UPI Collections:</span>
                    <strong className="text-emerald-400">₹{analytics.upiSales}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Cash on Delivery:</span>
                    <strong className="text-amber-400">₹{analytics.codSales}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>WhatsApp Orders:</span>
                    <strong className="text-white">₹{analytics.waSales}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ========================================================= */}
      {/* 80mm THERMAL PRINTER KOT MODAL & PRINT STYLES */}
      {/* ========================================================= */}
      {kotOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Printer className="h-5 w-5 text-cheese" />
                <h3 className="text-base font-black text-white">80mm POS Thermal Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setKotOrder(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Simulated 80mm Paper Slip */}
            <div
              id="thermal-receipt"
              className="bg-white text-zinc-900 p-4 rounded-xl font-mono text-[11px] space-y-2 border border-zinc-300 shadow-inner"
            >
              <div className="text-center space-y-0.5 border-b border-dashed border-zinc-400 pb-2">
                <p className="text-sm font-black tracking-wider uppercase">PIZZA KHALO</p>
                <p className="text-[10px]">Near Gola Bazar, Khalilabad</p>
                <p className="text-[10px]">PIN: 272175 &bull; Ph: {STORE_INFO.phone}</p>
                <p className="text-[10px] font-bold">{STORE_INFO.fssaiLicense}</p>
              </div>

              <div className="text-[10px] space-y-0.5 border-b border-dashed border-zinc-400 py-1.5">
                <div className="flex justify-between font-bold">
                  <span>KOT / INVOICE #{kotOrder.orderId}</span>
                  <span className="uppercase">{kotOrder.orderType}</span>
                </div>
                <div>Date: {new Date(kotOrder.createdAt).toLocaleString()}</div>
                <div>Customer: {kotOrder.customerName} ({kotOrder.customerPhone})</div>
                {kotOrder.tableNumber && <div>Table: Table #{kotOrder.tableNumber}</div>}
                {kotOrder.deliveryLandmark && (
                  <div>
                    Delivery: {kotOrder.deliveryLandmark}, {kotOrder.deliveryAddress}
                  </div>
                )}
              </div>

              <div className="py-1 border-b border-dashed border-zinc-400 space-y-1.5">
                <div className="flex justify-between font-bold text-[10px] uppercase">
                  <span>Item / Qty</span>
                  <span>Amount</span>
                </div>
                {kotOrder.items.map((item, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <div className="flex justify-between font-semibold">
                      <span>{item.quantity}x {item.menuItem.name}</span>
                      <span>₹{item.unitPrice * item.quantity}</span>
                    </div>
                    {(item.selectedSize || item.selectedCrust || item.selectedToppings?.length > 0) && (
                      <div className="text-[9px] text-zinc-600 pl-3">
                        {item.selectedSize && `[${item.selectedSize.label}] `}
                        {item.selectedCrust && `[${item.selectedCrust.label}] `}
                        {item.selectedToppings?.length > 0 &&
                          `+${item.selectedToppings.map((t) => t.label).join(",")}`}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-1 text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{kotOrder.subtotal}</span>
                </div>
                {kotOrder.discount > 0 && (
                  <div className="flex justify-between">
                    <span>Discount ({kotOrder.appliedCoupon}):</span>
                    <span>-₹{kotOrder.discount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>CGST (2.5%):</span>
                  <span>₹{kotOrder.cgst}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST (2.5%):</span>
                  <span>₹{kotOrder.sgst}</span>
                </div>
                {kotOrder.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery Fee:</span>
                    <span>₹{kotOrder.deliveryFee}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-xs pt-1 border-t border-dashed border-zinc-400">
                  <span>GRAND TOTAL:</span>
                  <span>₹{kotOrder.grandTotal}</span>
                </div>
                <div className="text-center pt-2 text-[9px] uppercase font-bold text-zinc-500">
                  *** Thank you for choosing Pizza Khalo ***
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrintKOT}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-tomato py-3 px-4 text-xs font-bold text-white hover:bg-tomato-dark transition-all"
              >
                <Printer className="h-4 w-4" />
                <span>Print 80mm KOT</span>
              </button>
              <button
                type="button"
                onClick={() => setKotOrder(null)}
                className="rounded-2xl border border-zinc-700 py-3 px-4 text-xs font-bold text-zinc-400 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// Helper Component: Individual KDS Kanban Card
// -------------------------------------------------------------
function KdsCard({
  order,
  onPrintKot,
  nextLabel,
  onNext,
}: {
  order: OrderRecord;
  onPrintKot: () => void;
  nextLabel?: string;
  onNext?: () => void;
}) {
  return (
    <div className="rounded-2xl bg-zinc-800/70 border border-zinc-700/80 p-3.5 space-y-3 shadow-md hover:border-zinc-500 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <span className="font-mono text-xs font-black text-tomato block">
            {order.orderId}
          </span>
          <span className="text-xs font-bold text-white capitalize flex items-center gap-1">
            {order.orderType === "delivery" && <Truck className="h-3 w-3 text-sky-400" />}
            {(order.orderType === "dine-in" || order.orderType === "dine_in") && <UtensilsCrossed className="h-3 w-3 text-cheese" />}
            <span>{order.orderType}</span>
            {order.tableNumber && <span>(T-{order.tableNumber})</span>}
          </span>
        </div>

        <button
          type="button"
          onClick={onPrintKot}
          className="p-1.5 rounded-lg bg-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-600 transition-colors"
          title="Print 80mm KOT Bill"
        >
          <Printer className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Items list */}
      <div className="space-y-1.5 text-xs border-t border-zinc-700/60 pt-2">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex items-start gap-1.5">
            <span className="font-black text-cheese min-w-[16px]">{item.quantity}x</span>
            <DietaryBadge isVeg={item.menuItem.isVeg} size="sm" className="mt-0.5 shrink-0" />
            <div className="text-[11px] leading-tight">
              <span className="font-semibold text-zinc-200">{item.menuItem.name}</span>
              {(item.selectedSize || item.selectedCrust) && (
                <span className="text-[10px] text-zinc-400 block">
                  {item.selectedSize?.label} &bull; {item.selectedCrust?.label}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Customer summary */}
      <div className="text-[10px] text-zinc-400 border-t border-zinc-700/60 pt-1.5 flex justify-between items-center">
        <span>{order.customerName}</span>
        <span className="font-bold text-white">₹{order.grandTotal}</span>
      </div>

      {/* Next status action */}
      {nextLabel && onNext && (
        <button
          type="button"
          onClick={onNext}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-tomato hover:bg-tomato-dark text-white text-xs font-bold py-2 transition-all active:scale-95 shadow-sm"
        >
          <span>{nextLabel}</span>
        </button>
      )}
    </div>
  );
}

