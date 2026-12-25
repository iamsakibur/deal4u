import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { getCategories, getProducts } from "@/features/catalog/data";
import { ProductGrid } from "@/features/catalog/components/product-grid";

export const metadata: Metadata = { title: "All products" };

type ProductsProps = {
  searchParams: Promise<{ category?: string }>;
};

export default function Products({ searchParams }: ProductsProps) {
  return (
    <Container className="min-h-[60vh] pt-11 pb-[76px] max-sm:pt-[34px] max-sm:pb-[58px]">
      <div className="mb-[30px] flex items-end justify-between gap-5 border-b border-line pb-[18px] max-sm:mb-5 max-sm:items-start max-sm:flex-col">
        <div>
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">
            Discover
          </p>
          <h1 className="m-0 text-[clamp(30px,3.3vw,40px)] leading-[1.15] font-extrabold tracking-[-1.7px] text-balance">
            All products
          </h1>
        </div>
      </div>
      <Suspense
        fallback={
          <p className="animate-pulse text-sm text-muted" role="status" aria-live="polite">
            Loading products…
          </p>
        }
      >
        <ProductsResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function ProductsResults({ searchParams }: ProductsProps) {
  const { category } = await searchParams;
  const [page, categories] = await Promise.all([
    getProducts({ category, limit: 40 }),
    getCategories(),
  ]);

  return (
    <>
      <nav
        className="mb-5 flex flex-wrap gap-3"
        aria-label="Filter products by category"
      >
        <Link
          className={`inline-flex min-h-[42px] items-center justify-center rounded-full border px-[17px] text-[13px] font-semibold transition hover:-translate-y-px max-sm:min-h-10 max-sm:px-[13px] ${
            !category
              ? "border-brand bg-brand text-white hover:border-brand-dark hover:bg-brand-dark"
              : "border-[#e1e8e1] bg-white text-ink shadow-[0_3px_12px_#203c2608] hover:border-[#b7d0bc] hover:bg-[#edf5ee] hover:text-brand-dark"
          }`}
          href="/products"
          aria-current={!category ? "page" : undefined}
        >
          All products
        </Link>
        {categories.map((item) => (
          <Link
            className={`inline-flex min-h-[42px] items-center justify-center rounded-full border px-[17px] text-[13px] font-semibold transition hover:-translate-y-px max-sm:min-h-10 max-sm:px-[13px] ${
              category === item.slug
                ? "border-brand bg-brand text-white hover:border-brand-dark hover:bg-brand-dark"
                : "border-[#e1e8e1] bg-white text-ink shadow-[0_3px_12px_#203c2608] hover:border-[#b7d0bc] hover:bg-[#edf5ee] hover:text-brand-dark"
            }`}
            href={`/products?category=${encodeURIComponent(item.slug)}`}
            aria-current={category === item.slug ? "page" : undefined}
            key={item.id}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      <p className="mb-4 text-sm text-muted">
        {page.items.length} {page.items.length === 1 ? "item" : "items"}
      </p>
      <ProductGrid items={page.items} />
    </>
  );
}
