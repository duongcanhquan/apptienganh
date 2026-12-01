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
      className={`relative mx-auto flex h-[100dvh] max-h-[100dvh] w-full max-w-6xl flex-col overflow-hidden px-2 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1.5 md:px-4 md:py-2 ${className}`}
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
      className={`sq-bento-card border-white/80 bg-white/95 p-2.5 backdrop-blur-md md:p-3 ${className}`}
    >
      {children}
    </div>
  );
}
