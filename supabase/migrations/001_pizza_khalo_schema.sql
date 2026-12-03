-- ============================================================
-- Pizza Khalo — Production PostgreSQL & Supabase Setup Script
-- Migration: 001_pizza_khalo_schema.sql
-- Location: Khalilabad, Sant Kabir Nagar, Uttar Pradesh (PIN: 272175)
-- Security Hardened: Strict RLS, Bounds Checks, Atomic Booking Index & Scoped RPCs
-- ============================================================

-- Enable pgcrypto for UUID generation (gen_random_uuid())
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. MENU ITEMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY CHECK (char_length(id) BETWEEN 2 AND 64),
    name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
    description TEXT NOT NULL CHECK (char_length(description) <= 500),
    category TEXT NOT NULL CHECK (char_length(category) BETWEEN 1 AND 80),
    base_price INTEGER NOT NULL CHECK (base_price > 0 AND base_price <= 50000),
    is_veg BOOLEAN NOT NULL DEFAULT true,
    image_url TEXT CHECK (image_url IS NULL OR char_length(image_url) <= 500),
    is_customizable BOOLEAN NOT NULL DEFAULT false,
    is_available BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for category filters
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category);
CREATE INDEX IF NOT EXISTS idx_menu_items_is_available ON menu_items(is_available);

-- ============================================================
-- 2. ORDERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL CHECK (char_length(order_number) BETWEEN 4 AND 32), -- e.g. 'PK-8F4K2M9A'
    customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 1 AND 100),
    customer_phone TEXT NOT NULL CHECK (customer_phone ~ '^[6-9][0-9]{9}$'),
    order_type TEXT NOT NULL CHECK (order_type IN ('delivery', 'pickup', 'dine_in')),
    landmark TEXT CHECK (landmark IS NULL OR char_length(landmark) <= 120),
    address_or_table TEXT CHECK (address_or_table IS NULL OR char_length(address_or_table) <= 300),
    items_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(items_json) = 'array' AND jsonb_array_length(items_json) BETWEEN 1 AND 50),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    cgst NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cgst >= 0),
    sgst NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (sgst >= 0),
    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
    discount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    grand_total NUMERIC(10, 2) NOT NULL CHECK (grand_total >= 0),
    coupon_code TEXT CHECK (coupon_code IS NULL OR char_length(coupon_code) <= 32),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'cod', 'whatsapp')),
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'awaiting_verification', 'paid', 'failed', 'refunded')),
    order_status TEXT NOT NULL DEFAULT 'Placed' CHECK (order_status IN (
        'Placed',
        'Preparing in Oven',
        'Quality Check',
        'Out for Delivery',
        'Completed',
        'Cancelled'
    )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Fast lookup indexes for live order tracker and kitchen display
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_order_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- ============================================================
-- 3. TABLE BOOKINGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS table_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_ref TEXT UNIQUE NOT NULL CHECK (char_length(booking_ref) BETWEEN 6 AND 32), -- e.g. 'PK-SEAT-8F4K2M9A'
    customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 1 AND 100),
    customer_phone TEXT NOT NULL CHECK (customer_phone ~ '^[6-9][0-9]{9}$'),
    booking_date DATE NOT NULL,
    time_slot TEXT NOT NULL CHECK (char_length(time_slot) BETWEEN 4 AND 20),
    guest_count INTEGER NOT NULL CHECK (guest_count BETWEEN 1 AND 20),
    table_id INTEGER NOT NULL CHECK (table_id BETWEEN 1 AND 15),
    zone TEXT NOT NULL CHECK (char_length(zone) BETWEEN 1 AND 60),
    occasion TEXT NOT NULL CHECK (char_length(occasion) BETWEEN 1 AND 60),
    special_requests TEXT CHECK (special_requests IS NULL OR char_length(special_requests) <= 300),
    status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Arrived', 'Completed', 'Cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for floor map slot collision check + Atomic race-condition guard
