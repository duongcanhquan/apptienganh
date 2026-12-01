import type { ReactNode } from "react";

export function ScreenShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative mx-auto flex h-[100dvh] w-full max-w-6xl flex-col overflow-hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-8 md:py-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`sq-panel rounded-3xl border border-white/70 bg-white/95 p-4 shadow-xl shadow-blue-900/10 backdrop-blur-md md:p-7 ${className}`}
    >
      {children}
    </div>
  );
}
