import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-[12px] transition-[transform,background-color,box-shadow,border-color,color,filter] duration-[var(--t-press)] disabled:cursor-not-allowed select-none active:scale-[0.98]";
const variants: Record<Variant, string> = {
  primary:
    "sj-cta-primary sj-cta-sheen border border-transparent shadow-[0_8px_20px_-8px_rgba(89,54,216,0.55)] hover:shadow-[0_12px_24px_-8px_rgba(89,54,216,0.65)] disabled:bg-none disabled:bg-elevated disabled:text-ink-soft disabled:border-line disabled:shadow-none",
  secondary:
    "bg-card text-ink border border-line shadow-xs hover:border-metro/60 hover:bg-elevated hover:text-metro disabled:opacity-55",
  ghost: "text-ink-soft hover:text-ink hover:bg-elevated disabled:opacity-55",
  danger: "text-signal border border-signal/30 hover:bg-signal-soft disabled:opacity-55",
};
const sizes: Record<Size, string> = {
  sm: "text-sm px-3.5 py-1.5",
  md: "text-[15px] px-5 py-2.5",
  lg: "text-base px-6 py-3",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...rest} />;
}

export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  className = "",
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}
