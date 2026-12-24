import type { Metadata } from "next";
import { Suspense } from "react";
import { getProducts } from "@/lib/data";
import { ProductGrid } from "@/components/product-grid";

export const metadata: Metadata = { title: "All products" };

type ProductsProps = {
  searchParams: Promise<{ category?: string }>;
};

export default function Products({ searchParams }: ProductsProps) {
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Discover</p>
          <h1 className="page-title">All products</h1>
        </div>
      </div>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading products…
          </p>
        }
      >
        <ProductsResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductsResults({ searchParams }: ProductsProps) {
  const { category } = await searchParams;
  const page = await getProducts({ category, limit: 40 });

  return (
    <>
      <p className="muted">{page.items.length} items</p>
      <ProductGrid items={page.items} />
    </>
  );
}
