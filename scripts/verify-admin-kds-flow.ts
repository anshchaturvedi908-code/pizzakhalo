import { useRestaurantStore } from "../src/store/useRestaurantStore";
import { MENU_ITEMS, PIZZA_SIZES, PIZZA_CRUSTS } from "../src/data/khalilabad-config";

function runAdminKdsVerification() {
  console.log("=== 🍕 Starting Admin KDS & Live Order Tracker Flow Verification ===\n");

  const store = useRestaurantStore.getState();
  store.clearCart();

  // -------------------------------------------------------------
  // Test 1: Place a fresh test order
  // -------------------------------------------------------------
  console.log("Test 1: Placing a fresh test pizza order for 'Sunil Bharti'...");
  const pizza = MENU_ITEMS.find((i) => i.id === "sig-tandoori-paneer")!;
  store.addItem(pizza, {
    selectedSize: PIZZA_SIZES[1], // Medium 10" (+120)
    selectedCrust: PIZZA_CRUSTS[2], // Cheese Burst (+90)
    selectedToppings: [],
  });

  const testOrder = store.createOrder({
    customerName: "Sunil Bharti",
    customerPhone: "9876543210",
    paymentMethod: "upi",
    deliveryLandmark: "Bank Chauraha",
    deliveryAddress: "Near SBI ATM, Shop 4",
  });

  console.log(`✓ Order placed with ID: ${testOrder.orderId}`);
  console.log(`✓ Initial Status: ${testOrder.status}`);
  if (testOrder.status !== "Order Placed") {
    throw new Error(`Expected initial status to be 'Order Placed', got ${testOrder.status}`);
  }

  // -------------------------------------------------------------
  // Test 2: Verify Tracker Lookup by Order ID & Phone Number
  // -------------------------------------------------------------
  console.log("\nTest 2: Verifying Tracker Lookup by Order ID and Phone...");
  let tracked = store.getOrderById(testOrder.orderId);
  if (!tracked || tracked.orderId !== testOrder.orderId) {
    throw new Error(`Tracker failed to find order by ID ${testOrder.orderId}`);
  }
  console.log(`✓ Order successfully tracked by Order ID: ${tracked.orderId} (${tracked.status})`);

  const phoneMatches = store.getOrdersByPhone("9876543210");
  if (!phoneMatches.some((o) => o.orderId === testOrder.orderId)) {
    throw new Error(`Tracker failed to find order by Phone 9876543210`);
  }
  console.log(`✓ Order successfully tracked by Phone Number: Found ${phoneMatches.length} order(s) for customer.`);

  // -------------------------------------------------------------
  // Test 3: Admin KDS Status Advancements -> Tracker Realtime Sync
  // -------------------------------------------------------------
  console.log("\nTest 3: Simulating Admin KDS Progression & Realtime Tracker Reflection...");

  // Stage 1 -> 2: Send to Oven
  console.log("-> Admin action: Advancing order to 'Preparing & In the Oven'...");
  store.updateOrderStatus(testOrder.orderId, "Preparing & In the Oven");
  tracked = store.getOrderById(testOrder.orderId);
  if (tracked?.status !== "Preparing & In the Oven") {
    throw new Error(`Status mismatch! Expected 'Preparing & In the Oven', got ${tracked?.status}`);
  }
  console.log(`✓ Tracker live status confirmed: '${tracked.status}'`);

  // Stage 2 -> 3: Pack & Quality Check
  console.log("-> Admin action: Advancing order to 'Quality Check & Packing'...");
  store.updateOrderStatus(testOrder.orderId, "Quality Check & Packing");
  tracked = store.getOrderById(testOrder.orderId);
  if (tracked?.status !== "Quality Check & Packing") {
    throw new Error(`Status mismatch! Expected 'Quality Check & Packing', got ${tracked?.status}`);
  }
  console.log(`✓ Tracker live status confirmed: '${tracked.status}'`);

  // Stage 3 -> 4: Out for Delivery
  console.log("-> Admin action: Advancing order to 'Out for Delivery / Served at Table'...");
  store.updateOrderStatus(testOrder.orderId, "Out for Delivery / Served at Table");
  tracked = store.getOrderById(testOrder.orderId);
  if (tracked?.status !== "Out for Delivery / Served at Table") {
    throw new Error(`Status mismatch! Expected 'Out for Delivery / Served at Table', got ${tracked?.status}`);
  }
  console.log(`✓ Tracker live status confirmed: '${tracked.status}'`);

  // Stage 4 -> 5: Completed
  console.log("-> Admin action: Marking order 'Completed'...");
  store.updateOrderStatus(testOrder.orderId, "Completed");
  tracked = store.getOrderById(testOrder.orderId);
  if (tracked?.status !== "Completed") {
    throw new Error(`Status mismatch! Expected 'Completed', got ${tracked?.status}`);
  }
  console.log(`✓ Tracker live status confirmed: '${tracked.status}' (Kitchen lifecycle complete)\n`);

  // -------------------------------------------------------------
  // Test 4: Seat Reservation & Cancellation from Admin
  // -------------------------------------------------------------
  console.log("Test 4: Testing Table Booking & Admin Cancellation...");
  const date = "2026-11-15";
  const slot = "08:00 PM";
  const bookingRes = store.addTableBooking({
    tableNumber: 8,
    date,
    timeSlot: slot,
    customerName: "Kavita Singh",
    customerPhone: "9876522222",
    guestCount: 6,
    occasion: "Friends Get-Together",
  });

  if (!bookingRes.success || !bookingRes.booking) {
    throw new Error("Failed to create table booking!");
  }
  console.log(`✓ Table 8 booked with Reference: ${bookingRes.booking.bookingId}`);

  let isBooked = store.isTableBooked(8, date, slot);
  if (!isBooked) throw new Error("Table 8 should be booked!");
  console.log("✓ Table 8 marked booked on the floor map.");

  // Admin marks guest seated
  store.updateBookingStatus(bookingRes.booking.bookingId, "Seated");
  const booking = useRestaurantStore.getState().tableBookings.find((b) => b.bookingId === bookingRes.booking?.bookingId);
  if (booking?.status !== "Seated") throw new Error("Failed to set status to Seated!");
  console.log("✓ Admin marked guest as 'Seated'.");

  // Admin cancels reservation to free table
  store.updateBookingStatus(bookingRes.booking.bookingId, "Cancelled");
  isBooked = store.isTableBooked(8, date, slot);
  if (isBooked) {
    throw new Error("Table 8 should be free after cancellation!");
  }
  console.log("✓ Admin cancelled reservation -> Table 8 immediately freed up for booking!\n");

  // -------------------------------------------------------------
  // Test 5: Menu Stock & Price Controller
  // -------------------------------------------------------------
  console.log("Test 5: Testing Menu Stock & Price Controller...");
  const targetItem = MENU_ITEMS[0]; // Tandoori Paneer Tikka
  const initialStock = store.isItemInStock(targetItem.id);
  console.log(`Initial stock status of '${targetItem.name}': ${initialStock}`);

  store.toggleItemStock(targetItem.id);
  const toggledStock = useRestaurantStore.getState().isItemInStock(targetItem.id);
  console.log(`Toggled stock status: ${toggledStock}`);
  if (toggledStock === initialStock) throw new Error("Stock toggle failed!");
  console.log("✓ Stock status toggled successfully.");

  // Test price update
  store.updateItemPrice(targetItem.id, 299);
  const updatedPrice = useRestaurantStore.getState().getItemPrice(targetItem.id, targetItem.basePrice);
  console.log(`Updated price for '${targetItem.name}': ₹${updatedPrice} (Original: ₹${targetItem.basePrice})`);
  if (updatedPrice !== 299) throw new Error("Price update failed!");
  console.log("✓ Base price updated successfully.\n");

  console.log("========================================================");
  console.log("🎉 ALL ADMIN KDS & LIVE TRACKER VERIFICATIONS PASSED!");
  console.log("========================================================\n");
}

runAdminKdsVerification();
