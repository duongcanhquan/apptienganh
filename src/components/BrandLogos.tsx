"use client";

import Image from "next/image";
import type { ReactNode } from "react";

export const BRAND_ASSETS = {
  equest: "/brand/equest-clear.png",
  vietmyBlue: "/brand/vietmy-clear.png",
  vietmyWhite: "/brand/vietmy-white-clear.png",
  /** Fallback originals (black plate) */
  equestPlate: "/brand/equest.png",
  vietmyPlate: "/brand/vietmy-blue.png",
} as const;

type Size = "xs" | "sm" | "md" | "lg";

const HEIGHT: Record<Size, string> = {
  xs: "h-8",
  sm: "h-10",
  md: "h-12",
  lg: "h-16",
};

type LogoProps = {
  size?: Size;
  className?: string;
  priority?: boolean;
};

/** Cao đẳng Việt Mỹ — logo tách nền, khung trắng nhẹ. */
export function VietMyLogo({
  size = "md",
  className = "",
  priority = false,
  variant = "blue",
}: LogoProps & { variant?: "blue" | "white" }) {
  const src =
    variant === "white" ? BRAND_ASSETS.vietmyWhite : BRAND_ASSETS.vietmyBlue;
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-md shadow-blue-900/10 ${HEIGHT[size]} aspect-[16/11] ${className}`}
    >
      <Image
        src={src}
        alt="Cao đẳng Việt Mỹ - Hà Nội · Thành viên Tập đoàn Giáo dục EQuest"
        fill
        sizes="(max-width: 768px) 160px, 220px"
        className="object-contain object-center p-1.5"
        priority={priority}
      />
    </div>
  );
}

/** Logo tập đoàn EQuest — tách nền */
export function EQuestLogo({
  size = "sm",
  className = "",
  priority = false,
}: LogoProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-md shadow-blue-900/10 ${HEIGHT[size]} aspect-[16/12] ${className}`}
    >
      <Image
        src={BRAND_ASSETS.equest}
        alt="EQuest — The Quest for Excellence"
        fill
        sizes="(max-width: 768px) 120px, 180px"
        className="object-contain object-center p-1.5"
        priority={priority}
      />
    </div>
  );
}

/** Header M0: trường + Speak Quest — gọn cho laptop ngắn */
export function HomeBrandHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-2 md:h-12">
      <div className="flex min-w-0 items-center gap-2 md:gap-2.5">
        <VietMyLogo size="xs" priority className="shrink-0 !h-9 md:!h-10" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h1 className="font-display truncate text-lg font-extrabold leading-none tracking-tight text-[#0B1220] md:text-xl">
              Speak <span className="text-[#1E4FA3]">Quest</span>
            </h1>
            <span className="inline-flex items-center rounded-full bg-[#E8F1FF] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#1E4FA3] ring-1 ring-[#BFDBFE]">
              V4.0 · EQuest
            </span>
          </div>
          <p className="mt-0.5 hidden text-[10px] font-medium text-[#52627A] sm:block">
            Cao đẳng Việt Mỹ · Hà Nội
          </p>
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 md:gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}

/** Dải thành viên EQuest — chân trang / phiếu điểm */
export function EQuestAffiliationBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2 shadow-sm ${className}`}
    >
      <EQuestLogo size="xs" className="!h-9" />
      <div className="min-w-0 text-center sm:text-left">
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#475569]">
          Thành viên
        </p>
        <p className="text-xs font-semibold text-[#0F172A]">
          Tập đoàn Giáo dục EQuest
        </p>
        <p className="text-[10px] text-[#64748B]">The Quest for Excellence</p>
      </div>
    </div>
  );
}

/** Khối logo trên phiếu điểm / PNG export */
export function ScorecardBrandLockup() {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <VietMyLogo size="sm" className="!h-10" />
        <EQuestLogo size="xs" className="!h-9" />
      </div>
      <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#1E4FA3]">
        Speak Quest · Real-world Assessment
      </p>
    </div>
  );
}

/** Logo nhỏ trên TopBar sáng */
export function TopBarBrandMark() {
  return (
    <div className="relative hidden h-8 w-11 shrink-0 overflow-hidden rounded-xl border border-white/40 bg-white/95 sm:block">
      <Image
        src={BRAND_ASSETS.vietmyBlue}
        alt=""
        fill
        sizes="44px"
        className="object-contain p-0.5"
        aria-hidden
      />
    </div>
  );
}
