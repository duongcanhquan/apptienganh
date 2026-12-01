/** Lightweight MediaRecorder — 32kbps mono for fast Gemini uploads. */

import { mimeBase } from "@/lib/mediaHardware";
import {
  createLightweightRecorder,
  stopMediaStream,
} from "@/lib/performanceAndHardware";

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

export class MicRecorder {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private mimeType = "";

  async start(): Promise<boolean> {
    await this.stop().catch(() => undefined);
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      this.chunks = [];
      this.recorder = createLightweightRecorder(this.stream, {
        audioBitsPerSecond: 32_000,
      });
      this.mimeType = this.recorder.mimeType || "audio/webm";
      this.recorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
      this.recorder.start(80);
      this.startedAt = Date.now();
      return true;
    } catch {
      this.cleanupStream();
      return false;
    }
  }

  async stop(): Promise<{ base64: string; mimeType: string } | null> {
    const recorder = this.recorder;
    if (!recorder) {
      this.cleanupStream();
      return null;
    }

    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(
          new Blob(this.chunks, {
            type: recorder.mimeType || this.mimeType || "audio/webm",
          }),
        );
      };
      try {
        if (recorder.state !== "inactive") recorder.stop();
        else resolve(new Blob([]));
      } catch {
        resolve(new Blob([]));
      }
    });

    this.recorder = null;
    this.cleanupStream();

    if (blob.size < 250) return null;
    void this.startedAt;
    const base64 = await blobToBase64(blob);
    const type = mimeBase(blob.type || this.mimeType || "audio/webm");
    return { base64, mimeType: type };
  }

  private cleanupStream() {
    stopMediaStream(this.stream);
    this.stream = null;
  }
}
