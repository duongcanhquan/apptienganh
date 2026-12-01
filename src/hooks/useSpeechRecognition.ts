"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  listenTimeoutMs,
  speechErrorVi,
} from "@/lib/mediaHardware";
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
  onFinal?: (result: SpeechResult) => void;
  onHardFailure?: (count: number, message: string) => void;
};

export function useSpeechRecognition(options: Options = {}) {
  const {
    lang = "en-US",
    continuous = false,
    interimResults = true,
    act = 1,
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
  const timeoutRef = useRef<number | null>(null);
  const actRef = useRef(act);
  onFinalRef.current = onFinal;
  onHardFailureRef.current = onHardFailure;
  actRef.current = act;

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
    setSupported(Boolean(Ctor));
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setError(null);
      clearListenTimeout();
      timeoutRef.current = window.setTimeout(() => {
        try {
          recognition.stop();
        } catch {
          /* ignore */
        }
        setError(
          "Hết thời gian thu âm — hãy thử lại hoặc dùng Tự chấm dự phòng.",
        );
        bumpFailure("timeout");
      }, listenTimeoutMs(actRef.current));
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      let conf = 0;

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const alt = result[0];
        if (!alt) continue;
        if (result.isFinal) {
          finalText += alt.transcript;
          conf = alt.confidence ?? 0;
        } else {
          interim += alt.transcript;
        }
      }

      if (interim) setInterimTranscript(interim.trim());

      if (finalText.trim()) {
        clearListenTimeout();
        const transcript = finalText.trim();
        const safeConfidence = conf > 0 ? conf : 0.75;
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
        "Trình duyệt không hỗ trợ Web Speech API — hãy dùng Chrome/Safari hoặc Tự chấm dự phòng.";
      setError(msg);
      bumpFailure("unsupported");
      return;
    }
    setError(null);
    setInterimTranscript("");
    setFinalTranscript("");
    setConfidence(0);
    try {
      recognition.start();
    } catch {
      try {
        recognition.abort();
        recognition.start();
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Không bắt đầu được mic";
        setError(msg);
        bumpFailure("start-failed");
      }
    }
  }, [bumpFailure]);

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
