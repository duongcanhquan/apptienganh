"use client";

import { useEffect, useRef, useState } from "react";
import {
  getSharedAudioContext,
  resumeSharedAudioContext,
  stopMediaStream,
} from "@/lib/performanceAndHardware";

/** Live mic energy 0–100 while `active` is true. Reuses shared AudioContext. */
export function useMicLevel(active: boolean) {
  const [level, setLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!active) {
      setLevel(0);
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      return;
    }

    let raf = 0;
    let cancelled = false;
    let source: MediaStreamAudioSourceNode | null = null;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        if (cancelled) {
          stopMediaStream(stream);
          return;
        }
        streamRef.current = stream;
        const audioCtx = await resumeSharedAudioContext();
        if (!audioCtx || cancelled) {
          stopMediaStream(stream);
          return;
        }
        source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          setLevel(Math.min(100, Math.round(avg * 1.4)));
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setLevel(0);
      }
    }

    void start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      try {
        source?.disconnect();
      } catch {
        /* ignore */
      }
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      // Keep shared AudioContext alive for reuse
      void getSharedAudioContext();
    };
  }, [active]);

  return level;
}
