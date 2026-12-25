import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Page } from "@/lib/types";
import { AdminTable } from "@/features/admin/components/admin-table";
import { money } from "@/lib/format";
import { AdminPageHeader } from "@/features/admin/components/admin-page-header";

type Payment = {
  id: number;
  order_id: number;
  customer_name: string;
  transaction_id: string;
  provider: string;
  amount_minor: number;
  currency: string;
  status: string;
  created_at: string;
};

export default function Payments() {
  return (
    <div className="grid min-w-0 gap-5">
      <AdminPageHeader
        title="Payments"
        description="Track payment records, transaction references, and order totals."
      />
      <Suspense
        fallback={
          <p className="my-4 flex min-h-18.5 items-center gap-3 rounded-2xl border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
            Loading payments…
          </p>
        }
      >
        <PaymentTable />
      </Suspense>
    </div>
  );
}

async function PaymentTable() {
  const page = await api<Page<Payment>>(
    "/api/v1/admin/payments?limit=100",
    {},
    true,
  );

  return (
    <AdminTable
      headers={[
        "Payment",
        "Order",
        "Customer",
        "Transaction",
        "Amount",
        "Status",
      ]}
      rows={page.items.map((payment) => [
        payment.id,
        payment.order_id,
        payment.customer_name,
        payment.transaction_id,
        money(payment.amount_minor, payment.currency),
        <span
          key={payment.id}
          className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-[11px] font-bold capitalize ${
            ["paid", "succeeded", "complete", "completed"].includes(
              payment.status.toLowerCase(),
            )
              ? "bg-brand-soft text-brand"
              : ["failed", "cancelled"].includes(payment.status.toLowerCase())
                ? "bg-[#fff1ed] text-[#a33d2b]"
                : "bg-[#fff4df] text-[#8a5b12]"
          }`}
        >
          {payment.status}
        </span>,
      ])}
    />
  );
}
