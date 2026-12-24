import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Page } from "@/lib/types";
import { money } from "@/lib/format";
import { AdminStatusControl } from "@/components/admin-status-control";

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
    <div className="admin-content">
      <h1 className="page-title">Orders</h1>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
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
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {["Order", "Customer", "Status", "Payment", "Total"].map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {page.items.length ? (
            page.items.map((order) => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>
                  {order.customer_name}
                  <br />
                  <small>{order.customer_email}</small>
                </td>
                <td>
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
                <td>
                  {order.payment_method} / {order.payment_status}
                </td>
                <td>{money(order.total_minor, order.currency)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="table-empty" colSpan={5}>
                No orders yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
