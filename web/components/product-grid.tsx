import Link from "next/link";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product-card";

export function ProductGrid({ items }: { items: Product[] }) {
  if (!items.length) {
    return (
      <div className="empty">
        <h2>No products found</h2>
        <p>Try another category or check back later.</p>
        <Link className="button button-primary" href="/categories">
          Browse categories
        </Link>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
