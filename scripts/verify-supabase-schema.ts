import * as fs from "fs";
import * as path from "path";
import { isSupabaseConfigured, supabase } from "../src/lib/supabase";

function verifySupabaseMigrationSQL() {
  console.log("=== 🔍 Verifying Supabase SQL Migration Syntax & Schema Completeness ===");

  const sqlPath = path.resolve(__dirname, "../supabase/migrations/001_pizza_khalo_schema.sql");
  if (!fs.existsSync(sqlPath)) {
    throw new Error(`Migration file not found at: ${sqlPath}`);
  }

  const sql = fs.readFileSync(sqlPath, "utf-8");

  // 1. Check Table Definitions
  const requiredTables = ["menu_items", "orders", "table_bookings", "coupons"];
  for (const table of requiredTables) {
    if (!sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`)) {
      throw new Error(`Missing table definition: ${table}`);
    }
    console.log(`  ✓ Table '${table}' correctly defined with IF NOT EXISTS`);
  }

  // 2. Check Specific Columns for 'menu_items'
  const menuItemCols = [
    "id TEXT PRIMARY KEY",
    "name TEXT NOT NULL",
    "description TEXT NOT NULL",
    "category TEXT NOT NULL",
    "base_price INTEGER NOT NULL",
    "is_veg BOOLEAN NOT NULL",
    "image_url TEXT",
    "is_customizable BOOLEAN NOT NULL",
    "is_available BOOLEAN NOT NULL DEFAULT true",
  ];
  for (const col of menuItemCols) {
    if (!sql.includes(col)) {
      throw new Error(`Missing column in menu_items: ${col}`);
    }
  }
  console.log("  ✓ 'menu_items' contains all required columns and constraints");

  // 3. Check Specific Columns for 'orders'
  const orderCols = [
    "id UUID PRIMARY KEY DEFAULT gen_random_uuid()",
    "order_number TEXT UNIQUE NOT NULL",
    "customer_name TEXT NOT NULL",
    "customer_phone TEXT NOT NULL",
    "order_type TEXT NOT NULL CHECK (order_type IN ('delivery', 'pickup', 'dine_in'))",
    "landmark TEXT",
    "address_or_table TEXT",
    "items_json JSONB NOT NULL",
    "subtotal NUMERIC",
    "cgst NUMERIC",
    "sgst NUMERIC",
    "delivery_fee NUMERIC",
    "discount NUMERIC",
    "grand_total NUMERIC",
    "coupon_code TEXT",
    "payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'cod', 'whatsapp'))",
    "payment_status TEXT NOT NULL DEFAULT 'pending'",
    "order_status TEXT NOT NULL DEFAULT 'Placed'",
  ];
  for (const col of orderCols) {
    if (!sql.includes(col)) {
      throw new Error(`Missing column or check constraint in orders: ${col}`);
    }
  }
  console.log("  ✓ 'orders' contains all required columns, constraints, and status enums");

  // 4. Check Specific Columns for 'table_bookings'
  const bookingCols = [
    "id UUID PRIMARY KEY DEFAULT gen_random_uuid()",
    "booking_ref TEXT UNIQUE NOT NULL",
    "customer_name TEXT NOT NULL",
    "customer_phone TEXT NOT NULL",
    "booking_date DATE NOT NULL",
    "time_slot TEXT NOT NULL",
    "guest_count INTEGER NOT NULL",
    "table_id INTEGER NOT NULL",
    "zone TEXT NOT NULL",
    "occasion TEXT NOT NULL",
    "special_requests TEXT",
    "status TEXT NOT NULL DEFAULT 'Confirmed'",
  ];
  for (const col of bookingCols) {
    if (!sql.includes(col)) {
      throw new Error(`Missing column in table_bookings: ${col}`);
    }
  }
  console.log("  ✓ 'table_bookings' contains all required columns and constraints");

  // 5. Check Specific Columns for 'coupons'
  const couponCols = [
    "code TEXT PRIMARY KEY",
    "description TEXT NOT NULL",
    "discount_percent INTEGER",
    "flat_discount INTEGER",
    "max_discount INTEGER",
    "min_order_value INTEGER",
    "is_active BOOLEAN NOT NULL DEFAULT true",
  ];
  for (const col of couponCols) {
    if (!sql.includes(col)) {
      throw new Error(`Missing column in coupons: ${col}`);
    }
  }
  console.log("  ✓ 'coupons' contains all required columns and constraints");

  // 6. Check RLS and Realtime Publication
  if (!sql.includes("ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;")) {
    throw new Error("Missing RLS on menu_items");
  }
  if (!sql.includes("ALTER TABLE orders ENABLE ROW LEVEL SECURITY;")) {
    throw new Error("Missing RLS on orders");
  }
  if (!sql.includes("ALTER TABLE table_bookings ENABLE ROW LEVEL SECURITY;")) {
    throw new Error("Missing RLS on table_bookings");
  }
  if (!sql.includes("ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;")) {
    throw new Error("Missing RLS on coupons");
  }
  if (!sql.includes("ALTER PUBLICATION supabase_realtime ADD TABLE orders, table_bookings, menu_items;")) {
    throw new Error("Missing realtime publication on orders, table_bookings, menu_items");
  }
  console.log("  ✓ Row Level Security (RLS) and Supabase Realtime publication validated");

  // 7. Check Seed Data for Coupons
  if (!sql.includes("KHALILABAD20") || !sql.includes("FIRSTPIZZA")) {
    throw new Error("Missing coupon seed statements");
  }
  console.log("  ✓ Coupon seed statements (KHALILABAD20, FIRSTPIZZA) validated");
}

function verifyDualModeClient() {
  console.log("\n=== 🔍 Verifying Dual-Mode Supabase Client (src/lib/supabase.ts) ===");
  console.log(`  ✓ isSupabaseConfigured helper exported: ${isSupabaseConfigured}`);
  console.log(`  ✓ supabase client instance: ${supabase === null ? "null (Clean Local Offline Fallback)" : "SupabaseClient Active"}`);
  if (isSupabaseConfigured) {
    if (!supabase) throw new Error("Supabase client should not be null when configured");
  } else {
    if (supabase !== null) throw new Error("Supabase client should be null when unconfigured for offline mode");
  }
  console.log("  ✓ Dual-mode client operates safely in offline/unconfigured environment!\n");
}

verifySupabaseMigrationSQL();
verifyDualModeClient();

