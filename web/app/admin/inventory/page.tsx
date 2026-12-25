import { Suspense } from "react";
import { api } from "@/lib/api";
import { AdminTable } from "@/features/admin/components/admin-table";
import { InventoryAdjust } from "@/features/admin/components/inventory-adjust";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

type LowStockProduct = {
  id: number;
  name: string;
  sku: string;
  stock_quantity: number;
  status: string;
};

type Adjustment = {
  id: number;
  product_id: number;
  product_name: string;
  previous_quantity: number;
  change_quantity: number;
  new_quantity: number;
  reason: string;
  created_at: string;
};

export default function Inventory() {
  return (
    <div className="grid min-w-0 gap-5">
      <AdminPageHeader
        title="Inventory"
        description="Monitor low-stock products and record adjustments with a clear audit trail."
      />
      <h2 className="mb-0 mt-1 text-lg font-extrabold tracking-[-0.3px] text-ink">
        Low stock
      </h2>
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-2xl border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
            Loading inventory…
          </p>
        }
      >
        <LowStockProducts />
      </Suspense>
      <h2 className="mb-0 mt-4 text-lg font-extrabold tracking-[-0.3px] text-ink">
        Recent adjustments
      </h2>
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-2xl border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
            Loading adjustments…
          </p>
        }
      >
        <RecentAdjustments />
      </Suspense>
    </div>
  );
}

async function LowStockProducts() {
  const products = await api<LowStockProduct[]>(
    "/api/v1/admin/products/low-stock?threshold=5",
    {},
    true,
  );
  if (!products.length) {
    return (
      <p className="m-0 rounded-xl border border-line bg-white px-4 py-5 text-sm text-muted">
        No products are currently below the stock threshold.
      </p>
    );
  }

  return (
    <>
      {products.map((product) => (
        <div
          className="rounded-2xl border border-[#f0dfbb] bg-white p-4 shadow-soft sm:p-5"
          key={product.id}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <b className="break-words text-ink">{product.name}</b>
              <p className="mb-0 mt-1 text-sm text-muted">
                SKU {product.sku} · Status: {product.status}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#fff4df] px-3 py-1 text-xs font-bold text-[#8a5b12]">
              {product.stock_quantity} left
            </span>
          </div>
          <InventoryAdjust id={product.id} />
        </div>
      ))}
    </>
  );
}

async function RecentAdjustments() {
  const adjustments = await api<Adjustment[]>(
    "/api/v1/admin/inventory/adjustments?limit=50",
    {},
    true,
  );
  return (
    <>
      <AdminTable
        headers={["Product", "Previous", "Change", "New", "Reason"]}
        rows={adjustments.map((adjustment) => [
          adjustment.product_name,
          adjustment.previous_quantity,
          adjustment.change_quantity,
          adjustment.new_quantity,
          adjustment.reason,
        ])}
      />
    </>
  );
}
