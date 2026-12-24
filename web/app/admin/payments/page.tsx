import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Page } from "@/lib/types";
import { AdminTable } from "@/components/admin-table";
import { money } from "@/lib/format";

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
    <div className="admin-content">
      <h1 className="page-title">Payments</h1>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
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
        payment.status,
      ])}
    />
  );
}
