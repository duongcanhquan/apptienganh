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
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    // Prefer shared context if already created by SFX / mic level
    const w = window as unknown as { __sqAudioCtx?: AudioContext };
    if (w.__sqAudioCtx && w.__sqAudioCtx.state === "suspended") {
      void w.__sqAudioCtx.resume();
    }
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
  unlocked = true;
}

/**
 * Must run inside a user gesture (tap Bắt đầu / Nghe mẫu / Mic).
 * Unlocks AudioContext + HTMLAudio. Avoid speechSynthesis silent-speak on desktop
 * (cancel races kill the real sample).
 */
export async function unlockAllMediaPlayback(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const { resumeSharedAudioContext, getSharedAudioContext } = await import(
      "@/lib/performanceAndHardware"
    );
    const ctx = await resumeSharedAudioContext();
    if (ctx) {
      (window as unknown as { __sqAudioCtx?: AudioContext }).__sqAudioCtx = ctx;
    } else {
      getSharedAudioContext();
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

  // Phones only — desktop cancel races silence real samples
  if (isTouchMobile() || isLikelyIOS()) {
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(" ");
        u.volume = 0;
        u.rate = 1;
        u.lang = "en-US";
        window.speechSynthesis.speak(u);
        window.setTimeout(() => {
          try {
            window.speechSynthesis.cancel();
          } catch {
            /* ignore */
          }
        }, 80);
      }
    } catch {
      /* ignore */
    }
  }

  unlocked = true;
}

export function mediaPlaybackUnlocked(): boolean {
  return unlocked;
}
