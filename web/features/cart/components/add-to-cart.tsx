"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useCart } from "@/features/cart/components/cart-provider";
import type { CartLine } from "@/lib/cart-types";
import type { Product } from "@/lib/types";

function cartLine(product: Product): Omit<CartLine, "quantity"> {
  return {
    product_id: product.id,
    slug: product.slug,
    name: product.name,
    price_minor: product.price_minor,
    currency: product.currency,
    image_url: product.image_url,
  };
}

export function AddToCart({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    [],
  );

  function handleAdd() {
    add(cartLine(product));
    setAdded(true);

    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => {
      setAdded(false);
      feedbackTimer.current = null;
    }, 2500);
  }

  return (
    <div className="grid gap-2">
      <Button
        className="w-full cursor-pointer disabled:cursor-not-allowed"
        size={compact ? "compact" : "default"}
        disabled={!product.in_stock}
        onClick={handleAdd}
        type="button"
      >
        {product.in_stock ? "Add to cart" : "Out of stock"}
      </Button>
      {added && (
        <p className="m-0 text-center text-xs leading-[1.4] text-brand" role="status" aria-live="polite">
          {product.name} added.{" "}
          <Link className="font-bold underline underline-offset-2" href="/cart">
            View cart
          </Link>
        </p>
      )}
    </div>
  );
}
