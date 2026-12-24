import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getCurrentUser } from "@/lib/session";

export default function Checkout() {
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Secure checkout</p>
          <h1 className="page-title">Complete your order</h1>
        </div>
      </div>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Checking sign-in…
          </p>
        }
      >
        <CheckoutDetails />
      </Suspense>
    </div>
  );
}

async function CheckoutDetails() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  return (
    <>
      <p className="checkout-signed-in">
        Signed in as <strong>{user.email}</strong>
      </p>
      <CheckoutForm />
    </>
  );
}
