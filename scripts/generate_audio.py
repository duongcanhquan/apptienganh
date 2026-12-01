# -*- coding: utf-8 -*-
"""
Generate sample MP3 audio for Speak Quest questions via edge-tts.

Voice: en-US-AriaNeural
Input:  src/data/questions.json
Output: output_audio/{id}.mp3

Speak text by round:
  Round 1–2: word
  Round 3:   answer (missing word)
  Round 4:   question

Usage:
  pip install edge-tts
  python scripts/generate_audio.py
  python scripts/generate_audio.py --force          # overwrite existing
  python scripts/generate_audio.py --ids R1-01 R3-05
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
QUESTIONS_PATH = ROOT / "src" / "data" / "questions.json"
OUTPUT_DIR = ROOT / "output_audio"
VOICE = "en-US-AriaNeural"


def speak_text(question: dict) -> str | None:
    round_no = question.get("round")
    if round_no in (1, 2):
        text = question.get("word")
    elif round_no == 3:
        text = question.get("answer")
    elif round_no == 4:
        text = question.get("question")
    else:
        text = (
            question.get("word")
            or question.get("answer")
            or question.get("question")
        )
    if not text or not str(text).strip():
        return None
    return str(text).strip()


async def synthesize(text: str, out_path: Path, voice: str) -> None:
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(out_path))


async def generate(
    *,
    force: bool = False,
    ids: set[str] | None = None,
    voice: str = VOICE,
) -> None:
    if not QUESTIONS_PATH.exists():
        raise FileNotFoundError(f"Questions file not found: {QUESTIONS_PATH}")

    data = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    questions = data.get("questions") or []
    if not questions:
        raise ValueError("No questions found in questions.json")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    selected = [
        q
        for q in questions
        if not ids or q.get("id") in ids
    ]
    if ids:
        found = {q.get("id") for q in selected}
        missing = sorted(ids - found)
        if missing:
            print(f"Warning: ids not found: {', '.join(missing)}", file=sys.stderr)

    ok = 0
    skipped = 0
    failed = 0

    for q in selected:
        qid = q.get("id")
        if not qid:
            failed += 1
            print("Skip question without id", file=sys.stderr)
            continue

        text = speak_text(q)
        if not text:
            failed += 1
            print(f"[{qid}] no speakable text", file=sys.stderr)
            continue

        out_path = OUTPUT_DIR / f"{qid}.mp3"
        if out_path.exists() and not force:
            skipped += 1
            print(f"[{qid}] exists, skip")
            continue

        try:
            print(f"[{qid}] → {out_path.name}: {text}")
            await synthesize(text, out_path, voice)
            ok += 1
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print(f"[{qid}] FAILED: {exc}", file=sys.stderr)

    print(
        f"\nDone. generated={ok} skipped={skipped} failed={failed} "
        f"out={OUTPUT_DIR}"
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate Speak Quest MP3 samples with edge-tts.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Overwrite existing MP3 files.",
    )
    parser.add_argument(
        "--ids",
        nargs="+",
        help="Only generate these question ids (e.g. R1-01 R4-12).",
    )
    parser.add_argument(
        "--voice",
        default=VOICE,
        help=f"edge-tts voice name (default: {VOICE}).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    ids = set(args.ids) if args.ids else None
    asyncio.run(generate(force=args.force, ids=ids, voice=args.voice))


if __name__ == "__main__":
    main()
