"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Wind,
  Heart,
  PartyPopper,
  Flame,
  DoorOpen,
  Check,
  AlertTriangle,
} from "lucide-react";
import {
  DINING_TABLES,
  type DiningTable,
  useRestaurantStore,
} from "@/store/useRestaurantStore";

interface RestaurantFloorMapProps {
  selectedTable: number | null;
  onSelectTable: (tableId: number) => void;
  date: string;
  timeSlot: string;
  guestCount: number;
}

export default function RestaurantFloorMap({
  selectedTable,
  onSelectTable,
  date,
  timeSlot,
  guestCount,
}: RestaurantFloorMapProps) {
  const isTableBooked = useRestaurantStore((s) => s.isTableBooked);
  const [serverBookedIds, setServerBookedIds] = useState<number[]>([]);

  useEffect(() => {
    if (!date || !timeSlot) return;
    let active = true;
    fetch(
      `/api/bookings?date=${encodeURIComponent(date)}&timeSlot=${encodeURIComponent(timeSlot)}`,
      { cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : { bookedTableIds: [] }))
      .then((data) => {
        if (active && Array.isArray(data.bookedTableIds)) {
          setServerBookedIds(data.bookedTableIds);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [date, timeSlot]);

  // Split tables by Zone
  const acHallTables = useMemo(
    () => DINING_TABLES.filter((t) => t.zone === "AC Main Hall"),
    []
  );
  const familyBoothTables = useMemo(
    () => DINING_TABLES.filter((t) => t.zone === "Family Booths"),
    []
  );
  const partyZoneTables = useMemo(
    () => DINING_TABLES.filter((t) => t.zone.includes("Party")),
    []
  );

  const getTableStatus = (table: DiningTable): "available" | "selected" | "reserved" => {
    if (isTableBooked(table.id, date, timeSlot) || serverBookedIds.includes(table.id)) {
      return "reserved";
    }
    if (selectedTable === table.id) {
      return "selected";
    }
    return "available";
  };

  const renderTableCard = (table: DiningTable) => {
    const status = getTableStatus(table);
    const isSelected = status === "selected";
    const isReserved = status === "reserved";
    const isUnderCapacity = guestCount > table.seats;

    return (
      <button
        key={table.id}
        type="button"
        disabled={isReserved}
        onClick={() => onSelectTable(table.id)}
        className={`relative group flex flex-col items-center justify-between p-3.5 rounded-2xl border-2 transition-all duration-200 text-left ${
          isReserved
            ? "border-red-500/40 bg-red-50/50 dark:bg-red-950/20 opacity-70 cursor-not-allowed"
            : isSelected
            ? "border-cheese bg-cheese/15 ring-4 ring-cheese/30 shadow-lg scale-102"
            : "border-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/20 hover:border-emerald-500 hover:shadow-md cursor-pointer hover:scale-102"
        }`}
        title={
          isReserved
            ? `Table ${table.id} is already reserved for ${timeSlot}`
            : `Click to select Table ${table.id} (${table.seats} seats)`
        }
      >
        {/* Status Pill Badge */}
        <div className="w-full flex items-center justify-between mb-2">
          <span className="font-mono text-xs font-black text-zinc-900 dark:text-white flex items-center gap-1">
            <span>{table.label}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
              isReserved
                ? "bg-red-500 text-white"
                : isSelected
                ? "bg-cheese text-charcoal shadow-sm"
                : "bg-emerald-600 text-white"
            }`}
          >
            {isReserved ? (
              <span>Booked</span>
            ) : isSelected ? (
              <>
                <Check className="h-2.5 w-2.5 stroke-[3]" />
                <span>Selected</span>
              </>
            ) : (
              <span>Available</span>
            )}
          </span>
        </div>

        {/* Visual Table Representation */}
        <div className="w-full py-2 flex items-center justify-center">
          {table.shape === "booth" ? (
            <div
              className={`w-24 h-12 rounded-xl border-2 flex items-center justify-center text-xs font-black shadow-inner transition-colors ${
                isSelected
                  ? "bg-cheese text-charcoal border-amber-600"
                  : isReserved
                  ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-300"
                  : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700"
              }`}
            >
              Plush Booth
            </div>
          ) : table.shape === "banquet" ? (
            <div
              className={`w-32 h-14 rounded-2xl border-2 flex items-center justify-center text-xs font-black shadow-inner transition-colors ${
                isSelected
                  ? "bg-cheese text-charcoal border-amber-600"
                  : isReserved
                  ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-300"
                  : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700"
              }`}
            >
              Banquet Table
            </div>
          ) : (
            <div
              className={`w-14 h-14 ${
                table.shape === "circle" ? "rounded-full" : "rounded-xl"
              } border-2 flex items-center justify-center text-xs font-black shadow-inner transition-colors ${
                isSelected
                  ? "bg-cheese text-charcoal border-amber-600"
                  : isReserved
                  ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-300"
                  : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700"
              }`}
            >
              {table.seats}P
            </div>
          )}
        </div>

        {/* Table Details */}
        <div className="w-full mt-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-800/80 flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400 font-medium">
            <Users className="h-3 w-3 text-tomato" />
            <span>{table.seats} Seats</span>
          </span>

          {isUnderCapacity && !isReserved && (
            <span
              className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-0.5"
              title={`Your party is ${guestCount}, but this table seats ${table.seats}`}
            >
              <AlertTriangle className="h-3 w-3" />
              <span>Small</span>
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="rounded-3xl bg-zinc-950 border border-zinc-800 p-5 sm:p-7 text-white shadow-xl space-y-8">
      {/* Floor Map Header & Live Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
              Live Hall Availability
            </span>
          </div>
          <h3 className="text-lg font-black text-white mt-1">
            Pizza Khalo Dining Hall Floor Map
          </h3>
          <p className="text-xs text-zinc-400">
            Showing table statuses for <strong className="text-white">{date}</strong> at{" "}
            <strong className="text-cheese">{timeSlot}</strong>
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 bg-zinc-900 p-2.5 rounded-2xl border border-zinc-800 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-emerald-500 shadow" />
            <span className="text-zinc-300 font-medium">Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-cheese shadow" />
            <span className="text-zinc-300 font-medium">Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500 shadow" />
            <span className="text-zinc-300 font-medium">Reserved for Slot</span>
          </div>
        </div>
      </div>

      {/* 2D Floor Plan Layout */}
      <div className="space-y-8">
        {/* Entrance & Host Desk Bar */}
        <div className="flex items-center justify-between rounded-2xl bg-zinc-900 border border-zinc-800 px-4 py-2.5 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <DoorOpen className="h-4 w-4 text-cheese" />
            <span className="font-bold text-zinc-200">Main Entrance &amp; Host Desk (Khalilabad)</span>
          </div>
          <span className="text-[11px] text-zinc-500 uppercase font-mono">Front Façade</span>
        </div>

        {/* Zone 1: AC Main Hall (Tables 1 - 6) */}
        <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-sky-500/20 text-sky-400">
                <Wind className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">Zone 1: AC Main Hall</h4>
                <p className="text-[11px] text-zinc-400">
                  Tables 1–6 &bull; Chilled central air, glass window view (2 &amp; 4 seaters)
                </p>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-md border border-sky-500/20">
              Cool Ambient
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {acHallTables.map(renderTableCard)}
          </div>
        </div>

        {/* Zone 2: Family Booths (Tables 7 - 10) */}
        <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/20 text-cheese">
                <Heart className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">Zone 2: Family Booths</h4>
                <p className="text-[11px] text-zinc-400">
                  Tables 7–10 &bull; Private plush high-back booth seating (6 seaters)
                </p>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold text-cheese bg-cheese/10 px-2 py-0.5 rounded-md border border-cheese/20">
              Private Dining
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {familyBoothTables.map(renderTableCard)}
          </div>
        </div>

        {/* Zone 3: Party & Celebration Zone (Tables 11 - 12) */}
        <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400">
                <PartyPopper className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">
                  Zone 3: Party &amp; Celebration Zone
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Tables 11–12 &bull; Birthdays, reunions, anniversaries (10 &amp; 12+ seaters)
                </p>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
              Party Space
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {partyZoneTables.map(renderTableCard)}
          </div>
        </div>

        {/* Kitchen & Clay Oven Bar at the Back */}
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-tomato/20 via-zinc-900 to-tomato/20 border border-tomato/30 px-4 py-3 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-tomato animate-pulse" />
            <span className="font-bold text-white">Live Kitchen &amp; Wood Clay Pizza Oven</span>
          </div>
          <span className="text-[11px] text-tomato font-bold uppercase">Hot Crusts Guaranteed</span>
        </div>
      </div>
    </div>
  );
}

