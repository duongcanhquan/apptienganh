/**
 * Sanity checks for speech matching (EN + CJK).
 * Run: node --experimental-strip-types scripts/verify-speech-matcher.mjs
 */
import {
  matchesTargetWord,
  isShortSpeechTarget,
  pickBestTranscript,
  normalizeSpeechText,
  sentenceMatchScore,
  speechTokens,
  stringSimilarity,
} from "../src/lib/speechMatcher.ts";

function spokenMatchPercent(expected, transcript) {
  const want = expected.trim();
  const heard = transcript.trim();
  if (!want || !heard) return 0;
  if (isShortSpeechTarget(want)) {
    if (matchesTargetWord(heard, want)) return 100;
    let best = stringSimilarity(heard, want);
    for (const token of speechTokens(heard)) {
      best = Math.max(best, stringSimilarity(token, want));
    }
    return Math.round(Math.max(0, Math.min(1, best)) * 100);
  }
  return Math.round(
    Math.max(0, Math.min(1, sentenceMatchScore(want, heard))) * 100,
  );
}

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL", msg);
    process.exitCode = 1;
  } else {
    console.log("OK  ", msg);
  }
}

assert(
  normalizeSpeechText("I'm OK") === "i am okay",
  "EN contractions+variants",
);
assert(normalizeSpeechText("um hello uh") === "hello", "EN fillers stripped");
assert(matchesTargetWord("banana", "banana"), "exact EN word");
assert(
  matchesTargetWord("I said banana please", "banana"),
  "EN word in phrase",
);
assert(!matchesTargetWord("apple", "banana"), "EN mismatch");

assert(isShortSpeechTarget("你好"), "CJK short word");
assert(
  !isShortSpeechTarget("今日はいい天気ですね本当に"),
  "CJK long sentence",
);
assert(matchesTargetWord("こんにちは", "こんにちは"), "CJK exact short");
assert(
  !matchesTargetWord("今日", "今日はいい天気ですね本当に楽しい"),
  "CJK fragment must not pass long sentence",
);
assert(
  matchesTargetWord(
    "今日はいい天気ですね本当に楽しい",
    "今日はいい天気ですね本当に楽しい",
  ),
  "CJK full long match",
);

assert(spokenMatchPercent("family", "family") === 100, "EN short percent 100");
const pctFrag = spokenMatchPercent(
  "今天天气真的非常好我们一起出去玩吧",
  "今天",
);
assert(pctFrag < 60, `CJK fragment percent=${pctFrag} should be <60`);

const best = pickBestTranscript(
  [
    { transcript: "bare", confidence: 0.9 },
    { transcript: "bear", confidence: 0.5 },
    { transcript: "beer", confidence: 0.4 },
  ],
  "bear",
);
assert(best.transcript === "bear", `pickBest got ${best.transcript}`);

if (process.exitCode) {
  console.error("\nSpeech matcher verification FAILED");
  process.exit(1);
}
console.log("\nSpeech matcher verification PASSED");
