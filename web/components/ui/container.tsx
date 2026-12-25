import type { ComponentProps } from "react";

export function Container({
  className = "",
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={`mx-auto w-[min(var(--content-width),calc(100%-48px))] max-[800px]:w-[calc(100%-36px)] max-[420px]:w-[calc(100%-28px)] ${className}`}
      {...props}
    />
  );
}
