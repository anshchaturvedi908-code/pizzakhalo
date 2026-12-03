import { useRestaurantStore } from "../src/store/useRestaurantStore";

function runTableBookingVerification() {
  console.log("=== 🍽️ Starting Pizza Khalo Table & Party Booking Verification ===\n");

  const store = useRestaurantStore.getState();
  const testDate = "2026-11-10";
  const testSlot = "07:30 PM";

  // Test 1: Check Table 4 initial availability
  console.log(`Test 1: Checking availability of Table 4 for ${testDate} at ${testSlot}...`);
  let isBooked = store.isTableBooked(4, testDate, testSlot);
  console.log(`Table 4 initially booked? ${isBooked}`);
  if (isBooked) {
    throw new Error("Expected Table 4 to be available initially!");
  }
  console.log("✓ Table 4 is available.\n");

  // Test 2: Book Table 4
  console.log(`Test 2: Booking Table 4 for 'Sunil Gupta' for ${testDate} at ${testSlot}...`);
  const booking1 = store.addTableBooking({
    tableNumber: 4,
    date: testDate,
    timeSlot: testSlot,
    customerName: "Sunil Gupta",
    customerPhone: "9876543210",
    guestCount: 4,
    occasion: "Casual Dining",
    specialRequests: "Window preference",
  });

  if (!booking1.success || !booking1.booking) {
    throw new Error(`Failed to book Table 4: ${booking1.error}`);
  }

  console.log(`✓ Booking confirmed with Reference: ${booking1.booking.bookingId}`);
  if (!/^PK-SEAT-[A-Z0-9]{8}$/.test(booking1.booking.bookingId)) {
    throw new Error(`Booking reference ${booking1.booking.bookingId} does not match secure CSPRNG format PK-SEAT-XXXXXXXX!`);
  }

  isBooked = useRestaurantStore.getState().isTableBooked(4, testDate, testSlot);
  if (!isBooked) {
    throw new Error("Expected isTableBooked to return true after booking Table 4!");
  }
  console.log("✓ Table 4 is now marked as booked for that date & time slot.\n");

  // Test 3: Attempt Double-Booking (MUST BE BLOCKED)
  console.log("Test 3: Attempting DOUBLE-BOOKING of Table 4 for exact same date & slot...");
  const booking2 = store.addTableBooking({
    tableNumber: 4,
    date: testDate,
    timeSlot: testSlot,
    customerName: "Pooja Sharma",
    customerPhone: "9876500000",
    guestCount: 3,
    occasion: "Birthday Party",
  });

  console.log(`Double-booking outcome success: ${booking2.success}, Error: ${booking2.error}`);
  if (booking2.success) {
    throw new Error("CRITICAL: Double booking was allowed! It must be blocked!");
  }
  console.log("✓ SUCCESS: Double-booking was strictly BLOCKED with error message:\n  ->", booking2.error, "\n");

  // Test 4: Booking different slot for same table (allowed)
  console.log("Test 4: Booking Table 4 for a different slot ('08:30 PM') on same date...");
  const booking3 = store.addTableBooking({
    tableNumber: 4,
    date: testDate,
    timeSlot: "08:30 PM",
    customerName: "Rakesh Verma",
    customerPhone: "9876511111",
    guestCount: 4,
    occasion: "Anniversary",
  });

  if (!booking3.success || !booking3.booking) {
    throw new Error(`Failed to book Table 4 for different time slot: ${booking3.error}`);
  }
  console.log(`✓ Booking confirmed for 08:30 PM: ${booking3.booking.bookingId}\n`);

  // Test 5: Booking different table for same slot (allowed)
  console.log(`Test 5: Booking Table 7 (Family Booth) for original slot (${testSlot})...`);
  const booking4 = store.addTableBooking({
    tableNumber: 7,
    date: testDate,
    timeSlot: testSlot,
    customerName: "Amitabh Kumar",
    customerPhone: "9876522222",
    guestCount: 6,
    occasion: "Friends Get-Together",
  });

  if (!booking4.success || !booking4.booking) {
    throw new Error(`Failed to book Table 7 for same time slot: ${booking4.error}`);
  }
  console.log(`✓ Booking confirmed for Table 7: ${booking4.booking.bookingId}\n`);

  console.log("========================================================");
  console.log("🎉 ALL TABLE BOOKING & DOUBLE-BOOKING TESTS PASSED!");
  console.log("========================================================\n");
}

runTableBookingVerification();

