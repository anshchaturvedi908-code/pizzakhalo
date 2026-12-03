// ============================================================
// Pizza Khalo — Persisted Zustand State Store
// Location: Khalilabad, Sant Kabir Nagar, Uttar Pradesh (PIN: 272175)
// ============================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  MenuItem,
  PizzaSize,
  PizzaCrust,
  PizzaTopping,
  CartItem,
  Order,
  TableBooking,
  OrderType,
  PaymentMethod,
  OrderStatus,
  BookingOccasion,
  TableBookingStatus,
  BillBreakdown,
} from "@/types/restaurant";
import {
  INITIAL_MENU_ITEMS,
  DELIVERY_LANDMARKS,
  type DeliveryLandmark,
  DINING_TABLES,
  RESTAURANT_TABLES,
  type RestaurantTable,
  CGST_RATE,
  SGST_RATE,
} from "@/data/khalilabad-config";
import {
  isSupabaseConfigured,
  syncOrderToSupabase,
  syncOrderStatusToSupabase,
  syncBookingToSupabase,
  syncBookingStatusToSupabase,
  syncItemStockToSupabase,
  syncItemPriceToSupabase,
  type OrderStatusDb,
  type TableBookingStatusDb,
} from "@/lib/supabase";
import {
  generateSecureId,
  recomputeAuthoritativeCart,
  computeAuthoritativeBill,
  sanitizeText,
} from "@/lib/security";

// Export domain types and aliases
export { DINING_TABLES, RESTAURANT_TABLES };
export type DiningTable = RestaurantTable;
export type {
  MenuItem,
  PizzaSize,
  PizzaCrust,
  PizzaTopping,
  CartItem,
  Order,
  TableBooking,
  OrderType,
  PaymentMethod,
  OrderStatus,
  BookingOccasion,
  TableBookingStatus,
  BillBreakdown,
};

// Aliases for backward compatibility
export type RestaurantCartItem = CartItem;
export type OrderRecord = Order;
export type TableBookingRecord = TableBooking;

export interface CartCustomization {
  selectedSize?: PizzaSize;
  selectedCrust?: PizzaCrust;
  selectedToppings?: PizzaTopping[];
}

// --------------- Helpers ---------------

/**
 * Generates a deterministic composite cart key from item attributes.
 * Guarantees that identical custom pizzas increment quantity,
 * while different sizes, crusts, or topping sets remain separate line items.
 */
export function generateCompositeCartKey(
  itemId: string,
  size?: PizzaSize,
  crust?: PizzaCrust,
  toppings?: PizzaTopping[]
): string {
  const sizeKey = size?.name || size?.label || "Regular";
  const crustKey = crust?.name || crust?.label || "Hand Tossed";
  const sortedToppings = toppings && toppings.length > 0
    ? toppings.map((t) => t.name || t.label || "").sort().join("|")
    : "no-toppings";

  return `${itemId}__${sizeKey}__${crustKey}__${sortedToppings}`;
}

/**
 * Calculates item unit price based on base price and selected modifiers.
 * Supports both object customization and individual modifier parameters.
 */
export function calculateItemUnitPrice(
  menuItem: MenuItem,
  sizeOrCustomization?: PizzaSize | CartCustomization,
  crust?: PizzaCrust,
  toppings?: PizzaTopping[]
): number {
  if (sizeOrCustomization && ("selectedSize" in sizeOrCustomization || "selectedCrust" in sizeOrCustomization || "selectedToppings" in sizeOrCustomization)) {
    const cust = sizeOrCustomization as CartCustomization;
    let price = menuItem.basePrice;
    if (cust.selectedSize) price += cust.selectedSize.extraPrice;
    if (cust.selectedCrust) price += cust.selectedCrust.extraPrice;
    if (cust.selectedToppings && cust.selectedToppings.length > 0) {
      price += cust.selectedToppings.reduce((sum, t) => sum + (t.extraPrice || 0), 0);
    }
    return price;
  }

  let price = menuItem.basePrice;
  const size = sizeOrCustomization as PizzaSize | undefined;
  if (size) price += size.extraPrice;
  if (crust) price += crust.extraPrice;
  if (toppings && toppings.length > 0) {
    price += toppings.reduce((sum, t) => sum + (t.extraPrice || 0), 0);
  }
  return price;
}

