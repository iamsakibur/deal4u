import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { getCurrentUser } from "@/lib/session";

export default function Checkout() {
  return (
    <div className="mx-auto min-h-[60vh] w-[calc(100%_-_48px)] max-w-[1280px] py-[44px] pb-[76px] max-[800px]:w-[calc(100%_-_36px)]">
      <div className="mb-[26px] flex items-end justify-between gap-5 border-b border-line pb-[18px]">
        <div>
          <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand">
            Secure checkout
          </p>
          <h1 className="m-0 text-[clamp(30px,3.3vw,40px)] font-extrabold tracking-[-1.7px] leading-[1.15]">
            Complete your order
          </h1>
        </div>
      </div>
      <Suspense
        fallback={
          <p
            className="my-4 flex min-h-18.5 items-center gap-3 rounded-card border border-line bg-white px-5 py-[18px] font-semibold text-muted"
            role="status"
            aria-live="polite"
          >
            <span
              className="size-[18px] shrink-0 animate-spin rounded-full border-2 border-[#dce8de] border-t-brand"
              aria-hidden="true"
            />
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
      <p className="-mt-2 mb-5 text-muted">
        Signed in as <strong>{user.email}</strong>
      </p>
      <CheckoutForm />
    </>
  );
}
