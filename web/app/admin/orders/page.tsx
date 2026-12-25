import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Page } from "@/lib/types";
import { money } from "@/lib/format";
import { AdminStatusControl } from "@/features/admin/components/admin-status-control";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

type Order = {
  id: number;
  customer_name: string;
  customer_email: string;
  status: string;
  payment_method: string;
  payment_status: string;
  currency: string;
  total_minor: number;
  created_at: string;
};

export default function Orders() {
  return (
    <div className="grid min-w-0 gap-5">
      <AdminPageHeader
        title="Orders"
        description="Review purchases and keep customers informed as orders move through fulfillment."
      />
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
            Loading orders…
          </p>
        }
      >
        <OrderTable />
      </Suspense>
    </div>
  );
}

async function OrderTable() {
  const page = await api<Page<Order>>("/api/v1/admin/orders?limit=100", {}, true);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      {page.items.length ? (
        <>
          <div className="hidden overflow-x-auto min-[801px]:block">
            <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
              <thead className="bg-paper">
                <tr>
                  {["Order", "Customer", "Order status", "Payment", "Total"].map(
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
                {page.items.map((order) => (
                  <tr className="transition-colors hover:bg-[#fbfcfa]" key={order.id}>
                    <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-ink">
                      #{order.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="m-0 font-bold text-ink">
                        {order.customer_name}
                      </p>
                      <span className="text-xs text-muted">
                        {order.customer_email}
                      </span>
                    </td>
                    <td className="min-w-[160px] px-4 py-3.5">
                      <AdminStatusControl
                        path={`orders/${order.id}/status`}
                        field="status"
                        value={order.status}
                        options={[
                          "placed",
                          "processing",
                          "shipped",
                          "delivered",
                          "cancelled",
                        ]}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="block font-medium capitalize text-ink">
                        {order.payment_method === "cod"
                          ? "Cash on delivery"
                          : order.payment_method}
                      </span>
                      <span className="text-xs capitalize text-muted">
                        {order.payment_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-ink">
                      {money(order.total_minor, order.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 p-3 min-[801px]:hidden">
            {page.items.map((order) => (
              <article
                className="rounded-xl border border-line p-4"
                key={order.id}
              >
                <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                  <div className="min-w-0">
                    <p className="m-0 font-extrabold text-ink">
                      Order #{order.id}
                    </p>
                    <p className="mb-0 mt-1 break-all text-sm text-muted">
                      {order.customer_name} · {order.customer_email}
                    </p>
                  </div>
                  <strong className="shrink-0 text-right text-sm font-extrabold text-brand">
                    {money(order.total_minor, order.currency)}
                  </strong>
                </div>
                <div className="grid grid-cols-2 gap-3 py-3">
                  <div>
                    <p className="m-0 text-xs font-semibold text-muted">
                      Payment
                    </p>
                    <p className="mb-0 mt-1 text-sm font-medium capitalize text-ink">
                      {order.payment_method === "cod"
                        ? "Cash on delivery"
                        : order.payment_method}
                    </p>
                    <p className="mb-0 mt-0.5 text-xs capitalize text-muted">
                      {order.payment_status}
                    </p>
                  </div>
                  <div>
                    <p className="m-0 text-xs font-semibold text-muted">
                      Update status
                    </p>
                    <div className="mt-1">
                      <AdminStatusControl
                        path={`orders/${order.id}/status`}
                        field="status"
                        value={order.status}
                        options={[
                          "placed",
                          "processing",
                          "shipped",
                          "delivered",
                          "cancelled",
                        ]}
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <p className="m-0 px-5 py-10 text-center text-sm text-muted">
          No orders yet.
        </p>
      )}
    </div>
  );
}
