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
    <span>
      <select
        aria-label={`Update ${field}`}
        aria-invalid={!!error}
        disabled={busy}
        value={currentValue}
        onChange={(event) => change(event.target.value)}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      {error && (
        <small className="error" role="alert">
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
    <span>
      <button className="button" type="button" disabled={busy} onClick={change}>
        {busy ? "Saving…" : active ? "Deactivate" : "Activate"}
      </button>
      {error && (
        <small className="error" role="alert">
          {error}
        </small>
      )}
    </span>
  );
}
