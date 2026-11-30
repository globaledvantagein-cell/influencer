#!/usr/bin/env python3
"""Word timings + skipped-word guard.

faster-whisper listens to the voice and we match its words to the script's words. Output words.json has one entry
per spoken script token with its start/end time, so every picture and sound lands on the word.

  python meta/align_words.py voice.wav voice.txt --out words.json
  -> prints the match ratio; exit code 2 if it's below config voice.min_word_match
"""
import argparse
import difflib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "meta"))
from textutil import norm_words  # noqa: E402

CH = json.loads((ROOT / "config" / "channel.json").read_text())


def transcribe(wav, model_name="base.en"):
    from faster_whisper import WhisperModel
    m = WhisperModel(model_name, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(str(wav), word_timestamps=True, language="en", beam_size=5, vad_filter=False)
    out = []
    for s in segs:
        for w in s.words or []:
            for nw in norm_words(w.word):
                out.append((nw, float(w.start), float(w.end)))
    return out


def align(text, heard):
    """Map whisper's words onto script tokens. Returns (words.json list, match ratio)."""
    tokens = text.split()
    flat = []  # (normword, token index)
    for i, t in enumerate(tokens):
        for nw in norm_words(t):
            flat.append((nw, i))
    a = [w for w, _ in flat]
    b = [w for w, _, _ in heard]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(flat)
    matched = 0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = heard[blk.b + k][1:]
            matched += 1
    ratio = matched / max(1, len(a))
    # words the listener heard differently: the voice probably said them wrong ("tell" heard as "teal")
    misheard = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op in ("replace", "delete"):
            misheard.append({"said": " ".join(a[i1:i2]), "heard": " ".join(b[j1:j2]),
                             "at": round(heard[j1][1], 2) if j1 < len(heard) else None})
    align.misheard = misheard
    # interpolate unmatched words between their matched neighbours
    known = [i for i, t in enumerate(times) if t]
    if not known:
        raise SystemExit("no words matched at all")
    for i in range(len(times)):
        if times[i]:
            continue
        prev = max((k for k in known if k < i), default=None)
        nxt = min((k for k in known if k > i), default=None)
        t0 = times[prev][1] if prev is not None else 0.0
        t1 = times[nxt][0] if nxt is not None else t0 + 0.4 * (i - (prev or 0))
        lo = prev if prev is not None else -1
        hi = nxt if nxt is not None else len(times)
        frac = (i - lo) / (hi - lo)
        s = t0 + (t1 - t0) * frac
        times[i] = (s, s + max(0.12, (t1 - t0) / (hi - lo)))
    words = []
    for ti, tok in enumerate(tokens):
        idx = [k for k, (_, j) in enumerate(flat) if j == ti]
        if idx:
            s, e = times[idx[0]][0], times[idx[-1]][1]
        else:  # punctuation-only token
            s = e = words[-1]["e"] if words else 0.0
        words.append({"t": tok, "s": round(s, 3), "e": round(max(e, s + 0.05), 3)})
    return words, ratio


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("wav")
    ap.add_argument("text")
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="base.en")
    a = ap.parse_args()
    text = Path(a.text).read_text()
    words, ratio = align(text, transcribe(a.wav, a.model))
    Path(a.out).write_text(json.dumps(words, ensure_ascii=False))
    need = CH["voice"]["min_word_match"]
    mis = getattr(align, "misheard", [])
    Path(a.out).with_suffix(".check.json").write_text(json.dumps({"ratio": round(ratio, 4), "misheard": mis}, indent=1))
    print(f"word match {ratio:.1%} (need {need:.0%}); misheard: {[m['said'] + '→' + m['heard'] for m in mis]}")
    sys.exit(0 if ratio >= need else 2)


if __name__ == "__main__":
    main()
