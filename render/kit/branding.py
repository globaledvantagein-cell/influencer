#!/usr/bin/env python3
"""Channel art from config/brand.json.

  python render/kit/branding.py --out <dir>
  -> banner.jpg (2560×1440, YouTube's safe area for all devices is the centre 1546×423)
  -> avatar.png (800×800 profile picture; YouTube shows it as a circle)
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from draw import C, ROOT, fit_text, font, icon, pill, rgb, text_sprite  # noqa: E402


def banner(out):
    W, H = 2560, 1440
    im = Image.new("RGBA", (W, H), rgb(C["bg"]))
    d = ImageDraw.Draw(im)
    d.ellipse((-300, -500, 900, 700), fill=rgb(C["bg_alt"]))
    d.ellipse((1900, 700, 3000, 1800), fill=rgb(C["bg_alt"]))
    sx, sy, sw, sh = (W - 1546) // 2, (H - 423) // 2, 1546, 423  # safe area
    logo = ROOT / "render" / "brand" / "logo.png"
    if logo.is_file():  # the owner's logo already says the name, so the text is the promise
        lg = Image.open(logo).convert("RGBA")
        k = 400 / lg.height
        ic = lg.resize((int(lg.width * k), 400), Image.LANCZOS)
        head = "English-speaking jobs\nin Germany"
    else:
        ic = icon("briefcase", 250, C["ink"], bg=C["accent"])
        head = "English Jobs Germany"
    f, ls = fit_text(head, "display", sw - ic.width - 80, 104, 64, 2)
    title = text_sprite(ls, f, C["ink"], align="left", line_gap=0.0)
    sub = text_sprite(["Jobs · careers · visas · study — all in English"], font("semibold", 46), C["ink_soft"],
                      align="left")
    tag = pill("New Short every day", font("bold", 40), C["accent"], C["accent_ink"])
    tx = sx + ic.width + 60
    im.alpha_composite(ic, (sx + 10, sy + (sh - ic.height) // 2))
    y = sy + (sh - (title.height + sub.height + tag.height + 40)) // 2
    im.alpha_composite(title, (tx, y))
    im.alpha_composite(sub, (tx + 2, y + title.height + 10))
    im.alpha_composite(tag, (tx + 6, y + title.height + sub.height + 40))
    p = Path(out) / "banner.jpg"
    im.convert("RGB").save(p, quality=92)
    return p


def avatar(out):
    S = 800
    im = Image.new("RGBA", (S, S), rgb(C["accent"]))
    ic = icon("briefcase", 380, C["ink"])
    im.alpha_composite(ic, ((S - 380) // 2, 150))
    t = text_sprite(["EJG"], font("display", 150), C["ink"])
    im.alpha_composite(t, ((S - t.width) // 2, 520))
    p = Path(out) / "avatar.png"
    im.convert("RGB").save(p)
    return p


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    Path(a.out).mkdir(parents=True, exist_ok=True)
    print(banner(a.out), avatar(a.out))
