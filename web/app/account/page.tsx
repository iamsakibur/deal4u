import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";

export default function Account() {
  return (
    <div className="mx-auto min-h-[60vh] w-[calc(100%_-_48px)] max-w-[1280px] py-[44px] pb-[76px] max-[800px]:w-[calc(100%_-_36px)]">
      <h1 className="mb-6 border-b border-line pb-[18px] text-[clamp(30px,3.3vw,40px)] font-extrabold tracking-[-1.7px] leading-[1.15]">
        My account
      </h1>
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
      <div className="mt-6 w-full max-w-[600px] rounded-[20px] border border-line bg-white p-5 shadow-card">
        <p className="mb-3">
          <b>Name:</b> {user.name}
        </p>
        <p className="mb-3">
          <b>Email:</b> {user.email}
        </p>
        <p className="mb-3">
          <b>Account type:</b> {user.role}
        </p>
        <p className="mb-0">
          <b>Status:</b> {user.is_active ? "Active" : "Inactive"}
        </p>
      </div>
      <section className="mt-[35px]">
        <h2 className="mb-3 text-xl font-extrabold tracking-[-0.5px]">
          Order history
        </h2>
        <p className="max-w-[800px] rounded-[10px] border border-[#dce8dd] bg-[#f3f7f2] p-[14px_16px] text-sm leading-[1.55] text-[#536057]">
          The current Go API snapshot does not expose a customer order-history
          endpoint. The UI will connect here once `GET /api/v1/me/orders` is
          added; no sample or fabricated orders are shown.
        </p>
      </section>
    </>
  );
}
