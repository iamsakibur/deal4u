import type { ReactNode } from "react";

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5 max-sm:items-start">
      <div className="min-w-0">
        <p className="mb-2 text-[11px] font-extrabold tracking-[0.14em] text-brand uppercase">
          Deal4u management
        </p>
        <h1 className="m-0 text-[clamp(28px,3.2vw,38px)] leading-[1.12] font-extrabold tracking-[-1.5px] text-ink [overflow-wrap:anywhere]">
          {title}
        </h1>
        {description && (
          <p className="mb-0 mt-2 max-w-2xl text-sm leading-6 text-muted">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