export const TIME_SLOTS = [
  "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM",
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM",
  "04:30 PM", "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM",
  "07:00 PM", "07:30 PM", "08:00 PM", "08:30 PM", "09:00 PM",
  "09:30 PM", "10:00 PM",
];

export function getAvailableDates(): { value: string; label: string; dayName: string }[] {
  const dates = [];
  const now = new Date();

  for (let i = 0; i < 15; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const value = `${year}-${month}-${day}`;

    const dayName = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short" });
    const formatted = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    const label = `${dayName}, ${formatted}`;

    dates.push({ value, label, dayName });
  }

  return dates;
}

// --------------- Initial Seed Data ---------------

const INITIAL_BOOKINGS: TableBooking[] = [
  {
    bookingId: "PK-SEAT-2101",
    bookingRef: "PK-SEAT-2101",
    tableNumber: 3,
    tableId: 3,
    zone: "AC Main Hall",
    seats: 4,
    date: "2026-11-07",
    timeSlot: "07:30 PM",
    customerName: "Anand Srivastava",
    customerPhone: "9876500111",
    guestCount: 4,
    occasion: "Casual Dining",
    createdAt: "2026-11-07T12:00:00.000Z",
    status: "Confirmed",
  },
  {
    bookingId: "PK-SEAT-2102",
    bookingRef: "PK-SEAT-2102",
    tableNumber: 11,
    tableId: 11,
    zone: "Party & Celebration Zone",
    seats: 10,
    date: "2026-11-07",
    timeSlot: "08:00 PM",
    customerName: "Pooja Verma",
    customerPhone: "9876500222",
    guestCount: 9,
    occasion: "Birthday Party",
    specialRequests: "Need balloons and birthday cake arrangement",
    createdAt: "2026-11-07T12:00:00.000Z",
    status: "Confirmed",
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    orderId: "PK-3620",
    orderNumber: "PK-3620",
    createdAt: "2026-11-07T11:45:00.000Z",
    items: [
      {
        cartItemId: "sig-tandoori-paneer__Medium 10\"__Melted Cheese Burst__Extra Mozzarella",
        menuItem: INITIAL_MENU_ITEMS[0],
        selectedSize: { id: "size-med", name: "Medium (10\")", inches: 10, extraPrice: 120, label: 'Medium (10" - Serves 2)' },
        selectedCrust: { id: "crust-cheese-burst", name: "Melted Cheese Burst", extraPrice: 80, label: "Melted Cheese Burst" },
        selectedToppings: [{ id: "top-mozzarella", name: "Extra Mozzarella", extraPrice: 50, isVeg: true, label: "Extra Mozzarella" }],
        unitPrice: 419,
        quantity: 1,
      },
      {
        cartItemId: "side-garlic-bread__Regular__Hand Tossed__no-toppings",
        menuItem: INITIAL_MENU_ITEMS.find((m) => m.id === "side-garlic-bread") || INITIAL_MENU_ITEMS[0],
        selectedToppings: [],
        unitPrice: 99,
        quantity: 1,
      },
    ],
    orderType: "delivery",
    customerName: "Mohd Irfan",
    customerPhone: "9876543210",
    deliveryLandmark: "Bank Chauraha",
    deliveryAddress: "Near Jama Masjid, Shop 5",
    subtotal: 518,
    discount: 100,
    appliedCoupon: "KHALILABAD20",
    cgst: 10,
    sgst: 10,
    totalGST: 20,
    deliveryFee: 0,
    grandTotal: 438,
    paymentMethod: "upi",
    paymentStatus: "paid",
    status: "Preparing & In the Oven",
  },
  {
    orderId: "PK-1082",
    orderNumber: "PK-1082",
    createdAt: "2026-11-07T11:15:00.000Z",
    items: [
      {
        cartItemId: "cls-farmhouse__Large 13\"__Classic Hand Tossed__no-toppings",
        menuItem: INITIAL_MENU_ITEMS[1],
        selectedSize: { id: "size-lrg", name: "Large (13\")", inches: 13, extraPrice: 250, label: 'Large (13" - Serves 3)' },
        selectedCrust: { id: "crust-hand-tossed", name: "Classic Hand Tossed", extraPrice: 0, label: "Classic Hand Tossed" },
        selectedToppings: [],
        unitPrice: 419,
        quantity: 1,
      },
    ],
    orderType: "dine-in",
    customerName: "Vikas Pandey",
    customerPhone: "9876543211",
    tableNumber: "4",
    subtotal: 419,
    discount: 75,
    appliedCoupon: "FIRSTPIZZA",
    cgst: 9,
    sgst: 9,
    totalGST: 18,
    deliveryFee: 0,
    grandTotal: 362,
    paymentMethod: "cod",
    paymentStatus: "pending",
    status: "Order Placed",
  },
];

