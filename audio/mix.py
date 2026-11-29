#!/usr/bin/env python3
"""Final mix: voice + ducked original music bed + SFX on the spoken word, mastered to -14 LUFS.

  python audio/mix.py videos/<id> --voice voice.wav --words words.json --out mix.wav
  python audio/mix.py videos/<id> --preview --out mix.wav        # music + SFX only (preview timings)
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "audio"))
sys.path.insert(0, str(ROOT / "render" / "pipeline"))
import music  # noqa: E402
import plan  # noqa: E402

SR = music.SR
TAIL = 1.2          # seconds of music after the last word
MUSIC_GAIN = 0.20   # bed level with no voice
DUCK_GAIN = 0.07    # bed level under the voice


def read_audio(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2",
                                   "-ar", str(SR), "-"])
    return np.frombuffer(raw, dtype="<f4").reshape(-1, 2).astype(np.float64)


def envelope(x, win=0.05, release=0.35):
    mono = np.abs(x).mean(1)
    w = int(win * SR)
    k = np.ones(w) / w
    e = np.convolve(mono, k, mode="same")
    e = e / (e.max() + 1e-9)
    gate = (e > 0.06).astype(float)
    # hold the duck through short pauses, release slowly
    rel = int(release * SR)
    kk = np.ones(rel)
    held = np.convolve(gate, kk, mode="full")[: len(gate)] > 0
    sm = np.convolve(held.astype(float), np.ones(int(0.08 * SR)) / int(0.08 * SR), mode="same")
    return np.clip(sm, 0, 1)


def place(dst, clip, t, gain=1.0):
    s = int(max(0, t) * SR)
    e = min(len(dst), s + len(clip))
    if e > s:
        dst[s:e] += clip[: e - s] * gain


def loudnorm(inp, out, target=-14.0, tp=-1.5):
    """Two-pass ffmpeg loudnorm for an accurate -14 LUFS."""
    first = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(inp), "-af",
                            f"loudnorm=I={target}:TP={tp}:LRA=11:print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
    m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", first, re.S).group(0))
    af = (f"loudnorm=I={target}:TP={tp}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:"
          f"linear=true,alimiter=limit=0.70:level=false:attack=3:release=60")
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", str(inp), "-af", af, "-ar", str(SR),
                           "-c:a", "pcm_s16le", str(out)])


def mix(pkg, words, voice_path, out):
    pkg = Path(pkg)
    cues = json.loads((pkg / "cues.json").read_text())
    voice = read_audio(voice_path) if voice_path else None
    dur = (len(voice) / SR if voice is not None else words[-1]["e"]) + TAIL
    n = int(dur * SR)
    bed = music.bed(cues["id"], dur)[:n]
    if len(bed) < n:
        bed = np.pad(bed, ((0, n - len(bed)), (0, 0)))
    if voice is not None:
        v = np.zeros((n, 2))
        v[: len(voice)] = voice
        e = envelope(v)
        g = MUSIC_GAIN - (MUSIC_GAIN - DUCK_GAIN) * e
        total = v + bed * g[:, None]
    else:
        total = bed * MUSIC_GAIN
    # SFX on the plan's times
    timing = plan.resolve(cues, words, dur)
    wh, pp = music.whoosh(), music.pop()
    for i, (sc, tm) in enumerate(zip(cues["scenes"], timing)):
        if i:
            place(total, wh, tm["t0"] - 0.2, 0.10)
        for t in tm["items"]:
            place(total, pp, t + 0.05, 0.08)
    peak = np.abs(total).max()
    if peak > 0.98:
        total *= 0.98 / peak
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / "raw.wav"
        music.write_wav(raw, total)
        loudnorm(raw, out)
    return dur


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--voice")
    ap.add_argument("--words")
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args()
    words = plan.preview_words(Path(a.pkg) / "script.md") if a.preview else plan.load_words(a.words)
    d = mix(a.pkg, words, None if a.preview else a.voice, a.out)
    print(f"{a.out} ({d:.1f}s)")


if __name__ == "__main__":
    main()
