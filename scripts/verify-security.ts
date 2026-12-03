import * as fs from "fs";
import * as path from "path";
import { useRestaurantStore } from "../src/store/useRestaurantStore";
import { MENU_ITEMS } from "../src/data/khalilabad-config";
import {
  recomputeAuthoritativeCart,
  computeAuthoritativeBill,
  maskPhoneNumber,
  maskAddress,
} from "../src/lib/security";
import {
  verifyPasscodeConstantTime,
  createAdminSessionToken,
  verifyAdminSessionToken,
  checkRateLimit,
  resetRateLimit,
} from "../src/lib/server-auth";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`SECURITY ASSERTION FAILED: ${msg}`);
}

function runSecuritySuite() {
  console.log("=== 🛡️ Starting Pizza Khalo Security Hardening Verification ===\n");

  // 1. Verify no hardcoded admin passcode leaked in client files
  console.log("1. Checking client source for exposed admin passcodes or 1-click bypass...");
  const envTs = fs.readFileSync(path.resolve(__dirname, "../src/lib/env.ts"), "utf-8");
  const serverAuthTs = fs.readFileSync(path.resolve(__dirname, "../src/lib/server-auth.ts"), "utf-8");
  const adminPageTsx = fs.readFileSync(path.resolve(__dirname, "../src/app/admin/page.tsx"), "utf-8");
  const envExample = fs.readFileSync(path.resolve(__dirname, "../.env.example"), "utf-8");
  assert(!envTs.includes("NEXT_PUBLIC_ADMIN_PASSCODE"), "NEXT_PUBLIC_ADMIN_PASSCODE must not exist in src/lib/env.ts");
  assert(!serverAuthTs.includes("272175"), "Hardcoded passcode fallback must not exist in server-auth.ts");
  assert(!envExample.includes('ADMIN_PASSCODE="272175"'), ".env.example must not ship a working passcode");
  assert(!adminPageTsx.includes("Quick 1-Click Access"), "1-Click Admin Bypass button must be removed");
  assert(!adminPageTsx.includes("Default PIN:"), "Default PIN hint must not be shown in UI");
  console.log("✓ Zero hardcoded passcodes or bypass buttons across client/server source and templates.");

  // 2. Verify SQL RLS policies are tightened
  console.log("\n2. Checking PostgreSQL migration for strict RLS policies & atomic indexes...");
  const sql = fs.readFileSync(
    path.resolve(__dirname, "../supabase/migrations/001_pizza_khalo_schema.sql"),
    "utf-8"
  );
  assert(!sql.includes('CREATE POLICY "Allow public select on orders"'), "Public SELECT on orders must be removed");
  assert(!sql.includes('CREATE POLICY "Allow public insert on orders"'), "Public INSERT on orders must be removed");
  assert(!sql.includes('CREATE POLICY "Allow public select on table bookings"'), "Public SELECT on table_bookings must be removed");
  assert(!sql.includes('CREATE POLICY "Allow admin/authenticated update on menu items"'), "Permissive FOR ALL USING (true) policy on menu_items must be removed");
  assert(sql.includes("idx_table_bookings_unique_active_slot"), "Partial unique booking index must exist");
  assert(sql.includes("CREATE OR REPLACE FUNCTION get_booked_tables"), "Scoped get_booked_tables RPC must exist");
  assert(sql.includes("CREATE OR REPLACE FUNCTION track_order_secure"), "Scoped track_order_secure RPC must exist");
  console.log("✓ Strict least-privilege RLS, unique slot index, and scoped RPCs validated.");

  // 3. Verify authoritative server-side pricing prevents cart tampering
  console.log("\n3. Testing price tampering & coupon manipulation defenses...");
  const realItem = MENU_ITEMS.find((i) => i.id === "sig-tandoori-paneer")!;
  const tamperedCart = [
    {
      cartItemId: "tampered",
      menuItem: { ...realItem, basePrice: 1 }, // Attacker sets price to ₹1
      selectedToppings: [],
      unitPrice: 1, // Attacker tries ₹1 checkout
      quantity: 2,
    },
  ];
  const recomputed = recomputeAuthoritativeCart(tamperedCart);
  assert(recomputed.valid, "Valid item catalog ID should pass recomputation");
  if (recomputed.valid) {
    assert(
      recomputed.items[0].unitPrice === realItem.basePrice,
      `Tampered ₹1 unitPrice must be overridden with authoritative ₹${realItem.basePrice}, got ₹${recomputed.items[0].unitPrice}`
    );
    const bill = computeAuthoritativeBill(recomputed.items, "delivery", "FAKECOUPON100");
    assert(bill.subtotal === realItem.basePrice * 2, "Subtotal must equal authoritative price * quantity");
    assert(bill.discount === 0, "Fake coupon must yield ₹0 discount");
  }
  console.log("✓ Price tampering (₹1 attack) and fake coupons completely neutralized.");

  // 4. Verify Anti-Enumeration searchOrders & PII masking
  console.log("\n4. Testing anti-enumeration search & PII masking...");
  const store = useRestaurantStore.getState();
  assert(store.searchOrders("9").length === 0, "Single-digit phone enumeration must return 0 orders");
  assert(store.searchOrders("PK-").length === 0, "Prefix 'PK-' enumeration must return 0 orders");
  assert(store.searchOrders("Mohd").length === 0, "Partial customer name enumeration must return 0 orders");
  assert(maskPhoneNumber("9876543210") === "******3210", "Phone masking failed");
  assert(maskAddress("Near Jama Masjid, Shop 5") !== "Near Jama Masjid, Shop 5", "Address masking failed");
  console.log("✓ Substring/name PII enumeration blocked & masking verified.");

  // 5. Verify Constant-time Passcode, HMAC Session Tokens & Rate Limiting
  console.log("\n5. Testing HMAC session signing, constant-time auth & brute-force rate limiter...");
  const originalEnvPasscode = process.env.ADMIN_PASSCODE;
  delete process.env.ADMIN_PASSCODE;
  assert(!verifyPasscodeConstantTime("000000"), "Unconfigured ADMIN_PASSCODE must fail closed");

  const testRuntimePasscode = "TestPasscode#9988";
  process.env.ADMIN_PASSCODE = testRuntimePasscode;
  assert(!verifyPasscodeConstantTime("000000"), "Wrong passcode should fail");
  assert(verifyPasscodeConstantTime(testRuntimePasscode), "Configured env passcode should succeed");
  if (originalEnvPasscode !== undefined) {
    process.env.ADMIN_PASSCODE = originalEnvPasscode;
  } else {
    delete process.env.ADMIN_PASSCODE;
  }

  const token = createAdminSessionToken();
  assert(verifyAdminSessionToken(token), "Valid HMAC token must verify");
  assert(!verifyAdminSessionToken(token.slice(0, -1) + (token.endsWith("a") ? "b" : "a")), "Tampered HMAC token must be rejected");

  const testIpKey = "security-test-ip";
  resetRateLimit(testIpKey);
  for (let i = 0; i < 5; i++) {
    assert(checkRateLimit(testIpKey, 5, 60000).allowed, `Attempt ${i + 1} within limit should be allowed`);
  }
  const blocked = checkRateLimit(testIpKey, 5, 60000);
  assert(!blocked.allowed, "6th consecutive attempt must be rate-limited (blocked)");
  resetRateLimit(testIpKey);
  console.log("✓ HMAC session verification & 5-attempt rate limiter verified.");

  // 6. Verify HTTP Security Headers & Disabled Debug Flags in next.config.ts
  console.log("\n6. Checking HTTP Security Headers & Disabled Debug Flags in next.config.ts...");
  const nextConfig = fs.readFileSync(path.resolve(__dirname, "../next.config.ts"), "utf-8");
  assert(nextConfig.includes("poweredByHeader: false"), "Missing poweredByHeader: false");
  assert(nextConfig.includes("productionBrowserSourceMaps: false"), "Missing productionBrowserSourceMaps: false");
  assert(nextConfig.includes("X-Frame-Options"), "Missing X-Frame-Options header");
  assert(nextConfig.includes("X-Content-Type-Options"), "Missing X-Content-Type-Options header");
  assert(nextConfig.includes("Content-Security-Policy"), "Missing Content-Security-Policy header");
  assert(nextConfig.includes("Referrer-Policy"), "Missing Referrer-Policy header");
  console.log("✓ HTTP Security Headers & disabled debug flags verified in next.config.ts.\n");

  console.log("========================================================");
  console.log("🛡️  ALL SECURITY HARDENING VERIFICATIONS PASSED!");
  console.log("========================================================\n");
}

runSecuritySuite();
