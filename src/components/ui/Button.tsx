import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "success" | "gold";

const variants: Record<Variant, string> = {
  primary:
    "btn-shimmer bg-gradient-to-b from-[#2563EB] to-[#1E4FA3] text-white border-[#163D80] shadow-lg shadow-blue-900/20 hover:brightness-[1.03] hover:scale-[1.01]",
  secondary:
    "bg-white text-[#1E4FA3] border-slate-200 shadow-md shadow-blue-900/5 hover:bg-[#EFF6FF]",
  danger:
    "btn-shimmer bg-gradient-to-b from-[#E11D48] to-[#D32F2F] text-white border-red-900 shadow-lg shadow-rose-900/20",
  ghost:
    "bg-white/90 text-[#0F172A] border-slate-200/80 shadow-sm hover:bg-white",
  success:
    "bg-gradient-to-b from-correct-bright to-correct text-white border-emerald-800 shadow-lg shadow-emerald-900/20",
  gold:
    "bg-gradient-to-b from-[#FBBF24] to-[#F59E0B] text-[#0F172A] border-amber-700 shadow-lg shadow-amber-900/20",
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
      ? "min-h-12 px-5 text-base rounded-xl md:min-h-[3.25rem] md:px-7 md:text-lg"
      : "min-h-11 px-4 text-sm rounded-xl md:min-h-12 md:px-5 md:text-base";

  return (
    <button
      className={`btn-3d sq-ui inline-flex cursor-pointer items-center justify-center gap-2 font-extrabold disabled:pointer-events-none disabled:opacity-50 ${sizeClass} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
