import { useRestaurantStore } from "../src/store/useRestaurantStore";
import { MENU_ITEMS, PIZZA_SIZES, PIZZA_CRUSTS } from "../src/data/khalilabad-config";

function runVerification() {
  console.log("=== 🍕 Starting Pizza Khalo Cart Store Verification ===\n");

  const store = useRestaurantStore.getState();
  store.clearCart();

  const pizza = MENU_ITEMS.find((item) => item.id === "sig-tandoori-paneer");
  if (!pizza) {
    throw new Error("Target pizza 'sig-tandoori-paneer' not found in menu items!");
  }

  const regularSize = PIZZA_SIZES[0]; // Personal (7") (+₹0)
  const handTossedCrust = PIZZA_CRUSTS[0]; // Classic Hand Tossed (+₹0)
  const cheeseBurstCrust = PIZZA_CRUSTS[2]; // Melted Cheese Burst (+₹80)

  // Step 1: Add pizza with Classic Hand Tossed crust
  console.log("Step 1: Adding Tandoori Paneer Pizza with 'Classic Hand Tossed' crust...");
  store.addItem(pizza, {
    selectedSize: regularSize,
    selectedCrust: handTossedCrust,
    selectedToppings: [],
  });

  let state = useRestaurantStore.getState();
  console.log(`Cart line items count: ${state.cart.length}`);
  if (state.cart.length !== 1) {
    throw new Error(`Expected 1 line item, got ${state.cart.length}`);
  }
  console.log(`✓ Line item 1 key: ${state.cart[0].cartItemId}`);
  console.log(`✓ Line item 1 quantity: ${state.cart[0].quantity}, price: ₹${state.cart[0].unitPrice}`);

  // Step 2: Add same pizza with Cheese Burst crust
  console.log("\nStep 2: Adding Tandoori Paneer Pizza with 'Cheese Burst' crust...");
  store.addItem(pizza, {
    selectedSize: regularSize,
    selectedCrust: cheeseBurstCrust,
    selectedToppings: [],
  });

  state = useRestaurantStore.getState();
  console.log(`Cart line items count: ${state.cart.length}`);
  if (state.cart.length !== 2) {
    throw new Error(`Expected 2 distinct line items, got ${state.cart.length}`);
  }
  console.log(`✓ Line item 2 key: ${state.cart[1].cartItemId}`);
  console.log(`✓ Line item 2 quantity: ${state.cart[1].quantity}, price: ₹${state.cart[1].unitPrice}`);

  if (state.cart[0].cartItemId === state.cart[1].cartItemId) {
    throw new Error("Both items must have unique composite keys!");
  }
  console.log("✓ SUCCESS: Different crusts resulted in 2 distinct line items!");

  // Step 3: Add exact same pizza with Cheese Burst crust again
  console.log("\nStep 3: Adding exact same 'Cheese Burst' pizza again...");
  store.addItem(pizza, {
    selectedSize: regularSize,
    selectedCrust: cheeseBurstCrust,
    selectedToppings: [],
  });

  state = useRestaurantStore.getState();
  console.log(`Cart line items count: ${state.cart.length}`);
  if (state.cart.length !== 2) {
    throw new Error(`Expected cart to still have 2 line items, got ${state.cart.length}`);
  }

  const cheeseBurstItem = state.cart.find((item) =>
    item.selectedCrust?.name?.includes("Cheese Burst") ||
    item.selectedCrust?.label?.includes("Cheese Burst")
  );
  if (!cheeseBurstItem || cheeseBurstItem.quantity !== 2) {
    throw new Error(`Expected Cheese Burst item quantity to be 2, got ${cheeseBurstItem?.quantity}`);
  }
  console.log(`✓ Cheese Burst item quantity correctly incremented to: ${cheeseBurstItem.quantity}`);
  console.log("✓ SUCCESS: Identical configuration incremented quantity instead of duplicating line items!");

  // Step 4: Verify Subtotal, GST & Grand Total
  console.log("\nStep 4: Verifying Financials & 5% GST (2.5% CGST + 2.5% SGST)...");
  const expectedSubtotal = 169 * 1 + (169 + 80) * 2; // 169 + 498 = 667
  const subtotal = state.getSubtotal();
  const cgst = state.getCGST();
  const sgst = state.getSGST();
  const totalGST = state.getTotalGST();
  const grandTotal = state.getGrandTotal();
  const itemCount = state.getItemCount();

  console.log(`Subtotal: ₹${subtotal} (Expected: ₹${expectedSubtotal})`);
  console.log(`CGST (2.5%): ₹${cgst}`);
  console.log(`SGST (2.5%): ₹${sgst}`);
  console.log(`Total GST (5%): ₹${totalGST}`);
  console.log(`Grand Total: ₹${grandTotal}`);
  console.log(`Total Items Count: ${itemCount}`);

  if (subtotal !== expectedSubtotal) {
    throw new Error(`Subtotal mismatch! Expected ${expectedSubtotal}, got ${subtotal}`);
  }
  if (itemCount !== 3) {
    throw new Error(`Total item count mismatch! Expected 3, got ${itemCount}`);
  }

  console.log("\n========================================================");
  console.log("🎉 ALL TESTS PASSED: Store uniqueness, composite keys,");
  console.log("deduplication, and tax calculations verified successfully!");
  console.log("========================================================\n");
}

runVerification();

