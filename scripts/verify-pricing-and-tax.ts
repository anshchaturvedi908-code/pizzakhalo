import { useRestaurantStore } from "../src/store/useRestaurantStore";
import { MENU_ITEMS, PIZZA_SIZES, PIZZA_CRUSTS, PIZZA_TOPPINGS } from "../src/data/khalilabad-config";
import * as fs from "fs";
import * as path from "path";

function testGSTAndDeliveryCalculations() {
  console.log("=== 🔍 Testing 5% GST & ₹499 Delivery Fee Math ===");
  const store = useRestaurantStore.getState();

  // Test Case A: Subtotal < 499 with Home Delivery
  store.clearCart();
  store.setOrderType("delivery");
  store.removeCoupon();

  const margherita = MENU_ITEMS.find((m) => m.id === "cls-margherita")!; // ₹119
  store.addItem(margherita, {
    selectedSize: PIZZA_SIZES[0], // Personal +₹0
    selectedCrust: PIZZA_CRUSTS[0], // Hand Tossed +₹0
    selectedToppings: [],
  }); // Subtotal = 119

  const state1 = useRestaurantStore.getState();
  const sub1 = state1.getSubtotal();
  const cgst1 = state1.getCGST();
  const sgst1 = state1.getSGST();
  const totalGST1 = state1.getTotalGST();
  const delFee1 = state1.getDeliveryFee();
  const grand1 = state1.getGrandTotal();

  console.log(`\nCase A (Subtotal ₹${sub1} < ₹499, Home Delivery):`);
  console.log(`  Subtotal: ₹${sub1}`);
  console.log(`  CGST (2.5%): ₹${cgst1} (expected ₹${Math.round(119 * 0.025)})`);
  console.log(`  SGST (2.5%): ₹${sgst1} (expected ₹${Math.round(119 * 0.025)})`);
  console.log(`  Total GST (5%): ₹${totalGST1}`);
  console.log(`  Delivery Fee: ₹${delFee1} (expected ₹30)`);
  console.log(`  Grand Total: ₹${grand1}`);

  if (delFee1 !== 30) throw new Error(`Expected delivery fee 30 for subtotal < 499, got ${delFee1}`);
  if (cgst1 !== Math.round(119 * 0.025)) throw new Error(`CGST mismatch: got ${cgst1}`);
  if (sgst1 !== Math.round(119 * 0.025)) throw new Error(`SGST mismatch: got ${sgst1}`);
  if (grand1 !== sub1 + totalGST1 + delFee1) throw new Error("Grand total math error");

  // Test Case B: Subtotal >= 499 with Home Delivery (Free Delivery Threshold)
  console.log(`\nCase B (Subtotal >= ₹499, Home Delivery - Free Delivery):`);
  const tandooriPaneer = MENU_ITEMS.find((m) => m.id === "sig-tandoori-paneer")!; // ₹169
  // Add customized pizza with toppings to reach >= 499
  store.addItem(tandooriPaneer, {
    selectedSize: PIZZA_SIZES[1], // Medium +₹120 -> 289
    selectedCrust: PIZZA_CRUSTS[2], // Cheese Burst +₹80 -> 369
    selectedToppings: [PIZZA_TOPPINGS[0]], // Mozzarella +₹50 -> 419
  }); // Subtotal = 119 + 419 = 538

  const state2 = useRestaurantStore.getState();
  const sub2 = state2.getSubtotal();
  const cgst2 = state2.getCGST();
  const sgst2 = state2.getSGST();
  const totalGST2 = state2.getTotalGST();
  const delFee2 = state2.getDeliveryFee();
  const grand2 = state2.getGrandTotal();

  console.log(`  Subtotal: ₹${sub2}`);
  console.log(`  CGST (2.5%): ₹${cgst2}`);
  console.log(`  SGST (2.5%): ₹${sgst2}`);
  console.log(`  Total GST (5%): ₹${totalGST2}`);
  console.log(`  Delivery Fee: ₹${delFee2} (expected ₹0 - Free over ₹499)`);
  console.log(`  Grand Total: ₹${grand2}`);

  if (sub2 < 499) throw new Error("Expected subtotal >= 499");
  if (delFee2 !== 0) throw new Error(`Expected ₹0 free delivery for subtotal >= 499, got ${delFee2}`);
  if (grand2 !== sub2 + totalGST2 + 0) throw new Error("Grand total mismatch");

  // Test Case C: Self-Pickup & Dine-In Delivery Fee (Always ₹0)
  console.log(`\nCase C (Self-Pickup & Dine-In Modes):`);
  store.setOrderType("pickup");
  if (useRestaurantStore.getState().getDeliveryFee() !== 0) throw new Error("Pickup should have ₹0 delivery fee");
  console.log("  ✓ Self-Pickup delivery fee is strictly ₹0");

  store.setOrderType("dine-in");
  if (useRestaurantStore.getState().getDeliveryFee() !== 0) throw new Error("Dine-In should have ₹0 delivery fee");
  console.log("  ✓ Dine-In delivery fee is strictly ₹0");

  // Test Case D: Coupon discount and GST recalculation
  console.log(`\nCase D (Coupons and GST base):`);
  store.setOrderType("delivery");
  const couponRes = store.applyCoupon("KHALILABAD20");
  if (!couponRes.success) throw new Error("Failed to apply KHALILABAD20");
  const state3 = useRestaurantStore.getState();
  const discount3 = state3.getDiscount();
  const discountedSub = state3.getDiscountedSubtotal();
  const cgst3 = state3.getCGST();
  const sgst3 = state3.getSGST();
  console.log(`  Original Subtotal: ₹${state3.getSubtotal()}`);
  console.log(`  Discount: ₹${discount3}`);
  console.log(`  Discounted Subtotal: ₹${discountedSub}`);
  console.log(`  Recalculated CGST (2.5%): ₹${cgst3} (expected ₹${Math.round(discountedSub * 0.025)})`);
  console.log(`  Recalculated SGST (2.5%): ₹${sgst3} (expected ₹${Math.round(discountedSub * 0.025)})`);
  if (cgst3 !== Math.round(discountedSub * 0.025)) throw new Error("CGST not recalculated on discounted subtotal");
  if (sgst3 !== Math.round(discountedSub * 0.025)) throw new Error("SGST not recalculated on discounted subtotal");

  console.log("✓ All GST and Delivery calculation tests passed successfully!\n");
}

