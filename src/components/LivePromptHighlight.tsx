"use client";

import { displayWords, matchedTokenMask } from "@/lib/liveHighlight";

type Props = {
  /** Expected prompt / keywords sentence */
  text: string;
  /** Live interim + final transcript */
  heard: string;
  className?: string;
  /** Show `|` between thought groups when provided */
  groups?: string[];
};

export function LivePromptHighlight({
  text,
  heard,
  className = "",
  groups,
}: Props) {
  if (groups && groups.length > 1) {
    let offset = 0;
    const masks: boolean[][] = groups.map((g) => {
      const m = matchedTokenMask(g, heard);
      offset += m.length;
      void offset;
      return m;
    });
    // Prefer matching against full sentence for continuity
    const fullMask = matchedTokenMask(groups.join(" "), heard);
    let cursor = 0;

    return (
      <p className={`leading-relaxed ${className}`}>
        {groups.map((g, gi) => {
          const words = displayWords(g);
          const nodes = words.map((w, wi) => {
            const hit = fullMask[cursor] ?? masks[gi]?.[wi] ?? false;
            cursor += 1;
            return (
              <span
                key={`${gi}-${wi}`}
                className={
                  hit
                    ? "rounded px-0.5 font-semibold text-correct transition-colors duration-150"
                    : "text-ink/85"
                }
              >
                {w}
                {wi < words.length - 1 ? " " : ""}
              </span>
            );
          });
          return (
            <span key={gi}>
              {nodes}
              {gi < groups.length - 1 ? (
                <span className="mx-1.5 font-black text-brand/50">|</span>
              ) : null}
            </span>
          );
        })}
      </p>
    );
  }

  const words = displayWords(text);
  const mask = matchedTokenMask(text, heard);

  return (
    <p className={`leading-relaxed ${className}`}>
      {words.map((w, i) => (
        <span
          key={`${w}-${i}`}
          className={
            mask[i]
              ? "rounded px-0.5 font-semibold text-correct transition-colors duration-150"
              : "text-ink/85"
          }
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