CREATE INDEX IF NOT EXISTS idx_table_bookings_ref ON table_bookings(booking_ref);
CREATE INDEX IF NOT EXISTS idx_table_bookings_date_slot ON table_bookings(booking_date, time_slot, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_table_bookings_unique_active_slot
    ON table_bookings (table_id, booking_date, time_slot)
    WHERE status <> 'Cancelled';

-- ============================================================
-- 4. COUPONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY CHECK (char_length(code) BETWEEN 2 AND 32),
    description TEXT NOT NULL CHECK (char_length(description) <= 200),
    discount_percent INTEGER CHECK (discount_percent IS NULL OR discount_percent BETWEEN 1 AND 100),
    flat_discount INTEGER CHECK (flat_discount IS NULL OR flat_discount >= 0),
    max_discount INTEGER CHECK (max_discount IS NULL OR max_discount >= 0),
    min_order_value INTEGER NOT NULL DEFAULT 0 CHECK (min_order_value >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES (STRICT LEAST-PRIVILEGE)
-- ============================================================

ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

-- Clean existing policies (including insecure legacy ones) for idempotency
DROP POLICY IF EXISTS "Allow public read access on menu items" ON menu_items;
DROP POLICY IF EXISTS "Allow admin/authenticated update on menu items" ON menu_items;
DROP POLICY IF EXISTS "Allow admin insert on menu items" ON menu_items;
DROP POLICY IF EXISTS "Allow admin update on menu items" ON menu_items;
DROP POLICY IF EXISTS "Allow admin delete on menu items" ON menu_items;

DROP POLICY IF EXISTS "Allow public read access on active coupons" ON coupons;
DROP POLICY IF EXISTS "Allow admin full access on coupons" ON coupons;
DROP POLICY IF EXISTS "Allow admin manage coupons" ON coupons;

DROP POLICY IF EXISTS "Allow public insert on orders" ON orders;
DROP POLICY IF EXISTS "Allow public select on orders" ON orders;
DROP POLICY IF EXISTS "Allow admin/staff update on orders" ON orders;
DROP POLICY IF EXISTS "Allow admin select on orders" ON orders;
DROP POLICY IF EXISTS "Allow admin update on orders" ON orders;

DROP POLICY IF EXISTS "Allow public insert on table bookings" ON table_bookings;
DROP POLICY IF EXISTS "Allow public select on table bookings" ON table_bookings;
DROP POLICY IF EXISTS "Allow admin/staff update on table bookings" ON table_bookings;
DROP POLICY IF EXISTS "Allow admin select on table bookings" ON table_bookings;
DROP POLICY IF EXISTS "Allow admin update on table bookings" ON table_bookings;

-- Helper: only authenticated users whose JWT app_metadata.role = 'admin' (or service_role bypassing RLS)
-- Menu Items Policies (Public read, Admin-only write)
CREATE POLICY "Allow public read access on menu items"
    ON menu_items FOR SELECT USING (true);

CREATE POLICY "Allow admin insert on menu items"
    ON menu_items FOR INSERT TO authenticated
    WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Allow admin update on menu items"
    ON menu_items FOR UPDATE TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Allow admin delete on menu items"
    ON menu_items FOR DELETE TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Coupons Policies (Public read active coupons only, Admin-only write)
CREATE POLICY "Allow public read access on active coupons"
    ON coupons FOR SELECT USING (is_active = true);

CREATE POLICY "Allow admin manage coupons"
    ON coupons FOR ALL TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Orders Policies (No public SELECT/INSERT/UPDATE; customers go via Next.js server API / RPCs)
CREATE POLICY "Allow admin select on orders"
    ON orders FOR SELECT TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Allow admin update on orders"
    ON orders FOR UPDATE TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Table Bookings Policies (No public SELECT/INSERT/UPDATE; customers go via Next.js server API / RPCs)
CREATE POLICY "Allow admin select on table bookings"
    ON table_bookings FOR SELECT TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Allow admin update on table bookings"
    ON table_bookings FOR UPDATE TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================
-- SECURE SCOPED RPC FUNCTIONS (ZERO PII EXPOSURE TO ANON)
-- ============================================================

-- 1) Return ONLY booked table IDs for a date & slot (zero customer PII leaked)
CREATE OR REPLACE FUNCTION get_booked_tables(p_date DATE, p_time_slot TEXT)
RETURNS TABLE(table_id INTEGER)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT tb.table_id
    FROM table_bookings tb
    WHERE tb.booking_date = p_date
      AND tb.time_slot = p_time_slot
      AND tb.status <> 'Cancelled';
$$;

REVOKE ALL ON FUNCTION get_booked_tables(DATE, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_booked_tables(DATE, TEXT) TO anon, authenticated;

-- 2) Track a single order ONLY if order_number AND last 4 phone digits match, with masked PII
CREATE OR REPLACE FUNCTION track_order_secure(p_order_number TEXT, p_phone_last4 TEXT)
RETURNS TABLE(
    order_number TEXT,
    order_type TEXT,
    order_status TEXT,
    payment_method TEXT,
    payment_status TEXT,
    masked_phone TEXT,
    landmark TEXT,
    items_json JSONB,
    subtotal NUMERIC,
    discount NUMERIC,
    cgst NUMERIC,
    sgst NUMERIC,
    delivery_fee NUMERIC,
    grand_total NUMERIC,
    created_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        o.order_number,
        o.order_type,
        o.order_status,
        o.payment_method,
        o.payment_status,
        ('******' || right(o.customer_phone, 4)) AS masked_phone,
        o.landmark,
        o.items_json,
        o.subtotal,
        o.discount,
        o.cgst,
        o.sgst,
        o.delivery_fee,
        o.grand_total,
        o.created_at
    FROM orders o
    WHERE upper(o.order_number) = upper(trim(p_order_number))
      AND right(o.customer_phone, 4) = trim(p_phone_last4)
    LIMIT 1;
$$;

REVOKE ALL ON FUNCTION track_order_secure(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION track_order_secure(TEXT, TEXT) TO anon, authenticated;

-- ============================================================
-- SUPABASE REALTIME PUBLICATION
-- Enables live sync for authenticated Admin KDS (enforces SELECT RLS policies)
-- ============================================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE orders, table_bookings, menu_items;
        EXCEPTION
            WHEN duplicate_object THEN
                NULL; -- Tables already in publication
        END;
    END IF;
END $$;

-- ============================================================
-- SEED DATA: COUPONS
-- ============================================================
INSERT INTO coupons (code, description, discount_percent, flat_discount, max_discount, min_order_value, is_active)
VALUES
    ('KHALILABAD20', '20% off up to ₹100 on orders above ₹299', 20, NULL, 100, 299, true),
    ('FIRSTPIZZA', 'Flat ₹75 off on orders above ₹399', NULL, 75, 75, 399, true)
ON CONFLICT (code) DO UPDATE SET
    description = EXCLUDED.description,
    discount_percent = EXCLUDED.discount_percent,
    flat_discount = EXCLUDED.flat_discount,
    max_discount = EXCLUDED.max_discount,
    min_order_value = EXCLUDED.min_order_value,
    is_active = EXCLUDED.is_active;

-- ============================================================
-- SEED DATA: ACTUAL KHALILABAD MENU ITEMS (100% PURE VEG)
-- ============================================================
INSERT INTO menu_items (id, name, description, category, base_price, is_veg, image_url, is_customizable, is_available)
VALUES
    ('sig-tandoori-paneer', 'Tandoori Paneer Pizza', 'Onion, crisp capsicum & smoky tandoori marinated paneer with 100% real mozzarella.', 'Pizzas', 169, true, '/images/menu/tandoori-paneer.jpg', true, true),
    ('cls-farmhouse', 'Farm House Pizza', 'Loaded with fresh button mushrooms, crisp capsicum, sweet corn & diced tomatoes.', 'Pizzas', 169, true, '/images/menu/farmhouse.jpg', true, true),
    ('cls-margherita', 'Classic Margherita', 'Rich Italian tomato sauce, generous double mozzarella & aromatic herb sprinkle.', 'Pizzas', 119, true, '/images/menu/margherita.jpg', true, true),
    ('piz-chilli-paneer', 'Chilli Paneer Pizza', 'Spicy Indo-Chinese chilli paneer cubes, diced red onions & crunchy capsicum.', 'Pizzas', 199, true, '/images/menu/chilli-paneer-pizza.jpg', true, true),
    ('piz-5-stars', '5 Stars Pizza', 'Tender baby corn, fresh mushrooms, soft paneer cubes, onions & crunchy capsicum.', 'Pizzas', 269, true, '/images/menu/5-stars.jpg', true, true),
    ('side-garlic-bread', 'Garlic Bread with Cheese', 'Baguette slices toasted with rich garlic butter and melted mozzarella cheese.', 'Garlic Breads & Fries', 99, true, '/images/menu/garlic-bread.jpg', false, true),
    ('gb-stuffed', 'Stuffed Garlic Bread', 'Puff-baked loaf stuffed with sweet corn, sliced jalapeños & overflowing cheese.', 'Garlic Breads & Fries', 139, true, '/images/menu/garlic-stuffed.jpg', false, true),
    ('brg-kurkure-paneer', 'Kurkure Paneer Burger', 'Ultra-crunchy kurkure crusted marinated paneer block with spicy garlic mayo.', 'Burgers & Sandwiches', 159, true, '/images/menu/burger-kurkure.jpg', false, true),
    ('mo-baked-cheese', 'Baked Cheese Momos (6 pcs)', 'Dumplings baked under a bubbly blanket of 100% real mozzarella cheese.', 'Momos, Pasta & Rolls', 159, true, '/images/menu/momos-cheese.jpg', false, true),
    ('pas-red', 'Red Pasta (Arrabbiata)', 'Penne pasta simmered in rich spicy tomato garlic marinara with black olives & basil.', 'Momos, Pasta & Rolls', 159, true, '/images/menu/pasta-red.jpg', false, true),
    ('chi-chilly-paneer', 'Chilly Paneer (Dry/Gravy)', 'Wok-fried paneer cubes tossed with capsicum, onion and green chillies.', 'Chinese & Street Bites', 169, true, '/images/menu/chilly-paneer.jpg', false, true),
    ('str-butter-pav-bhaji', 'Butter Pav Bhaji (2 pcs)', 'Slow-simmered spiced vegetable bhaji with Amul butter, served with 2 toasted pavs.', 'Chinese & Street Bites', 109, true, '/images/menu/pav-bhaji.jpg', false, true),
    ('mc-kadhai-paneer', 'Kadhai Paneer', 'Cottage cheese tossed with bell peppers and freshly ground kadhai masala.', 'Main Course & Breads', 259, true, '/images/menu/kadhai-paneer.jpg', false, true),
    ('bev-pan-banarasi', 'Pan Banarasi Mocktail', 'Authentic Banarasi meetha paan infused chilled fizzy refresher with mint.', 'Coolers, Shakes & Coffee', 99, true, '/images/menu/pan-banarasi.jpg', false, true),
    ('cmb-simply-veg-large', 'Simply Veg Large Combo', '1 Large Simply Veg Pizza + Cheesy Garlic Bread + Chilled Cold Drink.', 'Value Combos', 419, true, '/images/menu/combo-large-gb.jpg', false, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    base_price = EXCLUDED.base_price,
    is_veg = EXCLUDED.is_veg,
    image_url = EXCLUDED.image_url,
    is_customizable = EXCLUDED.is_customizable,
    is_available = EXCLUDED.is_available;
