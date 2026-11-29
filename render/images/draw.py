"""Drawing primitives: fonts, text sprites, cards, shadows and the 2-D icon library.

Every function returns an RGBA PIL image (a "sprite"). Layout code places sprites; render.py animates them.
Icons are drawn from primitives (no image files), so they scale cleanly and never need licences.
"""
import json
import math
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BRAND = json.loads((ROOT / "config" / "brand.json").read_text())
C = BRAND["colors"]


def rgb(hex_or_tuple, a=255):
    if isinstance(hex_or_tuple, tuple):
        return hex_or_tuple[:3] + (a,)
    h = hex_or_tuple.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


@lru_cache(maxsize=256)
def font(kind: str, size: int):
    return ImageFont.truetype(str(ROOT / BRAND["fonts"][kind]), int(size))


def text_w(txt, f):
    return f.getlength(txt)


def wrap(txt, f, maxw):
    """Greedy word wrap. Respects explicit '\n'."""
    lines = []
    for para in txt.split("\n"):
        cur = ""
        for w in para.split():
            test = (cur + " " + w).strip()
            if text_w(test, f) <= maxw or not cur:
                cur = test
            else:
                lines.append(cur)
                cur = w
        lines.append(cur)
    return lines


def fit_text(txt, kind, maxw, max_size, min_size, max_lines):
    """Largest font size where txt wraps into <= max_lines within maxw."""
    size = max_size
    while size > min_size:
        f = font(kind, size)
        lines = wrap(txt, f, maxw)
        if len(lines) <= max_lines and all(text_w(l, f) <= maxw for l in lines):
            return f, lines
        size -= 4
    f = font(kind, min_size)
    return f, wrap(txt, f, maxw)


def text_sprite(lines, f, fill, align="center", line_gap=0.12, highlight=None, hi_fill=None):
    """Multi-line text. highlight: set of words (lowercase) drawn in hi_fill."""
    if isinstance(lines, str):
        lines = [lines]
    asc, desc = f.getmetrics()
    lh = int((asc + desc) * (1 + line_gap))
    w = int(max(text_w(l, f) for l in lines)) + 8
    h = lh * len(lines) + 4
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, line in enumerate(lines):
        lw = text_w(line, f)
        x = {"center": (w - lw) / 2, "left": 4, "right": w - lw - 4}[align]
        y = i * lh
        if highlight:
            for word in line.split(" "):
                col = hi_fill if word.lower().strip(".,!?:") in highlight else fill
                d.text((x, y), word, font=f, fill=rgb(col))
                x += text_w(word + " ", f)
        else:
            d.text((x, y), line, font=f, fill=rgb(fill))
    return im


def rounded(w, h, r, fill, outline=None, width=0):
    im = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=rgb(fill),
                                         outline=rgb(outline) if outline else None, width=width)
    return im


