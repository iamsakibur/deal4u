"use client";

import { useEffect } from "react";
import { useCart } from "@/components/cart-provider";

export function ClearCartOnSuccess() {
  const { clear, items } = useCart();

  useEffect(() => {
    if (items.length) clear();
  }, [clear, items.length]);

  return null;
}
