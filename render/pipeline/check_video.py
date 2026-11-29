#!/usr/bin/env python3
"""Automatic QA in code (no eyeballing). A video can't hand off until this passes.

  python render/pipeline/check_video.py videos/<id> --dir <build dir>

Checks: file spec (size, fps, codec, length), loudness, safe area / margins, overlaps, text contrast,
on-screen numbers vs factsheet + DB snapshot, visual-change rhythm, captions inside the frame,
thumbnail phone-size readability. Writes report.json in the build dir.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "meta"))
from check_package import numbers_in  # noqa: E402

CH = json.loads((ROOT / "config" / "channel.json").read_text())


def probe(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                                   "stream=codec_name,width,height,r_frame_rate,pix_fmt,sample_rate:format=duration,size",
                                   "-of", "json", str(path)])
    return json.loads(out)


def loudness(path):
    txt = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", txt)
    p = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", txt)
    return (float(i[-1]) if i else None), (float(p[-1]) if p and p[-1] != "-inf" else None)


def overlap(a, b):
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    return ax < bx + bw and bx < ax + aw and ay < by + bh and by < ay + ah


def run(pkg, d):
    pkg, d = Path(pkg), Path(d)
    errs, warns, info = [], [], {}
    lay = json.loads((d / "layout.json").read_text())
    fmt = lay["format"]
    spec = CH["formats"][fmt]
    W, H = lay["W"], lay["H"]

    # ---- file spec
    v = d / "video.mp4"
    if not v.is_file():
        errs.append("video.mp4 missing")
    else:
        pr = probe(v)
        vs = [s for s in pr["streams"] if s.get("width")]
        as_ = [s for s in pr["streams"] if s.get("sample_rate")]
        dur = float(pr["format"]["duration"])
        size_mb = int(pr["format"]["size"]) / 1e6
        info.update(duration=round(dur, 2), size_mb=round(size_mb, 2))
        if not vs or (vs[0]["width"], vs[0]["height"]) != (W, H):
            errs.append(f"video size is not {W}x{H}")
        if vs and vs[0]["codec_name"] != "h264":
            errs.append("video codec is not H.264")
        if vs and vs[0].get("pix_fmt") != "yuv420p":
            errs.append("pixel format is not yuv420p")
        if vs and vs[0]["r_frame_rate"] != f"{spec['fps']}/1":
            errs.append(f"frame rate {vs[0]['r_frame_rate']} != {spec['fps']}")
        if not as_:
            errs.append("no audio stream")
        if not spec["min_s"] <= dur <= spec["max_s"] + 1.0:
            errs.append(f"length {dur:.1f}s outside {spec['min_s']}–{spec['max_s']}s")
        if fmt == "short" and dur > 59:
            errs.append("Short is longer than 59 s")
        if fmt == "short" and size_mb > 30:
            warns.append(f"file is {size_mb:.1f} MB (aim 5–15)")
        lu, tp = loudness(v)
        info.update(lufs=lu, true_peak=tp)
        if lu is None or abs(lu - (-14)) > 1.5:
            errs.append(f"loudness {lu} LUFS, need -14 ±1.5")
        if tp is not None and tp > -1.0:
            errs.append(f"true peak {tp} dBTP > -1")

    # ---- layout: safe area, overlaps, contrast
    x0, y0, x1, y1 = lay.get("area", [0, 0, W, H])
    for si, sc in enumerate(lay["scenes"]):
        boxes = [b["box"] for b in sc.get("blocks", [])]
        for b in sc.get("blocks", []):
            bx, by, bw, bh = b["box"]
            if bx < x0 - 1 or by < y0 - 1 or bx + bw > x1 + 1 or by + bh > y1 + 1:
                errs.append(f"scene {si} ({sc['type']}): {b['kind']} {b['texts'][:1]} outside the safe area")
            wm = lay.get("watermark", [0, 0, 0, 0])
            if overlap(b["box"], wm):
                errs.append(f"scene {si}: {b['kind']} overlaps the watermark")
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                if overlap(boxes[i], boxes[j]):
                    errs.append(f"scene {si} ({sc['type']}): blocks {i} and {j} overlap")
        for txt, cr in sc.get("contrast", []):
            if cr < 4.5:
                errs.append(f"scene {si}: low contrast {cr}:1 for '{txt[:30]}'")
        dur_s = sc["t1"] - sc["t0"]
        if dur_s < 1.0:
            warns.append(f"scene {si} ({sc['type']}) is only {dur_s:.2f}s on screen")
    # visual change at least every 4 s
    events = sorted({round(b["t"], 2) for sc in lay["scenes"] for b in sc.get("blocks", [])} |
                    {round(t, 2) for sc in lay["scenes"] for t in sc.get("events", [])} |
                    {round(sc["t0"], 2) for sc in lay["scenes"]})
    events.append(lay["duration"])
    gaps = [b - a for a, b in zip(events, events[1:])]
    if gaps and max(gaps) > 4.5:
        warns.append(f"longest stretch without a visual change: {max(gaps):.1f}s (aim ≤ 4)")
    # captions inside the frame and clear of content
    side = 64 if fmt == "short" else 80
    for cb in lay.get("caption_boxes", []):
        if cb[0] < side - 2 or cb[0] + cb[2] > W - side + 2:
            errs.append("a caption runs outside the side margins")
            break
        if cb[1] < y1:
            errs.append("a caption overlaps the content area")
            break
        if fmt == "short" and cb[1] + cb[3] > H - 400:
            errs.append("a caption sits in the bottom 400 px (covered by the app's buttons)")
            break

    # ---- numbers on screen must be in the factsheet or the DB snapshot
    allowed = numbers_in((pkg / "factsheet.md").read_text())
    for snap in (ROOT / "state" / "data").glob("*.json"):
        allowed |= numbers_in(snap.read_text())
    shown = set()
    for sc in lay["scenes"]:
        for b in sc.get("blocks", []):
            for t in b["texts"]:
                shown |= numbers_in(t)
        for t in sc.get("texts", []):
            shown |= numbers_in(t)
    bad = sorted(n for n in shown if n not in allowed and n not in {"0", "1", "2", "3", "4", "5"})
    for n in bad:
        errs.append(f"on-screen number {n} is not in factsheet.md or state/data/")
    info["numbers_on_screen"] = len(shown)
    if fmt == "short" and len(shown) < 3:
        warns.append(f"only {len(shown)} numbers on screen (aim ≥ 3)")

    # ---- thumbnail phone test
    pj = d / "poster.json"
    if pj.is_file():
        for k, m in json.loads(pj.read_text()).items():
            if m["headline_px_at_168w"] < 12:
                errs.append(f"thumbnail {k}: headline only {m['headline_px_at_168w']}px at phone size (need ≥ 12)")
    else:
        errs.append("thumbnails missing (run poster.py)")
    for f in ("cover.jpg", "thumbnail_a.jpg", "thumbnail_b.jpg", "captions.srt"):
        if not (d / f).is_file():
            errs.append(f"{f} missing")

    rep = {"id": lay["id"], "pass": not errs, "errors": errs, "warnings": warns, "info": info}
    (d / "report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False))
    return rep


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--dir", required=True)
    a = ap.parse_args()
    r = run(a.pkg, a.dir)
    for w in r["warnings"]:
        print("warn:", w)
    for e in r["errors"]:
        print("FAIL:", e)
    print("QA PASS" if r["pass"] else f"QA FAIL ({len(r['errors'])})", json.dumps(r["info"]))
    sys.exit(0 if r["pass"] else 1)
