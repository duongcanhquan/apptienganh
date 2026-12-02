/** Capture a short mic clip as base64 for multimodal scoring (32kbps). */

import { mimeBase } from "@/lib/mediaHardware";
import {
  createLightweightRecorder,
  stopMediaStream,
} from "@/lib/performanceAndHardware";

export type AudioClip = {
  base64: string;
  mimeType: string;
  durationMs: number;
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function recordAudioClip(
  maxMs = 6000,
): Promise<AudioClip | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices) {
    return null;
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    const chunks: Blob[] = [];
    const recorder = createLightweightRecorder(stream, {
      audioBitsPerSecond: 32_000,
    });

    const stopped = new Promise<Blob>((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        resolve(
          new Blob(chunks, {
            type: recorder.mimeType || "audio/webm",
          }),
        );
      };
    });

    recorder.start(100);
    await new Promise((r) => setTimeout(r, maxMs));
    if (recorder.state !== "inactive") recorder.stop();
    const blob = await stopped;
    const base64 = await blobToBase64(blob);
    return {
      base64,
      mimeType: mimeBase(blob.type || "audio/webm"),
      durationMs: maxMs,
    };
  } catch {
    return null;
  } finally {
    stopMediaStream(stream);
  }
}

/** Record while a callback runs (e.g. speech recognition). Caps at maxMs. */
export async function recordWhile(
  work: () => Promise<void>,
  maxMs = 6000,
): Promise<AudioClip | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices) {
    await work();
    return null;
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    const chunks: Blob[] = [];
    const recorder = createLightweightRecorder(stream, {
      audioBitsPerSecond: 32_000,
    });

    const stopped = new Promise<Blob>((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        resolve(
          new Blob(chunks, {
            type: recorder.mimeType || "audio/webm",
          }),
        );
      };
    });

    recorder.start(100);
    const timer = window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, maxMs);

    try {
      await work();
    } finally {
      window.clearTimeout(timer);
      if (recorder.state !== "inactive") recorder.stop();
    }

    const blob = await stopped;
    if (blob.size < 200) return null;
    const base64 = await blobToBase64(blob);
    return {
      base64,
      mimeType: mimeBase(blob.type || "audio/webm"),
      durationMs: maxMs,
    };
  } catch {
    await work().catch(() => undefined);
    return null;
  } finally {
    stopMediaStream(stream);
  }
}

export type AudioEvalResult = {
  listened: boolean;
  actualHeard: string;
  pronunciationErrors: string[];
  intonationScore: number;
  fluencyWpm: number;
  improvedSentence: string;
  feedbackVi: string;
  criticalError: boolean;
};

export async function evaluateAudioClip(params: {
  audioBase64: string;
  mimeType: string;
  expectedText: string;
  act: number;
  word?: string | null;
  locale?: string;
}): Promise<AudioEvalResult | null> {
  try {
    const res = await fetch("/api/evaluate-audio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) return null;
    return (await res.json()) as AudioEvalResult;
  } catch {
    return null;
  }
}
