"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { MenuItem, SizeModifier, CrustModifier, ToppingModifier } from "@/data/khalilabad-config";
import { GST_RATE, CGST_RATE, SGST_RATE } from "@/data/khalilabad-config";

// --------------- Types ---------------

export interface CartItemModifiers {
  size?: SizeModifier;
  crust?: CrustModifier;
  toppings?: ToppingModifier[];
}

export interface CartItem {
  cartId: string; // unique per cart line (item + modifiers combo)
  menuItem: MenuItem;
  modifiers: CartItemModifiers;
  quantity: number;
  unitPrice: number; // basePrice + modifier extras
}

interface CartState {
  items: CartItem[];
  addItem: (menuItem: MenuItem, modifiers?: CartItemModifiers) => void;
  removeItem: (cartId: string) => void;
  updateQuantity: (cartId: string, quantity: number) => void;
  clearCart: () => void;
  // Derived
  subtotal: () => number;
  cgst: () => number;
  sgst: () => number;
  totalGST: () => number;
  grandTotal: () => number;
  itemCount: () => number;
}

// --------------- Helpers ---------------

function calcUnitPrice(menuItem: MenuItem, modifiers?: CartItemModifiers): number {
  let price = menuItem.basePrice;
  if (modifiers?.size) price += modifiers.size.extraPrice;
  if (modifiers?.crust) price += modifiers.crust.extraPrice;
  if (modifiers?.toppings) {
    price += modifiers.toppings.reduce((sum, t) => sum + t.extraPrice, 0);
  }
  return price;
}

function makeCartId(menuItem: MenuItem, modifiers?: CartItemModifiers): string {
  const parts = [menuItem.id];
  if (modifiers?.size) parts.push(`s:${modifiers.size.label}`);
  if (modifiers?.crust) parts.push(`c:${modifiers.crust.label}`);
  if (modifiers?.toppings?.length) {
    parts.push(`t:${modifiers.toppings.map((t) => t.label).sort().join(",")}`);
  }
  return parts.join("|");
}

// --------------- Store ---------------

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (menuItem, modifiers) => {
        const cartId = makeCartId(menuItem, modifiers);
        const unitPrice = calcUnitPrice(menuItem, modifiers);

        set((state) => {
          const existing = state.items.find((i) => i.cartId === cartId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.cartId === cartId ? { ...i, quantity: i.quantity + 1 } : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { cartId, menuItem, modifiers: modifiers ?? {}, quantity: 1, unitPrice },
            ],
          };
        });
      },

      removeItem: (cartId) =>
        set((state) => ({ items: state.items.filter((i) => i.cartId !== cartId) })),

      updateQuantity: (cartId, quantity) => {
        const clamped = Math.min(25, Math.floor(quantity));
        set((state) => {
          if (clamped <= 0) {
            return { items: state.items.filter((i) => i.cartId !== cartId) };
          }
          return {
            items: state.items.map((i) =>
              i.cartId === cartId ? { ...i, quantity: clamped } : i
            ),
          };
        });
      },

      clearCart: () => set({ items: [] }),

      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),

      cgst: () => Math.round(get().subtotal() * CGST_RATE),
      sgst: () => Math.round(get().subtotal() * SGST_RATE),
      totalGST: () => Math.round(get().subtotal() * GST_RATE),

      grandTotal: () => get().subtotal() + get().totalGST(),

      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: "pizza-khalo-cart",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
    }
  )
);

