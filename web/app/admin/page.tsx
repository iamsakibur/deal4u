import { Suspense } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

export default function Dashboard() {
  return (
    <div className="grid min-w-0 gap-6">
      <AdminPageHeader
        title="Dashboard"
        description="A quick overview of your store’s activity and operations."
      />
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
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
      <div className="grid grid-cols-4 gap-4 max-[1050px]:grid-cols-3 max-[800px]:grid-cols-2 max-sm:gap-2.5">
        {stats.map(([label, value]) => (
          <div
            className="group relative min-h-[118px] overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-soft transition-shadow hover:shadow-card max-sm:min-h-[102px] max-sm:p-3.5"
            key={label}
          >
            <span className="block text-xs font-bold text-muted">{label}</span>
            <strong className="mt-3 block text-[clamp(23px,3vw,30px)] font-extrabold tracking-[-1px] text-ink">
              {value}
            </strong>
          </div>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft max-sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="m-0 text-[11px] font-extrabold tracking-[0.12em] text-muted uppercase">
              Store performance
            </p>
            <h2 className="mb-0 mt-1 text-lg font-extrabold text-ink">
              Revenue
            </h2>
          </div>
          <strong className="text-[clamp(24px,4vw,32px)] font-extrabold tracking-[-1px] text-brand">
            {money(d.revenue_minor, d.currency)}
          </strong>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-base font-extrabold text-ink">Quick access</h2>
        <div className="grid grid-cols-3 gap-3 max-[800px]:grid-cols-2 max-[420px]:grid-cols-1">
          {[
            ["Manage products", "/admin/products", "Update listings, pricing and availability."],
            ["Review orders", "/admin/orders", "Track order status and customer purchases."],
            ["Manage inventory", "/admin/inventory", "Monitor stock and adjustment history."],
          ].map(([title, href, description]) => (
            <Link
              className="group rounded-2xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-[#c9dacb] hover:shadow-card"
              href={href}
              key={href}
            >
              <span className="block font-bold text-ink group-hover:text-brand">
                {title}
              </span>
              <span className="mt-1 block text-sm leading-5 text-muted">
                {description}
              </span>
              <span className="mt-3 inline-flex text-sm font-bold text-brand">
                Open <span className="ml-1" aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