def with_shadow(sprite, blur=18, offset=(0, 10), alpha=60):
    pad = blur * 2
    w, h = sprite.size
    out = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    mask = sprite.split()[3].point(lambda a: a * alpha // 255)
    sh = Image.new("RGBA", sprite.size, rgb(C["ink"], 255))
    sh.putalpha(mask)
    out.alpha_composite(sh, (pad + offset[0], pad + offset[1]))
    out = out.filter(ImageFilter.GaussianBlur(blur))
    out.alpha_composite(sprite, (pad, pad))
    return out, pad  # caller shifts placement by -pad


def pill(txt, f, fill, ink, padx=None, pady=None):
    padx = padx or int(f.size * 0.6)
    pady = pady or int(f.size * 0.32)
    asc, desc = f.getmetrics()
    w = int(text_w(txt, f)) + padx * 2
    h = asc + desc + pady * 2
    im = rounded(w, h, h // 2, fill)
    ImageDraw.Draw(im).text((padx, pady), txt, font=f, fill=rgb(ink))
    return im


# ---------------------------------------------------------------- icons
# Each icon draws into an s×s box with stroke width ~ s/12, in colour `col`.

def _canvas(s):
    k = 3  # supersample for smooth edges
    im = Image.new("RGBA", (s * k, s * k), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im), k


def _done(im, s):
    return im.resize((s, s), Image.LANCZOS)


def icon(name, s, col=None, bg=None):
    col = rgb(col or C["ink"])
    im, d, k = _canvas(s)
    S = s * k
    lw = max(3, S // 12)
    if bg:
        d.ellipse((0, 0, S - 1, S - 1), fill=rgb(bg))
        pad = S * 0.22
    else:
        pad = S * 0.08
    x0, y0, x1, y1 = pad, pad, S - pad, S - pad
    W, H = x1 - x0, y1 - y0
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    f = ICONS.get(name, ICONS["dot"])
    f(d, x0, y0, x1, y1, W, H, cx, cy, lw, col)
    return _done(im, s)


def _check(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.line([(x0 + W * .12, cy + H * .02), (x0 + W * .4, y1 - H * .2), (x1 - W * .08, y0 + H * .22)],
           fill=col, width=int(lw * 1.4), joint="curve")


def _cross(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    m = W * .18
    d.line([(x0 + m, y0 + m), (x1 - m, y1 - m)], fill=col, width=int(lw * 1.4))
    d.line([(x1 - m, y0 + m), (x0 + m, y1 - m)], fill=col, width=int(lw * 1.4))


def _briefcase(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    top = y0 + H * .28
    d.rounded_rectangle((x0, top, x1, y1 - H * .06), W * .1, outline=col, width=lw)
    d.rounded_rectangle((cx - W * .18, y0 + H * .08, cx + W * .18, top + lw), W * .06, outline=col, width=lw)
    d.line([(x0, top + H * .26), (x1, top + H * .26)], fill=col, width=lw)
    d.rectangle((cx - W * .07, top + H * .2, cx + W * .07, top + H * .34), fill=col)


def _pin(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    r = W * .3
    top = y0 + H * .04
    d.ellipse((cx - r, top, cx + r, top + 2 * r), outline=col, width=lw)
    d.line([(cx - r * .92, top + r * 1.35), (cx, y1), (cx + r * .92, top + r * 1.35)], fill=col, width=lw,
           joint="curve")
    rr = r * .36
    d.ellipse((cx - rr, top + r - rr, cx + rr, top + r + rr), fill=col)


def _clock(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.ellipse((x0, y0, x1, y1), outline=col, width=lw)
    d.line([(cx, cy), (cx, y0 + H * .22)], fill=col, width=lw)
    d.line([(cx, cy), (cx + W * .2, cy + H * .12)], fill=col, width=lw)


def _chat(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.rounded_rectangle((x0, y0 + H * .08, x1, y1 - H * .24), W * .18, outline=col, width=lw)
    d.polygon([(x0 + W * .22, y1 - H * .26), (x0 + W * .18, y1), (x0 + W * .44, y1 - H * .26)], fill=col)
    for i in (-1, 0, 1):
        r = W * .05
        d.ellipse((cx + i * W * .2 - r, cy - H * .1 - r, cx + i * W * .2 + r, cy - H * .1 + r), fill=col)


def _euro(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.arc((x0 + W * .1, y0 + H * .05, x1, y1 - H * .05), 40, 320, fill=col, width=int(lw * 1.2))
    d.line([(x0, cy - H * .1), (cx + W * .1, cy - H * .1)], fill=col, width=lw)
    d.line([(x0, cy + H * .1), (cx + W * .05, cy + H * .1)], fill=col, width=lw)


def _cap(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    top = y0 + H * .18
    d.polygon([(x0, top + H * .2), (cx, top), (x1, top + H * .2), (cx, top + H * .4)], fill=col)
    d.arc((x0 + W * .2, top + H * .1, x1 - W * .2, y1 - H * .02), 0, 180, fill=col, width=lw)
    d.line([(x0 + W * .2, top + H * .32), (x0 + W * .2, cy + H * .18)], fill=col, width=lw)
    d.line([(x1 - W * .06, top + H * .2), (x1 - W * .06, top + H * .55)], fill=col, width=max(2, lw // 2))


def _house(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.line([(x0, cy - H * .02), (cx, y0 + H * .06), (x1, cy - H * .02)], fill=col, width=lw, joint="curve")
    d.rectangle((x0 + W * .14, cy - H * .08, x1 - W * .14, y1), outline=col, width=lw)
    d.rectangle((cx - W * .1, y1 - H * .32, cx + W * .1, y1), fill=col)


def _doc(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.rounded_rectangle((x0 + W * .12, y0, x1 - W * .12, y1), W * .06, outline=col, width=lw)
    for i in range(4):
        yy = y0 + H * (.24 + i * .17)
        d.line([(x0 + W * .28, yy), (x1 - W * (.28 if i < 3 else .46), yy)], fill=col, width=lw)


def _calendar(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.rounded_rectangle((x0, y0 + H * .1, x1, y1), W * .08, outline=col, width=lw)
    d.rectangle((x0, y0 + H * .1, x1, y0 + H * .32), fill=col)
    for xx in (x0 + W * .28, x1 - W * .28):
        d.line([(xx, y0), (xx, y0 + H * .2)], fill=col, width=lw)
    for r in range(2):
        for c in range(3):
            px, py = x0 + W * (.22 + c * .28), y0 + H * (.5 + r * .24)
            d.ellipse((px - W * .05, py - W * .05, px + W * .05, py + W * .05), fill=col)


def _star(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = W / 2 if i % 2 == 0 else W / 4.4
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d.polygon(pts, fill=col)


def _question(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    f = ImageFont.truetype(str(ROOT / BRAND["fonts"]["display"]), int(H * 1.05))
    d.text((cx, cy), "?", font=f, fill=col, anchor="mm")


def _search(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    r = W * .32
    d.ellipse((x0, y0, x0 + 2 * r, y0 + 2 * r), outline=col, width=int(lw * 1.2))
    d.line([(x0 + 2 * r * .85, y0 + 2 * r * .85), (x1, y1)], fill=col, width=int(lw * 1.6))


def _globe(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.ellipse((x0, y0, x1, y1), outline=col, width=lw)
    d.ellipse((cx - W * .2, y0, cx + W * .2, y1), outline=col, width=lw)
    d.line([(x0, cy), (x1, cy)], fill=col, width=lw)


def _arrow(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.line([(x0, cy), (x1 - W * .1, cy)], fill=col, width=int(lw * 1.4))
    d.line([(cx + W * .1, y0 + H * .15), (x1, cy), (cx + W * .1, y1 - H * .15)], fill=col,
           width=int(lw * 1.4), joint="curve")


def _flag(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    # Germany's flag colours (black, red, gold) — a fact, not a logo.
    h3 = H * .7 / 3
    top = y0 + H * .15
    for i, c in enumerate(((0, 0, 0, 255), (221, 0, 0, 255), (255, 206, 0, 255))):
        d.rectangle((x0, top + i * h3, x1, top + (i + 1) * h3), fill=c)


def _dot(d, x0, y0, x1, y1, W, H, cx, cy, lw, col):
    d.ellipse((cx - W * .2, cy - H * .2, cx + W * .2, cy + H * .2), fill=col)


ICONS = {"check": _check, "cross": _cross, "briefcase": _briefcase, "pin": _pin, "clock": _clock, "chat": _chat,
         "euro": _euro, "cap": _cap, "house": _house, "doc": _doc, "calendar": _calendar, "star": _star,
         "question": _question, "search": _search, "globe": _globe, "arrow": _arrow, "flag": _flag, "dot": _dot}


def number_badge(n, s, fill, ink):
    im, d, k = _canvas(s)
    S = s * k
    d.ellipse((0, 0, S - 1, S - 1), fill=rgb(fill))
    f = ImageFont.truetype(str(ROOT / BRAND["fonts"]["display"]), int(S * .55))
    d.text((S / 2, S / 2), str(n), font=f, fill=rgb(ink), anchor="mm")
    return _done(im, s)


def contrast(c1, c2):
    def lum(c):
        c = rgb(c) if isinstance(c, str) else c
        ch = []
        for v in c[:3]:
            v = v / 255
            ch.append(v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4)
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
    a, b = sorted((lum(c1), lum(c2)), reverse=True)
    return (a + 0.05) / (b + 0.05)
