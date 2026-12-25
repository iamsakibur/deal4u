import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { getCategories } from "@/features/catalog/data";

export default function Categories() {
  return (
    <Container className="min-h-[60vh] pt-11 pb-[76px] max-sm:pt-[34px] max-sm:pb-[58px]">
      <div className="mb-[30px] flex items-end justify-between gap-5 border-b border-line pb-[18px] max-sm:mb-5 max-sm:items-start max-sm:flex-col">
        <div>
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">
            Explore the collection
          </p>
          <h1 className="m-0 text-[clamp(30px,3.3vw,40px)] leading-[1.15] font-extrabold tracking-[-1.7px] text-balance">
            Shop by category
          </h1>
        </div>
      </div>
      <Suspense
        fallback={
          <p className="animate-pulse text-sm text-muted" role="status" aria-live="polite">
            Loading categories…
          </p>
        }
      >
        <CategoryList />
      </Suspense>
    </Container>
  );
}

async function CategoryList() {
  const categories = await getCategories();
  if (!categories.length) {
    return (
      <div className="mx-auto mt-6 max-w-[820px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-12 text-center text-muted">
        <h2 className="mb-2.5 text-xl font-extrabold text-ink">No categories yet</h2>
        <p className="mb-5">Browse all products to see what’s available.</p>
        <Link className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand bg-brand px-[18px] py-2.5 font-bold text-white shadow-[0_6px_16px_#176b4524] transition hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]" href="/products">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      {categories.map((category) => (
        <Link className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#e1e8e1] bg-white px-[17px] text-[13px] font-semibold shadow-[0_3px_12px_#203c2608] transition hover:-translate-y-px hover:border-[#b7d0bc] hover:bg-[#edf5ee] hover:text-brand-dark max-sm:min-h-10 max-sm:px-[13px]" href={`/categories/${category.slug}`} key={category.id}>
          {category.name} →
        </Link>
      ))}
    </div>
  );
}
