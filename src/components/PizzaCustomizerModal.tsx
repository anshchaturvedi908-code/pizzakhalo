"use client";

import { useEffect, useState } from "react";
import { X, Check, Plus } from "lucide-react";
import type {
  MenuItem,
  SizeModifier,
  CrustModifier,
  ToppingModifier,
} from "@/data/khalilabad-config";
import {
  PIZZA_SIZES,
  PIZZA_CRUSTS,
  PIZZA_TOPPINGS,
} from "@/data/khalilabad-config";
import { useRestaurantStore, calculateItemUnitPrice } from "@/store/useRestaurantStore";
import DietaryBadge from "./DietaryBadge";

interface PizzaCustomizerModalProps {
  item: MenuItem | null;
  isOpen: boolean;
  onClose: () => void;
}

interface CustomizerDialogProps {
  item: MenuItem;
  onClose: () => void;
}

function CustomizerDialog({ item, onClose }: CustomizerDialogProps) {
  const addItem = useRestaurantStore((state) => state.addItem);

  const [selectedSize, setSelectedSize] = useState<SizeModifier>(PIZZA_SIZES[0]);
  const [selectedCrust, setSelectedCrust] = useState<CrustModifier>(PIZZA_CRUSTS[0]);
  const [selectedToppings, setSelectedToppings] = useState<ToppingModifier[]>([]);
  const [isAdded, setIsAdded] = useState(false);

  const toggleTopping = (topping: ToppingModifier) => {
    setSelectedToppings((prev) => {
      const exists = prev.some((t) => t.label === topping.label);
      if (exists) {
        return prev.filter((t) => t.label !== topping.label);
      }
      return [...prev, topping];
    });
  };

  const calculatedTotal = calculateItemUnitPrice(
    item,
    selectedSize,
    selectedCrust,
    selectedToppings
  );

  const handleAddToCart = () => {
    addItem(item, {
      selectedSize,
      selectedCrust,
      selectedToppings,
    });
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 400);
  };

  return (
    <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden z-10">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <DietaryBadge isVeg={item.isVeg} size="md" />
              <span className="text-[10px] font-black uppercase tracking-wider text-tomato bg-tomato/10 px-2 py-0.5 rounded-full">
                Customizable Pizza
              </span>
            </div>
            <h2
              id="modal-pizza-title"
              className="text-xl font-black text-zinc-900 dark:text-white"
            >
              {item.name}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
              {item.description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Customization Options */}
      <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
        {/* Section 1: Size (Required) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-1.5">
              <span>1. Select Size</span>
              <span className="text-tomato">*Required</span>
            </label>
            <span className="text-[11px] text-zinc-400">Choose 1</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {PIZZA_SIZES.map((size) => {
              const isSelected = selectedSize.label === size.label;
              return (
                <button
                  key={size.label}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all ${
                    isSelected
                      ? "border-tomato bg-tomato/10 text-tomato shadow-sm font-bold ring-1 ring-tomato"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <span className="text-xs font-bold">{size.label}</span>
                  <span className="text-[10px] text-zinc-500 mt-0.5">
                    {size.extraPrice === 0 ? "Base Price" : `+₹${size.extraPrice}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Crust (Required) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-1.5">
              <span>2. Select Crust</span>
              <span className="text-tomato">*Required</span>
            </label>
            <span className="text-[11px] text-zinc-400">Choose 1</span>
          </div>

          <div className="space-y-2">
            {PIZZA_CRUSTS.map((crust) => {
              const isSelected = selectedCrust.label === crust.label;
              return (
                <button
                  key={crust.label}
                  type="button"
                  onClick={() => setSelectedCrust(crust)}
                  className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? "border-tomato bg-tomato/10 text-tomato ring-1 ring-tomato"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? "border-tomato bg-tomato text-white"
                          : "border-zinc-400"
                      }`}
                    >
                      {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-xs font-bold">{crust.label}</span>
                  </div>
                  <span className="text-xs font-semibold text-zinc-500">
                    {crust.extraPrice === 0 ? "Free" : `+₹${crust.extraPrice}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 3: Extra Toppings (Optional checkboxes) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white flex items-center gap-1.5">
              <span>3. Add Extra Toppings</span>
              <span className="text-zinc-400 font-medium">(Optional)</span>
            </label>
            <span className="text-[11px] text-zinc-400">Multiple allowed</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PIZZA_TOPPINGS.map((topping) => {
              const isChecked = selectedToppings.some(
                (t) => t.label === topping.label
              );
              return (
                <button
                  key={topping.label}
                  type="button"
                  onClick={() => toggleTopping(topping)}
                  className={`flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                    isChecked
                      ? "border-cheese bg-cheese/10 text-zinc-900 dark:text-white ring-1 ring-cheese/70"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-4 w-4 rounded-md border flex items-center justify-center transition-colors ${
                        isChecked
                          ? "border-cheese bg-cheese text-charcoal"
                          : "border-zinc-300 dark:border-zinc-700"
                      }`}
                    >
                      {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                    <DietaryBadge isVeg={topping.isVeg} size="sm" />
                    <span className="text-xs font-medium">{topping.label}</span>
                  </div>

                  <span className="text-xs font-bold text-zinc-500 shrink-0">
                    +₹{topping.extraPrice}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer with Calculated Total Button */}
      <div className="p-4 sm:p-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/80 flex items-center justify-between gap-4">
        <div>
          <span className="text-[11px] text-zinc-400 block font-medium">Selected Total</span>
          <span className="text-xl font-black text-zinc-900 dark:text-white">
            ₹{calculatedTotal}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full py-3.5 px-6 text-sm font-bold text-white transition-all shadow-md active:scale-95 ${
            isAdded
              ? "bg-emerald-600 shadow-emerald-500/30"
              : "bg-tomato hover:bg-tomato-dark shadow-tomato/30"
          }`}
        >
          {isAdded ? (
            <>
              <Check className="h-4 w-4 stroke-[3]" />
              <span>Added to Cart!</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>Add to Cart — ₹{calculatedTotal}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function PizzaCustomizerModal({
  item,
  isOpen,
  onClose,
}: PizzaCustomizerModalProps) {
  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-pizza-title"
    >
      {/* Backdrop click to dismiss */}
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog content keyed by item id for pure state initialization */}
      <CustomizerDialog key={item.id} item={item} onClose={onClose} />
    </div>
  );
}
