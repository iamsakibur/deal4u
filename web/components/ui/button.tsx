import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  size?: "default" | "compact";
  variant?: "primary" | "secondary";
};

const sizes = {
  default: "min-h-[52px] rounded-[11px] px-[18px] py-[11px] text-sm",
  compact: "min-h-[42px] rounded-xl px-4 py-2 text-[13px]",
};

const variants = {
  primary:
    "border-brand bg-brand text-white shadow-[0_6px_16px_#176b4524] hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330]",
  secondary:
    "border-line bg-surface text-ink hover:border-brand hover:bg-brand-soft hover:text-brand",
};

export function Button({
  className = "",
  size = "default",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex cursor-pointer items-center justify-center gap-2 border font-bold leading-[1.2] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
