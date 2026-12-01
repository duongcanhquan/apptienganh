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

const ids = ["R1-01", "R2-01", "R3-01", "R4-01"];
let ok = 0;
for (const id of ids) {
  const url = `${base.replace(/\/$/, "")}/audio/${id}.mp3`;
  const res = await fetch(url, { method: "HEAD" });
  const pass = res.ok;
  console.log(`${pass ? "OK" : "FAIL"} ${id} → ${res.status} ${url}`);
  if (pass) ok += 1;
}

const mascot = `${base.replace(/\/$/, "")}/mascot/lyon-idle.png`;
const mRes = await fetch(mascot, { method: "HEAD" });
console.log(`${mRes.ok ? "OK" : "FAIL"} mascot idle → ${mRes.status}`);

// Heuristic checks on source (no DOM)
const mobileSrc = readFileSync(resolve(root, "src/lib/mobileMedia.ts"), "utf8");
const ttsSrc = readFileSync(resolve(root, "src/lib/tts.ts"), "utf8");
const checks = [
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
for (const [label, pass] of checks) {
  console.log(`${pass ? "OK" : "FAIL"} ${label}`);
  if (!pass) ok = -999;
}

if (ok < ids.length || !mRes.ok) {
  console.error("\nMedia path verification FAILED");
  process.exit(1);
}
console.log("\nMedia path verification PASSED");
