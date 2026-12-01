import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "success" | "gold";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-brand-bright to-brand text-white border-brand-dark shadow-lg shadow-blue-900/20",
  secondary:
    "bg-white text-brand border-brand/30 shadow-md shadow-blue-900/10 hover:bg-brand-soft",
  danger:
    "bg-gradient-to-b from-accent-bright to-accent text-white border-red-800 shadow-lg shadow-rose-900/25",
  ghost:
    "bg-white/80 text-ink border-black/10 shadow-sm backdrop-blur hover:bg-white",
  success:
    "bg-gradient-to-b from-correct-bright to-correct text-white border-emerald-800 shadow-lg shadow-emerald-900/20",
  gold:
    "bg-gradient-to-b from-gold-bright to-gold text-ink border-amber-700 shadow-lg shadow-amber-900/20",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
  size?: "md" | "lg";
};

export function Button({
  variant = "primary",
  size = "lg",
  className = "",
  children,
  ...props
}: Props) {
  const sizeClass =
    size === "lg"
      ? "min-h-14 px-8 text-xl rounded-2xl"
      : "min-h-11 px-5 text-base rounded-xl";

  return (
    <button
      className={`btn-3d font-display inline-flex items-center justify-center gap-2 font-bold tracking-wide disabled:pointer-events-none disabled:opacity-50 ${sizeClass} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
