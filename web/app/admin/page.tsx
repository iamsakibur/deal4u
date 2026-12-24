import { Suspense } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";

export default function Dashboard() {
  return (
    <div className="admin-content">
      <div>
        <p className="eyebrow">Administration</p>
        <h1 className="page-title">Dashboard</h1>
      </div>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading dashboard…
          </p>
        }
      >
        <DashboardData />
      </Suspense>
    </div>
  );
}

async function DashboardData() {
  const d = await api<AdminOverview>("/api/v1/admin/dashboard", {}, true);
  const stats: [string, number][] = [
    ["Products", d.product_count],
    ["Customers", d.customer_count],
    ["Orders", d.order_count],
    ["Pending payment", d.pending_order_count],
    ["Low stock", d.low_stock_count],
  ];

  return (
    <>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <h2>Revenue</h2>
      <div className="summary-row">
        <b>{d.currency}</b>
        <strong>{money(d.revenue_minor, d.currency)}</strong>
      </div>
    </>
  );
}
