/**
 * Smoke-check R2 sample audio + mobile detection helpers (Node).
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

const checksHttp = [
  ["EN", "audio/R1-01.mp3"],
  ["EN", "audio/R2-01.mp3"],
  ["EN", "audio/R3-01.mp3"],
  ["EN", "audio/R4-01.mp3"],
  // CJK layout (may 404 until upload workflow finishes)
  ["JA", "audio/ja/JA-R1-GEN-E01.mp3"],
  ["ZH", "audio/zh/ZH-R1-GEN-E01.mp3"],
  ["KO", "audio/ko/KO-R1-GEN-E01.mp3"],
];

let ok = 0;
let cjkReady = 0;
for (const [label, path] of checksHttp) {
  const url = `${rootUrl}/${path}`;
  const res = await fetch(url, { method: "HEAD" });
  const pass = res.ok;
  console.log(`${pass ? "OK" : "MISS"} ${label} → ${res.status} ${url}`);
  if (pass) {
    ok += 1;
    if (label !== "EN") cjkReady += 1;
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

const enOk = ok >= 4 && mRes.ok;
if (!enOk || !sourceOk) {
  console.error("\nMedia path verification FAILED (English/CDN layout)");
  process.exit(1);
}
console.log(
  `\nMedia path verification PASSED (EN CDN OK; CJK uploaded ${cjkReady}/3 sample keys)`,
);
if (cjkReady < 3) {
  console.log(
    "Note: CJK MP3s not on R2 yet — run generate_audio + upload_r2 or GitHub workflow.",
  );
}
