import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminNav } from "@/features/admin/components/admin-nav";
import { getCurrentUser } from "@/lib/session";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto min-h-[60vh] w-[min(1280px,calc(100%_-_48px))] py-10 pb-16 max-[800px]:w-[calc(100%_-_36px)] max-sm:py-6">
      <div className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-7 max-[800px]:grid-cols-1 max-[800px]:gap-4">
        <Suspense
          fallback={
            <div className="my-4 flex min-h-18.5 items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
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
      <div className="min-w-0">
        <Suspense
          fallback={
            <div className="my-4 flex min-h-18.5 items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-[18px] font-semibold text-muted before:h-[18px] before:w-[18px] before:shrink-0 before:animate-spin before:rounded-full before:border-2 before:border-[#dce8de] before:border-t-brand before:content-['']" role="status" aria-live="polite">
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
