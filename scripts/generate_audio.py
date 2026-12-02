# -*- coding: utf-8 -*-
"""
Generate sample MP3 audio for Speak Quest via edge-tts.

English (default):
  Input:  src/data/speak-quest-full-bank-v3.json
  Output: output_audio/{id}.mp3
  Voice:  en-US-AriaNeural
  R2 key: audio/{id}.mp3

CJK locales:
  Input:  src/data/speak-quest-bank-{ja|zh|ko}.json
  Output: output_audio/{locale}/{id}.mp3
  Voices: ja-JP-NanamiNeural / zh-CN-XiaoxiaoNeural / ko-KR-SunHiNeural
  R2 key: audio/{locale}/{id}.mp3

Usage:
  pip install edge-tts
  python scripts/generate_audio.py
  python scripts/generate_audio.py --locale ja
  python scripts/generate_audio.py --locale all --concurrency 8
  python scripts/generate_audio.py --locale zh --acts 1 2 --force
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

try:
    import edge_tts
except ImportError:
    print("Missing dependency. Install with: pip install edge-tts", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parents[1]
BANK_EN = ROOT / "src" / "data" / "speak-quest-full-bank-v3.json"
BANK_LEGACY = ROOT / "src" / "data" / "questions.json"
OUTPUT_ROOT = ROOT / "output_audio"

VOICES = {
    "en": "en-US-AriaNeural",
    "ja": "ja-JP-NanamiNeural",
    "zh": "zh-CN-XiaoxiaoNeural",
    "ko": "ko-KR-SunHiNeural",
}

BANK_PATHS = {
    "en": BANK_EN,
    "ja": ROOT / "src" / "data" / "speak-quest-bank-ja.json",
    "zh": ROOT / "src" / "data" / "speak-quest-bank-zh.json",
    "ko": ROOT / "src" / "data" / "speak-quest-bank-ko.json",
}


def load_questions(locale: str) -> list[dict]:
    path = BANK_PATHS.get(locale)
    if locale == "en" and path and not path.exists():
        path = BANK_LEGACY
    if not path or not path.exists():
        raise FileNotFoundError(f"Questions file not found for locale={locale}")
    data = json.loads(path.read_text(encoding="utf-8"))
    questions = data.get("questions") or []
    if not questions:
        raise ValueError(f"No questions in {path}")
    print(f"[{locale}] Loaded {len(questions)} questions from {path.name}")
    return questions


def speak_text(question: dict, prefer_long: bool = False) -> str | None:
    act = question.get("act") or question.get("round")
    if act in (1, 2):
        if prefer_long and question.get("longSentence"):
            text = question.get("longSentence")
        else:
            text = question.get("word") or question.get("longSentence")
    elif act == 3:
        text = question.get("answer")
    elif act == 4:
        text = (
            question.get("sampleAnswer")
            or question.get("situation")
            or question.get("question")
        )
    else:
        text = (
            question.get("word")
            or question.get("answer")
            or question.get("sampleAnswer")
            or question.get("question")
        )
    if not text or not str(text).strip():
        return None
    return str(text).strip()


async def synthesize(text: str, out_path: Path, voice: str) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(out_path))


async def generate_locale(
    locale: str,
    *,
    force: bool = False,
    ids: set[str] | None = None,
    contains: set[str] | None = None,
    acts: set[int] | None = None,
    voice: str | None = None,
    prefer_long: bool = False,
    concurrency: int = 4,
) -> None:
    questions = load_questions(locale)
    voice_name = voice or VOICES[locale]
    out_dir = OUTPUT_ROOT if locale == "en" else OUTPUT_ROOT / locale
    out_dir.mkdir(parents=True, exist_ok=True)

    selected = []
    for q in questions:
        qid = q.get("id")
        if not qid:
            continue
        if ids and qid not in ids:
            continue
        if contains and not any(part in qid for part in contains):
            continue
        act = q.get("act") or q.get("round")
        if acts and act not in acts:
            continue
        selected.append(q)

    if ids:
        found = {q.get("id") for q in selected}
        missing = sorted(ids - found)
        if missing:
            print(f"Warning: ids not found: {', '.join(missing)}", file=sys.stderr)

    ok = 0
    skipped = 0
    failed = 0
    sem = asyncio.Semaphore(concurrency)

    async def one(q: dict) -> None:
        nonlocal ok, skipped, failed
        qid = q.get("id")
        text = speak_text(q, prefer_long=prefer_long)
        if not text:
            failed += 1
            print(f"[{qid}] no speakable text", file=sys.stderr)
            return
        out_path = out_dir / f"{qid}.mp3"
        if out_path.exists() and not force:
            skipped += 1
            return
        async with sem:
            try:
                print(f"[{locale}:{qid}] {text[:60]}")
                await synthesize(text, out_path, voice_name)
                ok += 1
            except Exception as exc:  # noqa: BLE001
                failed += 1
                print(f"[{qid}] FAILED: {exc}", file=sys.stderr)

    await asyncio.gather(*(one(q) for q in selected))
    print(
        f"[{locale}] Done. generated={ok} skipped={skipped} failed={failed} "
        f"out={out_dir} voice={voice_name}"
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate Speak Quest MP3 samples with edge-tts.",
    )
    parser.add_argument(
        "--locale",
        default="en",
        help="en | ja | zh | ko | all",
    )
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--ids", nargs="+")
    parser.add_argument(
        "--contains",
        nargs="+",
        help="Only question ids that include one of these fragments",
    )
    parser.add_argument("--acts", nargs="+", type=int, help="Only acts 1 2 3 4")
    parser.add_argument("--voice", default=None, help="Override edge-tts voice")
    parser.add_argument(
        "--prefer-long",
        action="store_true",
        help="Act 1–2: prefer longSentence when present",
    )
    parser.add_argument("--concurrency", type=int, default=6)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    ids = set(args.ids) if args.ids else None
    contains = set(args.contains) if args.contains else None
    acts = set(args.acts) if args.acts else None
    locales = (
        ["en", "ja", "zh", "ko"]
        if args.locale == "all"
        else [args.locale]
    )
    for locale in locales:
        if locale not in VOICES:
            print(f"Unknown locale: {locale}", file=sys.stderr)
            sys.exit(1)
        asyncio.run(
            generate_locale(
                locale,
                force=args.force,
                ids=ids,
                contains=contains,
                acts=acts,
                voice=args.voice,
                prefer_long=args.prefer_long,
                concurrency=args.concurrency,
            )
        )


if __name__ == "__main__":
    main()
