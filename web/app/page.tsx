import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { getCategories, getProducts } from "@/features/catalog/data";
import { ProductGrid } from "@/features/catalog/components/product-grid";

export default function Home() {
  return (
    <Container>
      <section className="relative isolate mx-auto mt-[34px] mb-[44px] flex min-h-[clamp(280px,38vh,360px)] items-center overflow-hidden rounded-[30px] bg-[radial-gradient(circle_at_20%_100%,#92bb6b24_0,transparent_38%),linear-gradient(115deg,#102b1e_0%,#1b6544_100%)] p-[clamp(28px,3vw,44px)] text-white shadow-[0_24px_60px_#12372226] max-[800px]:mt-6 max-[800px]:mb-9 max-sm:mt-[14px] max-sm:mb-7 max-sm:block max-sm:min-h-0 max-sm:rounded-[23px] max-sm:px-[22px] max-sm:py-7">
        <div className="relative z-10 max-w-[600px] max-sm:max-w-[420px]">
          <span className="mb-2 inline-block text-[11px] font-extrabold tracking-[0.12em] text-[#c1dfce] uppercase">
            Everyday finds, made easy
          </span>
          <h1 className="mt-1 mb-[14px] max-w-[600px] text-[clamp(38px,4.8vw,60px)] leading-[1.02] font-extrabold tracking-[-3px] max-sm:mb-2.5 max-sm:text-[clamp(32px,9vw,40px)] max-sm:tracking-[-1.8px]">
            Good finds.
            <br />
            Better everyday.
          </h1>
          <p className="m-0 max-w-[490px] text-base leading-[1.75] text-[#d0e1d6] max-sm:text-sm max-sm:leading-[1.55]">
            Thoughtful essentials and everyday upgrades, all in one place.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-[22px] gap-y-[18px] max-sm:mt-[14px] max-sm:gap-x-4 max-sm:gap-y-2">
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-[23px] font-bold text-brand shadow-[0_8px_20px_#071a1033] transition hover:bg-[#f0f7f1] hover:text-brand-dark"
              href="/products"
            >
              Explore the collection
            </Link>
            <Link
              className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-white hover:text-[#d8ebdc]"
              href="/categories"
            >
              Browse categories <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className="absolute inset-0 z-0 bg-[#d9dfd2]" aria-hidden="true">
          <Image
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1100&q=85"
            alt=""
            fill
            priority
            sizes="(max-width: 800px) 100vw, 48vw"
            unoptimized
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#102b1ef5_0%,#102b1ee8_38%,#102b1e99_70%,#102b1e4d_100%)]" />
        </div>
      </section>
      <Suspense fallback={<ProductsFallback />}>
        <HomeProducts />
      </Suspense>
      <Suspense fallback={<CategoriesFallback />}>
        <HomeCategories />
      </Suspense>
    </Container>
  );
}

async function HomeCategories() {
  const categories = await getCategories();

  return (
    <section className="pb-[72px] max-sm:pb-[52px]">
      <div className="mb-6 flex items-end justify-between gap-4 max-sm:items-start">
        <h2 className="m-0 text-[clamp(24px,3vw,32px)] leading-[1.2] font-extrabold tracking-[-1px]">
          Shop by category
        </h2>
        <Link
          className="text-sm font-bold text-brand hover:text-brand-dark hover:underline hover:underline-offset-4 max-sm:max-w-[40%] max-sm:text-right max-sm:text-xs"
          href="/categories"
        >
          View all →
        </Link>
      </div>
      {categories.length ? (
        <div className="mt-5 flex flex-wrap gap-3 max-sm:gap-[9px]">
          {categories.map((category) => (
            <Link
              className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#e1e8e1] bg-white px-[17px] text-[13px] font-semibold shadow-[0_3px_12px_#203c2608] transition hover:-translate-y-px hover:border-[#b7d0bc] hover:bg-[#edf5ee] hover:text-brand-dark max-sm:min-h-10 max-sm:px-[13px]"
              href={`/categories/${category.slug}`}
              key={category.id}
            >
              {category.name}
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-muted">
          Categories are being added.{" "}
          <Link href="/products">Browse all products</Link> meanwhile.
        </p>
      )}
    </section>
  );
}

async function HomeProducts() {
  const page = await getProducts({ limit: 8 });

  return (
    <section className="pb-[72px] max-sm:pb-[52px]">
      <div className="mb-6 flex items-end justify-between gap-4 max-sm:items-start">
        <h2 className="m-0 text-[clamp(24px,3vw,32px)] leading-[1.2] font-extrabold tracking-[-1px]">
          Popular picks
        </h2>
        <Link
          className="text-sm font-bold text-brand hover:text-brand-dark hover:underline hover:underline-offset-4 max-sm:max-w-[40%] max-sm:text-right max-sm:text-xs"
          href="/products"
        >
          View all products →
        </Link>
      </div>
      <ProductGrid items={page.items} />
    </section>
  );
}

function CategoriesFallback() {
  return (
    <section className="pb-[72px] max-sm:pb-[52px]">
      <div className="mb-6 flex items-end justify-between gap-4 max-sm:items-start">
        <h2 className="m-0 text-[clamp(24px,3vw,32px)] leading-[1.2] font-extrabold tracking-[-1px]">
          Shop by category
        </h2>
        <Link
          className="text-sm font-bold text-brand hover:text-brand-dark hover:underline hover:underline-offset-4 max-sm:max-w-[40%] max-sm:text-right max-sm:text-xs"
          href="/categories"
        >
          View all →
        </Link>
      </div>
      <p
        className="animate-pulse text-sm text-muted"
        role="status"
        aria-live="polite"
      >
        Loading categories…
      </p>
    </section>
  );
}

function ProductsFallback() {
  return (
    <section className="pb-[72px] max-sm:pb-[52px]">
      <div className="mb-6 flex items-end justify-between gap-4 max-sm:items-start">
        <h2 className="m-0 text-[clamp(24px,3vw,32px)] leading-[1.2] font-extrabold tracking-[-1px]">
          Popular picks
        </h2>
        <Link
          className="text-sm font-bold text-brand hover:text-brand-dark hover:underline hover:underline-offset-4 max-sm:max-w-[40%] max-sm:text-right max-sm:text-xs"
          href="/products"
        >
          View all products →
        </Link>
      </div>
      <p
        className="animate-pulse text-sm text-muted"
        role="status"
        aria-live="polite"
      >
        Loading products…
      </p>
    </section>
  );
}
