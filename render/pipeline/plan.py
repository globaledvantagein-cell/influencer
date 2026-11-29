"""Turn cues.json + words.json into exact times: every scene and item lands on its spoken word.

words.json = [{"t": "Berlin.", "s": 3.21, "e": 3.66}, ...] — one entry per spoken token (narration split on spaces),
written by meta/align_words.py. For a preview without a voice, `preview_words()` makes evenly paced timings.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "meta"))
from textutil import apply_pron, load_pron, narration, norm_words, sentences  # noqa: E402


def preview_words(script_path, wps=2.55, gap=0.25):
    """Fake but realistic timings (about 153 words a minute) for previews and tests."""
    words, t = [], 0.35
    for sent in sentences(narration(script_path)):
        for tok in sent.split():
            n = max(1, len(norm_words(tok)))
            dur = n / wps * (1.15 if tok[-1:] in ".,?!" else 1.0)
            words.append({"t": tok, "s": round(t, 3), "e": round(t + dur * 0.92, 3)})
            t += dur
        t += gap
    return words


def flat(words):
    """[(normword, token_index)] so phrases can be found across tokens like '60,000' -> 'sixty thousand'."""
    out = []
    for i, w in enumerate(words):
        for nw in norm_words(w["t"]):
            out.append((nw, i))
    return out


def find_phrase(fl, phrase, start_pos=0):
    ws = norm_words(apply_pron(phrase, load_pron()))
    if not ws:
        return None
    seq = [w for w, _ in fl]
    for i in range(start_pos, len(seq) - len(ws) + 1):
        if seq[i:i + len(ws)] == ws:
            return i
    return None


def resolve(cues, words, duration):
    fl = flat(words)
    pos = 0
    out = []
    for si, sc in enumerate(cues["scenes"]):
        if si == 0:
            i = find_phrase(fl, sc.get("on", ""), 0)
            t0 = 0.0
            pos = i if i is not None else 0
        else:
            i = find_phrase(fl, sc.get("on", ""), pos)
            if i is None:
                raise ValueError(f"scene {si}: phrase '{sc.get('on')}' not found after previous scene")
            pos = i
            t0 = max(0.0, words[fl[i][1]]["s"] - 0.12)  # land just before the word
        items = []
        for it in sc.get("items", []) + sc.get("jobs", []) + sc.get("bars", []):
            if it.get("on"):
                j = find_phrase(fl, it["on"], pos)
                items.append(words[fl[j][1]]["s"] - 0.08 if j is not None else None)
            else:
                items.append(None)
        out.append({"t0": round(t0, 3), "items": items})
    for k, s in enumerate(out):
        s["t1"] = out[k + 1]["t0"] if k + 1 < len(out) else duration
        # items without a cue: stagger after the scene starts; keep cued items inside the scene
        for n, v in enumerate(s["items"]):
            if v is None or v < s["t0"]:
                s["items"][n] = s["t0"] + 0.25 + n * 0.45
            s["items"][n] = round(min(s["items"][n], s["t1"] - 0.3), 3)
    return out


def caption_chunks(words, max_words=4, max_chars=22):
    """Group tokens into short caption lines, breaking at punctuation."""
    chunks, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        text = " ".join(words[j]["t"] for j in cur)
        end = w["t"][-1:] in ".,?!:;" or len(w["t"]) > 18 or (i + 1 < len(words) and len(words[i + 1]["t"]) > 18)
        nxt_gap = (words[i + 1]["s"] - w["e"]) if i + 1 < len(words) else 9
        if end or len(cur) >= max_words or len(text) >= max_chars or nxt_gap > 0.45:
            chunks.append(cur)
            cur = []
    if cur:
        chunks.append(cur)
    out = []
    for k, c in enumerate(chunks):
        s = words[c[0]]["s"]
        e = words[c[-1]]["e"]
        nxt = words[chunks[k + 1][0]]["s"] if k + 1 < len(chunks) else e + 0.6
        out.append({"idx": c, "s": s, "e": min(max(e + 0.25, e), nxt)})
    return out


def load_words(path):
    return json.loads(Path(path).read_text())
