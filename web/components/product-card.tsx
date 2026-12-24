import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/types";
import { money } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link
        className="product-card-link"
        href={`/products/${product.slug}`}
        aria-label={`${product.name}, ${money(product.price_minor, product.currency)}${product.in_stock ? ", in stock" : ", out of stock"}`}
      >
        <div className="product-image">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 480px) 50vw, (max-width: 1050px) 33vw, 25vw"
              unoptimized
            />
          ) : (
            <span className="product-image-placeholder" aria-hidden="true">
              Deal4u
            </span>
          )}
          <span
            className={`product-availability ${product.in_stock ? "available" : "unavailable"}`}
          >
            {product.in_stock ? "In stock" : "Out of stock"}
          </span>
        </div>
        <div className="product-info">
          <h3>{product.name}</h3>
          <strong className="product-price">
            {money(product.price_minor, product.currency)}
          </strong>
        </div>
      </Link>
    </article>
  );
}
