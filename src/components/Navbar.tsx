"use client";

import Link from "next/link";
import { Pizza, ShoppingCart } from "lucide-react";
import { useRestaurantStore } from "@/store/useRestaurantStore";
import { useMounted } from "@/hooks/useMounted";

export default function Navbar() {
  const mounted = useMounted();
  const getItemCount = useRestaurantStore((s) => s.getItemCount);
  const getGrandTotal = useRestaurantStore((s) => s.getGrandTotal);
  const openCartDrawer = useRestaurantStore((s) => s.openCartDrawer);

  const itemCount = mounted ? getItemCount() : 0;
  const grandTotal = mounted ? getGrandTotal() : 0;

  const navLinks = [
    { href: "/menu", label: "Menu" },
    { href: "/book-table", label: "Book a Table" },
    { href: "/track", label: "Track Order" },
    { href: "/admin", label: "Admin KDS" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-charcoal text-white shadow-md border-b border-zinc-800">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tomato text-cheese shadow-md transition-transform group-hover:scale-105">
            <Pizza className="h-6 w-6 text-white group-hover:rotate-12 transition-transform" />
          </div>
          <div>
            <span className="text-xl font-black tracking-tight block leading-none">
              Pizza <span className="text-cheese">Khalo</span>
            </span>
            <span className="text-[10px] text-zinc-400 font-medium tracking-wide uppercase">
              Khalilabad • 272175
            </span>
          </div>
        </Link>

        {/* Nav Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-zinc-300 transition-colors hover:text-cheese"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Cart Drawer Trigger Badge */}
        <button
          type="button"
          onClick={openCartDrawer}
          className="flex items-center gap-2.5 rounded-full bg-tomato px-4 py-2 text-sm font-bold text-white transition-all hover:bg-tomato-dark shadow-sm hover:shadow active:scale-95 cursor-pointer"
          aria-label="Open Cart Drawer"
        >
          <ShoppingCart className="h-4 w-4" />
          {itemCount > 0 ? (
            <>
              <span>₹{grandTotal}</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cheese px-1 text-xs font-black text-charcoal">
                {itemCount}
              </span>
            </>
          ) : (
            <span>Cart</span>
          )}
        </button>
      </div>
    </header>
  );
}
