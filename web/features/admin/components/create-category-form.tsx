"use client";

import { useState } from "react";
import type { SubmitEvent } from "react";
import { useRouter } from "next/navigation";

export function CreateCategoryForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          slug: formData.get("slug"),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "Unable to add category.");
      }
      form.reset();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="my-4 flex flex-wrap items-center gap-2.5" aria-busy={pending}>
      <label className="sr-only" htmlFor="category-name">
        Category name
      </label>
      <input
        id="category-name"
        name="name"
        className="min-h-11 min-w-0 flex-[1_1_180px] rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#87948b] focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]"
        placeholder="Category name"
        required
      />
      <label className="sr-only" htmlFor="category-slug">
        Category slug
      </label>
      <input
        id="category-slug"
        name="slug"
        className="min-h-11 min-w-0 flex-[1_1_180px] rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-[#87948b] focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]"
        placeholder="category-slug"
        required
        maxLength={120}
      />
      <button className="inline-flex min-h-11 cursor-pointer flex-none items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] font-[750] leading-[1.2] text-center text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-[160ms] hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330] disabled:cursor-not-allowed" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </button>
      {error && (
        <p className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] px-4 py-[14px] text-sm leading-[1.55] text-[#a33d2b]" role="alert" aria-live="polite">
          {error}
        </p>
      )}
    </form>
  );
}
