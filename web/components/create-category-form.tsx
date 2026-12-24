"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

export function CreateCategoryForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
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
    <form onSubmit={submit} className="inline-form" aria-busy={pending}>
      <label className="sr-only" htmlFor="category-name">
        Category name
      </label>
      <input
        id="category-name"
        name="name"
        placeholder="Category name"
        required
      />
      <label className="sr-only" htmlFor="category-slug">
        Category slug
      </label>
      <input
        id="category-slug"
        name="slug"
        placeholder="category-slug"
        required
        maxLength={120}
      />
      <button className="button button-primary" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </button>
      {error && (
        <p className="alert error" role="alert" aria-live="polite">
          {error}
        </p>
      )}
    </form>
  );
}
