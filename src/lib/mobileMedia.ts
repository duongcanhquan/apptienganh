/**
 * Mobile media unlock + capability helpers.
 * iOS/Android block audio + can break Web Speech if another getUserMedia holds the mic.
 */

export function isLikelyIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent || "");
}

/**
 * True phone/tablet only — do NOT use maxTouchPoints alone
 * (Windows laptops with touch/pen report maxTouchPoints >= 2).
 */
export function isTouchMobile(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent || "";
  if (/iPhone|iPod|Android.*Mobile|Mobile.*Android/i.test(ua)) return true;
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return true;
  // iPadOS 13+ desktop UA — coarse pointer + no hover
  const coarse =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  const noHover =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: none)").matches;
  return coarse && noHover && (navigator.maxTouchPoints ?? 0) > 0;
}

/** Whether we should avoid a second mic capture while Web Speech is listening. */
export function shouldAvoidParallelMicCapture(): boolean {
  return isTouchMobile() || isLikelyIOS();
}

let unlocked = false;

function resumeAnyAudioContext(): void {
  try {
    const w = window as unknown as { __sqAudioCtx?: AudioContext };
    if (w.__sqAudioCtx && w.__sqAudioCtx.state === "suspended") {
      void w.__sqAudioCtx.resume();
      return;
    }
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    w.__sqAudioCtx = ctx;
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* ignore */
  }
}

/**
 * Sync unlock for click handlers — never cancels speechSynthesis.
 */
export function unlockMediaSync(): void {
  if (typeof window === "undefined") return;
  resumeAnyAudioContext();
  try {
    window.speechSynthesis?.getVoices();
  } catch {
    /* ignore */
  }
  unlocked = true;
}

/**
 * Full unlock inside a user gesture.
 * ONLY AudioContext + HTMLAudio — never speechSynthesis.cancel()
 * (delayed cancel was silencing real sample/TTS on phones).
 */
export async function unlockAllMediaPlayback(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const { resumeSharedAudioContext, getSharedAudioContext } = await import(
      "@/lib/performanceAndHardware"
    );
    const ctx = (await resumeSharedAudioContext()) || getSharedAudioContext();
    if (ctx) {
      (window as unknown as { __sqAudioCtx?: AudioContext }).__sqAudioCtx = ctx;
    }
  } catch {
    resumeAnyAudioContext();
  }

  try {
    const audio = new Audio(
      "data:audio/mp3;base64,//uQZAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAACcQCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA//////////////////////////////////////////////////////////////////8AAAA8TEFNRTMuMTAwAc0AAAAAAAAAABSAJAJAQgAAgAAAAnG8k2nKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    );
    audio.volume = 0.01;
    await audio.play().catch(() => undefined);
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  } catch {
    /* ignore */
  }

  unlocked = true;
}

export function mediaPlaybackUnlocked(): boolean {
  return unlocked;
}
