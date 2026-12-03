"use client";

import { useState, useMemo } from "react";
import {
  Search,
  SlidersHorizontal,
  Plus,
  Check,
  Sparkles,
  Pizza,
} from "lucide-react";
import {
  MENU_ITEMS,
  MENU_CATEGORIES,
  type MenuCategory,
  type MenuItem,
} from "@/data/khalilabad-config";
import DietaryBadge from "./DietaryBadge";
import PizzaCustomizerModal from "./PizzaCustomizerModal";
import { useRestaurantStore } from "@/store/useRestaurantStore";

interface MenuExplorerProps {
  id?: string;
  title?: string;
  subtitle?: string;
  initialCategory?: MenuCategory | "All";
}

export default function MenuExplorer({
  id = "menu",
  title = "Interactive Menu Explorer",
  subtitle = "Explore our oven-fresh artisanal pizzas, cheesy sides, and Indian street favorites.",
  initialCategory = "All",
}: MenuExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | "All">(initialCategory);
  const [dietFilter, setDietFilter] = useState<"all" | "veg" | "non-veg">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalItem, setModalItem] = useState<MenuItem | null>(null);
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);

  const addItem = useRestaurantStore((s) => s.addItem);

  // Filtered menu items
  const filteredItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      // Category filter
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      // Dietary filter
      const matchesDiet =
        dietFilter === "all" ||
        (dietFilter === "veg" && item.isVeg) ||
        (dietFilter === "non-veg" && !item.isVeg);

      // Instant search filter (case-insensitive across name, description, category)
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      return matchesCategory && matchesDiet && matchesSearch;
    });
  }, [selectedCategory, dietFilter, searchQuery]);

  const handleItemAction = (item: MenuItem) => {
    if (item.isCustomizable) {
      setModalItem(item);
    } else {
      addItem(item);
      setQuickAddedId(item.id);
      setTimeout(() => setQuickAddedId(null), 1200);
    }
  };

  return (
    <section id={id} className="py-12 sm:py-16 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-tomato/10 px-3.5 py-1 text-xs font-black text-tomato mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Khalilabad Oven Fresh (PIN: 272175)</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-zinc-900 dark:text-white tracking-tight">
            {title}
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {subtitle}
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Peppy Paneer, Cheese Burst, Garlic Bread..."
              className="w-full rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 pl-12 pr-4 py-3.5 text-sm text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-cheese focus:ring-2 focus:ring-cheese/20 shadow-sm transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Sticky Filters Bar */}
        <div className="sticky top-16 z-30 bg-zinc-50/95 dark:bg-zinc-950/95 backdrop-blur-md py-3 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 border-b border-zinc-200/80 dark:border-zinc-800/80 mb-8 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 max-w-7xl mx-auto">
            {/* Sticky Horizontal Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className={`rounded-full px-4 py-2 text-xs font-black whitespace-nowrap transition-all shadow-sm ${
                  selectedCategory === "All"
                    ? "bg-tomato text-white shadow-tomato/20 scale-105"
                    : "bg-white text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                All ({MENU_ITEMS.length})
              </button>
              {MENU_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-full px-4 py-2 text-xs font-black whitespace-nowrap transition-all shadow-sm ${
                    selectedCategory === category
                      ? "bg-tomato text-white shadow-tomato/20 scale-105"
                      : "bg-white text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Pure Veg / Non-Veg / All Dietary Filter Toggle Switches with FSSAI Icons */}
            <div className="flex items-center gap-1.5 shrink-0 bg-white dark:bg-zinc-900 p-1 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm self-start md:self-auto">
              <button
                type="button"
                onClick={() => setDietFilter("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition-all ${
                  dietFilter === "all"
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                All
              </button>

              <button
                type="button"
                onClick={() => setDietFilter("veg")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-all ${
                  dietFilter === "veg"
                    ? "bg-green-600 text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-green-600"
                }`}
              >
                <DietaryBadge isVeg={true} size="sm" />
                <span>Pure Veg</span>
              </button>

              <button
                type="button"
                onClick={() => setDietFilter("non-veg")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-all ${
                  dietFilter === "non-veg"
                    ? "bg-red-700 text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-red-700"
                }`}
              >
                <DietaryBadge isVeg={false} size="sm" />
                <span>Non-Veg</span>
              </button>
            </div>
          </div>
        </div>

        {/* Results Count Banner */}
        <div className="flex items-center justify-between text-xs text-zinc-500 mb-6">
          <span>
            Showing <strong className="text-zinc-900 dark:text-white">{filteredItems.length}</strong> items
            {selectedCategory !== "All" && ` in ${selectedCategory}`}
            {dietFilter !== "all" && ` (${dietFilter === "veg" ? "Pure Veg" : "Non-Veg"})`}
          </span>
          {searchQuery && (
            <span>
              Matches for &ldquo;<strong>{searchQuery}</strong>&rdquo;
            </span>
          )}
        </div>

        {/* Menu Items Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-16 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 max-w-md mx-auto">
            <Pizza className="h-12 w-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              {dietFilter === "non-veg"
                ? "100% Pure Veg Kitchen"
                : "No matching items found"}
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              {dietFilter === "non-veg"
                ? "Pizza Khalo is a 100% Pure Vegetarian restaurant in Khalilabad. All our pizzas, snacks, and beverages are prepared in a dedicated vegetarian kitchen."
                : "Try adjusting your search query or switching categories."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setDietFilter("all");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200"
            >
              View Pure Veg Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const isAdded = quickAddedId === item.id;
              return (
                <div
                  key={item.id}
                  className="group flex flex-col justify-between rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-sm hover:shadow-lg hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-200"
                >
                  <div>
                    {/* Badge Row */}
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="flex items-center gap-2">
                        <DietaryBadge isVeg={item.isVeg} size="md" />
                        <span className="text-[11px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          {item.category}
                        </span>
                      </div>

                      {item.isCustomizable && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-cheese/15 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:text-cheese border border-cheese/30">
                          <SlidersHorizontal className="h-3 w-3" />
                          Customizable
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white group-hover:text-tomato transition-colors">
                      {item.name}
                    </h3>
                    <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  {/* Price & Action Row */}
                  <div className="mt-6 flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 block">
                        {item.isCustomizable ? "From" : "Price"}
                      </span>
                      <span className="text-xl font-black text-zinc-900 dark:text-white">
                        ₹{item.basePrice}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleItemAction(item)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-black shadow-sm transition-all active:scale-95 ${
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : item.isCustomizable
                          ? "bg-tomato text-white hover:bg-tomato-dark shadow-tomato/20"
                          : "bg-charcoal text-white dark:bg-white dark:text-charcoal hover:bg-zinc-800"
                      }`}
                    >
                      {isAdded ? (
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
              );
            })}
          </div>
        )}
      </div>

      {/* Pizza Customizer Modal */}
      <PizzaCustomizerModal
        item={modalItem}
        isOpen={Boolean(modalItem)}
        onClose={() => setModalItem(null)}
      />
    </section>
  );
}

