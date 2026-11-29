#!/usr/bin/env python3
"""Instagram image posts and carousels (1080×1350) from a small JSON spec.

  python render/images/instagram_post.py spec.json --out <dir>
  python render/images/instagram_post.py --jobs-from state/data/latest.json --out <dir>   # Monday jobs carousel

Spec: {"id": "ig-2026-11-30-jobs", "slides": [ {slide}, ... ], "caption": "...", "hashtags": [...]}
Slide types:
  cover   {kicker, title, sub, icon}
  job     {role, company, city, salary, remote}
  tip     {n, title, text, icon}
  stat    {value, label, sub}
  new     {name, summary, category}          # "New on englishjobsgermany.com"
  cta     {line}
"""
import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "render" / "images"))
from draw import BRAND, C, fit_text, font, icon, number_badge, pill, rgb, rounded, text_sprite, with_shadow, wrap  # noqa

W, H = 1080, 1350
M = 80


def base(n=None, total=None):
    im = Image.new("RGBA", (W, H), rgb(C["bg"]))
    d = ImageDraw.Draw(im)
    d.ellipse((W - 420, -260, W + 260, 420), fill=rgb(C["bg_alt"]))
    wm = text_sprite([BRAND["watermark"]], font("semibold", 30), C["ink_soft"], align="left")
    im.alpha_composite(wm, (M, H - 80))
    if n is not None and total and total > 1:
        t = text_sprite([f"{n}/{total}"], font("semibold", 30), C["ink_soft"], align="right")
        im.alpha_composite(t, (W - M - t.width, H - 80))
    return im


