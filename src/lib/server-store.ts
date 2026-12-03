// ============================================================
// Pizza Khalo — Server-Side Authoritative Data Store & Supabase Service Client
// Handles orders, bookings, and KDS inventory securely on the server,
// syncing via SUPABASE_SERVICE_ROLE_KEY when configured.
// ============================================================

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Order,
  OrderStatus,
  TableBooking,
  TableBookingStatus,
} from "@/types/restaurant";
import { INITIAL_MENU_ITEMS } from "@/data/khalilabad-config";
import type { ItemOverrideMap } from "@/lib/security";

interface GlobalServerStore {
  orders: Order[];
  bookings: TableBooking[];
  itemOverrides: ItemOverrideMap;
}

const SEED_DEMO_ORDERS: Order[] = [
  {
    orderId: "PK-3620",
    orderNumber: "PK-3620",
    createdAt: "2026-11-07T11:45:00.000Z",
    items: [
      {
        cartItemId:
          'sig-tandoori-paneer__Medium (10")__Melted Cheese Burst__Extra Mozzarella',
        menuItem: INITIAL_MENU_ITEMS[0],
        selectedSize: {
          id: "size-med",
          name: 'Medium (10")',
          inches: 10,
          extraPrice: 120,
          label: 'Medium (10" - Serves 2)',
        },
        selectedCrust: {
          id: "crust-cheese-burst",
          name: "Melted Cheese Burst",
          extraPrice: 80,
          label: "Melted Cheese Burst",
        },
        selectedToppings: [
          {
            id: "top-mozzarella",
            name: "Extra Mozzarella",
            extraPrice: 50,
            isVeg: true,
            label: "Extra Mozzarella",
          },
        ],
        unitPrice: 419,
        quantity: 1,
      },
      {
        cartItemId: "side-garlic-bread__Regular__Hand Tossed__no-toppings",
        menuItem:
          INITIAL_MENU_ITEMS.find((m) => m.id === "side-garlic-bread") ||
          INITIAL_MENU_ITEMS[0],
        selectedToppings: [],
        unitPrice: 99,
        quantity: 1,
      },
    ],
    orderType: "delivery",
    customerName: "Mohd Irfan (Demo)",
    customerPhone: "9876543210",
    deliveryLandmark: "Bank Chauraha",
    deliveryAddress: "Demo Landmark Street, Shop 5",
    subtotal: 518,
    discount: 100,
    appliedCoupon: "KHALILABAD20",
    cgst: 10,
    sgst: 10,
    totalGST: 20,
    deliveryFee: 0,
    grandTotal: 438,
    paymentMethod: "upi",
    paymentStatus: "awaiting_verification",
    status: "Preparing & In the Oven",
  },
];

const SEED_DEMO_BOOKINGS: TableBooking[] = [
  {
    bookingId: "PK-SEAT-2101",
    bookingRef: "PK-SEAT-2101",
    tableNumber: 3,
    tableId: 3,
    zone: "AC Main Hall",
    seats: 4,
    date: "2026-11-07",
    timeSlot: "07:30 PM",
    customerName: "Demo Guest 1",
    customerPhone: "9876500111",
    guestCount: 4,
    occasion: "Casual Dining",
    createdAt: "2026-11-07T12:00:00.000Z",
    status: "Confirmed",
  },
];

const globalForServerStore = globalThis as unknown as {
  __pkServerStore?: GlobalServerStore;
};

export function getServerStore(): GlobalServerStore {
  if (!globalForServerStore.__pkServerStore) {
    globalForServerStore.__pkServerStore = {
      orders: [...SEED_DEMO_ORDERS],
      bookings: [...SEED_DEMO_BOOKINGS],
      itemOverrides: {},
    };
  }
  return globalForServerStore.__pkServerStore;
}

/**
 * Server-only Supabase Service Role client (bypasses RLS strictly for verified API routes).
 * Never import this module in any client component!
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function persistOrderToDb(order: Order): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;

  const dbOrderType =
    order.orderType === "dine-in" ? "dine_in" : order.orderType;

  await admin.from("orders").insert({
    order_number: order.orderId,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    order_type: dbOrderType,
    landmark: order.deliveryLandmark || null,
    address_or_table: order.deliveryAddress || order.tableNumber || null,
    items_json: order.items,
    subtotal: order.subtotal,
    cgst: order.cgst,
    sgst: order.sgst,
    delivery_fee: order.deliveryFee,
    discount: order.discount,
    grand_total: order.grandTotal,
    coupon_code: order.appliedCoupon || null,
    payment_method: order.paymentMethod,
    payment_status: order.paymentStatus || "pending",
    order_status: "Placed",
  });
}

export async function updateOrderStatusInDb(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;

  let dbStatus = "Placed";
  if (status.includes("Oven")) dbStatus = "Preparing in Oven";
  else if (status.includes("Quality")) dbStatus = "Quality Check";
  else if (status.includes("Delivery")) dbStatus = "Out for Delivery";
  else if (status.includes("Completed")) dbStatus = "Completed";
  else if (status.includes("Cancelled")) dbStatus = "Cancelled";

  await admin
    .from("orders")
    .update({ order_status: dbStatus })
    .eq("order_number", orderId);
}

export async function persistBookingToDb(booking: TableBooking): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;

  await admin.from("table_bookings").insert({
    booking_ref: booking.bookingId,
    customer_name: booking.customerName,
    customer_phone: booking.customerPhone,
    booking_date: booking.date,
    time_slot: booking.timeSlot,
    guest_count: booking.guestCount,
    table_id: booking.tableNumber,
    zone: booking.zone,
    occasion: booking.occasion,
    special_requests: booking.specialRequests || null,
    status: "Confirmed",
  });
}

export async function updateBookingStatusInDb(
  bookingId: string,
  status: TableBookingStatus
): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;

  let dbStatus = "Confirmed";
  if (status === "Arrived" || status === "Seated") dbStatus = "Arrived";
  else if (status === "Completed") dbStatus = "Completed";
  else if (status === "Cancelled") dbStatus = "Cancelled";

  await admin
    .from("table_bookings")
    .update({ status: dbStatus })
    .eq("booking_ref", bookingId);
}
