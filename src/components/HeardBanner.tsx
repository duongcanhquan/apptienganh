type Props = {
  text: string;
  confidence?: number | null;
  listening?: boolean;
};

export function HeardBanner({ text, confidence, listening }: Props) {
  if (!text && !listening) return null;

  return (
    <div className="w-full max-w-xl rounded-2xl border border-brand/15 bg-white px-4 py-3 text-left shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand">
        {listening ? "Đang nghe…" : "Mình nghe được"}
      </p>
      <p className="mt-1 text-xl font-bold text-ink">
        {text || (listening ? "…" : "—")}
      </p>
      {typeof confidence === "number" && confidence > 0 && !listening ? (
        <p className="mt-1 text-sm text-ink/50">
          Độ tin cậy: {(confidence * 100).toFixed(0)}%
        </p>
      ) : null}
    </div>
  );
}
