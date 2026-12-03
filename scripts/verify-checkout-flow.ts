import { useRestaurantStore } from "../src/store/useRestaurantStore";
import { MENU_ITEMS } from "../src/data/khalilabad-config";

function runCheckoutVerification() {
  console.log("=== 🍕 Starting Pizza Khalo Checkout & Tax Math Verification ===\n");

  const store = useRestaurantStore.getState();
  store.clearCart();

  const pizza1 = MENU_ITEMS.find((i) => i.id === "sig-tandoori-paneer")!; // Base: 169
  const pizza2 = MENU_ITEMS.find((i) => i.id === "cmb-simply-veg-large")!; // Base: 419

  // ==========================================
  // Test 1: Delivery Fee Rule
  // ==========================================
  console.log("Test 1: Delivery Fee Logic (Home Delivery)...");
  store.setOrderType("delivery");
  store.addItem(pizza1); // Subtotal = 169 (< 499)
  
  let fee = useRestaurantStore.getState().getDeliveryFee();
  console.log(`Subtotal: ₹${useRestaurantStore.getState().getSubtotal()}, Delivery Fee: ₹${fee}`);
  if (fee !== 30) {
    throw new Error(`Expected delivery fee of ₹30 for subtotal < ₹499, got ₹${fee}`);
  }
  console.log("✓ Subtotal < ₹499 incurs ₹30 delivery fee.");

  // Add second pizza to cross ₹499
  store.addItem(pizza2); // Subtotal = 169 + 419 = 588 (>= 499)
  fee = useRestaurantStore.getState().getDeliveryFee();
  console.log(`Subtotal: ₹${useRestaurantStore.getState().getSubtotal()}, Delivery Fee: ₹${fee}`);
  if (fee !== 0) {
    throw new Error(`Expected free delivery (₹0) for subtotal >= ₹499, got ₹${fee}`);
  }
  console.log("✓ Subtotal >= ₹499 gets free delivery (₹0)!");

  // Switch to Dine-In -> delivery fee must be ₹0
  store.setOrderType("dine-in");
  fee = useRestaurantStore.getState().getDeliveryFee();
  if (fee !== 0) {
    throw new Error(`Expected ₹0 delivery fee for Dine-In, got ₹${fee}`);
  }
  console.log("✓ Dine-In incurs ₹0 delivery fee.");

  // Switch to Pickup -> delivery fee must be ₹0
  store.setOrderType("pickup");
  fee = useRestaurantStore.getState().getDeliveryFee();
  if (fee !== 0) {
    throw new Error(`Expected ₹0 delivery fee for Self-Pickup, got ₹${fee}`);
  }
  console.log("✓ Self-Pickup incurs ₹0 delivery fee.\n");

  // ==========================================
  // Test 2: Coupon Engine & Discount Cap
  // ==========================================
  console.log("Test 2: Coupon Engine (KHALILABAD20 & FIRSTPIZZA)...");
  store.setOrderType("delivery");
  // Current subtotal = 588
  // KHALILABAD20: 20% of 588 = 117.6 -> capped at max ₹100
  let couponRes = store.applyCoupon("KHALILABAD20");
  if (!couponRes.success) throw new Error("Failed to apply KHALILABAD20");
  
  let discount = useRestaurantStore.getState().getDiscount();
  console.log(`Subtotal: ₹588, 20% discount with ₹100 cap: ₹${discount}`);
  if (discount !== 100) {
    throw new Error(`Expected discount of ₹100 (capped), got ₹${discount}`);
  }
  console.log("✓ KHALILABAD20 successfully capped at ₹100!");

  // FIRSTPIZZA: Flat ₹75 off on subtotal >= 399
  couponRes = store.applyCoupon("FIRSTPIZZA");
  if (!couponRes.success) throw new Error("Failed to apply FIRSTPIZZA");
  discount = useRestaurantStore.getState().getDiscount();
  console.log(`Subtotal: ₹588, FIRSTPIZZA flat discount: ₹${discount}`);
  if (discount !== 75) {
    throw new Error(`Expected flat discount of ₹75, got ₹${discount}`);
  }
  console.log("✓ FIRSTPIZZA successfully applied flat ₹75 discount!\n");

  // ==========================================
  // Test 3: Exact 5% GST Tax Math (2.5% CGST + 2.5% SGST)
  // ==========================================
  console.log("Test 3: GST Tax Math Verification...");
  const state = useRestaurantStore.getState();
  const subtotal = state.getSubtotal(); // 588
  const disc = state.getDiscount(); // 75
  const discountedSubtotal = state.getDiscountedSubtotal(); // 588 - 75 = 513
  const cgst = state.getCGST(); // Math.round(513 * 0.025) = 13
  const sgst = state.getSGST(); // Math.round(513 * 0.025) = 13
  const totalGST = state.getTotalGST(); // 26
  const delivery = state.getDeliveryFee(); // 0 (subtotal >= 499)
  const grandTotal = state.getGrandTotal(); // 513 + 26 + 0 = 539

  console.log(`Subtotal: ₹${subtotal}`);
  console.log(`Discount: -₹${disc}`);
  console.log(`Discounted Subtotal: ₹${discountedSubtotal}`);
  console.log(`CGST (2.5%): ₹${cgst}`);
  console.log(`SGST (2.5%): ₹${sgst}`);
  console.log(`Total GST (5%): ₹${totalGST}`);
  console.log(`Delivery Fee: ₹${delivery}`);
  console.log(`Grand Total: ₹${grandTotal}`);

  if (cgst !== Math.round(513 * 0.025) || sgst !== Math.round(513 * 0.025)) {
    throw new Error("CGST / SGST calculation mismatch!");
  }
  if (grandTotal !== discountedSubtotal + totalGST + delivery) {
    throw new Error("Grand total calculation mismatch!");
  }
  console.log("✓ Tax math verified with 100% precision.\n");

  // ==========================================
  // Test 4: Order Creation & Persistence
  // ==========================================
  console.log("Test 4: Order Creation & Cart Clearing...");
  const createdOrder = store.createOrder({
    customerName: "Mohd Irfan",
    customerPhone: "9876543210",
    paymentMethod: "upi",
    deliveryLandmark: "Bank Chauraha",
    deliveryAddress: "Near Jama Masjid, Shop 5",
  });

  console.log(`Generated Order ID: ${createdOrder.orderId}`);
  if (!/^PK-[A-Z0-9]{8}$/.test(createdOrder.orderId)) {
    throw new Error(`Order ID ${createdOrder.orderId} does not match secure CSPRNG format PK-XXXXXXXX!`);
  }
  console.log(`✓ Order ID format validated: ${createdOrder.orderId}`);

  // Assert cart cleared
  const updatedState = useRestaurantStore.getState();
  if (updatedState.cart.length !== 0) {
    throw new Error(`Expected cart to be cleared, but found ${updatedState.cart.length} items`);
  }
  console.log("✓ Cart successfully cleared after order submission.");

  // Assert order saved in store history
  const foundOrder = updatedState.getOrderById(createdOrder.orderId);
  if (!foundOrder) {
    throw new Error(`Order ${createdOrder.orderId} not found in store history!`);
  }
  if (foundOrder.customerName !== "Mohd Irfan" || foundOrder.grandTotal !== 539) {
    throw new Error("Persisted order details mismatch!");
  }
  console.log(`✓ Order successfully retrieved from store history: ${foundOrder.orderId} (₹${foundOrder.grandTotal})`);

  console.log("\n========================================================");
  console.log("🎉 ALL CHECKOUT & TAX MATH VERIFICATIONS PASSED!");
  console.log("========================================================\n");
}

runCheckoutVerification();

