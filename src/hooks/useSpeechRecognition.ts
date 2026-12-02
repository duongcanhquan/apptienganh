"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  listenTimeoutMs,
  speechErrorVi,
} from "@/lib/mediaHardware";
import {
  shouldAvoidParallelMicCapture,
  unlockAllMediaPlayback,
  unlockMediaSync,
} from "@/lib/mobileMedia";
import { pickBestTranscript } from "@/lib/speechMatcher";
import {
  getSpeechRecognitionConstructor,
  type SpeechRecognitionLike,
} from "@/lib/speechTypes";

export type SpeechResult = {
  transcript: string;
  confidence: number;
  raw: string;
};

type Options = {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  /** Act/round for auto-stop timeout (1–3: 10s, 4: 20s) */
  act?: number;
  /**
   * Expected prompt — used to pick the best ASR alternative
   * (homophones / near-misses) instead of always taking alt[0].
   */
  matchAgainst?: string;
  onFinal?: (result: SpeechResult) => void;
  onHardFailure?: (count: number, message: string) => void;
};

export function useSpeechRecognition(options: Options = {}) {
  const {
    lang = "en-US",
    continuous = false,
    interimResults = true,
    act = 1,
    matchAgainst = "",
    onFinal,
    onHardFailure,
  } = options;

  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [failureCount, setFailureCount] = useState(0);
  const [forceManual, setForceManual] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinal);
  const onHardFailureRef = useRef(onHardFailure);
  const matchAgainstRef = useRef(matchAgainst);
  const timeoutRef = useRef<number | null>(null);
  const actRef = useRef(act);
  const committedRef = useRef("");

  useEffect(() => {
    onFinalRef.current = onFinal;
    onHardFailureRef.current = onHardFailure;
    actRef.current = act;
    matchAgainstRef.current = matchAgainst;
  }, [onFinal, onHardFailure, act, matchAgainst]);

  const clearListenTimeout = useCallback(() => {
    if (timeoutRef.current != null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const bumpFailure = useCallback((message: string) => {
    setFailureCount((c) => {
      const next = c + 1;
      if (next >= 2) setForceManual(true);
      onHardFailureRef.current?.(next, message);
      return next;
    });
  }, []);

  useEffect(() => {
    const Ctor = getSpeechRecognitionConstructor();
    const ok = Boolean(Ctor);
    queueMicrotask(() => setSupported(ok));
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    // More alts → pickBestTranscript can rescue near-miss ASR hypotheses.
    recognition.maxAlternatives = 5;

    recognition.onstart = () => {
      setListening(true);
      setError(null);
      committedRef.current = "";
      clearListenTimeout();
      timeoutRef.current = window.setTimeout(() => {
        try {
          recognition.stop();
        } catch {
          /* ignore */
        }
        setError("Hết giờ — bấm mic và nói lại nhé.");
        bumpFailure("timeout");
      }, listenTimeoutMs(actRef.current));
    };

    recognition.onresult = (event) => {
      let interim = "";
      const finalPieces: string[] = [];
      let conf = 0;
      const expected = matchAgainstRef.current;

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;

        if (result.isFinal) {
          const alts: Array<{ transcript: string; confidence: number }> = [];
          for (let a = 0; a < Math.min(result.length || 1, 5); a += 1) {
            const alt = result[a];
            if (!alt?.transcript?.trim()) continue;
            alts.push({
              transcript: alt.transcript.trim(),
              confidence: alt.confidence ?? 0,
            });
          }
          const picked = pickBestTranscript(alts, expected);
          if (picked.transcript) {
            finalPieces.push(picked.transcript);
            if (picked.confidence > 0) conf = picked.confidence;
          }
        } else {
          const alt = result[0];
          if (alt?.transcript) interim += alt.transcript;
        }
      }

      if (interim) setInterimTranscript(interim.trim());

      if (finalPieces.length) {
        clearListenTimeout();
        const piece = finalPieces.join(" ").trim();
        const transcript = continuous
          ? `${committedRef.current} ${piece}`.trim()
          : piece;
        committedRef.current = transcript;

        const safeConfidence = conf > 0 ? conf : 0;
        setFinalTranscript(transcript);
        setInterimTranscript("");
        setConfidence(safeConfidence);
        onFinalRef.current?.({
          transcript,
          confidence: safeConfidence,
          raw: transcript,
        });
      }
    };

    recognition.onerror = (event) => {
      clearListenTimeout();
      setListening(false);
      const code = event.error || "";
      if (code === "aborted") {
        setError(null);
        return;
      }
      const msg = speechErrorVi(code);
      setError(msg || null);
      if (code === "not-allowed" || code === "network" || code === "audio-capture") {
        bumpFailure(code);
      } else if (code === "no-speech") {
        bumpFailure(code);
      }
    };

    recognition.onend = () => {
      clearListenTimeout();
      setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      clearListenTimeout();
      try {
        recognition.abort();
      } catch {
        /* ignore */
      }
      recognitionRef.current = null;
    };
  }, [lang, continuous, interimResults, clearListenTimeout, bumpFailure]);

  const start = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      const msg =
        "Trình duyệt này chưa nghe được mic. Hãy mở Chrome hoặc Safari rồi nói lại.";
      setError(msg);
      bumpFailure("unsupported");
      setForceManual(true);
      return;
    }
    setError(null);
    setInterimTranscript("");
    setFinalTranscript("");
    setConfidence(0);
    committedRef.current = "";

    const begin = () => {
      try {
        recognition.lang = lang;
        recognition.start();
      } catch {
        try {
          recognition.abort();
          recognition.lang = lang;
          recognition.start();
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Không bắt đầu được mic";
          setError(msg);
          bumpFailure("start-failed");
          setForceManual(true);
        }
      }
    };

    // Unlock audio in the same gesture; phones avoid getUserMedia probe
    // (it steals the mic from Web Speech on iOS/Android WebViews).
    unlockMediaSync();
    if (shouldAvoidParallelMicCapture()) {
      void unlockAllMediaPlayback().catch(() => undefined);
      // Let any prior MediaStream fully release before Web Speech grabs the mic
      window.setTimeout(begin, 60);
      return;
    }

    // Desktop: permission warm-up, then short gap so the track is free
    if (navigator.mediaDevices?.getUserMedia) {
      void navigator.mediaDevices
        .getUserMedia({ audio: true, video: false })
        .then((stream) => {
          stream.getTracks().forEach((t) => t.stop());
          window.setTimeout(begin, 80);
        })
        .catch(() => {
          // Still try SpeechRecognition — some browsers grant mic only via it
          begin();
        });
      return;
    }
    begin();
  }, [bumpFailure, lang]);

  const stop = useCallback(() => {
    clearListenTimeout();
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
  }, [clearListenTimeout]);

  const reset = useCallback(() => {
    clearListenTimeout();
    committedRef.current = "";
    setInterimTranscript("");
    setFinalTranscript("");
    setConfidence(0);
    setError(null);
  }, [clearListenTimeout]);

  return {
    supported,
    listening,
    interimTranscript,
    finalTranscript,
    confidence,
    error,
    failureCount,
    forceManual,
    heardText: finalTranscript || interimTranscript,
    start,
    stop,
    reset,
  };
}
