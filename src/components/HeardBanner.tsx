type Props = {
  text: string;
  confidence?: number | null;
  listening?: boolean;
};

export function HeardBanner({ text, confidence, listening }: Props) {
  if (!text && !listening) return null;

  return (
    <div className="w-full max-w-xl rounded-xl border border-brand/15 bg-white px-3 py-2 text-left shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-brand">
        {listening ? "Đang nghe" : "Nghe được"}
      </p>
      <p className="mt-0.5 text-base font-bold text-ink md:text-lg">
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
