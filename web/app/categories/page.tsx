import Link from "next/link";
import { Suspense } from "react";
import { getCategories } from "@/lib/data";

export default function Categories() {
  return (
    <div className="container page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Explore the collection</p>
          <h1 className="page-title">Shop by category</h1>
        </div>
      </div>
      <Suspense
        fallback={
          <p className="loading-state" role="status" aria-live="polite">
            Loading categories…
          </p>
        }
      >
        <CategoryList />
      </Suspense>
    </div>
  );
}

async function CategoryList() {
  const categories = await getCategories();
  if (!categories.length) {
    return (
      <div className="empty">
        <h2>No categories yet</h2>
        <p>Browse all products to see what’s available.</p>
        <Link className="button button-primary" href="/products">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="category-pills">
      {categories.map((category) => (
        <Link className="pill" href={`/categories/${category.slug}`} key={category.id}>
          {category.name} →
        </Link>
      ))}
    </div>
  );
}
