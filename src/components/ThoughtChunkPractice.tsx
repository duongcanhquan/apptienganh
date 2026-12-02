"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { LivePromptHighlight } from "@/components/LivePromptHighlight";
import { useGame } from "@/context/GameContext";
import { chunkThoughtGroups } from "@/lib/thoughtChunks";
import { playText } from "@/lib/tts";

type Props = {
  sentence: string;
  heard: string;
  enabled: boolean;
};

export function ThoughtChunkPractice({ sentence, heard, enabled }: Props) {
  const { practiceLocale } = useGame();
  const groups = useMemo(() => chunkThoughtGroups(sentence), [sentence]);
  const [chunkMode, setChunkMode] = useState(false);
  const [chunkIndex, setChunkIndex] = useState(0);

  if (!enabled || groups.length < 2) return null;

  const active = groups[Math.min(chunkIndex, groups.length - 1)] ?? "";

  return (
    <div className="mt-3 w-full rounded-2xl border border-brand/15 bg-brand-soft/70 px-3 py-3 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-[11px] font-bold uppercase tracking-wider text-brand">
          Thought-group · Ngắt nhịp
        </p>
        <Button
          size="md"
          variant={chunkMode ? "primary" : "secondary"}
          className="!min-h-9 !px-3 !text-xs"
          onClick={() => {
            setChunkMode((v) => !v);
            setChunkIndex(0);
          }}
        >
          {chunkMode ? "Đọc cả câu" : "Luyện từng cụm"}
        </Button>
      </div>

      {chunkMode ? (
        <div className="mt-2">
          <p className="text-xs text-ink/50">
            Cụm {chunkIndex + 1}/{groups.length}
          </p>
          <LivePromptHighlight
            text={active}
            heard={heard}
            className="mt-1 text-base font-semibold md:text-lg"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="md"
              variant="secondary"
              className="!min-h-9 !px-3 !text-xs"
              onClick={() =>
                void playText(active, { rate: 0.85, locale: practiceLocale })
              }
            >
              Nghe cụm
            </Button>
            <Button
              size="md"
              variant="secondary"
              className="!min-h-9 !px-3 !text-xs"
              disabled={chunkIndex <= 0}
              onClick={() => setChunkIndex((i) => Math.max(0, i - 1))}
            >
              Cụm trước
            </Button>
            <Button
              size="md"
              className="!min-h-9 !px-3 !text-xs"
              disabled={chunkIndex >= groups.length - 1}
              onClick={() =>
                setChunkIndex((i) => Math.min(groups.length - 1, i + 1))
              }
            >
              Cụm sau
            </Button>
          </div>
        </div>
      ) : (
        <LivePromptHighlight
          text={sentence}
          heard={heard}
          groups={groups}
          className="mt-2 text-sm font-medium md:text-base"
        />
      )}
    </div>
  );
}
