"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Category, Product } from "@/lib/types";
import { InventoryAdjust } from "@/components/inventory-adjust";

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

  async function submit(event: FormEvent<HTMLFormElement>) {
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
    <div className="product-admin-actions">
      <div className="product-admin-controls">
        <button
          className="button"
          type="button"
          onClick={() => {
            setEditing((current) => !current);
            setError("");
            setSaved(false);
          }}
        >
          {editing ? "Cancel" : "Edit"}
        </button>
        <label className="product-status-control">
          Status
          <select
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
            className="button button-quiet-danger"
            type="button"
            disabled={statusBusy}
            onClick={archiveProduct}
          >
            {statusBusy ? "Saving…" : "Archive product"}
          </button>
        )}
      </div>
      {saved && (
        <p className="alert success" role="status">
          Product updated.
        </p>
      )}
      {statusError && (
        <p className="alert error" role="alert" aria-live="polite">
          {statusError}
        </p>
      )}
      {editing && (
        <dialog
          ref={dialogRef}
          className="product-edit-dialog"
          aria-labelledby={`edit-product-title-${product.id}`}
          onClose={() => setEditing(false)}
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
        >
          <div className="product-edit-dialog-head">
            <div>
              <p className="eyebrow">Product details</p>
              <h2 id={`edit-product-title-${product.id}`}>
                Edit {product.name}
              </h2>
            </div>
            <button
              className="nav-link"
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
            className="form-card product-edit-form"
            aria-busy={busy}
            onChange={() => {
              if (error) setError("");
            }}
          >
            <label>
              Name
              <input
                name="name"
                defaultValue={product.name}
                maxLength={200}
                required
              />
            </label>
            <label>
              Slug
              <input
                name="slug"
                defaultValue={product.slug}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={120}
                title="Use lowercase letters, numbers, and hyphens."
                required
              />
            </label>
            <label>
              SKU
              <input
                name="sku"
                defaultValue={product.sku ?? ""}
                maxLength={80}
                required
              />
            </label>
            <label>
              Category
              <select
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
              <p className="notice" role="note">
                This product’s category is inactive. Choose an active category
                before saving.
              </p>
            )}
            {activeCategories.length === 0 && (
              <p className="notice" role="note">
                No active categories are available.{" "}
                <Link href="/admin/categories">Manage categories</Link> before
                editing this product.
              </p>
            )}
            <label>
              Description
              <textarea
                name="description"
                rows={4}
                maxLength={10000}
                defaultValue={product.description}
              />
            </label>
            <label>
              Price
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                defaultValue={(product.price_minor / 100).toFixed(2)}
                required
              />
            </label>
            <label>
              Currency
              <input
                name="currency"
                defaultValue={product.currency}
                pattern="[A-Za-z]{3}"
                maxLength={3}
                required
              />
            </label>
            <label>
              Image URL
              <input
                name="image_url"
                type="url"
                maxLength={2000}
                defaultValue={product.image_url}
              />
            </label>
            {error && (
              <p className="alert error" role="alert" aria-live="polite">
                {error}
              </p>
            )}
            <div className="product-edit-form-actions">
              <button
                className="button"
                type="button"
                disabled={busy}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button className="button button-primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
          <section
            className="product-edit-stock"
            aria-labelledby={`edit-product-stock-${product.id}`}
          >
            <div>
              <p className="eyebrow">Inventory</p>
              <h3 id={`edit-product-stock-${product.id}`}>
                {product.stock_quantity ?? 0} in stock
              </h3>
              <p className="muted">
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
