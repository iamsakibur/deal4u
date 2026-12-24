import { Suspense } from "react";
import { api } from "@/lib/api";
import type { Page } from "@/lib/types";
import { CustomerActiveControl } from "@/components/admin-status-control";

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
    <div className="admin-content">
      <h1 className="page-title">Customers</h1>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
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
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {["ID", "Name", "Email", "Orders", "Status", "Action"].map(
              (label) => (
                <th key={label}>{label}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {page.items.length ? (
            page.items.map((customer) => (
              <tr key={customer.id}>
                <td>{customer.id}</td>
                <td>{customer.name}</td>
                <td>{customer.email}</td>
                <td>{customer.order_count}</td>
                <td>{customer.is_active ? "Active" : "Inactive"}</td>
                <td>
                  <CustomerActiveControl
                    id={customer.id}
                    active={customer.is_active}
                  />
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="table-empty" colSpan={6}>
                No customers yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
