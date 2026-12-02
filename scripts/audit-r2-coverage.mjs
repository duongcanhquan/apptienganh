/**
 * Exact bank ↔ R2 sample coverage + local CJK MP3 counts.
 * Run: node scripts/audit-r2-coverage.mjs
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const env = readFileSync(resolve(root, ".env.local"), "utf8");
const base = (env.match(/^NEXT_PUBLIC_R2_BASE_URL=(.+)$/m)?.[1] || "")
  .trim()
  .replace(/\/$/, "");
if (!base) {
  console.error("FAIL: NEXT_PUBLIC_R2_BASE_URL missing");
  process.exit(1);
}

function load(rel) {
  return JSON.parse(readFileSync(resolve(root, rel), "utf8")).questions;
}

const banks = {
  en: load("src/data/speak-quest-full-bank-v3.json"),
  ja: load("src/data/speak-quest-bank-ja.json"),
  zh: load("src/data/speak-quest-bank-zh.json"),
  ko: load("src/data/speak-quest-bank-ko.json"),
};

function urlFor(loc, id) {
  return loc === "en"
    ? `${base}/audio/${id}.mp3`
    : `${base}/audio/${loc}/${id}.mp3`;
}

async function headOk(url) {
  for (let a = 0; a < 4; a += 1) {
    const res = await fetch(url, { method: "HEAD" });
    if (res.ok) return true;
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 700 * (a + 1)));
      continue;
    }
    return false;
  }
  return false;
}

let failed = false;
for (const [loc, qs] of Object.entries(banks)) {
  const idxs = new Set([
    0,
    1,
    Math.floor(qs.length / 2),
    qs.length - 2,
    qs.length - 1,
  ]);
  for (let i = 0; i < qs.length; i += 40) idxs.add(i);
  for (const code of ["BUS", "ENG", "FAM", "HEA", "INT", "LOG", "TOU", "GEN", "CAM"]) {
    const hit = qs.findIndex((q) => q.id.includes(`-${code}-`));
    if (hit >= 0) idxs.add(hit);
  }
  const list = [...idxs].sort((a, b) => a - b);
  let ok = 0;
  const miss = [];
  for (let i = 0; i < list.length; i += 12) {
    const chunk = list.slice(i, i + 12);
    const results = await Promise.all(
      chunk.map(async (idx) => {
        const id = qs[idx].id;
        return [id, await headOk(urlFor(loc, id))];
      }),
    );
    for (const [id, pass] of results) {
      if (pass) ok += 1;
      else miss.push(id);
    }
  }
  console.log(
    `${loc.toUpperCase()} bank=${qs.length} sample ${ok}/${list.length}` +
      (miss.length ? ` MISS ${miss.slice(0, 10).join(", ")}` : " OK"),
  );
  if (miss.length || qs.length !== 1748) failed = true;
}

for (const loc of ["ja", "zh", "ko"]) {
  const dir = resolve(root, "output_audio", loc);
  const local = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".mp3")).length
    : 0;
  const bank = banks[loc].length;
  console.log(
    `${loc.toUpperCase()} localMP3=${local}/${bank} ${local === bank ? "OK" : "GAP"}`,
  );
  if (local !== bank) failed = true;
}

if (failed) {
  console.error("\nR2/local coverage audit FAILED");
  process.exit(1);
}
console.log("\nR2/local coverage audit PASSED");
