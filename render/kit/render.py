#!/usr/bin/env python3
"""Render a video from its data files. No per-video code: everything comes from cues.json + words.json.

  python render/kit/render.py scripts/<id> --words <words.json> --audio <mix.wav> --out <dir>
  python render/kit/render.py scripts/<id> --preview --out /tmp/x     # fake timings, silent, fast check
  python render/kit/render.py scripts/<id> --stills-only --preview --out /tmp/x   # contact sheet only

Writes: video.mp4, layout.json (boxes, colours, texts for check.py), stills/ and contact.jpg.
"""
import argparse
import json
import math
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from draw import BRAND, C, font, rgb, rounded, text_w  # noqa: E402
import plan  # noqa: E402
from scenes import Ctx, build, text_contrasts  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CH = json.loads((ROOT / "config" / "channel.json").read_text())
SITE_SPOKEN = ["english", "jobs", "germany", "dot", "com"]


def ease_out(p):
    return 1 - (1 - p) ** 3


def ease_back(p, s=1.6):
    p -= 1
    return p * p * ((s + 1) * p + s) + 1


_LUT = {}


def fade(sp, a):
    if a >= 0.999:
        return sp
    q = round(a * 32) / 32
    lut = _LUT.get(q) or _LUT.setdefault(q, [int(v * q) for v in range(256)])
    out = sp.copy()
    out.putalpha(sp.getchannel("A").point(lut))
    return out


def paste(frame, sp, x, y):
    x, y = int(round(x)), int(round(y))
    W, H = frame.size
    sx0, sy0 = max(0, -x), max(0, -y)
    sx1, sy1 = min(sp.width, W - x), min(sp.height, H - y)
    if sx1 <= sx0 or sy1 <= sy0:
        return
    if (sx0, sy0, sx1, sy1) != (0, 0, sp.width, sp.height):
        sp = sp.crop((sx0, sy0, sx1, sy1))
    frame.alpha_composite(sp, (x + sx0, y + sy0))


def background(W, H, seed):
    pad = 140
    bg = Image.new("RGBA", (W + pad, H + pad), rgb(C["bg"]))
    d = ImageDraw.Draw(bg)
    import random
    r = random.Random(seed)
    for _ in range(3):
        rad = r.randint(int(W * .35), int(W * .6))
        cx, cy = r.randint(0, W + pad), r.randint(0, H + pad)
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=rgb(C["bg_alt"]))
    return bg, pad


def merge_site(words):
    """'English Jobs Germany dot com.' (5 spoken tokens) -> one caption token 'englishjobsgermany.com'."""
    out, i = [], 0
    while i < len(words):
        seg = [w["t"].lower().strip(".,!?") for w in words[i:i + 5]]
        if seg == SITE_SPOKEN:
            tail = words[i + 4]["t"][-1:] if words[i + 4]["t"][-1:] in ".,!?" else ""
            out.append({"t": CH["site"] + tail, "s": words[i]["s"], "e": words[i + 4]["e"]})
            i += 5
        else:
            out.append(words[i])
            i += 1
    return out


