import Link from "next/link";
import { ClearCartOnSuccess } from "@/components/clear-cart-on-success";

export default async function Success({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;

  return (
    <div className="container page">
      <ClearCartOnSuccess />
      <section className="empty checkout-success" aria-labelledby="success-title">
        <p className="eyebrow">Order confirmed</p>
        <h1 id="success-title">Thank you for your order</h1>
        {order && (
          <p>
            Your order number is <strong>#{order}</strong>.
          </p>
        )}
        <p>
          You can check for updates from your account when order-history support
          is available.
        </p>
        <Link className="button button-primary" href="/products">
          Continue shopping
        </Link>
      </section>
    </div>
  );
}
