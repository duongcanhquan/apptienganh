import { getSupabase } from "@/lib/supabaseClient";
import type { PlayerMemory } from "@/types/game";

const STORAGE_PREFIX = "speak-quest:player-memory:v1";

export function playerKeyFromName(name: string): string {
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return "guest";
  return trimmed.replace(/\s+/g, "-").slice(0, 64);
}

function storageKey(playerKey: string): string {
  return `${STORAGE_PREFIX}:${playerKey}`;
}

export function emptyMemory(playerKey: string, name = ""): PlayerMemory {
  return {
    playerKey,
    name,
    mastered_ids: [],
    review_ids: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadLocalMemory(playerKey: string): PlayerMemory {
  if (typeof window === "undefined") return emptyMemory(playerKey);
  try {
    const raw = localStorage.getItem(storageKey(playerKey));
    if (!raw) return emptyMemory(playerKey);
    const parsed = JSON.parse(raw) as PlayerMemory;
    return {
      playerKey,
      name: parsed.name ?? "",
      mastered_ids: Array.isArray(parsed.mastered_ids)
        ? parsed.mastered_ids
        : [],
      review_ids: Array.isArray(parsed.review_ids) ? parsed.review_ids : [],
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return emptyMemory(playerKey);
  }
}

export function saveLocalMemory(memory: PlayerMemory): void {
  if (typeof window === "undefined") return;
  const next = { ...memory, updatedAt: new Date().toISOString() };
  localStorage.setItem(storageKey(memory.playerKey), JSON.stringify(next));
}

export async function loadPlayerMemory(
  playerKey: string,
  name = "",
): Promise<PlayerMemory> {
  const local = loadLocalMemory(playerKey);
  if (name && !local.name) local.name = name;

  const supabase = getSupabase();
  if (!supabase) return local;

  try {
    const { data, error } = await supabase
      .from("players")
      .select("player_key,name,mastered_ids,review_ids,updated_at")
      .eq("player_key", playerKey)
      .maybeSingle();

    if (error || !data) return local;

    const remote: PlayerMemory = {
      playerKey: data.player_key,
      name: data.name || name || local.name,
      mastered_ids: data.mastered_ids ?? [],
      review_ids: data.review_ids ?? [],
      updatedAt: data.updated_at ?? new Date().toISOString(),
    };

    // Merge union (prefer keeping both lists distinct)
    const mastered = Array.from(
      new Set([...local.mastered_ids, ...remote.mastered_ids]),
    );
    const review = Array.from(
      new Set(
        [...local.review_ids, ...remote.review_ids].filter(
          (id) => !mastered.includes(id),
        ),
      ),
    );

    const merged: PlayerMemory = {
      ...remote,
      mastered_ids: mastered,
      review_ids: review,
      name: name || remote.name || local.name,
    };
    saveLocalMemory(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function syncPlayerMemory(memory: PlayerMemory): Promise<void> {
  const cleaned: PlayerMemory = {
    ...memory,
    review_ids: memory.review_ids.filter(
      (id) => !memory.mastered_ids.includes(id),
    ),
    updatedAt: new Date().toISOString(),
  };
  saveLocalMemory(cleaned);

  const supabase = getSupabase();
  if (!supabase) return;

  try {
    await supabase.from("players").upsert(
      {
        player_key: cleaned.playerKey,
        name: cleaned.name,
        mastered_ids: cleaned.mastered_ids,
        review_ids: cleaned.review_ids,
        updated_at: cleaned.updatedAt,
      },
      { onConflict: "player_key" },
    );
  } catch (err) {
    console.warn("[playerMemory] supabase sync failed", err);
  }
}

export function applyResultToMemory(
  memory: PlayerMemory,
  questionId: string,
  opts: { firstTryPass: boolean; passed: boolean; redeemed: boolean },
): PlayerMemory {
  const mastered = new Set(memory.mastered_ids);
  const review = new Set(memory.review_ids);

  if (opts.redeemed || opts.firstTryPass) {
    mastered.add(questionId);
    review.delete(questionId);
  } else if (!opts.passed || !opts.firstTryPass) {
    // Failed or needed a retry → review (unless already mastered this session via redemption)
    if (!mastered.has(questionId)) {
      review.add(questionId);
    }
  }

  return {
    ...memory,
    mastered_ids: Array.from(mastered),
    review_ids: Array.from(review),
    updatedAt: new Date().toISOString(),
  };
}
