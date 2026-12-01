/**
 * Cross-platform mic/camera/audio helpers for Speak Quest deploy hardening.
 */

export type SupportedAudioMime =
  | "audio/webm;codecs=opus"
  | "audio/webm"
  | "audio/mp4"
  | "audio/ogg;codecs=opus"
  | "audio/ogg"
  | "";

const AUDIO_MIME_CANDIDATES: SupportedAudioMime[] = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

export function pickSupportedAudioMime(): SupportedAudioMime {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of AUDIO_MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(t)) return t;
    } catch {
      /* ignore */
    }
  }
  return "";
}

const VIDEO_MIME_CANDIDATES = [
  // Prefer video-only-friendly types (preview stream may omit audio)
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4",
  "video/webm;codecs=vp8",
  "video/webm;codecs=vp9",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4;codecs=h264,aac",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
] as const;

/** Prefer MP4 on iOS Safari; WebM on Chrome/Android. */
export function pickSupportedVideoMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of VIDEO_MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(t)) return t;
    } catch {
      /* ignore */
    }
  }
  return "";
}

/** Base mime without codecs — safer for Gemini inlineData. */
export function mimeBase(mime: string): string {
  return (mime || "audio/webm").split(";")[0].trim() || "audio/webm";
}

export function isLikelyInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const markers = [
    "FBAN",
    "FBAV",
    "Instagram",
    "Line/",
    "Zalo",
    "TikTok",
    "BytedanceWebview",
    "musical_ly",
    "MicroMessenger",
    "; wv)",
  ];
  return markers.some((m) => ua.includes(m));
}

export function speechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function getUserMediaSupported(): boolean {
  return Boolean(
    typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function",
  );
}

export type HardwareGate = {
  ok: boolean;
  inAppBrowser: boolean;
  speechOk: boolean;
  mediaOk: boolean;
  messageVi: string;
};

export function assessHardwareGate(): HardwareGate {
  const inAppBrowser = isLikelyInAppBrowser();
  const speechOk = speechRecognitionSupported();
  const mediaOk = getUserMediaSupported();
  if (inAppBrowser && (!speechOk || !mediaOk)) {
    return {
      ok: false,
      inAppBrowser: true,
      speechOk,
      mediaOk,
      messageVi:
        "Trình duyệt nhúng (Zalo/Facebook/TikTok) thường chặn Micro & nhận dạng giọng nói. Hãy mở bằng Chrome hoặc Safari.",
    };
  }
  if (!speechOk && !mediaOk) {
    return {
      ok: false,
      inAppBrowser,
      speechOk,
      mediaOk,
      messageVi:
        "Trình duyệt hiện tại không hỗ trợ Micro/Speech. Vui lòng dùng Chrome (Android) hoặc Safari (iOS).",
    };
  }
  // Mic permission OK but no Web Speech (một số WebView/iOS cũ) — vẫn cho chơi + tự chấm
  if (!speechOk && mediaOk) {
    return {
      ok: true,
      inAppBrowser,
      speechOk: false,
      mediaOk,
      messageVi:
        "Trình duyệt hỗ trợ Micro nhưng nhận dạng giọng nói hạn chế. Vào trận vẫn chơi được — dùng nút Tự chấm dự phòng nếu mic không nghe.",
    };
  }
  return {
    ok: true,
    inAppBrowser,
    speechOk,
    mediaOk,
    messageVi: "",
  };
}

/** Map Web Speech error codes → Lyon-friendly Vietnamese. */
export function speechErrorVi(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Bạn đã từ chối quyền Micro. Hãy bật quyền mic trong trình duyệt rồi thử lại.";
    case "no-speech":
      return "Lyon chưa nghe thấy tiếng — nói gần mic hơn một chút nhé!";
    case "network":
      return "Mất kết nối mạng khi nhận dạng giọng nói. Kiểm tra Wi‑Fi/4G rồi thử lại.";
    case "audio-capture":
      return "Không bắt được tín hiệu micro. Kiểm tra thiết bị hoặc đóng app khác đang dùng mic.";
    case "aborted":
      return "";
    default:
      return code
        ? `Micro gặp sự cố (${code}). Bạn có thể dùng nút Tự chấm dự phòng.`
        : "Micro gặp sự cố. Bạn có thể dùng nút Tự chấm dự phòng.";
  }
}

export async function resumeAudioContext(
  ctx?: AudioContext | null,
): Promise<void> {
  try {
    if (ctx && ctx.state === "suspended") await ctx.resume();
  } catch {
    /* ignore */
  }
}

/** Fetch with hard timeout (ms). */
export async function fetchWithTimeout(
  url: string,
  ms: number,
  init?: RequestInit,
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      ...init,
      signal: init?.signal ?? ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === "undefined") return Promise.resolve(false);
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/** Round-aware listen timeout (ms). */
export function listenTimeoutMs(act: number): number {
  return act >= 4 ? 20_000 : 10_000;
}
