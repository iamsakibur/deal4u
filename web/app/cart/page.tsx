"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/features/cart/components/cart-provider";
import { money } from "@/lib/format";

const primaryLinkClassName =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] text-center font-bold leading-[1.2] text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]";

export default function CartPage() {
  const { items, subtotal, setQty, remove } = useCart();

  return (
    <div className="mx-auto min-h-[60vh] w-[calc(100%_-_48px)] max-w-[1280px] py-[44px] pb-[76px] max-[800px]:w-[calc(100%_-_36px)]">
      <div className="mb-[26px] flex items-end justify-between gap-5 border-b border-line pb-[18px]">
        <div>
          <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand">
            Your selection
          </p>
          <h1 className="m-0 text-[clamp(30px,3.3vw,40px)] font-extrabold tracking-[-1.7px] leading-[1.15]">
            Your cart
          </h1>
        </div>
      </div>
      {!items.length ? (
        <div className="mx-auto mt-6 max-w-[820px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-[clamp(36px,6vw,64px)] text-center text-muted">
          <h2 className="mb-2.5 text-[clamp(23px,3vw,30px)] font-extrabold tracking-[-0.7px] text-ink">
            Your cart is empty
          </h2>
          <p className="mb-5">Find something you love.</p>
          <Link className={`mt-1 ${primaryLinkClassName}`} href="/products">
            Browse products
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 items-start gap-6 min-[801px]:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
          <section
            className="rounded-[20px] border border-line bg-white px-5 shadow-card"
            aria-label="Items in your cart"
          >
            {items.map((item) => (
              <div
                className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 border-b border-line py-4 last:border-0 min-[641px]:grid-cols-[90px_minmax(0,1fr)_auto] min-[641px]:gap-4"
                key={item.product_id}
              >
                {item.image_url ? (
                  <Image
                    className="size-16 rounded-xl border border-[#edf0ec] bg-paper object-cover min-[641px]:size-[90px]"
                    src={item.image_url}
                    alt=""
                    width={90}
                    height={90}
                    unoptimized
                  />
                ) : (
                  <div
                    className="size-16 rounded-xl border border-[#edf0ec] bg-paper min-[641px]:size-[90px]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <b className="font-bold">{item.name}</b>
                  <p className="my-[5px] mb-[9px] text-muted">
                    {money(item.price_minor, item.currency)}
                  </p>
                  <label>
                    <span className="sr-only">Quantity for {item.name}</span>
                    <input
                      aria-label={`Quantity for ${item.name}`}
                      className="min-h-10 w-[76px] rounded-lg border border-line bg-white px-[9px] py-[7px]"
                      type="number"
                      min="1"
                      max="99"
                      value={item.quantity}
                      onChange={(event) =>
                        setQty(
                          item.product_id,
                          Math.min(
                            99,
                            Math.max(1, Number(event.target.value) || 1),
                          ),
                        )
                      }
                    />
                  </label>
                </div>
                <button
                  className="col-start-2 row-start-2 min-h-10 cursor-pointer rounded-[9px] border-0 bg-transparent px-[10px] py-2 text-red-800 hover:bg-[#fff1ed] min-[641px]:col-start-3 min-[641px]:row-start-1"
                  type="button"
                  onClick={() => remove(item.product_id)}
                  aria-label={`Remove ${item.name} from cart`}
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
          <aside
            className="rounded-[20px] border border-line bg-white p-[22px] shadow-card min-[801px]:sticky min-[801px]:top-24"
            aria-labelledby="summary-heading"
          >
            <h2
              className="mb-3 text-xl font-extrabold tracking-[-0.5px]"
              id="summary-heading"
            >
              Order summary
            </h2>
            <div className="flex items-center justify-between gap-3 border-b border-line py-[13px]">
              <span>Subtotal</span>
              <b className="text-[17px] font-extrabold">
                {money(subtotal, items[0].currency)}
              </b>
            </div>
            <p className="text-muted">
              Shipping and final total are confirmed when your order is created.
            </p>
            <Link className={`w-full ${primaryLinkClassName}`} href="/checkout">
              Continue to checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
