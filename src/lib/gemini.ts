import { GoogleGenAI } from "@google/genai";

/**
 * Production Flash model. Override with GEMINI_MODEL if needed.
 * Keep one lite fallback for temporary capacity / 503 overload.
 */
export const GEMINI_MODELS = [
  process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);

const DEFAULT_TIMEOUT_MS = 18_000;

export function getGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

/** Strip ```json fences and parse safely; return fallback on failure. */
export function safeParseGeminiJson<T>(
  text: string,
  fallback?: T,
): T | null {
  const raw = String(text ?? "").trim();
  if (!raw) return fallback ?? null;

  const unfenced = raw
    .replace(/^```(?:json|JSON)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const candidates = [unfenced];
  const brace = unfenced.match(/\{[\s\S]*\}/);
  if (brace?.[0] && brace[0] !== unfenced) candidates.push(brace[0]);

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      /* try next */
    }
  }
  return fallback ?? null;
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`[gemini] timeout after ${ms}ms (${label})`)),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function generateGeminiJsonText(
  apiKey: string,
  prompt: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<string> {
  const ai = getGeminiClient(apiKey);
  let lastError: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: "application/json" },
        }),
        timeoutMs,
        model,
      );
      return response.text?.trim() || "";
    } catch (err) {
      lastError = err;
      console.error(`[gemini] ${model} failed`, err);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function generateGeminiText(
  apiKey: string,
  contents: unknown,
  config?: Record<string, unknown>,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<string> {
  const ai = getGeminiClient(apiKey);
  let lastError: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: contents as never,
          config: config as never,
        }),
        timeoutMs,
        model,
      );
      return response.text?.trim() || "";
    } catch (err) {
      lastError = err;
      console.error(`[gemini] ${model} failed`, err);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
