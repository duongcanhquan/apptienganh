"use client";

import { displayWords, matchedTokenMask } from "@/lib/liveHighlight";
import { isCjkText } from "@/lib/speechMatcher";

type Props = {
  /** Expected prompt / keywords sentence */
  text: string;
  /** Live interim + final transcript */
  heard: string;
  className?: string;
  /** Show `|` between thought groups when provided */
  groups?: string[];
};

function joiner(text: string): string {
  return isCjkText(text) ? "" : " ";
}

export function LivePromptHighlight({
  text,
  heard,
  className = "",
  groups,
}: Props) {
  if (groups && groups.length > 1) {
    const masks: boolean[][] = groups.map((g) => matchedTokenMask(g, heard));
    const fullMask = matchedTokenMask(groups.join(" "), heard);
    const starts = groups.reduce<number[]>((acc, g, i) => {
      if (i === 0) return [0];
      return [...acc, acc[i - 1] + displayWords(groups[i - 1]).length];
    }, []);

    return (
      <p className={`leading-relaxed ${className}`}>
        {groups.map((g, gi) => {
          const words = displayWords(g);
          const start = starts[gi] ?? 0;
          const gap = joiner(g);
          return (
            <span key={gi}>
              {words.map((w, wi) => {
                const hit = fullMask[start + wi] ?? masks[gi]?.[wi] ?? false;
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
                    {wi < words.length - 1 ? gap : ""}
                  </span>
                );
              })}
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
  const gap = joiner(text);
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
          {i < words.length - 1 ? gap : ""}
        </span>
      ))}
    </p>
  );
}
