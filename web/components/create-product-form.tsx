"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";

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

  async function submit(event: FormEvent<HTMLFormElement>) {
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
    <form onSubmit={submit} className="form-card" aria-busy={busy}>
      <label>
        Name
        <input name="name" required />
      </label>
      <label>
        Slug
        <input name="slug" required />
      </label>
      <label>
        SKU
        <input name="sku" required />
      </label>
      <fieldset>
        <legend>Category</legend>
        <label className="radio">
          <input
            checked={!createCategoryInline}
            name="category_mode"
            onChange={() => setCreateCategoryInline(false)}
            type="radio"
            value="existing"
          />
          Use an existing active category
        </label>
        <label className="radio">
          <input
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
            <label>
              New category name
              <input name="category_name" required />
            </label>
            <label>
              New category slug
              <input
                name="category_slug"
                placeholder="lowercase-words"
                required
              />
            </label>
            <p className="muted">
              This category will be created only if the product is created.
            </p>
          </>
        ) : (
          <label>
            Category
            <select name="category_id" required>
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
        <p className="muted">
          No active categories are available.{" "}
          <Link href="/admin/categories">Manage categories</Link> or create one
          inline.
        </p>
      )}
      <label>
        Description
        <textarea name="description" rows={4} />
      </label>
      <label>
        Price (BDT)
        <input name="price" type="number" min="0.01" step="0.01" required />
      </label>
      <label>
        Currency
        <input name="currency" defaultValue="BDT" required />
      </label>
      <label>
        Image URL
        <input name="image_url" type="url" />
      </label>
      <label>
        Initial stock
        <input name="stock_quantity" type="number" min="0" defaultValue="0" />
      </label>
      <label>
        Status
        <select name="status">
          <option value="draft">Draft</option>
          <option value="active">Active</option>
        </select>
      </label>
      {error && <p className="alert error">{error}</p>}
      <button
        className="button button-primary"
        disabled={busy}
      >
        {busy ? "Saving…" : "Create product"}
      </button>
    </form>
  );
}
