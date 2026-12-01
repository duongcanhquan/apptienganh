/**
 * Mobile media unlock + capability helpers.
 * iOS/Android block audio + can break Web Speech if another getUserMedia holds the mic.
 */

export function isTouchMobile(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent || "";
  const coarse =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  return (
    coarse ||
    /iPhone|iPad|iPod|Android|Mobile/i.test(ua) ||
    (navigator.maxTouchPoints ?? 0) > 1
  );
}

export function isLikelyIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent || "");
}

/** Whether we should avoid a second mic capture while Web Speech is listening. */
export function shouldAvoidParallelMicCapture(): boolean {
  return isTouchMobile() || isLikelyIOS();
}

let unlocked = false;

/**
 * Must run inside a user gesture (tap Bắt đầu / Nghe mẫu / Mic).
 * Unlocks AudioContext, HTMLAudioElement autoplay, and speechSynthesis on iOS.
 */
export async function unlockAllMediaPlayback(): Promise<void> {
  if (typeof window === "undefined") return;

  // 1) AudioContext
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AC) {
      const ctx = new AC();
      if (ctx.state === "suspended") await ctx.resume();
      // Play a tiny silent buffer so the context is truly hot
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
      // Keep context around via shared helper if available
      try {
        const { resumeSharedAudioContext } = await import(
          "@/lib/performanceAndHardware"
        );
        await resumeSharedAudioContext();
      } catch {
        /* ignore */
      }
      void ctx.close?.();
    }
  } catch {
    /* ignore */
  }

  // 2) HTMLAudioElement unlock
  try {
    const audio = new Audio(
      "data:audio/mp3;base64,//uQZAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAACcQCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA//////////////////////////////////////////////////////////////////8AAAA8TEFNRTMuMTAwAc0AAAAAAAAAABSAJAJAQgAAgAAAAnG8k2nKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    );
    audio.volume = 0.01;
    await audio.play().catch(() => undefined);
    audio.pause();
    audio.src = "";
  } catch {
    /* ignore */
  }

  // 3) speechSynthesis unlock (critical on iOS Safari)
  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      u.rate = 1;
      u.lang = "en-US";
      window.speechSynthesis.speak(u);
      // iOS sometimes needs speak without immediate cancel
      window.setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* ignore */
        }
      }, 40);
    }
  } catch {
    /* ignore */
  }

  unlocked = true;
}

export function mediaPlaybackUnlocked(): boolean {
  return unlocked;
}
