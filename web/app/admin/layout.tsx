import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { getCurrentUser } from "@/lib/session";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container page">
      <div className="admin-layout">
        <Suspense
          fallback={
            <div className="admin-content loading-state" role="status" aria-live="polite">
              Checking admin access…
            </div>
          }
        >
          <AdminAccess>{children}</AdminAccess>
        </Suspense>
      </div>
    </div>
  );
}

async function AdminAccess({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  return (
    <>
      <AdminNav />
      <div>
        <Suspense
          fallback={
            <div className="admin-content loading-state" role="status" aria-live="polite">
              Loading admin data…
            </div>
          }
        >
          {children}
        </Suspense>
      </div>
    </>
  );
}
