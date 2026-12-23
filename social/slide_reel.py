#!/usr/bin/env python3
"""Turn a rendered image post (slide_01.jpg ...) into a short vertical Reel with our own music.

  python social/slide_reel.py <post-id> <dir-with-slides>        -> <dir>/reel.mp4

Why: feed images reach a handful of accounts, Reels reach far more (state/analytics/2026-W49..W51).
Layout: each 1080x1350 slide sits on a 1080x1920 canvas filled with the slide's own background colour,
with a slow push-in and a short crossfade. Length 7-15 s. Music: audio/music.py (synthesised, no samples).
Needs ffmpeg + pillow + numpy.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "audio"))
import music  # noqa: E402

W, H, FPS = 1080, 1920, 30
XF = 8  # crossfade frames


def seconds_per_slide(n):
    if n == 1:
        return 8.0
    return float(min(2.5, max(1.4, 9.5 / n)))


def canvas_for(slide):
    im = Image.open(slide).convert("RGB")
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    fill = im.getpixel((8, 8))
    return im, fill


def frame(im, fill, t):
    """t in 0..1 over the slide's time: push-in from 1.00 to 1.04."""
    s = 1.0 + 0.04 * t
    w, h = round(im.width * s), round(im.height * s)
    big = im.resize((w, h), Image.BILINEAR)
    c = Image.new("RGB", (W, H), fill)
    c.paste(big, ((W - w) // 2, (H - h) // 2))
    return np.asarray(c)


def build(pid, d):
    d = Path(d)
    slides = sorted(d.glob("slide_*.jpg"))
    if not slides:
        raise SystemExit(f"no slides in {d}")
    per = seconds_per_slide(len(slides))
    nf = round(per * FPS)
    total = len(slides) * nf
    seconds = total / FPS
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "music.wav"
        music.write_wav(wav, music.bed(pid, seconds))
        out = d / "reel.mp4"
        ff = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
             "-r", str(FPS), "-i", "-", "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "libx264",
             "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20", "-profile:v", "high", "-c:a", "aac",
             "-b:a", "160k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(out)],
            stdin=subprocess.PIPE)
        loaded = [canvas_for(s) for s in slides]
        for i, (im, fill) in enumerate(loaded):
            for f in range(nf):
                a = frame(im, fill, f / nf)
                if i + 1 < len(loaded) and f >= nf - XF:  # crossfade into the next slide
                    k = (f - (nf - XF) + 1) / (XF + 1)
                    b = frame(*loaded[i + 1], 0.0)
                    a = (a * (1 - k) + b * k).astype(np.uint8)
                ff.stdin.write(a.tobytes())
        ff.stdin.close()
        if ff.wait() != 0:
            raise SystemExit("ffmpeg failed")
    print(f"{out} {len(slides)} slides, {seconds:.1f}s")
    return out


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2])
