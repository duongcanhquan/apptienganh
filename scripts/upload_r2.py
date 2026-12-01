# -*- coding: utf-8 -*-
"""
Upload Speak Quest audio + mascot assets to Cloudflare R2 (S3 API).

Required env:
  CF_ACCOUNT_ID
  R2_ACCESS_KEY_ID
  R2_SECRET_ACCESS_KEY
  R2_BUCKET              (default: speak-quest)

Optional:
  R2_ENDPOINT            (default: https://{account}.r2.cloudflarestorage.com)

Usage:
  pip install boto3
  set env vars, then:
  python scripts/upload_r2.py
  python scripts/upload_r2.py --audio-only
  python scripts/upload_r2.py --mascot-only
"""

from __future__ import annotations

import argparse
import mimetypes
import os
import sys
from pathlib import Path

try:
    import boto3
    from botocore.config import Config
except ImportError:
    print("Install: pip install boto3", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parents[1]
AUDIO_DIR = ROOT / "output_audio"
MASCOT_DIR = ROOT / "output_mascot"


def client():
    account = os.environ.get("CF_ACCOUNT_ID") or os.environ.get("CLOUDFLARE_ACCOUNT_ID")
    key = os.environ.get("R2_ACCESS_KEY_ID")
    secret = os.environ.get("R2_SECRET_ACCESS_KEY")
    if not account or not key or not secret:
        print(
            "Missing CF_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY",
            file=sys.stderr,
        )
        sys.exit(1)
    endpoint = os.environ.get(
        "R2_ENDPOINT", f"https://{account}.r2.cloudflarestorage.com"
    )
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=key,
        aws_secret_access_key=secret,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )


def upload_dir(s3, bucket: str, local: Path, prefix: str) -> tuple[int, int]:
    ok = 0
    fail = 0
    if not local.exists():
        print(f"Skip missing folder: {local}")
        return 0, 0
    files = sorted(local.iterdir())
    for path in files:
        if not path.is_file():
            continue
        key = f"{prefix}/{path.name}".replace("\\", "/")
        ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        try:
            s3.upload_file(
                str(path),
                bucket,
                key,
                ExtraArgs={"ContentType": ctype},
            )
            ok += 1
            print(f"OK  {key}")
        except Exception as exc:  # noqa: BLE001
            fail += 1
            print(f"FAIL {key}: {exc}", file=sys.stderr)
    return ok, fail


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio-only", action="store_true")
    parser.add_argument("--mascot-only", action="store_true")
    parser.add_argument("--bucket", default=os.environ.get("R2_BUCKET", "speak-quest"))
    args = parser.parse_args()

    s3 = client()
    bucket = args.bucket
    total_ok = 0
    total_fail = 0

    if not args.mascot_only:
        o, f = upload_dir(s3, bucket, AUDIO_DIR, "audio")
        total_ok += o
        total_fail += f
    if not args.audio_only:
        o, f = upload_dir(s3, bucket, MASCOT_DIR, "mascot")
        total_ok += o
        total_fail += f

    print(f"\nUploaded ok={total_ok} fail={total_fail} bucket={bucket}")


if __name__ == "__main__":
    main()
