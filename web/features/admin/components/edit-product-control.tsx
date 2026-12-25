"use client";

import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Category, Product } from "@/lib/types";
import { InventoryAdjust } from "./inventory-adjust";

const buttonClassName =
  "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-transparent bg-[#f0f3ef] px-3 py-2 text-xs font-[750] leading-[1.2] text-ink text-center transition-[background-color,border-color,box-shadow,transform] duration-[160ms] hover:border-[#d7e2d8] hover:bg-[#e9f0e9] disabled:cursor-not-allowed";
const fieldClassName =
  "min-h-11 min-w-0 rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]";
const textareaClassName = `${fieldClassName} min-h-28 resize-y`;

export function EditProductControl({
  product,
  categories,
}: {
  product: Product;
  categories: Category[];
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState(product.status ?? "draft");
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const activeCategories = categories.filter(
    (category) => category.is_active !== false,
  );
  const currentCategoryActive = activeCategories.some(
    (category) => category.id === product.category_id,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (editing && !dialog.open) dialog.showModal();
    if (!editing && dialog.open) dialog.close();
  }, [editing]);

  async function updateStatus(nextStatus: string) {
    setStatusBusy(true);
    setStatusError("");

    try {
      const response = await fetch(`/api/admin/products/${product.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Unable to update product status.");
      }
      setStatus(nextStatus);
      router.refresh();
    } catch (caught) {
      setStatus(product.status ?? "draft");
      setStatusError(
        caught instanceof Error
          ? caught.message
          : "Unable to update product status.",
      );
    } finally {
      setStatusBusy(false);
    }
  }

  function archiveProduct() {
    if (
      window.confirm(
        `Archive “${product.name}”? It will be hidden from the storefront, while order and inventory history are retained.`,
      )
    ) {
      void updateStatus("archived");
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const formData = new FormData(event.currentTarget);
    const body = {
      category_id: Number(formData.get("category_id")),
      name: String(formData.get("name")),
      slug: String(formData.get("slug")),
      sku: String(formData.get("sku")),
      description: String(formData.get("description")),
      price_minor: Math.round(Number(formData.get("price")) * 100),
      currency: String(formData.get("currency")),
      image_url: String(formData.get("image_url")),
    };

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Unable to update product");
      }
      setEditing(false);
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-2.5">
      <div className="flex flex-wrap items-end gap-2">
        <button
          className={`${buttonClassName} min-w-[76px]`}
          type="button"
          onClick={() => {
            setEditing((current) => !current);
            setError("");
            setSaved(false);
          }}
        >
          {editing ? "Cancel" : "Edit"}
        </button>
        <label className="grid min-w-[112px] flex-1 gap-1 text-[11px] font-bold text-muted">
          Status
          <select
            className="min-h-10 w-full rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
            aria-label={`Status for ${product.name}`}
            aria-invalid={!!statusError}
            value={status}
            disabled={statusBusy}
            onChange={(event) => void updateStatus(event.target.value)}
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        {status !== "archived" && (
          <button
          className={`${buttonClassName} min-w-[92px] border-[#f1d0c8] bg-[#fff1ed] text-[#a33d2b] hover:border-[#e8b9ad] hover:bg-[#ffe8e1] hover:text-[#8d3022]`}
            type="button"
            disabled={statusBusy}
            onClick={archiveProduct}
          >
            {statusBusy ? "Saving…" : "Archive"}
          </button>
        )}
      </div>
      {saved && (
        <p className="m-0 rounded-[10px] border border-[#cfe5d3] bg-[#e8f4eb] px-4 py-[14px] text-sm leading-[1.55] text-brand" role="status">
          Product updated.
        </p>
      )}
      {statusError && (
        <p className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] px-4 py-[14px] text-sm leading-[1.55] text-[#a33d2b]" role="alert" aria-live="polite">
          {statusError}
        </p>
      )}
      {editing && (
        <dialog
          ref={dialogRef}
          className="m-auto max-h-[90dvh] w-[min(620px,calc(100vw-32px))] max-w-full overflow-auto rounded-[24px] border border-line bg-surface p-[clamp(20px,4vw,30px)] text-ink shadow-[0_24px_80px_#10251a40] backdrop:bg-[#10251a88] backdrop:backdrop-blur-[3px]"
          aria-labelledby={`edit-product-title-${product.id}`}
          onClose={() => setEditing(false)}
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="m-0 mb-[5px] text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">Product details</p>
              <h2 className="m-0 text-[clamp(22px,4vw,28px)] leading-[1.2] tracking-[-0.8px] [overflow-wrap:anywhere]" id={`edit-product-title-${product.id}`}>
                Edit {product.name}
              </h2>
            </div>
            <button
              className="inline-flex min-h-10 cursor-pointer items-center rounded-[9px] bg-transparent px-2.5 py-2 font-[650] hover:bg-paper hover:text-brand disabled:cursor-not-allowed"
              type="button"
              aria-label="Close product editor"
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              Close
            </button>
          </div>
          <form
            onSubmit={submit}
            className="grid w-full max-w-none gap-4 border-0 rounded-none bg-transparent p-[22px_0_0] shadow-none"
            aria-busy={busy}
            onChange={() => {
              if (error) setError("");
            }}
          >
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Name
              <input
                className={fieldClassName}
                name="name"
                defaultValue={product.name}
                maxLength={200}
                required
              />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Slug
              <input
                className={`${fieldClassName} placeholder:text-[#87948b]`}
                name="slug"
                defaultValue={product.slug}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={120}
                title="Use lowercase letters, numbers, and hyphens."
                required
              />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              SKU
              <input
                className={fieldClassName}
                name="sku"
                defaultValue={product.sku ?? ""}
                maxLength={80}
                required
              />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Category
              <select
                className={fieldClassName}
                name="category_id"
                defaultValue={currentCategoryActive ? product.category_id : ""}
                required
              >
                <option value="" disabled>
                  {activeCategories.length === 0
                    ? "No active categories available"
                    : currentCategoryActive
                      ? "Select an active category"
                      : "Choose an active category"}
                </option>
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            {!currentCategoryActive && activeCategories.length > 0 && (
              <p className="max-w-[800px] rounded-[10px] border border-[#dce8dd] bg-[#f3f7f2] px-4 py-[14px] text-sm leading-[1.55] text-[#536057]" role="note">
                This product’s category is inactive. Choose an active category
                before saving.
              </p>
            )}
            {activeCategories.length === 0 && (
              <p className="max-w-[800px] rounded-[10px] border border-[#dce8dd] bg-[#f3f7f2] px-4 py-[14px] text-sm leading-[1.55] text-[#536057]" role="note">
                No active categories are available.{" "}
                <Link href="/admin/categories">Manage categories</Link> before
                editing this product.
              </p>
            )}
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Description
              <textarea
                className={textareaClassName}
                name="description"
                rows={4}
                maxLength={10000}
                defaultValue={product.description}
              />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Price
              <input
                className={fieldClassName}
                name="price"
                type="number"
                min="0"
                step="0.01"
                defaultValue={(product.price_minor / 100).toFixed(2)}
                required
              />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Currency
              <input
                className={fieldClassName}
                name="currency"
                defaultValue={product.currency}
                pattern="[A-Za-z]{3}"
                maxLength={3}
                required
              />
            </label>
            <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
              Image URL
              <input
                className={fieldClassName}
                name="image_url"
                type="url"
                maxLength={2000}
                defaultValue={product.image_url}
              />
            </label>
            {error && (
              <p className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] px-4 py-[14px] text-sm leading-[1.55] text-[#a33d2b]" role="alert" aria-live="polite">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                className={buttonClassName}
                type="button"
                disabled={busy}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button className={`${buttonClassName} min-h-11 border-brand bg-brand px-[18px] py-[11px] text-white shadow-[0_6px_16px_#176b4524] hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330] hover:text-white`} disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
          <section
            className="mt-6 grid gap-3 border-t border-line pt-5"
            aria-labelledby={`edit-product-stock-${product.id}`}
          >
            <div>
              <p className="m-0 mb-1 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">Inventory</p>
              <h3 className="m-0 text-[19px] tracking-[-0.3px]" id={`edit-product-stock-${product.id}`}>
                {product.stock_quantity ?? 0} in stock
              </h3>
              <p className="m-0 mb-1 text-muted">
                Use an adjustment to keep inventory history accurate.
              </p>
            </div>
            <InventoryAdjust id={product.id} />
          </section>
        </dialog>
      )}
    </div>
  );
}
