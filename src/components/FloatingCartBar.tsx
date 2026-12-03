"use client";

import { usePathname } from "next/navigation";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useRestaurantStore } from "@/store/useRestaurantStore";
import { useMounted } from "@/hooks/useMounted";

/**
 * Mobile-only floating cart quick bar that appears on < 768px viewports
 * when items are present in the cart.
 * Positioned strictly above the MobileNav (bottom-16 / 4rem + safe-area)
 * with zero visual overlap, and hides automatically on the dedicated /cart page.
 */
export default function FloatingCartBar() {
  const pathname = usePathname();
  const mounted = useMounted();
  const cart = useRestaurantStore((s) => s.cart);
  const getItemCount = useRestaurantStore((s) => s.getItemCount);
  const getGrandTotal = useRestaurantStore((s) => s.getGrandTotal);
  const isCartDrawerOpen = useRestaurantStore((s) => s.isCartDrawerOpen);
  const openCartDrawer = useRestaurantStore((s) => s.openCartDrawer);

  if (!mounted) return null;
  if (cart.length === 0) return null;
  if (pathname === "/cart") return null;
  if (isCartDrawerOpen) return null;

  const itemCount = getItemCount();
  const grandTotal = getGrandTotal();

  return (
    <aside
      aria-label="Floating Cart Quick Access"
      className="md:hidden fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 px-3.5 pointer-events-none"
    >
      <div className="max-w-md mx-auto pointer-events-auto">
        <button
          type="button"
          onClick={openCartDrawer}
          className="w-full flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-tomato via-red-600 to-tomato-dark p-3.5 text-white shadow-[0_8px_24px_rgba(211,47,47,0.4)] border border-red-400/30 active:scale-98 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm text-xs font-black">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div className="text-left leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
                <span className="text-white/60 text-[10px]">&bull;</span>
                <span className="text-xs font-black text-cheese">₹{grandTotal}</span>
              </div>
              <span className="text-[10px] text-zinc-100/80">Incl. 5% GST</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-black bg-white text-tomato px-3 py-1.5 rounded-xl shadow-sm hover:bg-zinc-100 transition-colors">
            <span>View Cart</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>
      </div>
    </aside>
  );
}
