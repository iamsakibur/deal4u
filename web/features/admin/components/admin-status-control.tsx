"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminStatusControl({
  path,
  field,
  value,
  options,
}: {
  path: string;
  field: string;
  value: string;
  options: string[];
}) {
  const [currentValue, setCurrentValue] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function change(next: string) {
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/${path}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: next }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Update failed.");
      }
      setCurrentValue(next);
      router.refresh();
    } catch (caught) {
      setCurrentValue(value);
      setError(caught instanceof Error ? caught.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1.5">
      <select
        aria-label={`Update ${field}`}
        aria-invalid={!!error}
        disabled={busy}
        value={currentValue}
        onChange={(event) => change(event.target.value)}
        className="min-h-11 max-w-full cursor-pointer rounded-lg border border-[#d8e1d9] bg-white px-3 py-2 text-sm font-semibold capitalize text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-[#176b4518] disabled:cursor-wait disabled:opacity-60"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && (
        <small className="max-w-56 rounded-lg border border-[#f1d0c8] bg-[#fff1ed] px-3 py-2 text-xs leading-5 text-[#a33d2b]" role="alert">
          {error}
        </small>
      )}
    </span>
  );
}

export function CustomerActiveControl({
  id,
  active,
}: {
  id: number;
  active: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function change() {
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/customers/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !active }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Update failed.");
      }
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1.5">
      <button
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#d7e2d8] bg-[#f5f7f4] px-3.5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-[#e9f0e9] disabled:cursor-wait disabled:opacity-60"
        type="button"
        aria-label={`${active ? "Deactivate" : "Activate"} customer ${id}`}
        disabled={busy}
        onClick={change}
      >
        {busy ? "Saving…" : active ? "Deactivate" : "Activate"}
      </button>
      {error && (
        <small className="max-w-56 rounded-lg border border-[#f1d0c8] bg-[#fff1ed] px-3 py-2 text-xs leading-5 text-[#a33d2b]" role="alert">
          {error}
        </small>
      )}
    </span>
  );
}
