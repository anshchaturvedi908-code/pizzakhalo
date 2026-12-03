"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Sparkles,
  Printer,
  MessageSquare,
  Armchair,
  Copy,
  Check,
} from "lucide-react";
import Link from "next/link";
import type { TableBookingRecord } from "@/store/useRestaurantStore";
import { STORE_INFO } from "@/data/khalilabad-config";
import { formatWhatsAppUrl } from "@/lib/env";

interface ReservationPassCardProps {
  booking: TableBookingRecord;
  onReset: () => void;
}

export default function ReservationPassCard({
  booking,
  onReset,
}: ReservationPassCardProps) {
  const [qrUrl, setQrUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dataToEncode = `PIZZA-KHALO-RESERVATION|ID:${booking.bookingId}|TABLE:${booking.tableNumber}|DATE:${booking.date}|TIME:${booking.timeSlot}|NAME:${booking.customerName}`;
    QRCode.toDataURL(dataToEncode, {
      width: 160,
      margin: 1,
      color: {
        dark: "#1E1E1E",
        light: "#FFFFFF",
      },
    })
      .then((url) => setQrUrl(url))
      .catch(() => setQrUrl(""));
  }, [booking]);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyRef = () => {
    navigator.clipboard.writeText(booking.bookingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappMessage =
    `🍕 *PIZZA KHALO TABLE RESERVATION CONFIRMED*\n` +
    `-----------------------------------------\n` +
    `🔖 *Booking Ref:* ${booking.bookingId}\n` +
    `👤 *Guest Name:* ${booking.customerName} (${booking.customerPhone})\n` +
    `🍽️ *Table:* Table #${booking.tableNumber} (${booking.zone})\n` +
    `📅 *Date:* ${booking.date}\n` +
    `⏰ *Time Slot:* ${booking.timeSlot}\n` +
    `👥 *Party Size:* ${booking.guestCount} Guests (${booking.occasion})\n` +
    (booking.specialRequests ? `📝 *Special Note:* ${booking.specialRequests}\n` : "") +
    `📍 *Venue:* ${STORE_INFO.address}\n` +
    `-----------------------------------------\n` +
    `_Please present this pass at the host desk upon arrival._`;

  const whatsappUrl = formatWhatsAppUrl(whatsappMessage);

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Visual Reservation Pass Ticket */}
      <div
        id="printable-reservation-pass"
        className="relative overflow-hidden rounded-3xl bg-white dark:bg-zinc-900 border-2 border-cheese shadow-2xl text-zinc-900 dark:text-white"
      >
        {/* Pass Top Banner */}
        <div className="bg-gradient-to-r from-tomato via-red-600 to-tomato-dark p-6 text-white text-center relative">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-xs font-black mb-2 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-cheese" />
            <span>Official Dining Pass</span>
          </div>

          <h2 className="text-2xl font-black tracking-tight">
            Pizza <span className="text-cheese">Khalo</span> Khalilabad
          </h2>
          <p className="text-xs text-red-100 mt-0.5">
            Table &amp; Party Reservation Confirmation
          </p>

          {/* Decorative notches */}
          <div className="absolute -bottom-3 -left-3 w-6 h-6 rounded-full bg-zinc-50 dark:bg-zinc-950" />
          <div className="absolute -bottom-3 -right-3 w-6 h-6 rounded-full bg-zinc-50 dark:bg-zinc-950" />
        </div>

        {/* Pass Body Content */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Booking Ref & QR Code */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
            <div>
              <span className="text-[10px] uppercase font-black tracking-wider text-zinc-400 block">
                Booking Reference
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-2xl font-black font-mono text-tomato">
                  {booking.bookingId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="p-1 rounded-lg text-zinc-400 hover:text-tomato transition-colors"
                  title="Copy Reference"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <span className="inline-block mt-2 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-black">
                ✓ Confirmed &amp; Reserved
              </span>
            </div>

            {/* QR Code */}
            {qrUrl ? (
              <div className="p-2 bg-white rounded-2xl border border-zinc-200 shadow-sm shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrUrl}
                  alt="Reservation QR Code"
                  className="w-24 h-24 object-contain"
                />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
            )}
          </div>

          {/* Key Details Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-3.5 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">
                Reserved Table
              </span>
              <p className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Armchair className="h-4 w-4 text-cheese" />
                <span>Table #{booking.tableNumber}</span>
              </p>
              <p className="text-[11px] text-zinc-500 mt-0.5">{booking.zone}</p>
            </div>

            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-3.5 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">
                Guests &amp; Occasion
              </span>
              <p className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Users className="h-4 w-4 text-tomato" />
                <span>{booking.guestCount} Guests</span>
              </p>
              <p className="text-[11px] text-zinc-500 mt-0.5">{booking.occasion}</p>
            </div>

            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-3.5 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">
                Date
              </span>
              <p className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-cheese" />
                <span>{booking.date}</span>
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-3.5 border border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">
                Time Slot
              </span>
              <p className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-cheese" />
                <span>{booking.timeSlot}</span>
              </p>
            </div>
          </div>

          {/* Customer & Requests */}
          <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 p-4 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-zinc-500">Reserved Under:</span>
              <strong className="text-zinc-900 dark:text-white">
                {booking.customerName} ({booking.customerPhone})
              </strong>
            </div>
            {booking.specialRequests && (
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400 pt-1 border-t border-zinc-200 dark:border-zinc-700">
                <span>Special Note:</span>
                <span className="italic">{booking.specialRequests}</span>
              </div>
            )}
            <div className="flex items-start gap-1 text-zinc-500 pt-2 border-t border-zinc-200 dark:border-zinc-700">
              <MapPin className="h-3.5 w-3.5 text-tomato shrink-0 mt-0.5" />
              <span>{STORE_INFO.address}</span>
            </div>
          </div>
        </div>

        {/* Pass Bottom Strip */}
        <div className="bg-zinc-100 dark:bg-zinc-800/80 px-6 py-3 border-t border-zinc-200 dark:border-zinc-800 text-center text-[11px] text-zinc-500 font-medium">
          Free cancellation up to 1 hour before slot &bull; Table held for 15 mins
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <button
          type="button"
          onClick={handlePrint}
          className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-6 py-3.5 text-xs font-black shadow-md hover:bg-zinc-800 dark:hover:bg-zinc-100 active:scale-95 transition-all"
        >
          <Printer className="h-4 w-4" />
          <span>Print / Save Pass (PDF)</span>
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 text-xs font-black shadow-md active:scale-95 transition-all"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Send to WhatsApp</span>
        </a>
      </div>

      <div className="flex items-center justify-center gap-4 text-xs font-bold pt-2">
        <button
          type="button"
          onClick={onReset}
          className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
        >
          ← Book Another Table
        </button>
        <span className="text-zinc-300 dark:text-zinc-700">&bull;</span>
        <Link
          href="/menu"
          className="text-tomato hover:text-tomato-dark transition-colors"
        >
          Pre-order Pizzas from Menu →
        </Link>
      </div>
    </div>
  );
}