function verifyPriceFormattingInSourceCode() {
  console.log("=== 🔍 Verifying ₹ Currency Symbol Formatting Across Source Code ===");
  const filesToCheck = [
    "src/components/MenuExplorer.tsx",
    "src/components/PizzaCustomizerModal.tsx",
    "src/components/CartDrawer.tsx",
    "src/components/CheckoutModal.tsx",
    "src/components/Navbar.tsx",
    "src/components/MobileNav.tsx",
    "src/components/FloatingCartBar.tsx",
    "src/components/Hero.tsx",
    "src/app/cart/page.tsx",
    "src/app/track/page.tsx",
    "src/app/admin/page.tsx",
  ];

  let verifiedFiles = 0;
  for (const relPath of filesToCheck) {
    const fullPath = path.resolve(__dirname, "..", relPath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`File not found: ${fullPath}`);
    }
    const content = fs.readFileSync(fullPath, "utf-8");
    // Check that ₹ symbol is present and used
    const count = (content.match(/₹/g) || []).length;
    console.log(`  ✓ ${relPath}: contains ${count} instance(s) of '₹'`);
    if (count === 0) {
      throw new Error(`Warning: Expected ₹ currency symbol in ${relPath}, found 0!`);
    }
    // Also check for any foreign currency symbols like $ that shouldn't be there
    const dollarMatches = content.match(/(\$\d+|\$\s*\d+)/g);
    if (dollarMatches) {
      throw new Error(`Unwanted dollar symbol found in ${relPath}: ${dollarMatches.join(", ")}`);
    }
    verifiedFiles++;
  }
  console.log(`✓ All ${verifiedFiles} files properly formatted with Indian Rupee (₹) symbol! No foreign currency artifacts.\n`);
}

testGSTAndDeliveryCalculations();
verifyPriceFormattingInSourceCode();
