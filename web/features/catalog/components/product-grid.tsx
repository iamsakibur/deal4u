import Link from "next/link";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/features/catalog/components/product-card";

export function ProductGrid({ items }: { items: Product[] }) {
  if (!items.length) {
    return (
      <div className="mx-auto mt-6 max-w-[820px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-12 text-center text-muted">
        <h2 className="mb-2.5 text-xl font-extrabold text-ink">No products found</h2>
        <p className="mb-5">Try another category or check back later.</p>
        <Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand bg-brand px-[18px] py-2.5 font-bold text-white shadow-[0_6px_16px_#176b4524] transition hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]" href="/categories">
          Browse categories
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-5 max-[1050px]:grid-cols-3 max-[800px]:grid-cols-2 max-[800px]:gap-[15px] max-[340px]:grid-cols-1">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
