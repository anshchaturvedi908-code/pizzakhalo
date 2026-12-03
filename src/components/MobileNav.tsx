"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  UtensilsCrossed,
  Armchair,
  MapPin,
  ShoppingCart,
} from "lucide-react";
import { useRestaurantStore } from "@/store/useRestaurantStore";
import { useMounted } from "@/hooks/useMounted";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/book-table", label: "Book", icon: Armchair },
  { href: "/track", label: "Track", icon: MapPin },
  { href: "/cart", label: "Cart", icon: ShoppingCart, isCart: true },
] as const;

export default function MobileNav() {
  const pathname = usePathname();
  const mounted = useMounted();
  const getItemCount = useRestaurantStore((s) => s.getItemCount);
  const getGrandTotal = useRestaurantStore((s) => s.getGrandTotal);
  const openCartDrawer = useRestaurantStore((s) => s.openCartDrawer);

  const itemCount = mounted ? getItemCount() : 0;
  const grandTotal = mounted ? getGrandTotal() : 0;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-800 bg-charcoal/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.3)]">
      <div className="flex items-center justify-around py-2.5 px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          const isCart = "isCart" in item && item.isCart;

          if (isCart) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={openCartDrawer}
                className="relative flex flex-col items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                aria-label="Open Cart Drawer"
              >
                <div className="relative">
                  <Icon className="h-5 w-5 text-zinc-400" />
                  {itemCount > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-tomato px-1 text-[10px] font-bold text-white shadow">
                      {itemCount}
                    </span>
                  )}
                </div>
                <span>{itemCount > 0 ? `₹${grandTotal}` : item.label}</span>
              </button>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-1 text-[11px] font-semibold transition-colors ${
                isActive ? "text-cheese font-bold" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? "text-cheese" : "text-zinc-400"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
