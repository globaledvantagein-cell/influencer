#!/usr/bin/env python3
"""Thumbnail (1280×720, versions A and B) and Reel cover (1080×1920) from cues.json → thumbnail.

  python render/images/poster.py videos/<id> --out <dir>

Also writes poster.json with the headline size at phone scale, which check.py tests (must be ≥ 12 px tall when
the thumbnail is shown 168 px wide).
"""
import argparse
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from draw import BRAND, C, fit_text, font, icon, pill, rgb, text_sprite  # noqa: E402

NUM = re.compile(r"\d")


def _hi(words):
    return {w.lower().strip(".,!?:") for w in words.split() if NUM.search(w)}


def thumb(th, variant):
    W, H = 1280, 720
    dark = variant == "b"
    bg, ink, hi = (C["ink"], C["bg"], C["accent"]) if dark else (C["bg"], C["ink"], C["red"])
    im = Image.new("RGBA", (W, H), rgb(bg))
    d = ImageDraw.Draw(im)
    # soft shape behind the icon
    cx = 1010 if variant == "a" else 270
    d.ellipse((cx - 300, 60, cx + 300, 660), fill=rgb(C["bg_alt"] if not dark else "#1E2D4F"))
    ic = icon(th.get("icon", "briefcase"), 330, C["ink"], bg=C["accent"])
    im.alpha_composite(ic, (cx - 165, 195))
    tx0 = 70 if variant == "a" else 560
    tw = 650
    f, lines = fit_text(th["words"].upper(), "display", tw, 190, 96, 3)
    ts = text_sprite(lines, f, ink, align="left", highlight=_hi(th["words"]), hi_fill=hi, line_gap=-0.02)
    acc = None
    if th.get("accent"):
        acc = pill(th["accent"], font("bold", 46), C["accent"], C["accent_ink"])
    total = ts.height + (acc.height + 28 if acc else 0)
    y = (H - total) // 2 - 10
    im.alpha_composite(ts, (tx0, y))
    if acc:
        im.alpha_composite(acc, (tx0 + 4, y + ts.height + 28))
    wm = text_sprite([BRAND["watermark"]], font("semibold", 28), C["ink_soft"] if not dark else C["bg"], align="left")
    im.alpha_composite(wm, (tx0 + 4, H - 64))
    asc, _ = f.getmetrics()
    return im.convert("RGB"), {"headline_px": f.size, "headline_px_at_168w": round(asc * 0.72 * 168 / W, 1)}


def cover(th):
    W, H = 1080, 1920
    im = Image.new("RGBA", (W, H), rgb(C["bg"]))
    d = ImageDraw.Draw(im)
    d.ellipse((140, 300, 940, 1100), fill=rgb(C["bg_alt"]))
    ic = icon(th.get("icon", "briefcase"), 300, C["ink"], bg=C["accent"])
    f, lines = fit_text(th["words"].upper(), "display", 920, 190, 100, 3)
    ts = text_sprite(lines, f, C["ink"], highlight=_hi(th["words"]), hi_fill=C["red"], line_gap=-0.02)
    acc = pill(th["accent"], font("bold", 52), C["accent"], C["accent_ink"]) if th.get("accent") else None
    blocks = [ic, ts] + ([acc] if acc else [])
    total = sum(b.height for b in blocks) + 50 * (len(blocks) - 1)
    y = 285 + (1350 - total) // 2  # keep it inside the centre 1080×1350 (grid crop)
    for b in blocks:
        im.alpha_composite(b, ((W - b.width) // 2, y))
        y += b.height + 50
    wm = text_sprite([BRAND["watermark"]], font("semibold", 34), C["ink_soft"])
    im.alpha_composite(wm, ((W - wm.width) // 2, 1560))
    return im.convert("RGB")


def make(pkg, out):
    pkg, out = Path(pkg), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    th = json.loads((pkg / "cues.json").read_text())["thumbnail"]
    info = {}
    for v in ("a", "b"):
        im, meta = thumb(th, v)
        im.save(out / f"thumbnail_{v}.jpg", quality=90)
        info[v] = meta
    (out / "thumbnail.jpg").write_bytes((out / "thumbnail_a.jpg").read_bytes())
    cover(th).save(out / "cover.jpg", quality=90)
    (out / "poster.json").write_text(json.dumps(info))
    return info


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    print(make(a.pkg, a.out))
