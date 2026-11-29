"""Scene layouts. Each scene type turns its cues.json fields into a vertical stack of blocks.

A block is one sprite (a card with its text already drawn on it, a headline, an icon...). Blocks never overlap:
they're stacked with gaps and centred in the content area. Each block records its texts and colours so
check.py can test margins, overlaps, contrast and on-screen numbers without looking at pixels.
"""
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Optional

from PIL import Image, ImageDraw, ImageOps

from draw import (C, contrast, fit_text, font, icon, number_badge, pill, rgb, rounded, text_sprite, text_w,
                  with_shadow, wrap)

NUM_RE = re.compile(r"\d")


@dataclass
class Block:
    sprite: Image.Image
    t: float                      # appear time (s)
    anim: str = "rise"            # rise | pop | fade | none
    pad: int = 0                  # shadow padding inside the sprite
    texts: list = field(default_factory=list)   # [(text, fg, bg)] for QA
    kind: str = "text"
    dynamic: Optional[Callable] = None          # f(t_since_appear) -> sprite (same size)
    x: int = 0
    y: int = 0

    @property
    def w(self):
        return self.sprite.width - 2 * self.pad

    @property
    def h(self):
        return self.sprite.height - 2 * self.pad

    def box(self):
        return [self.x, self.y, self.w, self.h]


class Ctx:
    def __init__(self, fmt, W, H):
        self.fmt, self.W, self.H = fmt, W, H
        if fmt == "short":
            self.area = (64, 300, W - 64, 1370)
            self.k = 1.0
        else:
            self.area = (80, 150, W - 80, 860)
            self.k = 0.78
        self.aw = self.area[2] - self.area[0]
        self.ah = self.area[3] - self.area[1]

    def px(self, v):
        return int(v * self.k)


def _card(ctx, w, h, fill=None):
    return rounded(w, h, ctx.px(36), fill or C["card"])


def _shadowed(sprite, ctx):
    sp, pad = with_shadow(sprite, blur=ctx.px(16), offset=(0, ctx.px(8)), alpha=40)
    return sp, pad


def headline(ctx, txt, t, max_size=150, min_size=76, lines=4, kind="display", fill=None, hi=True):
    f, ls = fit_text(txt, kind, ctx.aw, ctx.px(max_size), ctx.px(min_size), lines)
    words = {w.lower().strip(".,!?:") for w in txt.split() if NUM_RE.search(w)} if hi else None
    sp = text_sprite(ls, f, fill or C["ink"], highlight=words, hi_fill=C["red"], line_gap=0.02)
    return Block(sp, t, "rise", texts=[(txt, fill or C["ink"], C["bg"])])


def textline(ctx, txt, t, kind="bold", size=60, fill=None, maxw=None, lines=3):
    f, ls = fit_text(txt, kind, maxw or ctx.aw, ctx.px(size), ctx.px(size * 0.7), lines)
    return Block(text_sprite(ls, f, fill or C["ink"]), t, "rise", texts=[(txt, fill or C["ink"], C["bg"])])


def icon_block(ctx, name, t, size=190, bg=None, col=None):
    sp = icon(name, ctx.px(size), col or C["ink"], bg=bg or C["accent"])
    return Block(sp, t, "pop", kind="icon")


def kicker(ctx, txt, t):
    f = font("bold", ctx.px(40))
    return Block(pill(txt.upper(), f, C["ink"], C["bg"]), t, "rise", texts=[(txt, C["bg"], C["ink"])])


# ----------------------------------------------------------------- scene types

