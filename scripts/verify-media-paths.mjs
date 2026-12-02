/**
 * Smoke-check R2 sample audio + source wiring (Node).
 * Run: node scripts/verify-media-paths.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const env = readFileSync(resolve(root, ".env.local"), "utf8");
const base = (env.match(/^NEXT_PUBLIC_R2_BASE_URL=(.+)$/m)?.[1] || "").trim();
if (!base) {
  console.error("FAIL: NEXT_PUBLIC_R2_BASE_URL missing in .env.local");
  process.exit(1);
}
const rootUrl = base.replace(/\/$/, "");

function loadIds(rel) {
  return JSON.parse(readFileSync(resolve(root, rel), "utf8")).questions.map(
    (q) => q.id,
  );
}

const banks = {
  en: loadIds("src/data/speak-quest-full-bank-v3.json"),
  ja: loadIds("src/data/speak-quest-bank-ja.json"),
  zh: loadIds("src/data/speak-quest-bank-zh.json"),
  ko: loadIds("src/data/speak-quest-bank-ko.json"),
};

function pick(ids) {
  const n = ids.length;
  return [ids[0], ids[Math.floor(n / 2)], ids[n - 1]].filter(Boolean);
}

const checksHttp = [
  ...pick(banks.en).map((id) => ["EN", `audio/${id}.mp3`]),
  ...pick(banks.ja).map((id) => ["JA", `audio/ja/${id}.mp3`]),
  ...pick(banks.zh).map((id) => ["ZH", `audio/zh/${id}.mp3`]),
  ...pick(banks.ko).map((id) => ["KO", `audio/ko/${id}.mp3`]),
];

let ok = 0;
const byLocale = { EN: 0, JA: 0, ZH: 0, KO: 0 };
for (const [label, path] of checksHttp) {
  const url = `${rootUrl}/${path}`;
  let pass = false;
  let status = 0;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await fetch(url, { method: "HEAD" });
    status = res.status;
    if (res.ok) {
      pass = true;
      break;
    }
    if (status === 429) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      continue;
    }
    break;
  }
  console.log(`${pass ? "OK" : "MISS"} ${label} → ${status} ${url}`);
  if (pass) {
    ok += 1;
    byLocale[label] += 1;
  }
}

const mascot = `${rootUrl}/mascot/lyon-idle.png`;
const mRes = await fetch(mascot, { method: "HEAD" });
console.log(`${mRes.ok ? "OK" : "FAIL"} mascot idle → ${mRes.status}`);

const hardwareSrc = readFileSync(
  resolve(root, "src/lib/performanceAndHardware.ts"),
  "utf8",
);
const localeSrc = readFileSync(resolve(root, "src/lib/practiceLocale.ts"), "utf8");
const mobileSrc = readFileSync(resolve(root, "src/lib/mobileMedia.ts"), "utf8");
const ttsSrc = readFileSync(resolve(root, "src/lib/tts.ts"), "utf8");
const sessionSrc = readFileSync(resolve(root, "src/lib/sessionEngine.ts"), "utf8");

const sourceChecks = [
  [
    "r2AudioUrl uses audio/{locale}/ for CJK",
    hardwareSrc.includes("audio/${prefix}") ||
      hardwareSrc.includes("`audio/${prefix}`") ||
      /folder = prefix \? `audio\/\$\{prefix\}`/.test(hardwareSrc),
  ],
  [
    "practiceLocale audioPrefix ja/zh/ko",
    localeSrc.includes('audioPrefix: "ja"') &&
      localeSrc.includes('audioPrefix: "zh"') &&
      localeSrc.includes('audioPrefix: "ko"'),
  ],
  [
    "preload accepts locale",
    /preloadQuestionAudio\([\s\S]*locale\?:/.test(hardwareSrc) &&
      /preloadNextInQueue\([\s\S]*locale\?:/.test(hardwareSrc),
  ],
  [
    "pickQuestions accepts practiceLocale",
    sessionSrc.includes("practiceLocale?: PracticeLocaleId"),
  ],
  [
    "no maxTouchPoints-only mobile detect",
    !/maxTouchPoints\s*\?\?\s*0\)\s*>\s*1/.test(mobileSrc),
  ],
  [
    "unlock never schedules speechSynthesis.cancel",
    !/setTimeout\(\(\)\s*=>\s*\{[\s\S]*speechSynthesis\.cancel/.test(mobileSrc),
  ],
  ["tts has no pause-before-speak", !/speechSynthesis\.pause\(\)/.test(ttsSrc)],
  ["tts playMp3 omits crossOrigin", !/crossOrigin\s*=/.test(ttsSrc)],
];

let sourceOk = true;
for (const [label, pass] of sourceChecks) {
  console.log(`${pass ? "OK" : "FAIL"} ${label}`);
  if (!pass) sourceOk = false;
}

const bankOk =
  banks.en.length === 1748 &&
  banks.ja.length === 1748 &&
  banks.zh.length === 1748 &&
  banks.ko.length === 1748;
console.log(
  `${bankOk ? "OK" : "FAIL"} bank sizes EN=${banks.en.length} JA=${banks.ja.length} ZH=${banks.zh.length} KO=${banks.ko.length}`,
);

const httpOk = ok === checksHttp.length && mRes.ok;
if (!httpOk || !sourceOk || !bankOk) {
  console.error("\nMedia path verification FAILED");
  console.error(
    `HTTP samples ${ok}/${checksHttp.length} (EN ${byLocale.EN}/3 JA ${byLocale.JA}/3 ZH ${byLocale.ZH}/3 KO ${byLocale.KO}/3)`,
  );
  process.exit(1);
}
console.log(
  `\nMedia path verification PASSED (CDN samples OK; banks EN/JA/ZH/KO wired)`,
);
