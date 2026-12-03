# 🍕 Pizza Khalo

> **Hyperlocal, full-stack web application for Khalilabad's favorite 100% Pure Vegetarian Pizzeria & Restaurant.**  
> Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand with persistence, and Supabase.

---

## 🌟 Overview

**Pizza Khalo** is a production-grade, hyperlocal restaurant web platform tailored for the dining and delivery culture of **Khalilabad, Sant Kabir Nagar, Uttar Pradesh (PIN: 272175)**. 

From custom crust & size selections and 1-click WhatsApp orders to a live 2D interactive table reservation map and thermal-printer ready Kitchen Display System (KDS), Pizza Khalo provides an end-to-end digital experience for customers, front-of-house staff, and the kitchen team.

---

## ✨ Key Features

### 1. 🍕 100% Pure Veg Menu & Pizza Customizer
- **Complete Khalilabad Menu:** 18 handcrafted pizzas across 5 tiers (*Simply Veg*, *Supremo Veg*, *Spicy Veg*, *Elite*, *Elite Plus*), Fast Food (Burgers, Garlic Breads, Fries, Grilled Sandwiches), Momos, Pasta, Indo-Chinese, Main Course, and Coolers.
- **Interactive Customizer Modal:** Real-time price calculation across:
  - **Sizes:** Personal 7" (+₹0) • Medium 10" (+₹120) • Large 13" (+₹250)
  - **Crusts:** Classic Hand Tossed (+₹0) • Wheat Thin Crust (+₹40) • Melted Cheese Burst (+₹80)
  - **Toppings:** Extra Mozzarella, Paneer Tikka, Fresh Mushrooms, Golden Corn, Black Olives, Jalapenos, Baby Corn, and Red Paprika.
- **Strict FSSAI Veg (🟢) Badging:** Visual compliance badges rendered across all items.

### 2. 🛒 Multi-Mode Cart & Indian GST Checkout
- **3 Service Modes:**
  - 🛵 **Home Delivery:** Free delivery for orders ≥ ₹499 (₹30 flat delivery fee under ₹499) with Khalilabad landmark selection (*Gola Bazar*, *Bank Chauraha*, *Mehdawal Bypass*, etc.).
  - 🛍️ **Self-Pickup:** Zero delivery fee, 15-minute quick counter pickup.
  - 🍽️ **Table Dine-In:** QR code table detection via `?table=X` query param with table lock-in (Tables 1–12).
- **Automated Indian Food GST:** 5% GST split into 2.5% CGST + 2.5% SGST.
- **Promo Code Engine:**
  - `KHALILABAD20`: 20% off up to ₹100 on orders ≥ ₹299.
  - `FIRSTPIZZA`: Flat ₹75 off on orders ≥ ₹399.
- **Flexible Payment Methods:**
  - 📱 **Dynamic UPI QR Code:** Generates live `upi://pay` URI rendered as a scannable QR code on screen.
  - 💵 **Cash on Delivery (COD) / Pay at Counter**.
  - 💬 **1-Click WhatsApp Ordering:** Formats entire bill, itemized toppings, landmark, and order reference into a clean `wa.me` message.

### 3. 🪑 Interactive 2D Table & Party Reservations (`/book-table`)
- **Visual Floor Map:** 12 tables mapped across 3 zones:
  - `AC Main Hall` (Tables 1–6, 2 & 4 seaters)
  - `Family Booths` (Tables 7–10, 6-seater privacy booths)
  - `Party Zone` (Tables 11–12, 10-seater celebration banquets)
- **Real-Time Collision Detection:** Blocks double-booking the same table for overlapping dates and time slots.
- **Digital Reservation Pass:** Generates a printable `PK-SEAT-XXXX` pass card with scannable QR code.

### 4. 🚚 Live Customer Order Tracker (`/track`)
- **Lookup by Order ID or Phone:** Search any order (`PK-XXXX`) or 10-digit Indian mobile number.
- **4-Stage Animated Tracker:**
  1. *Order Placed*
  2. *Preparing & In the Oven*
  3. *Quality Check & Packing*
  4. *Out for Delivery / Served at Table*
- **Itemized Digital Bill:** View breakdown of items, toppings, taxes, discounts, and payment status.

### 5. 🍳 Staff Admin & Kitchen Display System (`/admin`)
- **Passcode Protected:** Gated by server-verified staff passcode configured via environment variables (`ADMIN_PASSCODE`).
- **Kitchen Kanban (KDS):** One-click order lifecycle advancement (*New* → *In Oven* → *Packing* → *Ready*).
- **80mm Thermal KOT Print:** Dedicated `@media print` CSS for instant receipt printing on thermal POS printers.
- **Seat Reservations Manager:** Check in guests (*Arrived / Seated*) or cancel bookings to instantly free up floor tables.
- **Live Stock & Price Controller:** Toggle stock availability and edit base prices in real time.
- **Daily Analytics:** Sales revenue, order counts, delivery vs dine-in split, and payment method share.

### 6. 🗄️ Database & Offline Architecture
- **Dual-Mode Client (`src/lib/supabase.ts`):** Automatically syncs to Supabase PostgreSQL when credentials are provided in `.env.local`, with zero-crash fallback to local persisted Zustand state when offline.
- **Idempotent SQL Schema (`supabase/migrations/001_pizza_khalo_schema.sql`):** Complete PostgreSQL tables (`menu_items`, `orders`, `table_bookings`, `coupons`) with Row Level Security (RLS) policies and Realtime publications.

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React 19)
- **Language:** TypeScript 5
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **State Management:** [Zustand](https://zustand.docs.pmnd.rs/) with `persist` middleware
- **Icons:** [Lucide React](https://lucide.dev/)
- **QR Codes:** [qrcode](https://www.npmjs.com/package/qrcode)
- **Database / Backend:** [Supabase](https://supabase.com/) (PostgreSQL + Realtime) with local offline fallback

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/your-username/pizzakhalo.git
cd pizzakhalo
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables (Optional)
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
*(The app runs out-of-the-box with built-in fallbacks even without Supabase credentials).*

### 4. Run development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Verification & Testing

Pizza Khalo includes an automated verification test suite:

```bash
# Type check and lint
npx tsc --noEmit
npm run lint

# Run verification test scripts
npx tsx scripts/verify-cart-store.ts
npx tsx scripts/verify-checkout-flow.ts
npx tsx scripts/verify-admin-kds-flow.ts
npx tsx scripts/verify-pricing-and-tax.ts
npx tsx scripts/verify-supabase-schema.ts

# Production build
npm run build
```

---

## 📍 About Pizza Khalo

- **Location:** Near Gola Bazar & Bank Chauraha, Khalilabad, Sant Kabir Nagar, Uttar Pradesh 272175
- **Dietary:** 100% Pure Vegetarian (FSSAI Lic. No. 12724055000123)
- **Hours:** 11:00 AM – 11:00 PM (Everyday)

---

## 📄 License

This project is licensed under the MIT License.
