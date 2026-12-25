import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Category, Page, Product } from "@/lib/types";
import { money } from "@/lib/format";
import { EditProductControl } from "@/features/admin/components/edit-product-control";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

const primaryActionClass =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-brand bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_#176b4524] transition hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]";

type ProductSearchParams = { [key: string]: string | string[] | undefined };

export default function AdminProducts({
  searchParams,
}: {
  searchParams: Promise<ProductSearchParams>;
}) {
  return (
    <div className="grid min-w-0 gap-5">
      <AdminPageHeader
        title="Products"
        description="Create listings and manage product details, status, and stock."
        action={
          <Link className={primaryActionClass} href="/admin/products/new">
            <span aria-hidden="true">+</span> Add product
          </Link>
        }
      />
      <p className="m-0 rounded-xl border border-[#dce8dd] bg-[#f3f7f2] px-4 py-3 text-sm leading-6 text-[#536057]">
        Archived products are hidden from the storefront, but their order and
        inventory history is kept. Change the status to restore a product.
      </p>
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-2xl border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
            Loading products…
          </p>
        }
      >
        <ProductTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductTable({
  searchParams,
}: {
  searchParams: Promise<ProductSearchParams>;
}) {
  const { cursor } = await searchParams;
  const query = new URLSearchParams({ limit: "100" });
  if (typeof cursor === "string") query.set("cursor", cursor);
  const [page, categories] = await Promise.all([
    api<Page<Product>>(`/api/v1/admin/products?${query}`, {}, true),
    api<Category[]>("/api/v1/admin/categories", {}, true),
  ]);
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      {page.items.length ? (
        <>
          <div className="hidden overflow-x-auto min-[801px]:block">
            <table className="w-full min-w-[940px] border-collapse text-left text-[13px]">
              <thead className="bg-paper">
                <tr>
                  {["Product", "Category", "SKU", "Price", "Stock", "Actions"].map(
                    (label) => (
                      <th
                        className="border-b border-line px-4 py-3.5 text-[11px] font-extrabold tracking-[0.07em] text-[#59675e] uppercase"
                        key={label}
                      >
                        {label}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {page.items.map((product) => (
                  <tr className="transition-colors hover:bg-[#fbfcfa]" key={product.id}>
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-[210px] items-center gap-3">
                        <ProductThumbnail product={product} size="desktop" />
                        <div className="min-w-0">
                          <p className="m-0 truncate font-bold text-ink">
                            {product.name}
                          </p>
                          <span className="text-xs text-muted">ID #{product.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {categoryNames.get(product.category_id) ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-muted">{product.sku ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink">
                      {money(product.price_minor, product.currency)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StockBadge quantity={product.stock_quantity ?? 0} />
                    </td>
                    <td className="min-w-[260px] px-4 py-3.5">
                      <EditProductControl
                        product={product}
                        categories={categories}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 p-3 min-[801px]:hidden">
            {page.items.map((product) => (
              <article
                className="rounded-2xl border border-line bg-white p-4 shadow-[0_3px_12px_#172e2008]"
                key={product.id}
              >
                <div className="flex items-start gap-3">
                  <ProductThumbnail product={product} size="mobile" />
                  <div className="min-w-0 flex-1">
                    <p className="mb-1 mt-0 break-words font-bold leading-5 text-ink">
                      {product.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted">#{product.id}</span>
                      <ProductStatusBadge status={product.status} />
                    </div>
                  </div>
                  <strong className="shrink-0 text-right text-sm font-extrabold text-brand">
                    {money(product.price_minor, product.currency)}
                  </strong>
                </div>
                <dl className="my-4 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line py-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted">Category</dt>
                    <dd className="mb-0 mt-1 break-words font-medium text-ink">
                      {categoryNames.get(product.category_id) ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">SKU</dt>
                    <dd className="mb-0 mt-1 break-words font-medium text-ink">
                      {product.sku ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Available stock</dt>
                    <dd className="mb-0 mt-1">
                      <StockBadge quantity={product.stock_quantity ?? 0} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Store status</dt>
                    <dd className="mb-0 mt-1">
                      <ProductStatusBadge status={product.status} />
                    </dd>
                  </div>
                </dl>
                <EditProductControl product={product} categories={categories} />
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="px-5 py-12 text-center">
          <h2 className="m-0 text-lg font-extrabold text-ink">
            No products yet
          </h2>
          <p className="mb-5 mt-2 text-sm text-muted">
            Add your first product to start building the catalog.
          </p>
          <Link className={primaryActionClass} href="/admin/products/new">
            Add product
          </Link>
        </div>
      )}
      {page.next_cursor && (
        <div className="flex justify-end border-t border-line p-3 sm:p-4">
          <Link
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:bg-brand-soft hover:text-brand"
            href={`/admin/products?cursor=${page.next_cursor}`}
          >
            Next page
          </Link>
        </div>
      )}
    </div>
  );
}

function ProductThumbnail({
  product,
  size,
}: {
  product: Product;
  size: "desktop" | "mobile";
}) {
  const dimensions =
    size === "mobile"
      ? "size-14 rounded-xl"
      : "size-12 rounded-lg";

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-line bg-paper ${dimensions}`}
    >
      {product.image_url ? (
        <Image
          src={product.image_url}
          alt=""
          fill
          sizes={size === "mobile" ? "56px" : "48px"}
          unoptimized
          className="object-cover"
        />
      ) : (
        <span className="grid h-full place-items-center text-[10px] font-bold text-muted">
          D4U
        </span>
      )}
    </div>
  );
}

function StockBadge({ quantity }: { quantity: number }) {
  const low = quantity <= 5;

  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-bold ${
        low
          ? "bg-[#fff4df] text-[#8a5b12]"
          : "bg-brand-soft text-brand"
      }`}
    >
      {quantity} {quantity === 1 ? "unit" : "units"}
    </span>
  );
}

function ProductStatusBadge({ status }: { status?: string }) {
  const appearance =
    status === "active"
      ? "bg-brand-soft text-brand"
      : status === "archived"
        ? "bg-[#f1f2ef] text-[#667168]"
        : "bg-[#fff4df] text-[#8a5b12]";

  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-bold capitalize ${appearance}`}
    >
      {status ?? "Draft"}
    </span>
  );
}