def stack(im, blocks, top=M + 40, bottom=H - 140, gap=44):
    total = sum(b.height for b in blocks) + gap * (len(blocks) - 1)
    y = top + max(0, (bottom - top - total) // 2)
    for b in blocks:
        im.alpha_composite(b, ((W - b.width) // 2, y))
        y += b.height + gap
    return im


def s_cover(s, im):
    bl = []
    if s.get("icon"):
        bl.append(icon(s["icon"], 200, C["ink"], bg=C["accent"]))
    if s.get("kicker"):
        bl.append(pill(s["kicker"].upper(), font("bold", 40), C["ink"], C["bg"]))
    f, ls = fit_text(s["title"], "display", W - 2 * M, 130, 72, 4)
    bl.append(text_sprite(ls, f, C["ink"], line_gap=0.02))
    if s.get("sub"):
        f2, l2 = fit_text(s["sub"], "semibold", W - 2 * M, 48, 36, 3)
        bl.append(text_sprite(l2, f2, C["ink_soft"]))
    return stack(im, bl)


def card(lines_spec, w=W - 2 * M):
    """lines_spec: [(text, kind, size, colour)] stacked on a white card."""
    pad = 48
    parts = []
    for txt, kind, size, col in lines_spec:
        f = font(kind, size)
        parts.append(text_sprite(wrap(txt, f, w - 2 * pad), f, col, align="left"))
    h = sum(p.height for p in parts) + 18 * (len(parts) - 1) + 2 * pad
    c = rounded(w, h, 40, C["card"])
    y = pad
    for p in parts:
        c.alpha_composite(p, (pad, y))
        y += p.height + 18
    sp, padding = with_shadow(c, 18, (0, 10), 40)
    return sp


def s_job(s, im):
    lines = [(s["role"], "bold", 64, C["card_ink"]),
             (" · ".join(x for x in (s.get("company"), s.get("city")) if x), "regular", 44, C["ink_soft"])]
    bl = [pill("ENGLISH-SPEAKING JOB", font("bold", 36), C["ink"], C["bg"]), card(lines)]
    tags = [t for t in (s.get("salary"), "Remote-friendly" if s.get("remote") else None) if t]
    for t in tags:
        bl.append(pill(t, font("bold", 44), C["accent"], C["accent_ink"]))
    return stack(im, bl)


def s_tip(s, im):
    bl = [number_badge(s.get("n", 1), 150, C["accent"], C["accent_ink"])]
    f, ls = fit_text(s["title"], "display", W - 2 * M, 96, 60, 3)
    bl.append(text_sprite(ls, f, C["ink"], line_gap=0.02))
    bl.append(card([(s["text"], "semibold", 46, C["card_ink"])]))
    return stack(im, bl)


def s_stat(s, im):
    f, ls = fit_text(str(s["value"]), "display", W - 2 * M, 300, 140, 1)
    bl = [text_sprite(ls, f, C["red"])]
    bl.append(text_sprite(wrap(s["label"], font("bold", 64), W - 2 * M), font("bold", 64), C["ink"]))
    if s.get("sub"):
        bl.append(text_sprite(wrap(s["sub"], font("regular", 42), W - 2 * M), font("regular", 42), C["ink_soft"]))
    return stack(im, bl)


def s_new(s, im):
    bl = [icon("star", 170, C["ink"], bg=C["accent"]),
          pill("NEW ON ENGLISHJOBSGERMANY.COM", font("bold", 34), C["ink"], C["bg"])]
    f, ls = fit_text(s["name"], "display", W - 2 * M, 110, 64, 3)
    bl.append(text_sprite(ls, f, C["ink"], line_gap=0.02))
    if s.get("summary"):
        bl.append(card([(s["summary"], "semibold", 44, C["card_ink"])]))
    return stack(im, bl)


def s_cta(s, im):
    bl = [icon("search", 170, C["ink"], bg=C["accent"])]
    f, ls = fit_text(s.get("line", "Find English-speaking jobs in Germany"), "display", W - 2 * M, 100, 60, 3)
    bl.append(text_sprite(ls, f, C["ink"], line_gap=0.02))
    bl.append(pill("Link in bio → englishjobsgermany.com", font("bold", 42), C["accent"], C["accent_ink"]))
    return stack(im, bl)


SLIDES = {"cover": s_cover, "job": s_job, "tip": s_tip, "stat": s_stat, "new": s_new, "cta": s_cta}


def render(spec, out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    n = len(spec["slides"])
    paths = []
    for i, s in enumerate(spec["slides"], 1):
        im = SLIDES[s["type"]](s, base(i, n))
        p = out / f"{spec['id']}_{i:02d}.jpg"
        im.convert("RGB").save(p, quality=92)
        paths.append(p)
    cap = spec.get("caption", "") + ("\n\n" + " ".join(spec.get("hashtags", [])) if spec.get("hashtags") else "")
    (out / f"{spec['id']}_caption.txt").write_text(cap.strip())
    return paths


def jobs_spec(snapshot_path, max_jobs=6):
    snap = json.loads(Path(snapshot_path).read_text())
    jobs = snap["jobs_new_sample"][:max_jobs]
    date = snap["generated_at"][:10]
    slides = [{"type": "cover", "kicker": "This week", "icon": "briefcase",
               "title": f"{snap['jobs_new_window']} new English-speaking jobs in Germany",
               "sub": "Swipe → a few of them"}]
    for j in jobs:
        sal = None
        if j.get("salary_min") and j.get("salary_max"):
            sal = f"€{round(j['salary_min'] / 1000)}k–{round(j['salary_max'] / 1000)}k"
        slides.append({"type": "job", "role": j.get("title", ""), "company": j.get("company"), "city": j.get("city"),
                       "salary": sal, "remote": j.get("remote") is True})
    slides.append({"type": "cta", "line": "See every job on englishjobsgermany.com"})
    return {"id": f"ig-{date}-jobs", "slides": slides,
            "caption": f"{snap['jobs_new_window']} new English-speaking jobs in Germany this week 🇩🇪\n\n"
                       "Save this and swipe through.\nLink in bio → englishjobsgermany.com",
            "hashtags": ["#jobsingermany", "#englishjobsgermany", "#workingermany", "#expatgermany", "#germanyjobs"]}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("spec", nargs="?")
    ap.add_argument("--jobs-from")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    spec = jobs_spec(a.jobs_from) if a.jobs_from else json.loads(Path(a.spec).read_text())
    for p in render(spec, a.out):
        print(p)
