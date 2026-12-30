import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getProduct } from "@/features/catalog/data";
import { money } from "@/lib/format";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import { ProductImage } from "@/features/catalog/components/product-image";
import type { Product } from "@/lib/types";
import { Container } from "@/components/ui/container";

type ProductDetailProps = { params: Promise<{ slug: string }> };

export default function ProductDetail({ params }: ProductDetailProps) {
  return (
    <Suspense
      fallback={
        <Container className="min-h-[60vh] animate-pulse pt-11 pb-[76px] text-sm text-muted max-sm:pt-[34px] max-sm:pb-[58px]" role="status" aria-live="polite">
          Loading product…
        </Container>
      }
    >
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: ProductDetailProps) {
  const { slug } = await params;
  let product: Product | null;
  try {
    product = await getProduct(slug);
    if (!product) notFound();
  } catch {
    notFound();
  }

  return (
    <Container className="min-h-[60vh] pt-11 pb-[76px] max-sm:pt-[34px] max-sm:pb-[58px]">
      <nav className="mb-[22px] flex flex-wrap items-center gap-[9px] text-[13px] text-muted" aria-label="Breadcrumb">
        <Link className="font-bold text-brand hover:text-brand-dark" href="/products">
          Products
        </Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-[min(60vw,520px)] truncate text-ink" aria-current="page">
          {product.name}
        </span>
      </nav>
      <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.95fr)_minmax(230px,0.65fr)] items-start gap-[clamp(20px,3vw,38px)] max-[1050px]:grid-cols-[minmax(0,1.1fr)_minmax(260px,0.9fr)] max-[1050px]:gap-7 max-sm:grid-cols-1 max-sm:gap-[26px]">
        <ProductImage src={product.image_url} alt={product.name} />
        <div className="min-w-0 py-2 max-[1050px]:col-start-2 max-sm:col-auto">
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">
            Deal4u selection
          </p>
          <h1 className="m-0 text-[clamp(30px,3.2vw,42px)] leading-[1.1] font-extrabold tracking-[-1.7px] [overflow-wrap:anywhere]">
            {product.name}
          </h1>
          {product.description && (
            <section className="mt-[22px] border-t border-line pt-[18px]">
              <h2 className="mb-2 text-sm font-extrabold tracking-[-0.1px]">
                About this product
              </h2>
              <p className="m-0 leading-[1.75] text-muted">{product.description}</p>
            </section>
          )}
        </div>
        <aside
          className="sticky top-28 rounded-[18px] border border-line bg-surface p-[22px] shadow-soft max-[1050px]:static max-[1050px]:col-start-2 max-sm:col-auto max-sm:p-5"
          aria-label="Purchase options"
        >
          <p className="mb-[14px] text-[clamp(26px,2.6vw,32px)] font-extrabold tracking-[-0.8px] text-brand">
            {money(product.price_minor, product.currency)}
          </p>
          <p
            className={`mb-[22px] inline-flex min-h-[34px] items-center gap-2 rounded-full px-3 py-[7px] text-xs font-bold ${
              product.in_stock
                ? "bg-brand-soft text-brand"
                : "bg-[#f1f2ef] text-[#667168]"
            }`}
            role="status"
          >
            <span className="size-[7px] rounded-full bg-current" aria-hidden="true" />
            {product.in_stock ? "Available" : "Currently unavailable"}
          </p>
          <AddToCart product={product} />
          <p className="mb-0 mt-3 text-center text-xs text-muted">
            Cash on delivery or online payment at checkout.
          </p>
        </aside>
      </div>
    </Container>
  );
}
