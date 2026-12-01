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
      className={`relative mx-auto flex h-[100dvh] w-full max-w-6xl flex-col overflow-hidden px-2.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-2 md:px-5 md:py-3 ${className}`}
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
      className={`sq-bento-card border-white/80 bg-white/95 p-3 backdrop-blur-md md:p-4 ${className}`}
    >
      {children}
    </div>
  );
}
