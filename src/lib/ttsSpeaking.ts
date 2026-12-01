/** Tiny pub/sub so Lyon lip-syncs while TTS/MP3 plays. */

type Listener = (speaking: boolean) => void;

let speaking = false;
const listeners = new Set<Listener>();

export function setTtsSpeaking(next: boolean): void {
  if (speaking === next) return;
  speaking = next;
  listeners.forEach((l) => l(speaking));
}

export function getTtsSpeaking(): boolean {
  return speaking;
}

export function subscribeTtsSpeaking(listener: Listener): () => void {
  listeners.add(listener);
  listener(speaking);
  return () => listeners.delete(listener);
}
