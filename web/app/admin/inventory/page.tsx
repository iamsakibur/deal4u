import { Suspense } from "react";
import { api } from "@/lib/api";
import { AdminTable } from "@/components/admin-table";
import { InventoryAdjust } from "@/components/inventory-adjust";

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
    <div className="admin-content">
      <h1 className="page-title">Inventory</h1>
      <h2>Low stock</h2>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading inventory…
          </p>
        }
      >
        <LowStockProducts />
      </Suspense>
      <h2>Recent adjustments</h2>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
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
    return <p className="notice">No products are currently below the stock threshold.</p>;
  }

  return (
    <>
      {products.map((product) => (
        <div className="summary-card" key={product.id}>
          <b>{product.name}</b>{" "}
          <span className="muted">
            ({product.sku}) — {product.stock_quantity} left
          </span>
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