// --------------- Store Interface ---------------

export interface RestaurantStoreState {
  // Canonical State Properties
  menuItems: MenuItem[];
  cart: CartItem[];
  orderType: OrderType;
  selectedTableNumber: string;
  tableNumber: string; // Alias
  appliedCoupon: string | null;
  couponError: string | null;
  orders: Order[];
  bookings: TableBooking[];
  tableBookings: TableBooking[]; // Alias

  // Contextual metadata
  deliveryLandmark: DeliveryLandmark;
  deliveryAddress: string;
  isCartDrawerOpen: boolean;
  itemOverrides: Record<string, { inStock?: boolean; customPrice?: number }>;

  // Cart Actions
  addToCart: (menuItem: MenuItem, customization?: CartCustomization) => void;
  addItem: (menuItem: MenuItem, customization?: CartCustomization) => void; // Alias
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  removeItem: (cartItemId: string) => void; // Alias
  clearCart: () => void;

  // Checkout & Service Mode
  setOrderType: (type: OrderType) => void;
  setSelectedTableNumber: (tableNumber: string) => void;
  setTableNumber: (tableNumber: string) => void; // Alias
  setDeliveryLandmark: (landmark: DeliveryLandmark) => void;
  setDeliveryAddress: (address: string) => void;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  toggleCartDrawer: () => void;

  // Coupons
  applyCoupon: (code: string) => { success: boolean; error?: string; discount?: number };
  removeCoupon: () => void;

  // Financials & GST
  getBillBreakdown: () => BillBreakdown;
  getSubtotal: () => number;
  getDiscount: () => number;
  getDiscountedSubtotal: () => number;
  getDeliveryFee: () => number;
  getCGST: () => number;
  getSGST: () => number;
  getTotalGST: () => number;
  getGrandTotal: () => number;
  getItemCount: () => number;

  // Orders & Realtime Sync
  placeOrder: (data: {
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    tableNumber?: string;
    deliveryLandmark?: DeliveryLandmark;
    deliveryAddress?: string;
  }) => Order;
  createOrder: (data: {
    customerName: string;
    customerPhone: string;
    paymentMethod: PaymentMethod;
    tableNumber?: string;
    deliveryLandmark?: DeliveryLandmark;
    deliveryAddress?: string;
  }) => Order; // Alias
  recordOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  getOrderById: (orderId: string) => Order | undefined;
  getOrdersByPhone: (phone: string) => Order[];
  searchOrders: (query: string) => Order[];

  // Table Bookings & Collision Check
  createBooking: (data: {
    tableNumber: number;
    date: string;
    timeSlot: string;
    customerName: string;
    customerPhone: string;
    guestCount: number;
    occasion: BookingOccasion;
    specialRequests?: string;
  }) => { success: boolean; booking?: TableBooking; error?: string };
  addTableBooking: (data: {
    tableNumber: number;
    date: string;
    timeSlot: string;
    customerName: string;
    customerPhone: string;
    guestCount: number;
    occasion: BookingOccasion;
    specialRequests?: string;
  }) => { success: boolean; booking?: TableBooking; error?: string }; // Alias
  recordBooking: (booking: TableBooking) => void;
  isTableAvailable: (tableId: number, date: string, timeSlot: string) => boolean;
  isTableBooked: (tableId: number, date: string, timeSlot: string) => boolean;
  updateBookingStatus: (bookingId: string, status: TableBookingStatus) => void;

  // Stock & Price Controls
  toggleItemAvailability: (itemId: string) => void;
  toggleItemStock: (itemId: string) => void; // Alias
  updateItemPrice: (itemId: string, newPrice: number) => void;
  isItemInStock: (itemId: string) => boolean;
  getItemPrice: (itemId: string, defaultPrice: number) => number;
}

// --------------- Zustand Store Implementation ---------------

