"use client";

import { useEffect } from "react";
import { useCart } from "@/features/cart/components/cart-provider";

export function ClearCartOnSuccess() {
  const { clear, items } = useCart();

  useEffect(() => {
    if (items.length) clear();
  }, [clear, items.length]);

  return null;
}
