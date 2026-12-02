import { Ear } from "lucide-react";

type Props = {
  text: string;
  confidence?: number | null;
  listening?: boolean;
  /** Compact single-line for mobile listen mode */
  compact?: boolean;
  className?: string;
};

export function HeardBanner({
  text,
  confidence,
  listening,
  compact = false,
  className = "",
}: Props) {
  if (!text && !listening) return null;

  if (compact) {
    return (
      <div
        className={`flex w-full max-w-xl items-center gap-2 rounded-lg border border-brand/15 bg-white/95 px-2.5 py-1.5 text-left shadow-sm ${className}`}
      >
        <Ear className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-ink">
          <span className="mr-1.5 text-xs font-extrabold text-brand">
            {listening ? "Nghe" : "Được"}
          </span>
          {text || (listening ? "…" : "—")}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-xl rounded-xl border border-brand/15 bg-white px-3 py-2 text-left shadow-sm ${className}`}
    >
      <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-brand">
        <Ear className="h-4 w-4" aria-hidden />
        {listening ? "Đang nghe" : "Nghe được"}
      </p>
      <p className="mt-0.5 line-clamp-3 text-base font-bold text-ink md:text-lg">
        {text || (listening ? "…" : "—")}
      </p>
      {typeof confidence === "number" && confidence > 0 && !listening ? (
        <p className="mt-0.5 text-[11px] text-ink/45">
          {(confidence * 100).toFixed(0)}%
        </p>
      ) : null}
    </div>
  );
}
