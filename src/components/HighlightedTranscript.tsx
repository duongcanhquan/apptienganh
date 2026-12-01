import { normalizeText } from "@/lib/pronunciation";

type Props = {
  text: string;
  weakWords?: string[];
  className?: string;
};

export function HighlightedTranscript({
  text,
  weakWords = [],
  className = "",
}: Props) {
  const weak = new Set(weakWords.map((w) => normalizeText(w)));
  const parts = text.split(/(\s+)/);

  return (
    <p className={`leading-relaxed ${className}`}>
      {parts.map((part, i) => {
        if (/^\s+$/.test(part) || !part) {
          return <span key={i}>{part}</span>;
        }
        const clean = normalizeText(part.replace(/[^a-zA-Z0-9']/g, ""));
        const isWeak = clean.length > 0 && weak.has(clean);
        return (
          <span
            key={i}
            className={
              isWeak
                ? "rounded bg-accent/15 px-0.5 font-bold text-accent underline decoration-2"
                : undefined
            }
          >
            {part}
          </span>
        );
      })}
    </p>
  );
}
