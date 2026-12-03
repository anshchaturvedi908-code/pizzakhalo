"use client";

import { useState } from "react";
import {
  Calendar,
  Clock,
  Users,
  Armchair,
  PartyPopper,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";
import {
  useRestaurantStore,
  getAvailableDates,
  TIME_SLOTS,
  DINING_TABLES,
  type BookingOccasion,
  type TableBookingRecord,
} from "@/store/useRestaurantStore";
import { useMounted } from "@/hooks/useMounted";
import RestaurantFloorMap from "@/components/RestaurantFloorMap";
import ReservationPassCard from "@/components/ReservationPassCard";

const OCCASIONS: BookingOccasion[] = [
  "Casual Dining",
  "Birthday Party",
  "Anniversary",
  "Friends Get-Together",
];

export default function BookTablePage() {
  const mounted = useMounted();
  const availableDates = mounted ? getAvailableDates() : [];
  const [userSelectedDate, setUserSelectedDate] = useState<string | null>(null);
  const selectedDate = userSelectedDate ?? (availableDates[0]?.value || "");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("07:30 PM");
  const [guestCount, setGuestCount] = useState(4);
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [occasion, setOccasion] = useState<BookingOccasion>("Casual Dining");
  const [specialRequests, setSpecialRequests] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [confirmedBooking, setConfirmedBooking] = useState<TableBookingRecord | null>(null);

  const addTableBooking = useRestaurantStore((s) => s.addTableBooking);
  const recordBooking = useRestaurantStore((s) => s.recordBooking);
  const isTableBooked = useRestaurantStore((s) => s.isTableBooked);

  const selectedTableDef = DINING_TABLES.find((t) => t.id === selectedTableId);

  const handleSelectTable = (tableId: number) => {
    setSelectedTableId(tableId);
    setBookingError(null);
    const table = DINING_TABLES.find((t) => t.id === tableId);
    if (table && guestCount < table.seats && guestCount === 1) {
      setGuestCount(table.seats);
    }
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!selectedTableId) {
      errors.table = "Please click and select an available table on the floor map";
    }

    if (!customerName.trim()) {
      errors.name = "Customer name is required";
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(customerPhone.trim())) {
      errors.phone = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210)";
    }

    if (guestCount < 1) {
      errors.guests = "Guest count must be at least 1";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);

    if (!validate()) return;
    if (!selectedTableId) return;

    // Check if table is booked locally
    if (isTableBooked(selectedTableId, selectedDate, selectedTimeSlot)) {
      setBookingError(
        `Table ${selectedTableId} has just been reserved for ${selectedTimeSlot} on this date. Please pick another table.`
      );
      return;
    }

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber: selectedTableId,
          date: selectedDate,
          timeSlot: selectedTimeSlot,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          guestCount,
          occasion,
          specialRequests: specialRequests.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || "Failed to confirm booking.");
        return;
      }
      recordBooking(data.booking);
      setConfirmedBooking(data.booking);
      return;
    } catch {
      // Fallback to local store when API is unavailable
    }

    const result = addTableBooking({
      tableNumber: selectedTableId,
      date: selectedDate,
      timeSlot: selectedTimeSlot,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      guestCount,
      occasion,
      specialRequests: specialRequests.trim() || undefined,
    });

    if (!result.success || !result.booking) {
      setBookingError(result.error || "Failed to confirm booking.");
      return;
    }

    setConfirmedBooking(result.booking);
  };

  const handleResetBooking = () => {
    setConfirmedBooking(null);
    setSelectedTableId(null);
    setCustomerName("");
    setCustomerPhone("");
    setSpecialRequests("");
    setFormErrors({});
    setBookingError(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-10 px-4 sm:px-6 lg:px-8 pb-28">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cheese/20 px-3.5 py-1 text-xs font-black text-amber-800 dark:text-cheese mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Khalilabad Dining &bull; Family &amp; Party Reservations</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-zinc-900 dark:text-white tracking-tight">
            Reserve Your Table at Pizza Khalo
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            Select your preferred date, time slot, and click your favorite table directly on our 2D dining hall floor map.
          </p>
        </div>

        {/* If booking confirmed, show the Pass card */}
        {confirmedBooking ? (
          <ReservationPassCard
            booking={confirmedBooking}
            onReset={handleResetBooking}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Interactive 2D Floor Map */}
            <div className="lg:col-span-7 space-y-4">
              <RestaurantFloorMap
                selectedTable={selectedTableId}
                onSelectTable={handleSelectTable}
                date={selectedDate}
                timeSlot={selectedTimeSlot}
                guestCount={guestCount}
              />

              {formErrors.table && (
                <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formErrors.table}</span>
                </div>
              )}
            </div>

            {/* Right Column: Reservation Form */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 sm:p-7 shadow-sm sticky top-24 space-y-6">
                <div>
                  <h3 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
                    <Armchair className="h-5 w-5 text-tomato" />
                    <span>Reservation Details</span>
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Choose slot &bull; Table status updates dynamically on the map
                  </p>
                </div>

                {bookingError && (
                  <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-500/30 text-xs text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="space-y-5">
                  {/* Date Picker (Today + 14 Days) */}
                  <div>
                    <label className="text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-2">
                      <Calendar className="h-3.5 w-3.5 text-cheese" />
                      <span>1. Select Date</span>
                    </label>

                    <select
                      value={selectedDate}
                      onChange={(e) => {
                        setUserSelectedDate(e.target.value);
                        setBookingError(null);
                      }}
                      className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-3 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                    >
                      {availableDates.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Time Slots (30-min intervals) */}
                  <div>
                    <label className="text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-2">
                      <Clock className="h-3.5 w-3.5 text-cheese" />
                      <span>2. 30-Min Time Slot</span>
                    </label>

                    <select
                      value={selectedTimeSlot}
                      onChange={(e) => {
                        setSelectedTimeSlot(e.target.value);
                        setBookingError(null);
                      }}
                      className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-3 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Selected Table Preview Banner */}
                  <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 p-4 border border-zinc-200 dark:border-zinc-700/80">
                    <span className="text-[10px] uppercase font-black tracking-wider text-zinc-400 block mb-1">
                      Selected Table from Map
                    </span>

                    {selectedTableDef ? (
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-base font-black text-zinc-900 dark:text-white">
                            Table #{selectedTableDef.id} ({selectedTableDef.seats} Seats)
                          </p>
                          <p className="text-xs text-zinc-500">{selectedTableDef.zone}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-cheese text-charcoal font-black text-xs px-2.5 py-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Active Pick</span>
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1.5">
                        <HelpCircle className="h-4 w-4" />
                        <span>Click any green table on the 2D floor map to select</span>
                      </p>
                    )}
                  </div>

                  {/* Guest Count & Occasion */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                        <Users className="h-3.5 w-3.5 text-tomato" />
                        <span>Guests</span>
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={guestCount}
                        onChange={(e) => setGuestCount(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-3 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 mb-1.5">
                        <PartyPopper className="h-3.5 w-3.5 text-purple-400" />
                        <span>Occasion</span>
                      </label>
                      <select
                        value={occasion}
                        onChange={(e) => setOccasion(e.target.value as BookingOccasion)}
                        className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-3 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                      >
                        {OCCASIONS.map((occ) => (
                          <option key={occ} value={occ}>
                            {occ}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Customer Name & Mobile */}
                  <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Anand Srivastava"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (formErrors.name) setFormErrors((p) => ({ ...p, name: "" }));
                        }}
                        className={`w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border p-3 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese ${
                          formErrors.name ? "border-red-500" : "border-zinc-200 dark:border-zinc-700"
                        }`}
                      />
                      {formErrors.name && (
                        <p className="text-[11px] text-red-500 mt-1">{formErrors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                        10-Digit Mobile Number *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                          +91
                        </span>
                        <input
                          type="tel"
                          maxLength={10}
                          placeholder="9876543210"
                          value={customerPhone}
                          onChange={(e) => {
                            setCustomerPhone(e.target.value.replace(/\D/g, ""));
                            if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: "" }));
                          }}
                          className={`w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border pl-11 pr-3 py-3 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese font-mono ${
                            formErrors.phone ? "border-red-500" : "border-zinc-200 dark:border-zinc-700"
                          }`}
                        />
                      </div>
                      {formErrors.phone && (
                        <p className="text-[11px] text-red-500 mt-1">{formErrors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                        Special Requests (Optional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="e.g. Need birthday cake arrangement, quiet table, baby high-chair..."
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        className="w-full rounded-2xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-3 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cheese"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={!selectedTableId}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-tomato py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-tomato/30 hover:bg-tomato-dark active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Confirm Table Reservation</span>
                    </button>
                    <p className="text-[11px] text-center text-zinc-400 mt-2">
                      Instant confirmation &bull; No advance booking deposit required
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
