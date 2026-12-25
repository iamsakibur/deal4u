import Link from "next/link";
import Image from "next/image";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import type { Product } from "@/lib/types";
import { money } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-[#e5ebe5] bg-surface shadow-soft transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#dbe5dc] hover:shadow-[0_18px_38px_#1a40230f]">
      <Link
        className="flex flex-1 flex-col text-ink hover:text-ink"
        href={`/products/${product.slug}`}
        aria-label={`${product.name}, ${money(product.price_minor, product.currency)}${product.in_stock ? ", in stock" : ", out of stock"}`}
      >
        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-[#f7f8f4] to-[#edf2eb] text-[#829087]">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 480px) 50vw, (max-width: 1050px) 33vw, 25vw"
              unoptimized
              className="object-cover transition-transform duration-200 group-hover:scale-[1.04]"
            />
          ) : (
            <span className="grid h-full place-items-center text-[13px] font-extrabold lowercase tracking-[0.08em] text-[#a1ada3]" aria-hidden="true">
              Deal4u
            </span>
          )}
          <span
            className={`absolute left-3 top-3 rounded-full border border-white/70 px-2.5 py-1.5 text-[11px] font-bold shadow-[0_3px_10px_#213c2410] ${
              product.in_stock
                ? "bg-brand-soft text-brand"
                : "bg-[#f1f2ef] text-[#667168]"
            }`}
          >
            {product.in_stock ? "In stock" : "Out of stock"}
          </span>
        </div>
        <div className="grid flex-1 content-start gap-2.5 p-[18px] max-[420px]:gap-2 max-[420px]:p-3">
          <h3 className="m-0 min-h-0 text-[15px] leading-[1.4] font-bold max-[420px]:text-[13px]">
            {product.name}
          </h3>
          <strong className="text-[17px] font-extrabold tracking-[-0.3px] text-ink max-[420px]:text-[15px]">
            {money(product.price_minor, product.currency)}
          </strong>
        </div>
      </Link>
      <div className="px-[18px] pb-[18px] max-[420px]:px-3 max-[420px]:pb-3">
        <AddToCart product={product} compact />
      </div>
    </article>
  );
}
