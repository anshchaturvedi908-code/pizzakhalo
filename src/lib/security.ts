// ============================================================
// Pizza Khalo — Shared Security, Validation & Authoritative Pricing Helpers
// ============================================================

import {
  INITIAL_MENU_ITEMS,
  PIZZA_SIZES,
  PIZZA_CRUSTS,
  PIZZA_TOPPINGS,
  CGST_RATE,
  SGST_RATE,
} from "@/data/khalilabad-config";
import type {
  CartItem,
  OrderType,
  BillBreakdown,
  PizzaTopping,
} from "@/types/restaurant";

export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const TOKEN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a cryptographically strong random alphanumeric identifier (e.g. PK-8F4K2M9A)
 * using Web Crypto CSPRNG instead of predictable Math.random().
 */
export function generateSecureId(prefix: string, length = 8): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < length; i++) {
    suffix += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

/**
 * Sanitizes text input by trimming whitespace, stripping control characters,
 * and capping maximum length to prevent oversized payload abuse.
 */
export function sanitizeText(value: unknown, maxLength = 200): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Masks an Indian phone number for public tracking views (e.g. "******3210").
 */
export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "**********";
  return `${"*".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

/**
 * Masks a street delivery address while preserving general area context.
 */
export function maskAddress(address?: string): string | undefined {
  if (!address) return undefined;
  const trimmed = address.trim();
  if (trimmed.length <= 6) return "******";
  return `${"*".repeat(Math.min(10, trimmed.length - 6))}${trimmed.slice(-6)}`;
}

export type ItemOverrideMap = Record<
  string,
  { inStock?: boolean; customPrice?: number }
>;

/**
 * Re-computes canonical CartItems from authoritative catalog definitions & active overrides.
 * Completely ignores any client-submitted `unitPrice` or tampered modifier prices.
 */
export function recomputeAuthoritativeCart(
  rawItems: CartItem[],
  itemOverrides: ItemOverrideMap = {}
): { valid: true; items: CartItem[] } | { valid: false; error: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { valid: false, error: "Cart cannot be empty." };
  }
  if (rawItems.length > 50) {
    return { valid: false, error: "Too many distinct line items in a single order." };
  }

  const verifiedItems: CartItem[] = [];

  for (const raw of rawItems) {
    const itemId = raw?.menuItem?.id;
    if (typeof itemId !== "string") {
      return { valid: false, error: "Invalid menu item reference." };
    }

    const catalogItem = INITIAL_MENU_ITEMS.find((m) => m.id === itemId);
    if (!catalogItem) {
      return { valid: false, error: `Unknown menu item: ${itemId}` };
    }

    const override = itemOverrides[itemId];
    if (override?.inStock === false || catalogItem.isAvailable === false) {
      return { valid: false, error: `${catalogItem.name} is currently out of stock.` };
    }

    const qty = Number(raw.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 25) {
      return {
        valid: false,
        error: `Invalid quantity for ${catalogItem.name}. Must be between 1 and 25.`,
      };
    }

    const basePrice =
      typeof override?.customPrice === "number" && override.customPrice > 0
        ? override.customPrice
        : catalogItem.basePrice;

    let unitPrice = basePrice;

    // Resolve authoritative modifiers if item is customizable
    let verifiedSize = undefined;
    let verifiedCrust = undefined;
    const verifiedToppings: PizzaTopping[] = [];

    if (catalogItem.isCustomizable) {
      if (raw.selectedSize?.id || raw.selectedSize?.name) {
        const sizeMatch = PIZZA_SIZES.find(
          (s) => s.id === raw.selectedSize?.id || s.name === raw.selectedSize?.name
        );
        if (!sizeMatch) {
          return { valid: false, error: "Invalid pizza size modifier." };
        }
        verifiedSize = sizeMatch;
        unitPrice += sizeMatch.extraPrice;
      }

      if (raw.selectedCrust?.id || raw.selectedCrust?.name) {
        const crustMatch = PIZZA_CRUSTS.find(
          (c) => c.id === raw.selectedCrust?.id || c.name === raw.selectedCrust?.name
        );
        if (!crustMatch) {
          return { valid: false, error: "Invalid pizza crust modifier." };
        }
        verifiedCrust = crustMatch;
        unitPrice += crustMatch.extraPrice;
      }

      if (Array.isArray(raw.selectedToppings) && raw.selectedToppings.length > 0) {
        const seenToppings = new Set<string>();
        for (const t of raw.selectedToppings) {
          const topMatch = PIZZA_TOPPINGS.find(
            (p) => p.id === t?.id || p.name === t?.name
          );
          if (!topMatch) {
            return { valid: false, error: "Invalid topping modifier." };
          }
          if (!seenToppings.has(topMatch.id)) {
            seenToppings.add(topMatch.id);
            verifiedToppings.push(topMatch);
            unitPrice += topMatch.extraPrice;
          }
        }
      }
    }

    const sizeKey = verifiedSize?.name || verifiedSize?.label || "Regular";
    const crustKey = verifiedCrust?.name || verifiedCrust?.label || "Hand Tossed";
    const toppingsKey =
      verifiedToppings.length > 0
        ? verifiedToppings
            .map((t) => t.name)
            .sort()
            .join(",")
        : "no-toppings";

    verifiedItems.push({
      cartItemId: `${catalogItem.id}__${sizeKey}__${crustKey}__${toppingsKey}`,
      menuItem: { ...catalogItem, basePrice },
      selectedSize: verifiedSize,
      selectedCrust: verifiedCrust,
      selectedToppings: verifiedToppings,
      unitPrice,
      quantity: qty,
    });
  }

  return { valid: true, items: verifiedItems };
}

/**
 * Authoritative financial calculation for subtotal, coupon discount, GST, and delivery fee.
 */
export function computeAuthoritativeBill(
  items: CartItem[],
  orderType: OrderType,
  appliedCoupon: string | null | undefined
): BillBreakdown {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  let discount = 0;
  const code = appliedCoupon?.trim().toUpperCase() || null;
  if (code === "KHALILABAD20" && subtotal >= 299) {
    discount = Math.min(100, Math.round(subtotal * 0.2));
  } else if (code === "FIRSTPIZZA" && subtotal >= 399) {
    discount = 75;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const cgst = Math.round(discountedSubtotal * CGST_RATE);
  const sgst = Math.round(discountedSubtotal * SGST_RATE);
  const totalGST = cgst + sgst;

  let deliveryFee = 0;
  if (orderType === "delivery" && subtotal > 0 && subtotal < 499) {
    deliveryFee = 30;
  }

  const grandTotal = Math.round(discountedSubtotal + totalGST + deliveryFee);

  return {
    subtotal,
    discount,
    discountedSubtotal,
    cgst,
    sgst,
    totalGST,
    deliveryFee,
    grandTotal,
  };
}