export const useRestaurantStore = create<RestaurantStoreState>()(
  persist(
    (set, get) => ({
      // State
      menuItems: INITIAL_MENU_ITEMS,
      cart: [],
      orderType: "delivery",
      selectedTableNumber: "",
      tableNumber: "",
      appliedCoupon: null,
      couponError: null,
      orders: INITIAL_ORDERS,
      bookings: INITIAL_BOOKINGS,
      tableBookings: INITIAL_BOOKINGS,

      deliveryLandmark: DELIVERY_LANDMARKS[0],
      deliveryAddress: "",
      isCartDrawerOpen: false,
      itemOverrides: {},

      // Cart Actions
      addToCart: (menuItem, customization) => {
        const cartItemId = generateCompositeCartKey(
          menuItem.id,
          customization?.selectedSize,
          customization?.selectedCrust,
          customization?.selectedToppings
        );

        const unitPrice = calculateItemUnitPrice(menuItem, customization);

        set((state) => {
          const existingIndex = state.cart.findIndex(
            (item) => item.cartItemId === cartItemId
          );

          if (existingIndex > -1) {
            const updatedCart = [...state.cart];
            updatedCart[existingIndex] = {
              ...updatedCart[existingIndex],
              quantity: updatedCart[existingIndex].quantity + 1,
            };
            return { cart: updatedCart, isCartDrawerOpen: true };
          }

          const newItem: CartItem = {
            cartItemId,
            menuItem,
            selectedSize: customization?.selectedSize,
            selectedCrust: customization?.selectedCrust,
            selectedToppings: customization?.selectedToppings || [],
            unitPrice,
            quantity: 1,
          };

          return {
            cart: [...state.cart, newItem],
            isCartDrawerOpen: true,
          };
        });
      },

      addItem: (menuItem, customization) => {
        get().addToCart(menuItem, customization);
      },

      updateQuantity: (cartItemId, quantity) => {
        const clampedQty = Math.min(25, Math.floor(quantity));
        set((state) => {
          if (clampedQty <= 0) {
            return {
              cart: state.cart.filter((i) => i.cartItemId !== cartItemId),
            };
          }
          return {
            cart: state.cart.map((i) =>
              i.cartItemId === cartItemId ? { ...i, quantity: clampedQty } : i
            ),
          };
        });
      },

      removeFromCart: (cartItemId) => {
        set((state) => ({
          cart: state.cart.filter((i) => i.cartItemId !== cartItemId),
        }));
      },

      removeItem: (cartItemId) => {
        get().removeFromCart(cartItemId);
      },

      clearCart: () => {
        set({ cart: [], appliedCoupon: null, couponError: null });
      },

      // Checkout & Controls
      setOrderType: (type) => {
        set({ orderType: type });
      },

      setSelectedTableNumber: (num) => {
        set({ selectedTableNumber: num, tableNumber: num });
      },

      setTableNumber: (num) => {
        get().setSelectedTableNumber(num);
      },

      setDeliveryLandmark: (landmark) => {
        set({ deliveryLandmark: landmark });
      },

      setDeliveryAddress: (address) => {
        set({ deliveryAddress: address });
      },

      openCartDrawer: () => set({ isCartDrawerOpen: true }),
      closeCartDrawer: () => set({ isCartDrawerOpen: false }),
      toggleCartDrawer: () => set((s) => ({ isCartDrawerOpen: !s.isCartDrawerOpen })),

      // Coupon Engine
      applyCoupon: (code) => {
        const normalized = code.trim().toUpperCase();
        const subtotal = get().getSubtotal();

        if (normalized === "KHALILABAD20") {
          if (subtotal < 299) {
            const err = "KHALILABAD20 requires a minimum order value of ₹299";
            set({ couponError: err });
            return { success: false, error: err };
          }
          const discount = Math.min(100, Math.round(subtotal * 0.2));
          set({ appliedCoupon: normalized, couponError: null });
          return { success: true, discount };
        }

        if (normalized === "FIRSTPIZZA") {
          if (subtotal < 399) {
            const err = "FIRSTPIZZA requires a minimum order value of ₹399";
            set({ couponError: err });
            return { success: false, error: err };
          }
          set({ appliedCoupon: normalized, couponError: null });
          return { success: true, discount: 75 };
        }

        const error = `Invalid promo code '${code}'. Use KHALILABAD20 or FIRSTPIZZA.`;
        set({ couponError: error });
        return { success: false, error };
      },

      removeCoupon: () => {
        set({ appliedCoupon: null, couponError: null });
      },

      // Financials & Bill Breakdown
      getBillBreakdown: () => {
        const subtotal = get().getSubtotal();
        const discount = get().getDiscount();
        const discountedSubtotal = Math.max(0, subtotal - discount);
        const cgst = Math.round(discountedSubtotal * CGST_RATE);
        const sgst = Math.round(discountedSubtotal * SGST_RATE);
        const totalGST = cgst + sgst;
        const deliveryFee = get().getDeliveryFee();
        const grandTotal = Math.round(discountedSubtotal + totalGST + deliveryFee);

        return {
          subtotal,
          discount,
          discountedSubtotal,
          cgst,
          sgst,
          totalGST,
          deliveryFee,
          grandTotal,
        };
      },

      getSubtotal: () => {
        return get().cart.reduce(
          (sum, item) => sum + item.unitPrice * item.quantity,
          0
        );
      },

      getDiscount: () => {
        const { appliedCoupon } = get();
        const subtotal = get().getSubtotal();
        if (!appliedCoupon) return 0;

        if (appliedCoupon === "KHALILABAD20") {
          if (subtotal < 299) return 0;
          return Math.min(100, Math.round(subtotal * 0.2));
        }

        if (appliedCoupon === "FIRSTPIZZA") {
          if (subtotal < 399) return 0;
          return 75;
        }

        return 0;
      },

      getDiscountedSubtotal: () => {
        return Math.max(0, get().getSubtotal() - get().getDiscount());
      },

      getDeliveryFee: () => {
        const { orderType } = get();
        if (orderType === "pickup" || orderType === "dine_in" || orderType === "dine-in") {
          return 0;
        }
        const subtotal = get().getSubtotal();
        if (subtotal === 0) return 0;
        return subtotal >= 499 ? 0 : 30;
      },

      getCGST: () => {
        return Math.round(get().getDiscountedSubtotal() * CGST_RATE);
      },

      getSGST: () => {
        return Math.round(get().getDiscountedSubtotal() * SGST_RATE);
      },

      getTotalGST: () => {
        return get().getCGST() + get().getSGST();
      },

      getGrandTotal: () => {
        return Math.round(
          get().getDiscountedSubtotal() + get().getTotalGST() + get().getDeliveryFee()
        );
      },

      getItemCount: () => {
        return get().cart.reduce((sum, item) => sum + item.quantity, 0);
      },

      // Orders & Authoritative Pricing Verification
      placeOrder: (data) => {
        const orderId = generateSecureId("PK", 8);

        // Recompute prices from authoritative catalog + overrides to prevent cart tampering
        const authCheck = recomputeAuthoritativeCart(get().cart, get().itemOverrides);
        const authoritativeItems = authCheck.valid ? authCheck.items : [...get().cart];
        const breakdown = authCheck.valid
          ? computeAuthoritativeBill(
              authoritativeItems,
              get().orderType,
              get().appliedCoupon
            )
          : get().getBillBreakdown();

        const newOrder: Order = {
          orderId,
          orderNumber: orderId,
          createdAt: new Date().toISOString(),
          items: authoritativeItems,
          orderType: get().orderType,
          customerName: sanitizeText(data.customerName, 100),
          customerPhone: sanitizeText(data.customerPhone, 15).replace(/\D/g, ""),
          tableNumber: data.tableNumber || get().selectedTableNumber || undefined,
          deliveryLandmark: data.deliveryLandmark || get().deliveryLandmark,
          deliveryAddress: sanitizeText(
            data.deliveryAddress || get().deliveryAddress || "",
            300
          ) || undefined,
          subtotal: breakdown.subtotal,
          discount: breakdown.discount,
          appliedCoupon: breakdown.discount > 0 ? get().appliedCoupon : null,
          cgst: breakdown.cgst,
          sgst: breakdown.sgst,
          totalGST: breakdown.totalGST,
          deliveryFee: breakdown.deliveryFee,
          grandTotal: breakdown.grandTotal,
          paymentMethod: data.paymentMethod,
          paymentStatus:
            data.paymentMethod === "upi" ? "awaiting_verification" : "pending",
          status: "Order Placed",
        };

        set((state) => ({
          orders: [newOrder, ...state.orders],
          cart: [],
          appliedCoupon: null,
          couponError: null,
          isCartDrawerOpen: false,
        }));

        // Async sync with Supabase if configured
        if (isSupabaseConfigured) {
          const dbOrderType =
            newOrder.orderType === "dine-in" ? "dine_in" : newOrder.orderType;

          syncOrderToSupabase({
            order_number: newOrder.orderId,
            customer_name: newOrder.customerName,
            customer_phone: newOrder.customerPhone,
            order_type: dbOrderType as "delivery" | "pickup" | "dine_in",
            landmark: newOrder.deliveryLandmark || null,
            address_or_table: newOrder.deliveryAddress || newOrder.tableNumber || null,
            items_json: newOrder.items,
            subtotal: newOrder.subtotal,
            cgst: newOrder.cgst,
            sgst: newOrder.sgst,
            delivery_fee: newOrder.deliveryFee,
            discount: newOrder.discount,
            grand_total: newOrder.grandTotal,
            coupon_code: newOrder.appliedCoupon || null,
            payment_method: newOrder.paymentMethod,
            payment_status: newOrder.paymentStatus || "pending",
            order_status: "Placed",
          });
        }

        return newOrder;
      },

      createOrder: (data) => {
        return get().placeOrder(data);
      },

      recordOrder: (order) => {
        set((state) => ({
          orders: [
            order,
            ...state.orders.filter((o) => o.orderId !== order.orderId),
          ],
          cart: [],
          appliedCoupon: null,
          couponError: null,
          isCartDrawerOpen: false,
        }));
      },

      updateOrderStatus: (orderId, status) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.orderId === orderId || o.orderNumber === orderId
              ? { ...o, status }
              : o
          ),
        }));

        if (isSupabaseConfigured) {
          let dbStatus: OrderStatusDb = "Placed";
          if (status.includes("Oven")) dbStatus = "Preparing in Oven";
          else if (status.includes("Quality")) dbStatus = "Quality Check";
          else if (status.includes("Delivery")) dbStatus = "Out for Delivery";
          else if (status.includes("Completed")) dbStatus = "Completed";
          else if (status.includes("Cancelled")) dbStatus = "Cancelled";

          syncOrderStatusToSupabase(orderId, dbStatus);
        }
      },

      getOrderById: (orderId) => {
        const clean = orderId.trim().toUpperCase();
        return get().orders.find(
          (o) => o.orderId.toUpperCase() === clean || o.orderNumber?.toUpperCase() === clean
        );
      },

      getOrdersByPhone: (phone) => {
        const cleanPhone = phone.replace(/\D/g, "");
        return get().orders.filter(
          (o) => o.customerPhone.replace(/\D/g, "") === cleanPhone
        );
      },

      searchOrders: (query) => {
        const q = query.trim().toUpperCase();
        if (!q) return [];
        const cleanDigits = query.replace(/\D/g, "");
        return get().orders.filter(
          (o) =>
            o.orderId.toUpperCase() === q ||
            o.orderNumber?.toUpperCase() === q ||
            (cleanDigits.length === 10 &&
              o.customerPhone.replace(/\D/g, "") === cleanDigits)
        );
      },

      // Table Bookings & Collision Check
      createBooking: (data) => {
        if (!Number.isInteger(data.guestCount) || data.guestCount < 1 || data.guestCount > 20) {
          return {
            success: false,
            error: "Guest count must be between 1 and 20.",
          };
        }

        const isFree = get().isTableAvailable(data.tableNumber, data.date, data.timeSlot);
        if (!isFree) {
          return {
            success: false,
            error: `Table ${data.tableNumber} is already reserved for ${data.timeSlot} on this date. Please select another table or time slot.`,
          };
        }

        const bookingId = generateSecureId("PK-SEAT", 8);

        // Infer zone from table number
        let zone: "AC Main Hall" | "Family Booths" | "Party Zone" = "AC Main Hall";
        let seats = 4;
        if (data.tableNumber >= 7 && data.tableNumber <= 10) {
          zone = "Family Booths";
          seats = 6;
        } else if (data.tableNumber >= 11) {
          zone = "Party Zone";
          seats = 10;
        }

        const newBooking: TableBooking = {
          bookingId,
          bookingRef: bookingId,
          tableNumber: data.tableNumber,
          tableId: data.tableNumber,
          zone,
          seats,
          date: data.date,
          timeSlot: data.timeSlot,
          customerName: sanitizeText(data.customerName, 100),
          customerPhone: sanitizeText(data.customerPhone, 15).replace(/\D/g, ""),
          guestCount: data.guestCount,
          occasion: data.occasion,
          specialRequests: sanitizeText(data.specialRequests, 300) || undefined,
          createdAt: new Date().toISOString(),
          status: "Confirmed",
        };

        set((state) => ({
          bookings: [newBooking, ...state.bookings],
          tableBookings: [newBooking, ...state.bookings],
        }));

        if (isSupabaseConfigured) {
          syncBookingToSupabase({
            booking_ref: newBooking.bookingId,
            customer_name: newBooking.customerName,
            customer_phone: newBooking.customerPhone,
            booking_date: newBooking.date,
            time_slot: newBooking.timeSlot,
            guest_count: newBooking.guestCount,
            table_id: newBooking.tableNumber,
            zone: newBooking.zone,
            occasion: newBooking.occasion,
            special_requests: newBooking.specialRequests || null,
            status: "Confirmed",
          });
        }

        return { success: true, booking: newBooking };
      },

      addTableBooking: (data) => {
        return get().createBooking(data);
      },

      recordBooking: (booking) => {
        set((state) => {
          const updated = [
            booking,
            ...state.bookings.filter((b) => b.bookingId !== booking.bookingId),
          ];
          return {
            bookings: updated,
            tableBookings: updated,
          };
        });
      },

      isTableAvailable: (tableId, date, timeSlot) => {
        const bookings = get().bookings;
        const collision = bookings.find(
          (b) =>
            (b.tableNumber === tableId || b.tableId === tableId) &&
            b.date === date &&
            b.timeSlot === timeSlot &&
            b.status !== "Cancelled"
        );
        return !collision;
      },

      isTableBooked: (tableId, date, timeSlot) => {
        return !get().isTableAvailable(tableId, date, timeSlot);
      },

      updateBookingStatus: (bookingId, status) => {
        set((state) => {
          const updated = state.bookings.map((b) =>
            b.bookingId === bookingId || b.bookingRef === bookingId
              ? { ...b, status }
              : b
          );
          return {
            bookings: updated,
            tableBookings: updated,
          };
        });

        if (isSupabaseConfigured) {
          let dbStatus: TableBookingStatusDb = "Confirmed";
          if (status === "Arrived" || status === "Seated") dbStatus = "Arrived";
          else if (status === "Completed") dbStatus = "Completed";
          else if (status === "Cancelled") dbStatus = "Cancelled";

          syncBookingStatusToSupabase(bookingId, dbStatus);
        }
      },

      // Stock & Price Controls
      toggleItemAvailability: (itemId) => {
        set((s) => {
          const currentStock = s.itemOverrides[itemId]?.inStock ?? true;
          const newStock = !currentStock;

          const updatedItems = s.menuItems.map((item) =>
            item.id === itemId ? { ...item, isAvailable: newStock } : item
          );

          return {
            menuItems: updatedItems,
            itemOverrides: {
              ...s.itemOverrides,
              [itemId]: {
                ...s.itemOverrides[itemId],
                inStock: newStock,
              },
            },
          };
        });

        if (isSupabaseConfigured) {
          const current = get().itemOverrides[itemId]?.inStock ?? true;
          syncItemStockToSupabase(itemId, current);
        }
      },

      toggleItemStock: (itemId) => {
        get().toggleItemAvailability(itemId);
      },

      updateItemPrice: (itemId, newPrice) => {
        const validatedPrice = Math.min(50000, Math.max(1, Math.round(newPrice)));
        set((s) => ({
          menuItems: s.menuItems.map((item) =>
            item.id === itemId ? { ...item, basePrice: validatedPrice } : item
          ),
          itemOverrides: {
            ...s.itemOverrides,
            [itemId]: {
              ...s.itemOverrides[itemId],
              customPrice: validatedPrice,
            },
          },
        }));

        if (isSupabaseConfigured) {
          syncItemPriceToSupabase(itemId, validatedPrice);
        }
      },

      isItemInStock: (itemId) => {
        return get().itemOverrides[itemId]?.inStock ?? true;
      },

      getItemPrice: (itemId, defaultPrice) => {
        return get().itemOverrides[itemId]?.customPrice ?? defaultPrice;
      },
    }),
    {
      name: "pizza-khalo-v1",
      // Exclude customer PII (orders, bookings, street addresses) from persistent localStorage
      partialize: (state) => ({
        cart: state.cart,
        orderType: state.orderType,
        selectedTableNumber: state.selectedTableNumber,
        tableNumber: state.tableNumber,
        appliedCoupon: state.appliedCoupon,
        deliveryLandmark: state.deliveryLandmark,
        itemOverrides: state.itemOverrides,
      }),
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
    }
  )
);
