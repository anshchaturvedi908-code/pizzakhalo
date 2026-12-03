import { NextRequest, NextResponse } from "next/server";
import {
  DELIVERY_LANDMARKS,
  type DeliveryLandmark,
} from "@/data/khalilabad-config";
import {
  INDIAN_MOBILE_REGEX,
  computeAuthoritativeBill,
  generateSecureId,
  recomputeAuthoritativeCart,
  sanitizeText,
} from "@/lib/security";
import { checkRateLimit } from "@/lib/server-auth";
import { getServerStore, persistOrderToDb } from "@/lib/server-store";
import type {
  CartItem,
  Order,
  OrderType,
  PaymentMethod,
} from "@/types/restaurant";

const VALID_ORDER_TYPES: OrderType[] = ["delivery", "pickup", "dine-in", "dine_in"];
const VALID_PAYMENT_METHODS: PaymentMethod[] = ["upi", "cod", "whatsapp"];

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = checkRateLimit(`order-create:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many orders submitted. Please try again shortly." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const customerName = sanitizeText(body.customerName, 100);
  const customerPhone = sanitizeText(body.customerPhone, 15).replace(/\D/g, "");
  const orderType = body.orderType as OrderType;
  const paymentMethod = body.paymentMethod as PaymentMethod;
  const appliedCoupon = sanitizeText(body.appliedCoupon, 32) || null;
  const deliveryAddress = sanitizeText(body.deliveryAddress, 300);
  const rawTable = sanitizeText(body.tableNumber, 10);

  if (!customerName) {
    return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
  }
  if (!INDIAN_MOBILE_REGEX.test(customerPhone)) {
    return NextResponse.json(
      { error: "Valid 10-digit Indian mobile number is required." },
      { status: 400 }
    );
  }
  if (!VALID_ORDER_TYPES.includes(orderType)) {
    return NextResponse.json({ error: "Invalid order type." }, { status: 400 });
  }
  if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
    return NextResponse.json({ error: "Invalid payment method." }, { status: 400 });
  }

  let validatedLandmark: DeliveryLandmark | undefined = undefined;
  if (orderType === "delivery") {
    const landmarkCandidate = sanitizeText(body.deliveryLandmark, 80);
    if (!DELIVERY_LANDMARKS.includes(landmarkCandidate as DeliveryLandmark)) {
      return NextResponse.json(
        { error: "Please select a valid Khalilabad delivery landmark." },
        { status: 400 }
      );
    }
    if (!deliveryAddress) {
      return NextResponse.json(
        { error: "Delivery address is required." },
        { status: 400 }
      );
    }
    validatedLandmark = landmarkCandidate as DeliveryLandmark;
  }

  let validatedTable: string | undefined = undefined;
  if (orderType === "dine-in" || orderType === "dine_in") {
    const tableNum = Number(rawTable);
    if (!Number.isInteger(tableNum) || tableNum < 1 || tableNum > 15) {
      return NextResponse.json(
        { error: "Valid table number (1 to 15) is required for dine-in." },
        { status: 400 }
      );
    }
    validatedTable = String(tableNum);
  }

  const store = getServerStore();
  const cartCheck = recomputeAuthoritativeCart(
    (body.items as CartItem[]) || [],
    store.itemOverrides
  );
  if (!cartCheck.valid) {
    return NextResponse.json({ error: cartCheck.error }, { status: 400 });
  }

  // Server computes authoritative totals — never trusts client prices/totals
  const breakdown = computeAuthoritativeBill(
    cartCheck.items,
    orderType,
    appliedCoupon
  );

  const orderId = generateSecureId("PK", 8);
  const order: Order = {
    orderId,
    orderNumber: orderId,
    createdAt: new Date().toISOString(),
    items: cartCheck.items,
    orderType,
    customerName,
    customerPhone,
    tableNumber: validatedTable,
    deliveryLandmark: validatedLandmark,
    deliveryAddress: orderType === "delivery" ? deliveryAddress : undefined,
    subtotal: breakdown.subtotal,
    discount: breakdown.discount,
    appliedCoupon: breakdown.discount > 0 ? appliedCoupon?.toUpperCase() || null : null,
    cgst: breakdown.cgst,
    sgst: breakdown.sgst,
    totalGST: breakdown.totalGST,
    deliveryFee: breakdown.deliveryFee,
    grandTotal: breakdown.grandTotal,
    paymentMethod,
    // UPI payments await server-side gateway/staff verification; never trust unverified claims
    paymentStatus: paymentMethod === "upi" ? "awaiting_verification" : "pending",
    status: "Order Placed",
  };

  store.orders = [order, ...store.orders];
  await persistOrderToDb(order);

  return NextResponse.json({ order }, { status: 201 });
}
