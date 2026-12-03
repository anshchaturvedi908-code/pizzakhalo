import {
  Clock,
  Truck,
  UtensilsCrossed,
  ShoppingBag,
  Sparkles,
  MapPin,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { STORE_INFO, DELIVERY_LANDMARKS } from "@/data/khalilabad-config";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-charcoal text-white pt-10 pb-16 sm:py-20 lg:py-24 border-b border-zinc-800">
      {/* Background ambient decorative glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-tomato/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-10 w-[300px] h-[200px] bg-cheese/15 blur-[100px] rounded-full pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          {/* Operating hours & locality badge */}
          <div className="mb-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-zinc-900/80 px-4 py-1.5 text-xs font-medium text-zinc-300 ring-1 ring-zinc-700/60 backdrop-blur-sm shadow-inner">
            <span className="flex items-center gap-1.5 text-cheese font-semibold">
              <Clock className="h-3.5 w-3.5" />
              {STORE_INFO.openingTime} – {STORE_INFO.closingTime}
            </span>
            <span className="text-zinc-500">•</span>
            <span className="flex items-center gap-1 text-zinc-300">
              <MapPin className="h-3.5 w-3.5 text-tomato" />
              Khalilabad (PIN: 272175)
            </span>
            <span className="text-zinc-500">•</span>
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <Sparkles className="h-3 w-3" />
              Free Delivery over ₹499
            </span>
          </div>

          {/* Headline */}
          <h1 className="mb-5 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
            Khalilabad&apos;s{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cheese via-amber-300 to-cheese-light">
              Cheesiest
            </span>{" "}
            Pizzas
          </h1>

          <p className="mb-8 text-lg sm:text-xl text-zinc-300 max-w-2xl mx-auto font-medium leading-relaxed">
            Hot Delivery &amp; Family Dine-In — loaded with 100% mozzarella, slow-simmered sauces, and pure desi zest delivered straight to your door!
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/menu"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-tomato px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-tomato/30 transition-all hover:bg-tomato-dark hover:scale-105 active:scale-95"
            >
              <UtensilsCrossed className="h-5 w-5" />
              <span>Explore Menu</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/book-table"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full border-2 border-cheese/80 bg-cheese/10 px-8 py-3.5 text-base font-bold text-cheese transition-all hover:bg-cheese hover:text-charcoal active:scale-95"
            >
              <span>Book Table &amp; Dine-In</span>
            </Link>
          </div>

          {/* 3 Service Modes Cards */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="flex items-center gap-3 rounded-2xl bg-zinc-900/60 p-4 border border-zinc-800">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tomato/20 text-tomato">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Home Delivery</p>
                <p className="text-xs text-zinc-400">Doorstep drop &bull; Free on ₹499+</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-zinc-900/60 p-4 border border-zinc-800">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cheese/20 text-cheese">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Dine-In QR Order</p>
                <p className="text-xs text-zinc-400">Order from your phone</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-zinc-900/60 p-4 border border-zinc-800">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Quick Self-Pickup</p>
                <p className="text-xs text-zinc-400">Ready piping hot in 15m</p>
              </div>
            </div>
          </div>

          {/* Khalilabad Delivery Landmarks Ticker / Chips */}
          <div className="mt-8 pt-6 border-t border-zinc-800/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
              Delivering Across Khalilabad Hotspots
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {DELIVERY_LANDMARKS.filter((l) => !l.startsWith("Other")).map((landmark) => (
                <span
                  key={landmark}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 border border-zinc-800"
                >
                  <MapPin className="h-3 w-3 text-tomato" />
                  {landmark}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
