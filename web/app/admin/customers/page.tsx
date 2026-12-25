import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Page } from "@/lib/types";
import { CustomerActiveControl } from "@/features/admin/components/admin-status-control";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

type Customer = {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  order_count: number;
  created_at: string;
};

export default function Customers() {
  return (
    <div className="grid min-w-0 gap-5">
      <AdminPageHeader
        title="Customers"
        description="Review customer accounts and manage account access."
      />
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
            Loading customers…
          </p>
        }
      >
        <CustomerTable />
      </Suspense>
    </div>
  );
}

async function CustomerTable() {
  const page = await api<Page<Customer>>(
    "/api/v1/admin/customers?limit=100",
    {},
    true,
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      {page.items.length ? (
        <>
          <div className="hidden overflow-x-auto min-[801px]:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
              <thead className="bg-paper">
                <tr>
                  {["Customer", "Email", "Orders", "Status", "Action"].map(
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
                {page.items.map((customer) => (
                  <tr className="transition-colors hover:bg-[#fbfcfa]" key={customer.id}>
                    <td className="px-4 py-3.5">
                      <p className="m-0 font-bold text-ink">{customer.name}</p>
                      <span className="text-xs text-muted">ID #{customer.id}</span>
                    </td>
                    <td className="px-4 py-3.5 text-ink">{customer.email}</td>
                    <td className="px-4 py-3.5 font-semibold text-ink">
                      {customer.order_count}
                    </td>
                    <td className="px-4 py-3.5">
                      <CustomerBadge active={customer.is_active} />
                    </td>
                    <td className="px-4 py-3.5">
                      <CustomerActiveControl
                        id={customer.id}
                        active={customer.is_active}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 p-3 min-[801px]:hidden">
            {page.items.map((customer) => (
              <article
                className="rounded-xl border border-line p-4"
                key={customer.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 break-words font-bold text-ink">
                      {customer.name}
                    </p>
                    <p className="mb-0 mt-1 break-all text-sm text-muted">
                      {customer.email}
                    </p>
                  </div>
                  <CustomerBadge active={customer.is_active} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <span className="text-sm text-muted">
                    {customer.order_count} orders · ID #{customer.id}
                  </span>
                  <CustomerActiveControl
                    id={customer.id}
                    active={customer.is_active}
                  />
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <p className="m-0 px-5 py-10 text-center text-sm text-muted">
          No customers yet.
        </p>
      )}
    </div>
  );
}

function CustomerBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-bold ${
        active ? "bg-brand-soft text-brand" : "bg-[#f1f2ef] text-[#667168]"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
