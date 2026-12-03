import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

// ============================================================
// TypeScript Database Row Interfaces
// Aligned with supabase/migrations/001_pizza_khalo_schema.sql
// ============================================================

export interface MenuItemRow {
  id: string;
  name: string;
  description: string;
  category: string;
  base_price: number;
  is_veg: boolean;
  image_url: string | null;
  is_customizable: boolean;
  is_available: boolean;
  created_at?: string;
}

export type OrderTypeDb = "delivery" | "pickup" | "dine_in";
export type PaymentMethodDb = "upi" | "cod" | "whatsapp";
export type OrderStatusDb =
  | "Placed"
  | "Preparing in Oven"
  | "Quality Check"
  | "Out for Delivery"
  | "Completed"
  | "Cancelled";

export interface OrderRow {
  id?: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  order_type: OrderTypeDb;
  landmark?: string | null;
  address_or_table?: string | null;
  items_json: unknown;
  subtotal: number;
  cgst: number;
  sgst: number;
  delivery_fee: number;
  discount: number;
  grand_total: number;
  coupon_code?: string | null;
  payment_method: PaymentMethodDb;
  payment_status?: string;
  order_status?: OrderStatusDb;
  created_at?: string;
}

export type TableBookingStatusDb = "Confirmed" | "Arrived" | "Completed" | "Cancelled";

export interface TableBookingRow {
  id?: string;
  booking_ref: string;
  customer_name: string;
  customer_phone: string;
  booking_date: string; // YYYY-MM-DD
  time_slot: string;
  guest_count: number;
  table_id: number;
  zone: string;
  occasion: string;
  special_requests?: string | null;
  status?: TableBookingStatusDb;
  created_at?: string;
}

export interface CouponRow {
  code: string;
  description: string;
  discount_percent: number | null;
  flat_discount: number | null;
  max_discount: number | null;
  min_order_value: number;
  is_active: boolean;
}

// ============================================================
// Dual-Mode Client Initialization
// ============================================================

export const isSupabaseConfigured: boolean = env.isSupabaseConfigured;

/**
 * Dual-mode Supabase client.
 * Returns a configured SupabaseClient if NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are present; otherwise returns null and
 * allows the app to operate seamlessly in offline Zustand-persisted mode.
 */
export const supabase = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

// ============================================================
// Asynchronous Sync Helpers (Encapsulated & Silent on Errors)
// ============================================================

export async function syncOrderToSupabase(orderData: OrderRow): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from("orders").insert(orderData);
  } catch {
    // Do not expose internal database/network error details to browser console
  }
}

export async function syncOrderStatusToSupabase(
  orderNumber: string,
  status: OrderStatusDb
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from("orders")
      .update({ order_status: status })
      .eq("order_number", orderNumber);
  } catch {
    // Do not expose internal database/network error details to browser console
  }
}

export async function syncBookingToSupabase(bookingData: TableBookingRow): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from("table_bookings").insert(bookingData);
  } catch {
    // Do not expose internal database/network error details to browser console
  }
}

export async function syncBookingStatusToSupabase(
  bookingRef: string,
  status: TableBookingStatusDb
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from("table_bookings")
      .update({ status })
      .eq("booking_ref", bookingRef);
  } catch {
    // Do not expose internal database/network error details to browser console
  }
}

export async function syncItemStockToSupabase(
  itemId: string,
  isAvailable: boolean
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from("menu_items")
      .update({ is_available: isAvailable })
      .eq("id", itemId);
  } catch {
    // Do not expose internal database/network error details to browser console
  }
}

export async function syncItemPriceToSupabase(
  itemId: string,
  basePrice: number
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase
      .from("menu_items")
      .update({ base_price: basePrice })
      .eq("id", itemId);
  } catch {
    // Do not expose internal database/network error details to browser console
  }
}
