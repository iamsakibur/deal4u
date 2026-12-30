"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import type { Order } from "@/lib/types";

export type CheckoutState = {
  error?: string;
  orderCreated?: boolean;
  shippingAddress?: {
    full_name: string;
    phone: string;
    address: string;
    city: string;
  };
  paymentMethod?: string;
};

export async function checkoutAction(
  _: CheckoutState,
  form: FormData,
): Promise<CheckoutState> {
  const raw = String(form.get("items") ?? "[]");
  const shipping_address = {
    full_name: String(form.get("full_name") ?? "").trim(),
    phone: String(form.get("phone") ?? "").trim(),
    address: String(form.get("address") ?? "").trim(),
    city: String(form.get("city") ?? "").trim(),
  };
  const paymentMethod = String(form.get("payment_method"));
  const submittedValues = {
    shippingAddress: shipping_address,
    paymentMethod,
  };

  let items: { product_id: number; quantity: number }[];
  try {
    items = JSON.parse(raw);
  } catch {
    return {
      error: "Your cart could not be read. Please refresh and try again.",
      ...submittedValues,
    };
  }
  if (!Array.isArray(items) || !items.length) {
    return { error: "Your cart is empty.", ...submittedValues };
  }

  if (paymentMethod !== "cod" && paymentMethod !== "online") {
    return { error: "Choose a valid payment method.", ...submittedValues };
  }

  if (Object.values(shipping_address).some((value) => !value)) {
    return {
      error: "Complete all shipping fields before placing your order.",
      ...submittedValues,
    };
  }

  let order: Order;
  try {
    order = await api<Order>(
      "/api/v1/orders",
      {
        method: "POST",
        body: JSON.stringify({
          items,
          shipping_address,
          payment_method: paymentMethod,
        }),
      },
      true,
    );
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "We couldn't place your order. Please try again.",
      ...submittedValues,
    };
  }

  updateTag("products");

  if (paymentMethod === "cod") redirect(`/checkout/success?order=${order.id}`);

  let payment: { payment_url: string };
  try {
    payment = await api<{ payment_url: string }>(
      `/api/v1/orders/${order.id}/payment`,
      { method: "POST" },
      true,
    );
  } catch {
    return {
      error: `Order #${order.id} was created, but online payment could not be started. Please contact support before placing another order.`,
      orderCreated: true,
      ...submittedValues,
    };
  }
  redirect(payment.payment_url);
}