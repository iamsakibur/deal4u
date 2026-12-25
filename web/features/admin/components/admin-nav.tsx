"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Overview", "/admin"],
  ["Products", "/admin/products"],
  ["Categories", "/admin/categories"],
  ["Inventory", "/admin/inventory"],
  ["Orders", "/admin/orders"],
  ["Payments", "/admin/payments"],
  ["Customers", "/admin/customers"],
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      className="sticky top-24 grid h-max content-start gap-1 rounded-2xl border border-line bg-white p-3 shadow-soft max-[800px]:static max-[800px]:flex max-[800px]:items-center max-[800px]:gap-2 max-[800px]:overflow-x-auto max-[800px]:p-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Administration"
    >
      <b className="mx-2 mb-2 mt-1 text-[11px] font-extrabold tracking-[0.12em] text-muted uppercase max-[800px]:my-0 max-[800px]:shrink-0 max-[800px]:px-2">
        Management
      </b>
      {links.map(([name, href]) => (
        <Link
          className={`flex min-h-11 shrink-0 items-center rounded-xl px-3 text-sm font-semibold transition-colors max-[800px]:min-h-10 max-[800px]:px-3 ${
            pathname === href || (href !== "/admin" && pathname.startsWith(href))
              ? "bg-brand-soft text-brand"
              : "text-[#435448] hover:bg-paper hover:text-brand"
          }`}
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
