import Link from "next/link";
import { Utensils, Armchair, Truck } from "lucide-react";
import Hero from "@/components/Hero";
import MenuExplorer from "@/components/MenuExplorer";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <Hero />

      {/* Interactive Menu Explorer (#menu section) */}
      <div className="bg-zinc-50 dark:bg-zinc-950">
        <MenuExplorer
          id="menu"
          title="Explore Our Authentic Menu"
          subtitle="Hand-tossed crusts, 100% real mozzarella, and desi tandoori spices. Delivering across Khalilabad."
        />
      </div>

      {/* Dine-In & Seat Booking Banner */}
      <section className="bg-zinc-900 text-white py-16 px-4 sm:px-6 lg:px-8 border-y border-zinc-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-block rounded-full bg-cheese/20 px-3 py-1 text-xs font-bold text-cheese mb-3">
              Family &amp; Friends
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">
              Reserve Your Table at Pizza Khalo
            </h2>
            <p className="text-zinc-300 text-base leading-relaxed mb-6">
              Skip the weekend rush! Book your seats in advance or scan your table QR code for instant, contactless ordering right from your seat in Khalilabad.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/book-table"
                className="inline-flex items-center gap-2 rounded-full bg-cheese px-6 py-3 text-sm font-bold text-charcoal hover:bg-cheese-light transition-all shadow-md active:scale-95"
              >
                <Armchair className="h-4 w-4" />
                <span>Book a Table Now</span>
              </Link>
              <Link
                href="#menu"
                className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-800/80 px-6 py-3 text-sm font-bold text-white hover:bg-zinc-800 transition-colors"
              >
                <Utensils className="h-4 w-4 text-cheese" />
                <span>Browse Menu</span>
              </Link>
            </div>
          </div>

          <div className="rounded-3xl bg-zinc-800/60 p-6 sm:p-8 border border-zinc-700/80 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Truck className="h-5 w-5 text-tomato" />
              <span>Direct Hotline Delivery</span>
            </h3>
            <p className="text-sm text-zinc-300">
              Craving pizza late at night or hosting an office party in Khalilabad Industrial Area? We provide fast, insulated thermal-bag delivery right to your door.
            </p>
            <div className="pt-2 text-xs text-zinc-400 space-y-1">
              <p>📍 Sant Kabir Nagar Delivery Hub: Near Bank Chauraha &amp; Gola Bazar</p>
              <p>⚡ Average Delivery Time: 25 - 35 mins</p>
              <p>🧾 All orders include verified GST tax invoice</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