class Captions:
    def __init__(self, words, ctx):
        self.words = merge_site(words)
        self.chunks = plan.caption_chunks(self.words)
        self.ctx = ctx
        self.f = font("bold", 66 if ctx.fmt == "short" else 50)
        self.cy = 1458 if ctx.fmt == "short" else 960
        self.cache = {}
        self.boxes = []

    def sprite(self, ci, active):
        key = (ci, active)
        if key in self.cache:
            return self.cache[key]
        idx = self.chunks[ci]["idx"]
        toks = [self.words[j]["t"].rstrip(".,;:") for j in idx]
        space = text_w(" ", self.f)
        widths = [text_w(t, self.f) for t in toks]
        asc, desc = self.f.getmetrics()
        padx, pady = 34, 16
        w = int(sum(widths) + space * (len(toks) - 1)) + padx * 2
        h = asc + desc + pady * 2
        maxw = self.ctx.W - (2 * 64 if self.ctx.fmt == "short" else 2 * 80)
        if w > maxw:  # too wide: draw at normal size, then shrink to fit
            k = maxw / w
            big = self._draw(toks, widths, idx, active, w, h, padx, pady, space)
            im = big.resize((int(w * k), int(h * k)), Image.LANCZOS)
        else:
            im = self._draw(toks, widths, idx, active, w, h, padx, pady, space)
        self.cache[key] = im
        return im

    def _draw(self, toks, widths, idx, active, w, h, padx, pady, space):
        im = rounded(w, h, 26, C["caption_bg"])
        d = ImageDraw.Draw(im)
        x = padx
        for j, (t, tw) in enumerate(zip(toks, widths)):
            col = C["caption_hi"] if idx[j] == active else C["caption_ink"]
            d.text((x, pady), t, font=self.f, fill=rgb(col))
            x += tw + space
        return im

    def draw(self, frame, t):
        for ci, ch in enumerate(self.chunks):
            if ch["s"] - 0.05 <= t < ch["e"]:
                active = None
                for j in ch["idx"]:
                    if self.words[j]["s"] - 0.03 <= t:
                        active = j
                sp = self.sprite(ci, active)
                x = (self.ctx.W - sp.width) // 2
                y = self.cy - sp.height // 2
                paste(frame, sp, x, y)
                self.boxes.append([x, y, sp.width, sp.height])
                return


