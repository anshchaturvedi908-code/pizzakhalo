import { NextRequest, NextResponse } from "next/server";
import { DINING_TABLES } from "@/data/khalilabad-config";
import { TIME_SLOTS } from "@/store/useRestaurantStore";
import {
  INDIAN_MOBILE_REGEX,
  generateSecureId,
  sanitizeText,
} from "@/lib/security";
import { checkRateLimit } from "@/lib/server-auth";
import { getServerStore, persistBookingToDb } from "@/lib/server-store";
import type { BookingOccasion, TableBooking } from "@/types/restaurant";

const VALID_OCCASIONS: BookingOccasion[] = [
  "Casual Dining",
  "Birthday Party",
  "Anniversary",
  "Friends Get-Together",
];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Public availability check: returns ONLY booked table IDs for a date/slot (zero PII).
 */
export async function GET(req: NextRequest) {
  const date = sanitizeText(req.nextUrl.searchParams.get("date"), 16);
  const timeSlot = sanitizeText(req.nextUrl.searchParams.get("timeSlot"), 20);

  if (!ISO_DATE_REGEX.test(date) || !TIME_SLOTS.includes(timeSlot)) {
    return NextResponse.json({ bookedTableIds: [] });
  }

  const store = getServerStore();
  const bookedTableIds = store.bookings
    .filter(
      (b) =>
        b.date === date &&
        b.timeSlot === timeSlot &&
        b.status !== "Cancelled"
    )
    .map((b) => b.tableNumber);

  return NextResponse.json({ bookedTableIds });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = checkRateLimit(`booking-create:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many booking attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const tableNumber = Number(body.tableNumber);
  const date = sanitizeText(body.date, 16);
  const timeSlot = sanitizeText(body.timeSlot, 20);
  const customerName = sanitizeText(body.customerName, 100);
  const customerPhone = sanitizeText(body.customerPhone, 15).replace(/\D/g, "");
  const guestCount = Number(body.guestCount);
  const occasion = body.occasion as BookingOccasion;
  const specialRequests = sanitizeText(body.specialRequests, 300) || undefined;

  const tableDef = DINING_TABLES.find((t) => t.id === tableNumber);
  if (!tableDef) {
    return NextResponse.json({ error: "Invalid table selected." }, { status: 400 });
  }
  if (!ISO_DATE_REGEX.test(date)) {
    return NextResponse.json({ error: "Invalid booking date." }, { status: 400 });
  }
  const todayStr = new Date().toISOString().split("T")[0];
  if (date < todayStr) {
    return NextResponse.json(
      { error: "Cannot book a table for a past date." },
      { status: 400 }
    );
  }
  if (!TIME_SLOTS.includes(timeSlot)) {
    return NextResponse.json({ error: "Invalid dining time slot." }, { status: 400 });
  }
  if (!customerName) {
    return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
  }
  if (!INDIAN_MOBILE_REGEX.test(customerPhone)) {
    return NextResponse.json(
      { error: "Valid 10-digit Indian mobile number is required." },
      { status: 400 }
    );
  }
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
    return NextResponse.json(
      { error: "Guest count must be between 1 and 20." },
      { status: 400 }
    );
  }
  if (!VALID_OCCASIONS.includes(occasion)) {
    return NextResponse.json({ error: "Invalid occasion." }, { status: 400 });
  }

  const store = getServerStore();
  const collision = store.bookings.find(
    (b) =>
      b.tableNumber === tableNumber &&
      b.date === date &&
      b.timeSlot === timeSlot &&
      b.status !== "Cancelled"
  );
  if (collision) {
    return NextResponse.json(
      {
        error: `Table ${tableNumber} is already reserved for ${timeSlot} on this date. Please select another table or time slot.`,
      },
      { status: 409 }
    );
  }

  const bookingId = generateSecureId("PK-SEAT", 8);
  const booking: TableBooking = {
    bookingId,
    bookingRef: bookingId,
    tableNumber,
    tableId: tableNumber,
    zone: tableDef.zone,
    seats: tableDef.seats,
    date,
    timeSlot,
    customerName,
    customerPhone,
    guestCount,
    occasion,
    specialRequests,
    createdAt: new Date().toISOString(),
    status: "Confirmed",
  };

  store.bookings = [booking, ...store.bookings];
  await persistBookingToDb(booking);

  return NextResponse.json({ booking }, { status: 201 });
}
