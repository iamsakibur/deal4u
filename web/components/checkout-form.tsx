"use client";

import Link from "next/link";
import { useActionState } from "react";
import { checkoutAction } from "@/actions/checkout";
import { useCart } from "@/components/cart-provider";
import { money } from "@/lib/format";

export function CheckoutForm() {
  const { items, subtotal } = useCart();
  const [state, formAction, pending] = useActionState(checkoutAction, {});

  if (!items.length) {
    return (
      <div className="empty">
        <h2>Your cart is empty</h2>
        <p>Add items before continuing to checkout.</p>
        <Link className="button button-primary" href="/products">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="form-card" aria-busy={pending}>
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
      <div className="form-grid">
        <label>
          Full name
          <input
            name="full_name"
            autoComplete="name"
            autoCapitalize="words"
            defaultValue={state.shippingAddress?.full_name}
            required
          />
        </label>
        <label>
          Phone
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            defaultValue={state.shippingAddress?.phone}
            required
          />
        </label>
        <label className="wide">
          Address
          <input
            name="address"
            autoComplete="street-address"
            defaultValue={state.shippingAddress?.address}
            required
          />
        </label>
        <label>
          City
          <input
            name="city"
            autoComplete="address-level2"
            defaultValue={state.shippingAddress?.city}
            required
          />
        </label>
      </div>
      <fieldset disabled={pending}>
        <legend>Payment method</legend>
        <label className="radio">
          <input
            type="radio"
            name="payment_method"
            value="cod"
            defaultChecked={state.paymentMethod !== "online"}
          />
          Cash on delivery
        </label>
        <label className="radio">
          <input
            type="radio"
            name="payment_method"
            value="online"
            defaultChecked={state.paymentMethod === "online"}
          />
          Online payment (SSLCommerz)
        </label>
      </fieldset>
      <div className="summary-row">
        <span>Order total</span>
        <strong>{money(subtotal, items[0]?.currency ?? "BDT")}</strong>
      </div>
      {state.error && (
        <p className="alert error" role="alert" aria-live="polite">
          {state.error}
        </p>
      )}
      <button
        className="button button-primary"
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