def watermark(ctx):
    f = font("semibold", 30 if ctx.fmt == "short" else 26)
    txt = BRAND["watermark"]
    w = int(text_w(txt, f)) + 8
    asc, desc = f.getmetrics()
    im = Image.new("RGBA", (w, asc + desc + 4), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4, 0), txt, font=f, fill=rgb(C["ink_soft"]))
    if ctx.fmt == "short":
        pos = ((ctx.W - w) // 2, 232)
    else:
        pos = (ctx.W - 80 - w, 80)
    return im, pos


def block_sprite(b, t):
    """Sprite + offset for block b at time t (None if not visible yet)."""
    dt = t - b.t
    if dt < 0:
        return None
    sp = b.dynamic(dt) if b.dynamic else b.sprite
    if b.dynamic and b.pad:
        pass
    dx = dy = 0
    a = 1.0
    if b.anim == "rise":
        p = ease_out(min(1, dt / 0.38))
        a, dy = p, (1 - p) * 46
    elif b.anim == "fade":
        a = min(1, dt / 0.25)
    elif b.anim == "pop":
        p = min(1, dt / 0.34)
        s = max(0.05, 0.6 + 0.4 * ease_back(p))
        a = min(1, dt / 0.15)
        if s != 1.0 and p < 1:
            w, h = max(1, int(sp.width * s)), max(1, int(sp.height * s))
            dx, dy = (sp.width - w) / 2, (sp.height - h) / 2
            sp = sp.resize((w, h), Image.BILINEAR)
    return sp, dx, dy, a


def render(pkg, words, duration, out, audio=None, stills_only=False):
    pkg, out = Path(pkg), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    cues = json.loads((pkg / "cues.json").read_text())
    fmt = cues["format"]
    spec = CH["formats"][fmt]
    W, H, fps = spec["w"], spec["h"], spec["fps"]
    ctx = Ctx(fmt, W, H)
    timing = plan.resolve(cues, words, duration)
    scenes = [build(sc, tm, ctx, pkg) for sc, tm in zip(cues["scenes"], timing)]
    bg, bgpad = background(W, H, cues["id"])
    caps = Captions(words, ctx)
    wm, wm_pos = watermark(ctx)

    def frame_at(t):
        ox = bgpad / 2 + math.sin(t * 0.21) * bgpad / 2.2
        oy = bgpad / 2 + math.cos(t * 0.17) * bgpad / 2.2
        fr = bg.crop((int(ox), int(oy), int(ox) + W, int(oy) + H))
        si = max(i for i, tm in enumerate(timing) if tm["t0"] <= t + 1e-6)
        tm = timing[si]
        scene_a = 1.0
        if si + 1 < len(timing):
            scene_a = min(1.0, max(0.0, (tm["t1"] - t) / 0.16))
        for b in scenes[si]:
            r = block_sprite(b, t)
            if r is None:
                continue
            sp, dx, dy, a = r
            paste(fr, fade(sp, a * scene_a), b.x - b.pad + dx, b.y - b.pad + dy)
        paste(fr, wm, *wm_pos)
        caps.draw(fr, t)
        return fr

    # stills at each scene's settled moment + contact sheet (the only images a chat should look at)
    stills = []
    sd = out / "stills"
    sd.mkdir(exist_ok=True)
    for i, tm in enumerate(timing):
        t = min(tm["t1"] - 0.2, tm["t0"] + 1.6)
        if scenes[i]:
            t = max(t, max(b.t for b in scenes[i]) + 0.5)
            t = min(t, tm["t1"] - 0.18)
        im = frame_at(t).convert("RGB")
        im.save(sd / f"scene{i:02d}.jpg", quality=88)
        stills.append(im)
    contact(stills, out / "contact.jpg")

    layout = {
        "id": cues["id"], "format": fmt, "W": W, "H": H, "duration": duration,
        "area": ctx.area, "watermark": [*wm_pos, *wm.size],
        "scenes": [{
            "type": sc["type"], "t0": tm["t0"], "t1": tm["t1"],
            "blocks": [{"kind": b.kind, "box": b.box(), "t": round(b.t, 3), "texts": [x[0] for x in b.texts]}
                       for b in blk],
            "contrast": [[txt, round(cr, 2)] for txt, cr in text_contrasts(blk)],
        } for sc, tm, blk in zip(cues["scenes"], timing, scenes)],
    }
    if stills_only:
        (out / "layout.json").write_text(json.dumps(layout, indent=1, ensure_ascii=False))
        return out / "contact.jpg"

    n = int(math.ceil(duration * fps))
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(fps), "-i", "-"]
    if audio:
        cmd += ["-i", str(audio)]
    else:
        cmd += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
    cmd += ["-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "21",
            "-profile:v", "high", "-pix_fmt", "yuv420p", "-maxrate", "8M" if fmt == "short" else "10M",
            "-bufsize", "16M", "-g", str(fps * 2), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-t", f"{duration:.3f}", "-movflags", "+faststart", str(out / "video.mp4")]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    t0 = time.time()
    for k in range(n):
        p.stdin.write(frame_at(k / fps).convert("RGB").tobytes())
    p.stdin.close()
    if p.wait() != 0:
        sys.exit("ffmpeg failed")
    layout["caption_boxes"] = unique(caps.boxes)
    layout["render_s"] = round(time.time() - t0, 1)
    (out / "layout.json").write_text(json.dumps(layout, indent=1, ensure_ascii=False))
    return out / "video.mp4"


def unique(boxes):
    seen, out = set(), []
    for b in boxes:
        k = tuple(b)
        if k not in seen:
            seen.add(k)
            out.append(b)
    return out


def contact(stills, path, thumb_w=270):
    if not stills:
        return
    w = thumb_w
    h = int(stills[0].height * w / stills[0].width)
    cols = min(4, len(stills))
    rows = math.ceil(len(stills) / cols)
    sheet = Image.new("RGB", (cols * w + (cols + 1) * 8, rows * h + (rows + 1) * 8), (40, 40, 40))
    for i, im in enumerate(stills):
        sheet.paste(im.resize((w, h), Image.LANCZOS), (8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)))
    sheet.save(path, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--words")
    ap.add_argument("--audio")
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", action="store_true", help="fake timings, no voice needed")
    ap.add_argument("--stills-only", action="store_true")
    a = ap.parse_args()
    pkg = Path(a.pkg)
    if a.preview:
        words = plan.preview_words(pkg / "script.md")
    else:
        words = plan.load_words(a.words)
    if a.audio:
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                             "-of", "csv=p=0", a.audio]).decode().strip())
    else:
        dur = words[-1]["e"] + 1.4
    res = render(pkg, words, dur, a.out, a.audio, a.stills_only)
    print(res)


if __name__ == "__main__":
    main()
