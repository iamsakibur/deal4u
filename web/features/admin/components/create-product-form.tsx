"use client";

import Link from "next/link";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";

const fieldClassName =
  "min-h-11 min-w-0 rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]";
const textareaClassName = `${fieldClassName} min-h-28 resize-y`;

export function CreateProductForm({ categories }: { categories: Category[] }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const activeCategories = categories.filter(
    (category) => category.is_active !== false,
  );
  const [createCategoryInline, setCreateCategoryInline] = useState(
    activeCategories.length === 0,
  );

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const body = {
      category_id: createCategoryInline
        ? 0
        : Number(formData.get("category_id")),
      name: String(formData.get("name")),
      slug: String(formData.get("slug")),
      sku: String(formData.get("sku")),
      description: String(formData.get("description")),
      price_minor: Math.round(Number(formData.get("price")) * 100),
      currency: String(formData.get("currency")),
      image_url: String(formData.get("image_url")),
      stock_quantity: Number(formData.get("stock_quantity")),
      status: String(formData.get("status")),
      ...(createCategoryInline
        ? {
            category_name: String(formData.get("category_name")),
            category_slug: String(formData.get("category_slug")),
          }
        : {}),
    };

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to create product");
      }
      router.push("/admin/products");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid w-[min(560px,100%)] gap-[18px] rounded-[20px] border border-line bg-[linear-gradient(160deg,#fff_65%,#fbfcfa)] p-[clamp(20px,4vw,30px)] shadow-card" aria-busy={busy}>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Name
        <input className={fieldClassName} name="name" required />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Slug
        <input className={fieldClassName} name="slug" required />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        SKU
        <input className={fieldClassName} name="sku" required />
      </label>
      <fieldset className="m-0 grid gap-3 rounded-[10px] border border-line p-4">
        <legend className="px-[5px] text-[13px] font-[750] text-[#34463a]">Category</legend>
        <label className="flex items-center gap-[9px] font-medium text-ink">
          <input
            className="h-[18px] min-h-[18px] w-[18px] min-w-[18px] accent-brand"
            checked={!createCategoryInline}
            name="category_mode"
            onChange={() => setCreateCategoryInline(false)}
            type="radio"
            value="existing"
          />
          Use an existing active category
        </label>
        <label className="flex items-center gap-[9px] font-medium text-ink">
          <input
            className="h-[18px] min-h-[18px] w-[18px] min-w-[18px] accent-brand"
            checked={createCategoryInline}
            name="category_mode"
            onChange={() => setCreateCategoryInline(true)}
            type="radio"
            value="new"
          />
          Create a new category
        </label>
        {createCategoryInline ? (
          <>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              New category name
              <input className={fieldClassName} name="category_name" required />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              New category slug
              <input
                className={`${fieldClassName} placeholder:text-[#87948b]`}
                name="category_slug"
                placeholder="lowercase-words"
                required
              />
            </label>
            <p className="m-0 text-muted">
              This category will be created only if the product is created.
            </p>
          </>
        ) : (
          <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
            Category
            <select className={fieldClassName} name="category_id" required>
              <option value="" disabled>
                Select an active category
              </option>
              {activeCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      {activeCategories.length === 0 && !createCategoryInline && (
        <p className="m-0 text-muted">
          No active categories are available.{" "}
          <Link href="/admin/categories">Manage categories</Link> or create one
          inline.
        </p>
      )}
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Description
        <textarea className={textareaClassName} name="description" rows={4} />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Price (BDT)
        <input className={fieldClassName} name="price" type="number" min="0.01" step="0.01" required />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Currency
        <input className={fieldClassName} name="currency" defaultValue="BDT" required />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Image URL
        <input className={fieldClassName} name="image_url" type="url" />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Initial stock
        <input className={fieldClassName} name="stock_quantity" type="number" min="0" defaultValue="0" />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Status
        <select className={fieldClassName} name="status">
          <option value="draft">Draft</option>
          <option value="active">Active</option>
        </select>
      </label>
      {error && <p className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] px-4 py-[14px] text-sm leading-[1.55] text-[#a33d2b]">{error}</p>}
      <button
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] font-[750] leading-[1.2] text-center text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-[160ms] hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330] disabled:cursor-not-allowed"
        disabled={busy}
      >
        {busy ? "Saving…" : "Create product"}
      </button>
    </form>
  );
}
