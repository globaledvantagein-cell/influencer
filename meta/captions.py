#!/usr/bin/env python3
"""captions.srt for YouTube closed captions, from words.json.

  python meta/captions.py words.json --out captions.srt
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "render" / "pipeline"))
from plan import caption_chunks  # noqa: E402
from remotion_props import merge_site  # noqa: E402


def ts(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def srt(words):
    words = merge_site(words)
    chunks = caption_chunks(words, max_words=7, max_chars=42)
    lines = []
    for n, c in enumerate(chunks, 1):
        text = " ".join(words[i]["t"] for i in c["idx"])
        lines += [str(n), f"{ts(c['s'])} --> {ts(c['e'])}", text, ""]
    return "\n".join(lines)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("words")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    Path(a.out).write_text(srt(json.loads(Path(a.words).read_text())))
    print(a.out)
