#!/usr/bin/env python3
"""Bridge: cues.json + words.json (+ mix.wav) → props.json for the Remotion kit (render/remotion).

  python render/pipeline/remotion_props.py videos/<id> --words words.json --audio mix.wav --out props.json
  python render/pipeline/remotion_props.py videos/<id> --preview --out props.json      # fake timings, no audio

Every time becomes a frame number. Scene k's transition is centred on its spoken word; items land on their words.
The audio file is copied into render/remotion/public/build/ so Remotion can load it.
"""
import argparse
import json
import math
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "render" / "pipeline"))
import plan  # noqa: E402

CH = json.loads((ROOT / "config" / "channel.json").read_text())
PUBLIC = ROOT / "render" / "remotion" / "public"
TRANSITION = CH["video"]["transition_s"]  # seconds; everything here is in seconds, so 30 and 60 fps move alike
SCENE_GAP = 0.2  # seconds a scene stands alone between two transitions, at least
FIRST_ENTER = 4 / 30  # seconds before the opening scene starts to move
TAIL = 1.0  # seconds after the last word


def merge_site(words):
    out, i = [], 0
    key = ["english", "jobs", "germany", "dot", "com"]
    while i < len(words):
        seg = [w["t"].lower().strip(".,!?") for w in words[i:i + 5]]
        if seg == key:
            tail = words[i + 4]["t"][-1:] if words[i + 4]["t"][-1:] in ".,!?" else ""
            out.append({"t": CH["site"] + tail, "s": words[i]["s"], "e": words[i + 4]["e"]})
            i += 5
        else:
            out.append(words[i])
            i += 1
    return out


def build(pkg, words, duration, audio_rel):
    pkg = Path(pkg)
    cues = json.loads((pkg / "cues.json").read_text())
    fps = CH["formats"][cues["format"]]["fps"]
    timing = plan.resolve(cues, words, duration)
    total = int(math.ceil(duration * fps))
    T = round(TRANSITION * fps)
    gap = round(SCENE_GAP * fps)
    # S_k = frame where scene k starts entering (transition centred on its word)
    starts = [0] + [max(1, round(tm["t0"] * fps) - T // 2) for tm in timing[1:]]
    for k in range(1, len(starts)):  # a transition and a short rest between two scenes
        starts[k] = max(starts[k], starts[k - 1] + T + gap)
    scenes = []
    for k, (sc, tm) in enumerate(zip(cues["scenes"], timing)):
        nxt = starts[k + 1] if k + 1 < len(starts) else total
        dur = nxt - starts[k] + (T if k + 1 < len(starts) else 0)
        data = {kk: vv for kk, vv in sc.items() if kk not in ("on", "items")}
        if "items" in sc:
            data["items_data"] = sc["items"]
        items = [max(T // 2, round(t * fps) - starts[k]) for t in tm["items"]]
        scenes.append({**data, "type": sc["type"], "from": starts[k], "dur": dur, "items": items,
                       "enter": T // 2 if k else round(FIRST_ENTER * fps)})
    sw = merge_site(words)
    captions = []
    for i, w in enumerate(sw):
        nxt = sw[i + 1]["s"] if i + 1 < len(sw) else w["e"] + 0.4
        captions.append({"text": (" " if i else "") + w["t"], "startMs": round(w["s"] * 1000),
                         "endMs": round(max(w["e"], min(nxt, w["e"] + 0.25)) * 1000),
                         "timestampMs": round((w["s"] + w["e"]) / 2 * 1000), "confidence": None})
    # caption pages: break at sentence/phrase ends, max 4 words / 24 characters (same rules as the SRT)
    pages = []
    for ch in plan.caption_chunks(sw, max_words=4, max_chars=24):
        toks = [{"text": sw[j]["t"].rstrip(",;:"), "fromMs": round(sw[j]["s"] * 1000),
                 "toMs": round(sw[j]["e"] * 1000)} for j in ch["idx"]]
        pages.append({"startMs": round(ch["s"] * 1000), "endMs": round(ch["e"] * 1000), "tokens": toks})
    return {
        "id": cues["id"], "format": cues["format"], "fps": fps, "durationInFrames": total,
        "transition": T, "audio": audio_rel, "site": CH["site"], "scenes": scenes, "captions": captions, "pages": pages,
        "showCaptions": bool(CH.get("video", {}).get("burned_captions", False)),
        "words": [{"t": w["t"], "s": round(w["s"] * fps), "e": round(w["e"] * fps)} for w in words],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--words")
    ap.add_argument("--audio")
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args()
    pkg = Path(a.pkg)
    words = plan.preview_words(pkg / "script.md") if a.preview else plan.load_words(a.words)
    audio_rel = None
    if a.audio:
        duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                                  "-of", "csv=p=0", a.audio]).decode())
        dst = PUBLIC / "build" / f"{json.loads((pkg / 'cues.json').read_text())['id']}.wav"
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(a.audio, dst)
        audio_rel = f"build/{dst.name}"
    else:
        duration = words[-1]["e"] + TAIL
    props = build(pkg, words, duration, audio_rel)
    Path(a.out).write_text(json.dumps(props, ensure_ascii=False))
    print(f"{a.out}: {len(props['scenes'])} scenes, {props['durationInFrames']} frames")


if __name__ == "__main__":
    main()
