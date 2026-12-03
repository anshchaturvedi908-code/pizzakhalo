"use client";

import { useState } from "react";
import { Plus, Check, SlidersHorizontal } from "lucide-react";
import type { MenuItem } from "@/data/khalilabad-config";
import { useRestaurantStore } from "@/store/useRestaurantStore";
import DietaryBadge from "./DietaryBadge";
import PizzaCustomizerModal from "./PizzaCustomizerModal";

interface FoodCardProps {
  item: MenuItem;
}

export default function FoodCard({ item }: FoodCardProps) {
  const [added, setAdded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const addItem = useRestaurantStore((s) => s.addItem);

  const handleAction = () => {
    if (item.isCustomizable) {
      setIsModalOpen(true);
    } else {
      addItem(item);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    }
  };

  return (
    <>
      <div className="group flex flex-col justify-between rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm transition-all hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700">
        <div>
          {/* Top Badges */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <DietaryBadge isVeg={item.isVeg} size="md" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {item.category}
              </span>
            </div>
            {item.isCustomizable && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400 border border-amber-500/20">
                <SlidersHorizontal className="h-3 w-3" />
                Customizable
              </span>
            )}
          </div>

          {/* Item Title & Description */}
          <h3 className="text-base font-bold text-zinc-900 dark:text-white group-hover:text-tomato transition-colors">
            {item.name}
          </h3>
          <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        {/* Bottom Price & Add Action */}
        <div className="mt-5 flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-semibold block">
              {item.isCustomizable ? "From" : "Price"}
            </span>
            <span className="text-lg font-black text-zinc-900 dark:text-white">
              ₹{item.basePrice}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAction}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all shadow-sm active:scale-95 ${
              added
                ? "bg-emerald-600 text-white"
                : item.isCustomizable
                ? "bg-tomato text-white hover:bg-tomato-dark shadow-tomato/20"
                : "bg-charcoal text-white dark:bg-white dark:text-zinc-900 hover:bg-zinc-800"
            }`}
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[3]" />
                <span>Added!</span>
              </>
            ) : item.isCustomizable ? (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>+ Add</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5 stroke-[3]" />
                <span>+ Add</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pizza Customizer Modal */}
      <PizzaCustomizerModal
        item={item}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