def scene_hook(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("icon"):
        out.append(icon_block(ctx, sc["icon"], t + 0.05))
    if sc.get("kicker"):
        out.append(kicker(ctx, sc["kicker"], t + 0.1))
    out.append(headline(ctx, sc["headline"], t + 0.15))
    if sc.get("sub"):
        out.append(textline(ctx, sc["sub"], t + 0.35, "semibold", 54, C["ink_soft"]))
    return out


def _split_num(v):
    m = re.match(r"^(\D*?)(\d[\d,.]*)(.*)$", v)
    if not m:
        return None
    pre, num, post = m.groups()
    sep = "," if "," in num else ""
    dec = len(num.split(".")[1]) if "." in num and not re.fullmatch(r"\d{1,3}(\.\d{3})+", num) else 0
    val = float(num.replace(",", "")) if dec else float(num.replace(",", "").replace(".", ""))
    return pre, val, post, sep, dec


def scene_stat(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("icon"):
        out.append(icon_block(ctx, sc["icon"], t + 0.05, 150))
    val = str(sc["value"])
    f, _ = fit_text(val, "display", ctx.aw, ctx.px(330), ctx.px(140), 1)
    col = C["red"] if sc.get("tone") == "warn" else C["ink"]
    full = text_sprite([val], f, col)
    parts = _split_num(val)
    dyn = None
    if parts and parts[1] >= 10:
        pre, num, post, sep, dec = parts

        def dyn(dt, pre=pre, num=num, post=post, sep=sep, dec=dec, size=full.size, f=f, col=col):
            p = min(1.0, max(0.0, dt / 0.9))
            p = 1 - (1 - p) ** 3
            v = num * p
            s = f"{v:,.{dec}f}" if sep else f"{v:.{dec}f}"
            im = Image.new("RGBA", size, (0, 0, 0, 0))
            sp = text_sprite([pre + s + post], f, col)
            im.alpha_composite(sp, ((size[0] - sp.width) // 2, 0))
            return im
    out.append(Block(full, t + 0.1, "pop", texts=[(val, col, C["bg"])], dynamic=dyn))
    if sc.get("label"):
        out.append(textline(ctx, sc["label"], t + 0.3, "bold", 66))
    if sc.get("sub"):
        out.append(textline(ctx, sc["sub"], t + 0.45, "regular", 46, C["ink_soft"]))
    return out


def _item_card(ctx, txt, lead, w):
    """lead = icon sprite or None. Text wraps inside the card."""
    padx, pady = ctx.px(36), ctx.px(30)
    lw = lead.width + ctx.px(28) if lead else 0
    f = font("semibold", ctx.px(52))
    lines = wrap(txt, f, w - padx * 2 - lw)
    ts = text_sprite(lines, f, C["card_ink"], align="left")
    h = max(ts.height, lead.height if lead else 0) + pady * 2
    card = _card(ctx, w, h)
    if lead:
        card.alpha_composite(lead, (padx, (h - lead.height) // 2))
    card.alpha_composite(ts, (padx + lw, (h - ts.height) // 2 + 2))
    return card


def scene_list(sc, tm, ctx, numbered=False):
    t = tm["t0"]
    out = []
    if sc.get("title"):
        out.append(textline(ctx, sc["title"], t + 0.05, "bold", 72))
    for n, it in enumerate(sc["items"]):
        if numbered:
            lead = number_badge(n + 1, ctx.px(84), C["accent"], C["accent_ink"])
        else:
            name = it.get("icon", "check")
            colr = {"cross": C["red"], "check": C["green"]}.get(name, C["ink"])
            lead = icon(name, ctx.px(84), colr)
        card = _item_card(ctx, it["text"], lead, ctx.aw)
        sp, pad = _shadowed(card, ctx)
        out.append(Block(sp, tm["items"][n], "rise", pad=pad, kind="card",
                         texts=[(it["text"], C["card_ink"], C["card"])]))
    return out


def scene_steps(sc, tm, ctx):
    return scene_list(sc, tm, ctx, numbered=True)


def scene_jobs(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("title"):
        out.append(kicker(ctx, sc["title"], t + 0.05))
    w = ctx.aw if ctx.fmt == "short" else int(ctx.aw * 0.7)
    for n, j in enumerate(sc["jobs"][:5]):
        padx, pady = ctx.px(36), ctx.px(28)
        fr, fc = font("bold", ctx.px(54)), font("regular", ctx.px(40))
        role = text_sprite(wrap(j["role"], fr, w - padx * 2)[:1], fr, C["card_ink"], align="left")
        line2 = " · ".join(x for x in (j.get("company"), j.get("city")) if x)
        pin = icon("pin", ctx.px(40), C["ink_soft"])
        sub = text_sprite([line2], fc, C["ink_soft"], align="left")
        sal = pill(j["salary"], font("bold", ctx.px(38)), C["accent"], C["accent_ink"]) if j.get("salary") else None
        h = pady * 2 + role.height + ctx.px(10) + max(sub.height, pin.height)
        if sal:
            h += sal.height + ctx.px(14)
        card = _card(ctx, w, h)
        y = pady
        card.alpha_composite(role, (padx, y))
        y += role.height + ctx.px(10)
        card.alpha_composite(pin, (padx, y + (sub.height - pin.height) // 2))
        card.alpha_composite(sub, (padx + pin.width + ctx.px(8), y))
        y += max(sub.height, pin.height) + ctx.px(14)
        texts = [(j["role"], C["card_ink"], C["card"]), (line2, C["ink_soft"], C["card"])]
        if sal:
            card.alpha_composite(sal, (padx, y))
            texts.append((j["salary"], C["accent_ink"], C["accent"]))
        sp, pad = _shadowed(card, ctx)
        out.append(Block(sp, tm["items"][n], "rise", pad=pad, kind="card", texts=texts))
    return out


def scene_compare(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("title"):
        out.append(textline(ctx, sc["title"], t + 0.05, "bold", 68))
    gap = ctx.px(28)
    cw = (ctx.aw - gap) // 2
    cards, texts = [], []
    for side, fill in (("left", C["card"]), ("right", C["ink"])):
        d = sc[side]
        ink = C["card_ink"] if side == "left" else C["bg"]
        fl = font("bold", ctx.px(44))
        lab = text_sprite(wrap(d["label"], fl, cw - ctx.px(48))[:2], fl, ink)
        fv, lv = fit_text(str(d["value"]), "display", cw - ctx.px(48), ctx.px(120), ctx.px(60), 1)
        val = text_sprite(lv, fv, ink)
        note = None
        if d.get("note"):
            fn = font("regular", ctx.px(36))
            note = text_sprite(wrap(d["note"], fn, cw - ctx.px(48))[:3], fn, ink)
        texts += [(d["label"], ink, fill), (str(d["value"]), ink, fill)] + ([(d["note"], ink, fill)] if note else [])
        cards.append((lab, val, note, fill))
    h = max(ctx.px(40) * 2 + l.height + v.height + ctx.px(20) + (n.height + ctx.px(16) if n else 0)
            for l, v, n, _ in cards)
    row = Image.new("RGBA", (ctx.aw, h), (0, 0, 0, 0))
    for i, (lab, val, note, fill) in enumerate(cards):
        card = _card(ctx, cw, h, fill)
        y = ctx.px(40)
        for part in (lab, val, note):
            if part is None:
                continue
            card.alpha_composite(part, ((cw - part.width) // 2, y))
            y += part.height + ctx.px(18)
        row.alpha_composite(card, (i * (cw + gap), 0))
    sp, pad = _shadowed(row, ctx)
    out.append(Block(sp, t + 0.25, "rise", pad=pad, kind="card", texts=texts))
    return out


def scene_bars(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("title"):
        out.append(textline(ctx, sc["title"], t + 0.05, "bold", 68))
    mx = max(float(b["value"]) for b in sc["bars"]) or 1
    unit = sc.get("unit", "")
    fl, fv = font("semibold", ctx.px(44)), font("bold", ctx.px(44))
    bh = ctx.px(64)
    for n, b in enumerate(sc["bars"]):
        lab = text_sprite([b["label"]], fl, C["ink"], align="left")
        vtxt = f"{b.get('display', b['value'])}{unit}"
        vs = text_sprite([vtxt], fv, C["ink"], align="left")
        maxbar = ctx.aw - vs.width - ctx.px(24)
        full_w = max(bh, int(maxbar * float(b["value"]) / mx))
        h = lab.height + ctx.px(8) + bh
        colr = C["red"] if b.get("highlight") else C["ink"]

        def dyn(dt, lab=lab, vs=vs, full_w=full_w, h=h, colr=colr):
            p = min(1.0, max(0.0, dt / 0.7))
            p = 1 - (1 - p) ** 3
            im = Image.new("RGBA", (ctx.aw, h), (0, 0, 0, 0))
            im.alpha_composite(lab, (0, 0))
            bw = max(bh, int(full_w * p))
            im.alpha_composite(rounded(bw, bh, bh // 2, colr), (0, lab.height + ctx.px(8)))
            im.alpha_composite(vs, (bw + ctx.px(18), lab.height + ctx.px(8) + (bh - vs.height) // 2))
            return im
        sp = dyn(10)
        out.append(Block(sp, tm["items"][n], "fade", kind="bar", dynamic=dyn,
                         texts=[(b["label"], C["ink"], C["bg"]), (vtxt, C["ink"], C["bg"])]))
    return out


def scene_image(sc, tm, ctx, pkg=None):
    t = tm["t0"]
    out = []
    src = Path(pkg) / sc["src"]
    img = ImageOps.exif_transpose(Image.open(src)).convert("RGBA")
    maxw = ctx.aw
    maxh = int(ctx.ah * (0.72 if sc.get("caption") else 0.9))
    r = min(maxw / img.width, maxh / img.height)
    w, h = int(img.width * r), int(img.height * r)
    big = img.resize((int(w * 1.08), int(h * 1.08)), Image.LANCZOS)
    mask = rounded(w, h, ctx.px(32), "#000000").split()[3]

    def dyn(dt, big=big, w=w, h=h, mask=mask):
        z = 1.0 + 0.06 * min(1.0, dt / 6.0)  # slow push-in
        cw, ch = int(big.width / 1.08 * z), int(big.height / 1.08 * z)
        cw, ch = min(cw, big.width), min(ch, big.height)
        x0, y0 = (big.width - cw) // 2, (big.height - ch) // 2
        im = big.crop((x0, y0, x0 + cw, y0 + ch)).resize((w, h), Image.BILINEAR)
        im.putalpha(mask)
        return im
    out.append(Block(dyn(0), t + 0.1, "rise", kind="image", dynamic=dyn))
    if sc.get("caption"):
        out.append(textline(ctx, sc["caption"], t + 0.3, "semibold", 50))
    if sc.get("credit"):
        out.append(textline(ctx, sc["credit"], t + 0.3, "regular", 30, C["ink_soft"]))
    return out


def scene_quote(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("icon"):
        out.append(icon_block(ctx, sc["icon"], t + 0.05, 160))
    out.append(headline(ctx, sc["text"], t + 0.12, 112, 64, 5, hi=False))
    if sc.get("by"):
        out.append(textline(ctx, sc["by"], t + 0.35, "semibold", 48, C["ink_soft"]))
    return out


def scene_cta(sc, tm, ctx):
    t = tm["t0"]
    out = []
    if sc.get("line"):
        out.append(headline(ctx, sc["line"], t + 0.05, 104, 64, 3, kind="bold"))
    url = sc.get("url", "englishjobsgermany.com")
    fu = font("bold", ctx.px(56))
    fu, lines = fit_text(url, "bold", ctx.aw - ctx.px(160), ctx.px(58), ctx.px(36), 1)
    us = text_sprite(lines, fu, C["card_ink"])
    sic = icon("search", ctx.px(54), C["ink_soft"])
    w = min(ctx.aw, us.width + sic.width + ctx.px(110))
    h = max(us.height, sic.height) + ctx.px(56)
    bar = rounded(w, h, h // 2, C["card"], outline=C["ink"], width=max(3, ctx.px(4)))
    bar.alpha_composite(sic, (ctx.px(36), (h - sic.height) // 2))
    bar.alpha_composite(us, (ctx.px(36) + sic.width + ctx.px(20), (h - us.height) // 2 + 2))
    sp, pad = _shadowed(bar, ctx)
    out.append(Block(sp, t + 0.25, "pop", pad=pad, kind="card", texts=[(url, C["card_ink"], C["card"])]))
    if sc.get("sub"):
        out.append(textline(ctx, sc["sub"], t + 0.45, "semibold", 48, C["ink_soft"]))
    out.append(icon_block(ctx, "arrow", t + 0.6, 120, bg=C["accent"]))
    return out


LAYOUTS = {"hook": scene_hook, "stat": scene_stat, "list": scene_list, "steps": scene_steps, "jobs": scene_jobs,
           "compare": scene_compare, "bars": scene_bars, "image": scene_image, "quote": scene_quote,
           "cta": scene_cta}


def stack(blocks, ctx, gap=None):
    """Centre the blocks vertically in the content area, shrinking gaps if needed."""
    gap = gap if gap is not None else ctx.px(40)
    total = sum(b.h for b in blocks) + gap * (len(blocks) - 1)
    if total > ctx.ah and len(blocks) > 1:
        gap = max(ctx.px(12), (ctx.ah - sum(b.h for b in blocks)) // (len(blocks) - 1))
        total = sum(b.h for b in blocks) + gap * (len(blocks) - 1)
    y = ctx.area[1] + (ctx.ah - total) // 2
    for b in blocks:
        b.x = ctx.area[0] + (ctx.aw - b.w) // 2
        b.y = y
        y += b.h + gap
    return blocks


def build(sc, tm, ctx, pkg):
    """Lay out a scene; if it doesn't fit the content area, shrink everything and try again."""
    f = LAYOUTS[sc["type"]]
    base = ctx.k
    try:
        for _ in range(8):
            blocks = f(sc, tm, ctx, pkg) if sc["type"] == "image" else f(sc, tm, ctx)
            need = sum(b.h for b in blocks) + ctx.px(24) * (len(blocks) - 1)
            if need <= ctx.ah and all(b.w <= ctx.aw for b in blocks):
                break
            ctx.k *= 0.9
        return stack(blocks, ctx)
    finally:
        ctx.k = base


def text_contrasts(blocks):
    return [(txt, contrast(fg, bg)) for b in blocks for (txt, fg, bg) in b.texts]
