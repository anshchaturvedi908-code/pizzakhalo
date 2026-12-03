// ============================================================
// Pizza Khalo — Canonical Restaurant Domain Types
// Location: Khalilabad, Sant Kabir Nagar, Uttar Pradesh (PIN: 272175)
// ============================================================

export type MenuCategory =
  | "Pizzas"
  | "Burgers & Sandwiches"
  | "Garlic Breads & Fries"
  | "Momos, Pasta & Rolls"
  | "Chinese & Street Bites"
  | "Main Course & Breads"
  | "Coolers, Shakes & Coffee"
  | "Value Combos"
  | "Signature Pizzas"
  | "Classic Pizzas"
  | "Garlic Breads & Sides"
  | "Pastas & Burgers"
  | "Beverages"
  | "Meal Combos";

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  basePrice: number; // in INR (₹)
  isVeg: boolean;
  category: MenuCategory;
  image: string;
  isCustomizable: boolean;
  isAvailable?: boolean;
}

export interface PizzaSize {
  id: string;
  name: string;
  inches: number;
  extraPrice: number; // +₹
  label?: string; // e.g. "Medium 10\""
}

export interface PizzaCrust {
  id: string;
  name: string;
  extraPrice: number; // +₹
  description?: string;
  label?: string; // e.g. "Melted Cheese Burst"
}

export interface PizzaTopping {
  id: string;
  name: string;
  extraPrice: number; // +₹
  isVeg: boolean;
  label?: string; // e.g. "Extra Mozzarella"
}

export interface CartItem {
  cartItemId: string; // Deterministic composite: itemId + size + crust + sortedToppings
  menuItem: MenuItem;
  selectedSize?: PizzaSize;
  selectedCrust?: PizzaCrust;
  selectedToppings: PizzaTopping[];
  unitPrice: number;
  quantity: number;
}

export type OrderType = "delivery" | "pickup" | "dine_in" | "dine-in";
export type PaymentMethod = "upi" | "cod" | "whatsapp";

export type OrderStatus =
  | "Order Placed"
  | "Preparing & In the Oven"
  | "Quality Check & Packing"
  | "Out for Delivery / Served at Table"
  | "Completed"
  | "Cancelled";

export interface Order {
  orderId: string;
  orderNumber?: string;
  createdAt: string;
  items: CartItem[];
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  tableNumber?: string;
  deliveryLandmark?: string;
  deliveryAddress?: string;
  subtotal: number;
  discount: number;
  appliedCoupon?: string | null;
  cgst: number;
  sgst: number;
  totalGST: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus?: string;
  status: OrderStatus;
}

export type TableZone =
  | "AC Main Hall"
  | "Family Booths"
  | "Party Zone"
  | "Party & Celebration Zone";

export type BookingOccasion =
  | "Casual Dining"
  | "Birthday Party"
  | "Anniversary"
  | "Friends Get-Together";

export type TableBookingStatus =
  | "Confirmed"
  | "Arrived"
  | "Seated"
  | "Completed"
  | "Cancelled";

export interface TableBooking {
  bookingId: string;
  bookingRef?: string;
  tableNumber: number;
  tableId?: number;
  zone: TableZone;
  seats: number;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "07:30 PM"
  customerName: string;
  customerPhone: string;
  guestCount: number;
  occasion: BookingOccasion;
  specialRequests?: string;
  createdAt: string;
  status: TableBookingStatus;
}

export interface RestaurantTable {
  id: number;
  tableNumber: number;
  seats: number;
  zone: TableZone;
  label?: string;
  shape?: "booth" | "banquet" | "circle" | "square" | "rectangle";
  description?: string;
  isAvailable?: boolean;
}

export interface Coupon {
  code: string;
  description: string;
  discountPercent?: number;
  flatDiscount?: number;
  maxDiscount?: number;
  minOrderValue: number;
  isActive: boolean;
}

export interface BillBreakdown {
  subtotal: number;
  discount: number;
  discountedSubtotal: number;
  cgst: number;
  sgst: number;
  totalGST: number;
  deliveryFee: number;
  grandTotal: number;
}
