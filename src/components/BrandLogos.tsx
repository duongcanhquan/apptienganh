"use client";

import Image from "next/image";
import type { ReactNode } from "react";

export const BRAND_ASSETS = {
  equest: "/brand/equest.png",
  vietmyBlue: "/brand/vietmy-blue.png",
  vietmyWhite: "/brand/vietmy-white.png",
} as const;

type Size = "xs" | "sm" | "md" | "lg";

const HEIGHT: Record<Size, string> = {
  xs: "h-8",
  sm: "h-10",
  md: "h-14",
  lg: "h-20",
};

type LogoProps = {
  size?: Size;
  className?: string;
  priority?: boolean;
};

/** Cao đẳng Việt Mỹ — bản xanh (nền tối sẵn), dùng trên nền sáng qua khung brand. */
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
      className={`relative overflow-hidden rounded-xl bg-black ${HEIGHT[size]} aspect-[16/10] ${className}`}
    >
      <Image
        src={src}
        alt="Cao đẳng Việt Mỹ - Hà Nội · Thành viên Tập đoàn Giáo dục EQuest"
        fill
        sizes="(max-width: 768px) 160px, 220px"
        className="object-contain object-center p-1"
        priority={priority}
      />
    </div>
  );
}

/** Logo tập đoàn EQuest */
export function EQuestLogo({
  size = "sm",
  className = "",
  priority = false,
}: LogoProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-black ${HEIGHT[size]} aspect-[16/9] ${className}`}
    >
      <Image
        src={BRAND_ASSETS.equest}
        alt="EQuest — The Quest for Excellence"
        fill
        sizes="(max-width: 768px) 120px, 180px"
        className="object-contain object-center p-1"
        priority={priority}
      />
    </div>
  );
}

/** Header M0: trường + Speak Quest */
export function HomeBrandHeader({
  actions,
}: {
  actions?: ReactNode;
}) {
  return (
    <div className="mb-1 flex shrink-0 items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <VietMyLogo size="sm" priority className="shrink-0 shadow-md" />
          <div className="min-w-0">
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-brand md:text-[11px]">
              Cao đẳng Việt Mỹ · Hà Nội
            </p>
            <h1 className="font-display bg-gradient-to-r from-[#1E4FA3] via-brand-bright to-[#D32F2F] bg-clip-text text-[clamp(1.75rem,5vw,3rem)] font-black leading-none tracking-tight text-transparent">
              Speak Quest
            </h1>
            <p className="mt-0.5 text-[11px] font-semibold text-ink/45 md:text-xs">
              V4.0 · Thành viên Tập đoàn EQuest
            </p>
          </div>
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap justify-end gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

/** Dải thành viên EQuest — chân trang / phiếu điểm */
export function EQuestAffiliationBar({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-ink/10 bg-[#0B1226] px-3 py-2.5 ${className}`}
    >
      <EQuestLogo size="xs" className="!h-9 shadow-sm" />
      <div className="min-w-0 text-center sm:text-left">
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
          Thành viên
        </p>
        <p className="text-xs font-semibold text-white/90">
          Tập đoàn Giáo dục EQuest
        </p>
        <p className="text-[10px] text-white/45">The Quest for Excellence</p>
      </div>
    </div>
  );
}

/** Khối logo trên phiếu điểm / PNG export */
export function ScorecardBrandLockup() {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <VietMyLogo size="sm" className="shadow-sm" />
        <EQuestLogo size="xs" className="!h-9 shadow-sm" />
      </div>
      <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-brand">
        Speak Quest · Real-world Assessment
      </p>
    </div>
  );
}

/** Logo nhỏ trên TopBar tối (bản trắng) */
export function TopBarBrandMark() {
  return (
    <div className="relative hidden h-8 w-12 shrink-0 overflow-hidden rounded-lg bg-black/40 sm:block">
      <Image
        src={BRAND_ASSETS.vietmyWhite}
        alt=""
        fill
        sizes="48px"
        className="object-contain p-0.5"
        aria-hidden
      />
    </div>
  );
}
