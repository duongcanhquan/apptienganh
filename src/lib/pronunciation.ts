import {
  matchesTargetWord,
  normalizeSpeechText,
  sentenceMatchScore,
  speechTokens,
} from "@/lib/speechMatcher";

/** Normalize spoken / expected English text for comparison. */
export function normalizeText(input: string): string {
  return normalizeSpeechText(input);
}

export function tokens(input: string): string[] {
  return speechTokens(input);
}

/** True if the expected word appears (with contraction/fuzzy tolerance). */
export function includesWord(transcript: string, expected: string): boolean {
  return matchesTargetWord(transcript, expected);
}

/**
 * Token overlap + WER blend (0–1) between expected sentence and transcript.
 * Used for Round 3 full-sentence check (threshold 0.7).
 */
export function sentenceMatchRatio(
  expected: string,
  transcript: string,
): number {
  return sentenceMatchScore(expected, transcript);
}

/** Known syllable splits for Round 2 bank (script examples + bank words). */
const SYLLABLE_MAP: Record<string, string> = {
  banana: "ba-na-na",
  family: "fa-mi-ly",
  library: "li-bra-ry",
  bicycle: "bi-cy-cle",
  vegetable: "ve-ge-ta-ble",
  comfortable: "com-for-ta-ble",
  environment: "en-vi-ron-ment",
  pronunciation: "pro-nun-ci-a-tion",
  particularly: "par-ti-cu-lar-ly",
  necessary: "ne-ces-sa-ry",
  photography: "pho-tog-ra-phy",
  development: "de-ve-lop-ment",
  temperature: "tem-pe-ra-ture",
  entrepreneur: "en-tre-pre-neur",
  literature: "lit-e-ra-ture",
  opportunity: "op-por-tu-ni-ty",
  responsibility: "re-spon-si-bi-li-ty",
  architecture: "ar-chi-tec-ture",
  february: "feb-ru-a-ry",
  understand: "un-der-stand",
  information: "in-for-ma-tion",
  university: "u-ni-ver-si-ty",
  beautiful: "beau-ti-ful",
  tomorrow: "to-mor-row",
};

export function splitSyllables(word: string): string {
  const key = normalizeText(word);
  if (SYLLABLE_MAP[key]) return SYLLABLE_MAP[key];
  // Fallback: insert hyphens every vowel group (rough).
  return key.replace(/([^aeiouy]+)([aeiouy]+)/g, "$1$2-").replace(/-$/, "");
}

export function syllableParts(word: string): string[] {
  return splitSyllables(word).split("-").filter(Boolean);
}

/** Parse "Nhấn âm 2" → 2 (1-indexed). */
export function stressSyllableIndex(stress: string | null | undefined): number {
  if (!stress) return 1;
  const m = stress.match(/(\d+)/);
  return m ? Number(m[1]) : 1;
}

/** Lightweight IPA hints for Round 3 answers (not in A3 table). */
const R3_IPA: Record<string, string> = {
  umbrella: "/ʌmˈbrelə/",
  tea: "/tiː/",
  dentist: "/ˈdentɪst/",
  door: "/dɔːr/",
  nurse: "/nɜːrs/",
  newspaper: "/ˈnjuːzpeɪpər/",
  sun: "/sʌn/",
  bathroom: "/ˈbæθruːm/",
  pen: "/pen/",
  motorbike: "/ˈməʊtəbaɪk/",
  tired: "/ˈtaɪərd/",
  hat: "/hæt/",
  season: "/ˈsiːzən/",
  fruit: "/fruːt/",
  airplane: "/ˈeəpleɪn/",
  aunt: "/ɑːnt/",
  bookstore: "/ˈbʊkstɔːr/",
  raise: "/reɪz/",
  cold: "/kəʊld/",
  honest: "/ˈɒnɪst/",
  photo: "/ˈfəʊtəʊ/",
  excited: "/ɪkˈsaɪtɪd/",
  phone: "/fəʊn/",
  road: "/rəʊd/",
};

export function getAnswerIpa(answer: string, fallbackIpa?: string | null): string | null {
  if (fallbackIpa) return fallbackIpa;
  return R3_IPA[normalizeText(answer)] ?? null;
}

export function fillBlankSentence(
  blankSentence: string,
  answer: string,
): string {
  return blankSentence.replace(/_+/g, answer);
}
