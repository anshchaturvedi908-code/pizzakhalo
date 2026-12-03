import { NextRequest, NextResponse } from "next/server";
import { maskAddress, maskPhoneNumber, sanitizeText } from "@/lib/security";
import { checkRateLimit } from "@/lib/server-auth";
import { getServerStore } from "@/lib/server-store";

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = checkRateLimit(`order-track:${ip}`, 30, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please slow down." },
      { status: 429 }
    );
  }

  const orderId = sanitizeText(req.nextUrl.searchParams.get("orderId"), 32).toUpperCase();
  const phoneLast4 = sanitizeText(
    req.nextUrl.searchParams.get("phoneLast4"),
    10
  ).replace(/\D/g, "");

  if (!orderId || phoneLast4.length !== 4) {
    return NextResponse.json(
      {
        error:
          "Both exact Order ID and the last 4 digits of your registered phone number are required.",
      },
      { status: 400 }
    );
  }

  const store = getServerStore();
  const match = store.orders.find(
    (o) =>
      (o.orderId.toUpperCase() === orderId ||
        o.orderNumber?.toUpperCase() === orderId) &&
      o.customerPhone.replace(/\D/g, "").slice(-4) === phoneLast4
  );

  if (!match) {
    return NextResponse.json(
      { error: "Order not found or phone digits do not match." },
      { status: 404 }
    );
  }

  // Return order with masked PII to protect customer privacy
  return NextResponse.json({
    order: {
      ...match,
      customerName: `${match.customerName.split(" ")[0]} ***`,
      customerPhone: maskPhoneNumber(match.customerPhone),
      deliveryAddress: maskAddress(match.deliveryAddress),
    },
  });
}
