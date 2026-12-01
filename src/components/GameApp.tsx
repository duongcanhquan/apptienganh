"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActTransitionBanner } from "@/components/ActTransitionBanner";
import { BoonSelectionModal } from "@/components/BoonSelectionModal";
import { DynamicBackground } from "@/components/DynamicBackground";
import { InAppBrowserBanner } from "@/components/InAppBrowserBanner";
import { MicroBadgeToast } from "@/components/MicroBadgeToast";
import { GameProvider, useGame } from "@/context/GameContext";
import { M0Home } from "@/components/screens/M0Home";
import { M3RoundIntro } from "@/components/screens/M3RoundIntro";
import { M4Question } from "@/components/screens/M4Question";
import { M5QuestionResult } from "@/components/screens/M5QuestionResult";
import { M6RoundResult } from "@/components/screens/M6RoundResult";
import { M7Summary } from "@/components/screens/M7Summary";
import { applyPerformanceModeToDocument } from "@/lib/performanceAndHardware";
import type { RoundNumber } from "@/types/game";

function ScreenRouter() {
  const {
    screen,
    currentRound,
    feverMode,
    showBoonSelect,
    boonOffer,
    selectBoon,
    pendingBadge,
    clearPendingBadge,
  } = useGame();

  const prevRound = useRef<RoundNumber | null>(null);
  const [transitionAct, setTransitionAct] = useState<RoundNumber | null>(null);

  useEffect(() => {
    applyPerformanceModeToDocument();
  }, []);

  useEffect(() => {
    if (screen !== "M3") return;
    if (prevRound.current === currentRound) return;
    // Fire cinematic banner when entering a chapter intro
    setTransitionAct(currentRound);
    prevRound.current = currentRound;
  }, [screen, currentRound]);

  // Reset tracker when returning to lobby
  useEffect(() => {
    if (screen === "M0") prevRound.current = null;
  }, [screen]);

  const clearTransition = useCallback(() => setTransitionAct(null), []);

  let content = <M0Home />;
  switch (screen) {
    case "M0":
      content = <M0Home />;
      break;
    case "M3":
      content = <M3RoundIntro />;
      break;
    case "M4":
      content = <M4Question />;
      break;
    case "M5":
      content = <M5QuestionResult />;
      break;
    case "M6":
      content = <M6RoundResult />;
      break;
    case "M7":
      content = <M7Summary />;
      break;
  }

  return (
    <>
      <DynamicBackground screen={screen} round={currentRound} />
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          className={`relative h-[100dvh] w-full overflow-hidden ${
            feverMode ? "fever-frame" : ""
          }`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28 }}
        >
          {content}
        </motion.div>
      </AnimatePresence>
      <ActTransitionBanner act={transitionAct} onDone={clearTransition} />
      <BoonSelectionModal
        open={showBoonSelect}
        offer={boonOffer}
        onSelect={selectBoon}
      />
      <MicroBadgeToast badgeId={pendingBadge} onDone={clearPendingBadge} />
      <InAppBrowserBanner />
    </>
  );
}

export function GameApp() {
  return (
    <GameProvider>
      <div className="sq-stage relative h-[100dvh] w-full overflow-hidden text-ink">
        <ScreenRouter />
      </div>
    </GameProvider>
  );
}
