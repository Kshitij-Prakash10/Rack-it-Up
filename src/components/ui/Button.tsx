import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-[transform,background-color,box-shadow,border-color,color] disabled:cursor-not-allowed select-none";
const variants: Record<Variant, string> = {
  primary:
    "bg-auto text-on-auto border-2 border-ink shadow-[3px_3px_0_0_var(--color-ink)] hover:shadow-[1px_1px_0_0_var(--color-ink)] hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[3px] active:translate-y-[3px] disabled:bg-paper disabled:text-ink-soft disabled:border-line disabled:shadow-none disabled:hover:translate-x-0 disabled:hover:translate-y-0",
  secondary: "bg-card text-ink border border-line hover:border-metro hover:text-metro disabled:opacity-55",
  ghost: "text-ink-soft hover:text-ink hover:bg-metro-soft disabled:opacity-55",
  danger: "text-signal border border-signal/30 hover:bg-signal-soft disabled:opacity-55",
};
const sizes: Record<Size, string> = {
  sm: "text-sm px-3 py-1.5",
  md: "text-[15px] px-5 py-2.5",
  lg: "text-base px-6 py-3.5",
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
