"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

export function InventoryAdjust({ id }: { id: number }) {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSaved(false);
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch(
        `/api/admin/products/${id}/stock-adjustments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            change: Number(formData.get("change_quantity")),
            reason: String(formData.get("reason")),
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "Unable to adjust inventory.");
      }
      form.reset();
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Inventory adjustment failed.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="inline-form" aria-busy={pending}>
      <label className="sr-only" htmlFor={`stock-change-${id}`}>
        Quantity change
      </label>
      <input
        id={`stock-change-${id}`}
        name="change_quantity"
        type="number"
        step="1"
        placeholder="+/- qty"
        required
      />
      <label className="sr-only" htmlFor={`stock-reason-${id}`}>
        Adjustment reason
      </label>
      <input
        id={`stock-reason-${id}`}
        name="reason"
        maxLength={250}
        placeholder="Reason"
        required
      />
      <button className="button button-primary" disabled={pending}>
        {pending ? "Adjusting…" : "Adjust"}
      </button>
      {error && (
        <p className="alert error" role="alert" aria-live="polite">
          {error}
        </p>
      )}
      {saved && (
        <p className="alert success" role="status">
          Inventory updated.
        </p>
      )}
    </form>
  );
}
