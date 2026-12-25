"use client";

import { useSyncExternalStore } from "react";
import { useCart } from "@/features/cart/components/cart-provider";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function CartCount() {
  const { count } = useCart();
  const hydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  return (
    <span className="ml-1 inline-grid h-[21px] min-w-[21px] place-items-center rounded-full bg-brand-soft px-[5px] text-[11px] font-extrabold text-brand">
      {hydrated ? count : 0}
    </span>
  );
}
