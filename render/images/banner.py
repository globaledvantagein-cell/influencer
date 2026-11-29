#!/usr/bin/env python3
"""YouTube channel banner in the englishjobsgermany.com look (2560×1440).

Design follows the website hero: white background with soft peach / lavender / mint glows,
Barlow Condensed headlines, the split-flap "departure board" tiles, white city chips and the blue button.
Everything that matters sits inside YouTube's all-device safe area (centre 1546×423) with a 40 px inner margin.

  python render/images/banner.py --out <dir> [--guides]     # --guides draws the safe areas for review
"""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
F = ROOT / "render" / "fonts"
W, H = 2560, 1440
SAFE = ((W - 1546) // 2, (H - 423) // 2, (W + 1546) // 2, (H + 423) // 2)
INK = (20, 20, 20, 255)
GREY = (82, 82, 82, 255)
BLUE = (31, 111, 235, 255)
GREEN = (34, 160, 90, 255)
TILE_TOP, TILE_BOT = (36, 52, 88), (12, 22, 40)
TILE_TXT = (247, 241, 227, 255)
CHIP_LINE = (214, 214, 214, 255)


def fnt(name, size):
    return ImageFont.truetype(str(F / name), size)


BARLOW_B = lambda s: fnt("BarlowCondensed-Bold.ttf", s)  # noqa: E731
BARLOW_M = lambda s: fnt("BarlowCondensed-Medium.ttf", s)  # noqa: E731
INTER_SB = lambda s: fnt("Inter-SemiBold.otf", s)  # noqa: E731


def glows():
    """Soft colour glows like the site's background (drawn small, blurred, scaled up)."""
    k = 8
    small = Image.new("RGB", (W // k, H // k), (255, 255, 255))
    d = ImageDraw.Draw(small, "RGBA")
    for (cx, cy, r, col) in [
        (0.68, 0.30, 0.20, (255, 214, 170, 150)),   # peach, upper right
        (0.86, 0.72, 0.18, (214, 206, 255, 150)),   # lavender, lower right
        (0.16, 0.62, 0.17, (214, 242, 226, 140)),   # mint, left
        (0.40, 0.15, 0.12, (255, 236, 205, 110)),   # warm, top
    ]:
        x, y, rr = cx * W / k, cy * H / k, r * W / k
        d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=col)
    small = small.filter(ImageFilter.GaussianBlur(28))
    return small.resize((W, H), Image.BICUBIC).convert("RGBA")


def text(t, f, fill):
    l, tp, r, b = f.getbbox(t)
    im = Image.new("RGBA", (r - l + 4, b - tp + 4), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((2 - l, 2 - tp), t, font=f, fill=fill)
    return im


def shadow(sprite, blur=14, dy=10, alpha=70):
    pad = blur * 3
    out = Image.new("RGBA", (sprite.width + 2 * pad, sprite.height + 2 * pad), (0, 0, 0, 0))
    sh = Image.new("RGBA", sprite.size, (10, 20, 40, alpha))
    sh.putalpha(sprite.split()[3].point(lambda a: a * alpha // 255))
    out.alpha_composite(sh, (pad, pad + dy))
    out = out.filter(ImageFilter.GaussianBlur(blur))
    out.alpha_composite(sprite, (pad, pad))
    return out, pad


def tile(ch, w, h, font):
    """One split-flap tile: navy gradient, rounded, a darker base, the hinge line with two pins."""
    k = 2
    W2, H2 = w * k, h * k
    im = Image.new("RGBA", (W2, H2 + 10 * k), (0, 0, 0, 0))
    base = Image.new("RGBA", (W2, H2 + 10 * k), (0, 0, 0, 0))
    ImageDraw.Draw(base).rounded_rectangle((0, 10 * k, W2 - 1, H2 + 10 * k - 1), 14 * k, fill=(6, 12, 24, 255))
    im.alpha_composite(base)
    grad = Image.new("RGBA", (W2, H2))
    gd = ImageDraw.Draw(grad)
    for y in range(H2):
        t = y / (H2 - 1)
        c = tuple(int(TILE_TOP[i] + (TILE_BOT[i] - TILE_TOP[i]) * t) for i in range(3))
        gd.line([(0, y), (W2, y)], fill=c + (255,))
    mask = Image.new("L", (W2, H2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, W2 - 1, H2 - 1), 14 * k, fill=255)
    im.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(im)
    if ch.strip():
        f2 = font.font_variant(size=font.size * k)
        d.text((W2 / 2, H2 / 2 + 2 * k), ch, font=f2, fill=TILE_TXT, anchor="mm")
    # hinge: dark line across the middle + small pins at the edges (as on the site)
    d.line([(0, H2 / 2), (W2, H2 / 2)], fill=(5, 10, 20, 255), width=3 * k)
    for x in (5 * k, W2 - 5 * k):
        d.ellipse((x - 4 * k, H2 / 2 - 4 * k, x + 4 * k, H2 / 2 + 4 * k), fill=(70, 84, 110, 255))
    # subtle top highlight
    d.rounded_rectangle((3 * k, 3 * k, W2 - 3 * k, 8 * k), 3 * k, fill=(255, 255, 255, 22))
    return im.resize((w, h + 10), Image.LANCZOS)


def flap_word(word, tile_w, tile_h, gap, font):
    tiles = [tile(c, tile_w, tile_h, font) for c in word]
    row = Image.new("RGBA", (len(tiles) * tile_w + (len(tiles) - 1) * gap, tile_h + 10), (0, 0, 0, 0))
    for i, t in enumerate(tiles):
        row.alpha_composite(t, (i * (tile_w + gap), 0))
    return row


def chip(label, f, fill=(255, 255, 255, 235), ink=INK, line=CHIP_LINE, dot=None, padx=30, h=None):
    l, tp, r, b = f.getbbox(label)
    tw = r - l
    asc, desc = f.getmetrics()
    h = h or asc + desc + 30
    dw = int(h * 0.28) + 16 if dot else 0
    w = tw + 2 * padx + dw
    k = 2
    im = Image.new("RGBA", (w * k, h * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w * k - 1, h * k - 1), h * k // 2, fill=fill,
                        outline=line if line else None, width=2 * k if line else 0)
    x = padx * k
    if dot:
        rr = h * k * 0.14
        d.ellipse((x, h * k / 2 - rr, x + 2 * rr, h * k / 2 + rr), fill=dot)
        x += dw * k
    d.text((x, h * k / 2), label, font=f.font_variant(size=f.size * k), fill=ink, anchor="lm")
    return im.resize((w, h), Image.LANCZOS)


def build(guides=False):
    im = glows()
    sx0, sy0, sx1, sy1 = SAFE
    m = 40
    x0, y0, x1, y1 = sx0 + m, sy0 + m // 2, sx1 - m, sy1 - m // 2

    # ---- left: the website hero, compressed
    l1 = text("English jobs in", BARLOW_B(112), INK)
    flap = flap_word("GERMANY", 104, 138, 9, BARLOW_B(118))
    l3 = text("German not required.", BARLOW_M(74), GREY)
    g1, g2 = 20, 22
    left_h = l1.height + g1 + flap.height + g2 + l3.height
    ly = y0 + ((y1 - y0) - left_h) // 2
    im.alpha_composite(l1, (x0, ly))
    fs, fp = shadow(flap, blur=16, dy=14, alpha=80)
    im.alpha_composite(fs, (x0 - fp, ly + l1.height + g1 - fp))
    im.alpha_composite(l3, (x0 + 2, ly + l1.height + g1 + flap.height + g2))
    left_w = max(l1.width, flap.width, l3.width)

    # ---- right: proof + what you get, as the site's chips and button
    rx0 = x0 + left_w + 90
    live = chip("7,000+ English-speaking jobs", INTER_SB(38), dot=GREEN, h=80)
    btn = chip("▶  New Short every day", INTER_SB(44), fill=BLUE, ink=(255, 255, 255, 255), line=None,
               padx=42, h=96)
    cities = ["Berlin", "Munich", "Hamburg", "Frankfurt"]
    cities = ["Berlin", "Munich", "Hamburg", "+ more"]
    cf = INTER_SB(38)
    rows = []
    for group in (cities,):
        cs = [chip(c, cf, h=76, padx=26) for c in group]
        rw = sum(c.width for c in cs) + 14 * (len(cs) - 1)
        row = Image.new("RGBA", (rw, 76), (0, 0, 0, 0))
        x = 0
        for c in cs:
            row.alpha_composite(c, (x, 0))
            x += c.width + 14
        rows.append(row)
    right = [live, btn] + rows
    gaps = [28, 30]
    rh = sum(r.height for r in right) + sum(gaps)
    ry = y0 + ((y1 - y0) - rh) // 2
    avail = x1 - rx0
    for i, r in enumerate(right):
        if r.width > avail:  # keep inside the safe area
            r = r.resize((avail, int(r.height * avail / r.width)), Image.LANCZOS)
        if r is btn or i == 1:
            bs, bp = shadow(r, blur=12, dy=8, alpha=60)
            im.alpha_composite(bs, (rx0 - bp, ry - bp))
        else:
            im.alpha_composite(r, (rx0, ry))
        ry += r.height + (gaps[i] if i < len(gaps) else 0)

    if guides:
        d = ImageDraw.Draw(im)
        d.rectangle(SAFE, outline=(255, 0, 0, 255), width=4)
        tv = ((W - 1855) // 2, (H - 423) // 2, (W + 1855) // 2, (H + 423) // 2)  # tablet/desktop width
        d.rectangle(tv, outline=(0, 160, 255, 255), width=3)
        d.text((SAFE[0] + 8, SAFE[1] - 40), "all-device safe area (1546×423)", fill=(255, 0, 0, 255),
               font=INTER_SB(28))
    return im.convert("RGB")


def phone_view(im):
    """What a phone shows: roughly the safe-area strip, scaled to a 390 px wide screen."""
    x0, y0, x1, y1 = SAFE
    crop = im.crop((x0 - 60, y0 - 20, x1 + 60, y1 + 20))
    k = 390 / crop.width
    return crop.resize((390, int(crop.height * k)), Image.LANCZOS)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--guides", action="store_true")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    b = build()
    b.save(out / "banner.jpg", quality=93)
    if a.guides:
        build(True).resize((1280, 720), Image.LANCZOS).save(out / "banner_guides.jpg", quality=90)
        phone_view(b).save(out / "banner_phone.jpg", quality=90)
    print(out / "banner.jpg")
