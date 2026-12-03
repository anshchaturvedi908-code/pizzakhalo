import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticatedRequest } from "@/lib/server-auth";
import {
  getServerStore,
  getSupabaseAdminClient,
  updateBookingStatusInDb,
  updateOrderStatusInDb,
} from "@/lib/server-store";
import { INITIAL_MENU_ITEMS } from "@/data/khalilabad-config";
import type { OrderStatus, TableBookingStatus } from "@/types/restaurant";

const VALID_ORDER_STATUSES: OrderStatus[] = [
  "Order Placed",
  "Preparing & In the Oven",
  "Quality Check & Packing",
  "Out for Delivery / Served at Table",
  "Completed",
  "Cancelled",
];

const VALID_BOOKING_STATUSES: TableBookingStatus[] = [
  "Confirmed",
  "Arrived",
  "Seated",
  "Completed",
  "Cancelled",
];

export async function GET() {
  const authenticated = await isAdminAuthenticatedRequest();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getServerStore();
  return NextResponse.json({
    orders: store.orders,
    bookings: store.bookings,
    itemOverrides: store.itemOverrides,
  });
}

export async function PATCH(req: NextRequest) {
  const authenticated = await isAdminAuthenticatedRequest();
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const store = getServerStore();
  const action = body.action;

  if (action === "update_order_status") {
    const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
    const status = body.status as OrderStatus;
    if (!orderId || !VALID_ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid order status update." }, { status: 400 });
    }
    store.orders = store.orders.map((o) =>
      o.orderId === orderId || o.orderNumber === orderId ? { ...o, status } : o
    );
    await updateOrderStatusInDb(orderId, status);
    return NextResponse.json({ ok: true });
  }

  if (action === "update_booking_status") {
    const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
    const status = body.status as TableBookingStatus;
    if (!bookingId || !VALID_BOOKING_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid booking status update." }, { status: 400 });
    }
    store.bookings = store.bookings.map((b) =>
      b.bookingId === bookingId || b.bookingRef === bookingId
        ? { ...b, status }
        : b
    );
    await updateBookingStatusInDb(bookingId, status);
    return NextResponse.json({ ok: true });
  }

  if (action === "toggle_stock") {
    const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";
    const exists = INITIAL_MENU_ITEMS.some((m) => m.id === itemId);
    if (!exists) {
      return NextResponse.json({ error: "Unknown menu item." }, { status: 404 });
    }
    const current = store.itemOverrides[itemId]?.inStock ?? true;
    const nextStock = !current;
    store.itemOverrides[itemId] = {
      ...store.itemOverrides[itemId],
      inStock: nextStock,
    };
    const db = getSupabaseAdminClient();
    if (db) {
      await db
        .from("menu_items")
        .update({ is_available: nextStock })
        .eq("id", itemId);
    }
    return NextResponse.json({ ok: true, inStock: nextStock });
  }

  if (action === "update_price") {
    const itemId = typeof body.itemId === "string" ? body.itemId.trim() : "";
    const newPrice = Number(body.newPrice);
    const exists = INITIAL_MENU_ITEMS.some((m) => m.id === itemId);
    if (!exists) {
      return NextResponse.json({ error: "Unknown menu item." }, { status: 404 });
    }
    if (!Number.isInteger(newPrice) || newPrice < 1 || newPrice > 50000) {
      return NextResponse.json(
        { error: "Price must be an integer between ₹1 and ₹50,000." },
        { status: 400 }
      );
    }
    store.itemOverrides[itemId] = {
      ...store.itemOverrides[itemId],
      customPrice: newPrice,
    };
    const db = getSupabaseAdminClient();
    if (db) {
      await db
        .from("menu_items")
        .update({ base_price: newPrice })
        .eq("id", itemId);
    }
    return NextResponse.json({ ok: true, customPrice: newPrice });
  }

  return NextResponse.json({ error: "Unsupported KDS action." }, { status: 400 });
}
