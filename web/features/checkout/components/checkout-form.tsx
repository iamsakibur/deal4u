"use client";

import Link from "next/link";
import { useActionState } from "react";
import { checkoutAction } from "@/features/checkout/actions";
import { useCart } from "@/features/cart/components/cart-provider";
import { money } from "@/lib/format";

const fieldClassName =
  "min-h-11 w-full min-w-0 rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink transition-[border-color,box-shadow] focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]";

export function CheckoutForm() {
  const { items, subtotal } = useCart();
  const [state, formAction, pending] = useActionState(checkoutAction, {});

  if (!items.length) {
    return (
      <div className="mx-auto mt-6 max-w-[820px] rounded-[20px] border border-dashed border-[#d6e0d7] bg-gradient-to-br from-[#fbfcfa] to-[#f6f9f5] px-6 py-[clamp(36px,6vw,64px)] text-center text-muted">
        <h2 className="mb-2.5 text-[clamp(23px,3vw,30px)] font-extrabold tracking-[-0.7px] text-ink">
          Your cart is empty
        </h2>
        <p className="mb-5">Add items before continuing to checkout.</p>
        <Link
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] text-center font-bold leading-[1.2] text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]"
          href="/products"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="grid w-full max-w-[560px] gap-[18px] rounded-[20px] border border-line bg-gradient-to-br from-white to-[#fbfcfa] p-[clamp(20px,4vw,30px)] shadow-card"
      aria-busy={pending}
    >
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          items.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        )}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
          Full name
          <input
            className={fieldClassName}
            name="full_name"
            autoComplete="name"
            autoCapitalize="words"
            defaultValue={state.shippingAddress?.full_name}
            required
          />
        </label>
        <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
          Phone
          <input
            className={fieldClassName}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            defaultValue={state.shippingAddress?.phone}
            required
          />
        </label>
        <label className="col-span-full grid gap-[7px] text-[13px] font-bold text-[#34463a]">
          Address
          <input
            className={fieldClassName}
            name="address"
            autoComplete="street-address"
            defaultValue={state.shippingAddress?.address}
            required
          />
        </label>
        <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
          City
          <input
            className={fieldClassName}
            name="city"
            autoComplete="address-level2"
            defaultValue={state.shippingAddress?.city}
            required
          />
        </label>
      </div>
      <fieldset
        className="m-0 grid gap-3 rounded-[10px] border border-line p-4 disabled:opacity-60"
        disabled={pending}
      >
        <legend className="px-[5px] text-[13px] font-bold text-[#34463a]">
          Payment method
        </legend>
        <label className="flex items-center gap-[9px] text-ink">
          <input
            className="size-[18px] accent-brand"
            type="radio"
            name="payment_method"
            value="cod"
            defaultChecked={state.paymentMethod !== "online"}
          />
          Cash on delivery
        </label>
        <label className="flex items-center gap-[9px] text-ink">
          <input
            className="size-[18px] accent-brand"
            type="radio"
            name="payment_method"
            value="online"
            defaultChecked={state.paymentMethod === "online"}
          />
          Online payment (SSLCommerz)
        </label>
      </fieldset>
      <div className="flex items-center justify-between gap-3 border-b border-line py-[13px] last:border-0">
        <span>Order total</span>
        <strong className="text-[17px] font-extrabold">
          {money(subtotal, items[0]?.currency ?? "BDT")}
        </strong>
      </div>
      {state.error && (
        <p
          className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] p-[14px_16px] text-sm leading-[1.55] text-[#a33d2b]"
          role="alert"
          aria-live="polite"
        >
          {state.error}
        </p>
      )}
      <button
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] text-center font-bold leading-[1.2] text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending || state.orderCreated}
      >
        {pending
          ? "Placing order…"
          : state.orderCreated
            ? "Order already placed"
            : "Place order"}
      </button>
    </form>
  );
}
