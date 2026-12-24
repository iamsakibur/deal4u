import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";

export default function Account() {
  return (
    <div className="container page">
      <h1 className="page-title">My account</h1>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading account…
          </p>
        }
      >
        <AccountDetails />
      </Suspense>
    </div>
  );
}

async function AccountDetails() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <div className="summary-card account-card">
        <p>
          <b>Name:</b> {user.name}
        </p>
        <p>
          <b>Email:</b> {user.email}
        </p>
        <p>
          <b>Account type:</b> {user.role}
        </p>
        <p>
          <b>Status:</b> {user.is_active ? "Active" : "Inactive"}
        </p>
      </div>
      <section className="account-orders">
        <h2>Order history</h2>
        <p className="notice">
          The current Go API snapshot does not expose a customer order-history
          endpoint. The UI will connect here once `GET /api/v1/me/orders` is
          added; no sample or fabricated orders are shown.
        </p>
      </section>
    </>
  );
}
