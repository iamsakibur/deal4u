import Link from "next/link";
import { ClearCartOnSuccess } from "@/features/cart/components/clear-cart-on-success";

const primaryLinkClassName =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] text-center font-bold leading-[1.2] text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]";

export default async function Success({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;

  return (
    <div className="mx-auto min-h-[60vh] w-[calc(100%_-_48px)] max-w-[1280px] py-[44px] pb-[76px] max-[800px]:w-[calc(100%_-_36px)]">
      <ClearCartOnSuccess />
      <section
        className="mx-auto mt-6 max-w-[680px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-[clamp(36px,6vw,64px)] text-center text-muted"
        aria-labelledby="success-title"
      >
        <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand">
          Order confirmed
        </p>
        <h1
          className="mb-2.5 text-[clamp(23px,3vw,30px)] font-extrabold tracking-[-0.7px] text-ink"
          id="success-title"
        >
          Thank you for your order
        </h1>
        {order && (
          <p className="mb-5 text-ink">
            Your order number is <strong>#{order}</strong>.
          </p>
        )}
        <p className="mb-5">
          You can check for updates from your account when order-history support
          is available.
        </p>
        <Link
          className={`mt-2.5 ${primaryLinkClassName}`}
          href="/products"
        >
          Continue shopping
        </Link>
      </section>
    </div>
  );
}
