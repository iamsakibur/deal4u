"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { CartLine } from "@/lib/cart-types";

type CartContextValue = {
  items: CartLine[];
  count: number;
  subtotal: number;
  add: (line: Omit<CartLine, "quantity">) => void;
  setQty: (id: number, quantity: number) => void;
  remove: (id: number) => void;
  clear: () => void;
};

const STORAGE_KEY = "deal4u-cart";
const EMPTY_CART: CartLine[] = [];
const listeners = new Set<() => void>();
const Context = createContext<CartContextValue | null>(null);

let cartSnapshot: CartLine[] | null = null;
let initialized = false;

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;
  return (
    typeof item.product_id === "number" &&
    typeof item.slug === "string" &&
    typeof item.name === "string" &&
    typeof item.price_minor === "number" &&
    typeof item.currency === "string" &&
    typeof item.image_url === "string" &&
    typeof item.quantity === "number" &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0
  );
}

function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_CART;

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartLine) : EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

function getSnapshot(): CartLine[] {
  if (typeof window === "undefined") return EMPTY_CART;
  if (!initialized) {
    cartSnapshot = readCart();
    initialized = true;
  }
  return cartSnapshot ?? EMPTY_CART;
}

function getServerSnapshot(): CartLine[] {
  return EMPTY_CART;
}

function notifySubscribers() {
  listeners.forEach((listener) => listener());
}

function handleStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  cartSnapshot = readCart();
  initialized = true;
  notifySubscribers();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function updateCart(update: (items: CartLine[]) => CartLine[]) {
  const nextItems = update(getSnapshot());
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
  cartSnapshot = nextItems;
  initialized = true;
  notifySubscribers();
}

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      subtotal: items.reduce(
        (total, item) => total + item.price_minor * item.quantity,
        0,
      ),
      add(line) {
        updateCart((current) => {
          const existing = current.find(
            (item) => item.product_id === line.product_id,
          );
          if (existing) {
            return current.map((item) =>
              item.product_id === line.product_id
                ? { ...item, quantity: Math.min(99, item.quantity + 1) }
                : item,
            );
          }
          return [...current, { ...line, quantity: 1 }];
        });
      },
      setQty(id, quantity) {
        updateCart((current) =>
          quantity < 1
            ? current.filter((item) => item.product_id !== id)
            : current.map((item) =>
                item.product_id === id
                  ? { ...item, quantity: Math.min(99, quantity) }
                  : item,
              ),
        );
      },
      remove(id) {
        updateCart((current) =>
          current.filter((item) => item.product_id !== id),
        );
      },
      clear() {
        updateCart(() => EMPTY_CART);
      },
    }),
    [items],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useCart() {
  const value = useContext(Context);
  if (!value) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return value;
}
