"use client";

import { useState } from "react";
import type { SubmitEvent } from "react";
import { useRouter } from "next/navigation";

export function InventoryAdjust({ id }: { id: number }) {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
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
    <form onSubmit={submit} className="my-4 flex flex-wrap items-center gap-2.5" aria-busy={pending}>
      <label className="sr-only" htmlFor={`stock-change-${id}`}>
        Quantity change
      </label>
      <input
        id={`stock-change-${id}`}
        name="change_quantity"
        className="min-h-11 min-w-0 flex-[1_1_180px] rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#87948b] focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]"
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
        className="min-h-11 min-w-0 flex-[1_1_180px] rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#87948b] focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]"
        maxLength={250}
        placeholder="Reason"
        required
      />
      <button className="inline-flex min-h-11 cursor-pointer flex-none items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] font-[750] leading-[1.2] text-center text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-[160ms] hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330] disabled:cursor-not-allowed" disabled={pending}>
        {pending ? "Adjusting…" : "Adjust"}
      </button>
      {error && (
        <p className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] px-4 py-[14px] text-sm leading-[1.55] text-[#a33d2b]" role="alert" aria-live="polite">
          {error}
        </p>
      )}
      {saved && (
        <p className="m-0 rounded-[10px] border border-[#cfe5d3] bg-[#e8f4eb] px-4 py-[14px] text-sm leading-[1.55] text-brand" role="status">
          Inventory updated.
        </p>
      )}
    </form>
  );
}
