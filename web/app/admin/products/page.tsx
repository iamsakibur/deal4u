import Link from "next/link";
import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Category, Page, Product } from "@/lib/types";
import { money } from "@/lib/format";
import { EditProductControl } from "@/components/edit-product-control";

type ProductSearchParams = { [key: string]: string | string[] | undefined };

export default function AdminProducts({
  searchParams,
}: {
  searchParams: Promise<ProductSearchParams>;
}) {
  return (
    <div className="admin-content">
      <div className="page-heading">
        <h1 className="page-title">Products</h1>
        <Link className="button button-primary" href="/admin/products/new">
          Add product
        </Link>
      </div>
      <p className="muted">
        Archived products are hidden from the storefront, but their order and
        inventory history is kept. Change the status to restore a product.
      </p>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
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

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {["ID", "Name", "SKU", "Price", "Stock", "Status", "Actions"].map(
              (label) => (
                <th key={label}>{label}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {page.items.length ? (
            page.items.map((product) => (
              <tr key={product.id}>
                <td>{product.id}</td>
                <td>{product.name}</td>
                <td>{product.sku ?? "—"}</td>
                <td>{money(product.price_minor, product.currency)}</td>
                <td>{product.stock_quantity ?? 0}</td>
                <td>{product.status ?? "—"}</td>
                <td>
                  <EditProductControl product={product} categories={categories} />
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="table-empty" colSpan={7}>
                No products yet. Add a product to get started.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {page.next_cursor && (
        <div className="table-pagination">
          <Link
            className="button"
            href={`/admin/products?cursor=${page.next_cursor}`}
          >
            Next page
          </Link>
        </div>
      )}
    </div>
  );
}
