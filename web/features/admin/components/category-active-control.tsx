"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CategoryActiveControl({
  id,
  active,
}: {
  id: number;
  active: boolean;
}) {
  const [error, setError] = useState("");
  const router = useRouter();

  async function change() {
    const response = await fetch(`/api/admin/categories/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !active }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error ?? "Update failed");
      return;
    }
    router.refresh();
  }

  return (
    <span>
      <button
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-transparent bg-[#f0f3ef] px-[18px] py-[11px] font-[750] leading-[1.2] text-ink text-center transition-[background-color,border-color,box-shadow,transform] duration-[160ms] hover:border-[#d7e2d8] hover:bg-[#e9f0e9] disabled:cursor-not-allowed"
        type="button"
        onClick={change}
      >
        {active ? "Deactivate" : "Activate"}
      </button>
      {error && (
        <small className="rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] px-4 py-[14px] text-sm leading-[1.55] text-[#a33d2b]">
          {error}
        </small>
      )}
    </span>
  );
}
