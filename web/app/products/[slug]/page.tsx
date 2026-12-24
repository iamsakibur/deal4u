import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getProduct } from "@/lib/data";
import { money } from "@/lib/format";
import { AddToCart } from "@/components/add-to-cart";
import type { Product } from "@/lib/types";

type ProductDetailProps = { params: Promise<{ slug: string }> };

export default function ProductDetail({ params }: ProductDetailProps) {
  return (
    <Suspense
      fallback={
        <div className="container page loading-state" role="status" aria-live="polite">
          Loading product…
        </div>
      }
    >
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: ProductDetailProps) {
  const { slug } = await params;
  let product: Product;
  try {
    product = await getProduct(slug);
  } catch {
    notFound();
  }

  return (
    <div className="container page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/products">Products</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="detail-grid">
        <div className="detail-image">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 760px) 100vw, 50vw"
              unoptimized
            />
          ) : (
            <span>No image</span>
          )}
        </div>
        <div className="detail-copy">
          <p className="eyebrow">Deal4u product</p>
          <h1>{product.name}</h1>
          <p className="price">{money(product.price_minor, product.currency)}</p>
          <p className="muted">{product.description}</p>
          <p className={product.in_stock ? "stock" : "muted"}>
            {product.in_stock ? "Available" : "Currently unavailable"}
          </p>
          <AddToCart product={product} />
        </div>
      </div>
    </div>
  );
}
