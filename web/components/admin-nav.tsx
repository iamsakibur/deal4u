import Link from "next/link";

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
  return (
    <nav className="admin-nav" aria-label="Administration">
      <b>Management</b>
      {links.map(([name, href]) => (
        <Link key={href} href={href}>
          {name}
        </Link>
      ))}
    </nav>
  );
}
