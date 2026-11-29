#!/usr/bin/env python3
"""Render an Instagram post (single image or carousel) with the Remotion post kit — images only.

  python render/pipeline/render_post.py posts/<post-id> --out build/<post-id>
  python render/pipeline/render_post.py --jobs-from state/data/latest.json --out build/jobs   # Monday carousel
  python render/pipeline/render_post.py --jobs-from state/data/latest.json --spec-only --out posts/<post-id>

A post folder holds `spec.json` (series + slides), `caption.md` and `factsheet.md`. Slide types and fields:
render/remotion/KIT.md → "Instagram posts". Output: slide_01.jpg … + contact.jpg (JPEG: what Instagram wants).
Locally without Remotion's browser: REMOTION_BROWSER=/path/to/chrome-headless-shell.
"""
import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RM = ROOT / "render" / "remotion"
CH = json.loads((ROOT / "config" / "channel.json").read_text())
STILL_FRAME = 85  # every animation in the kit has settled by now
MAX_SLIDES = 10  # Instagram carousel limit


def build_jobs_spec(snapshot_path, max_jobs=5):
    """Monday carousel straight from the DB snapshot: cover → one slide per job → CTA."""
    snap = json.loads(Path(snapshot_path).read_text())
    jobs = snap["jobs_new_sample"][:max_jobs]
    slides = [{"type": "cover", "kicker": "This week", "headline": f"{snap['jobs_new_window']} new English-speaking jobs in",
               "flap": "GERMANY", "sub": "No German needed. Swipe for a few.",
               "chips": [c for c, _ in (snap.get("top_cities_new") or [])[:4]]}]
    for job in jobs:
        salary = None
        if job.get("salary_min") and job.get("salary_max"):
            salary = f"€{round(job['salary_min'] / 1000)}k–{round(job['salary_max'] / 1000)}k"
        slides.append({"type": "job", "label": "New this week", "job": {
            "role": job.get("title", ""), "company": job.get("company"), "city": job.get("city"), "salary": salary,
            "workplace": job.get("workplace") if job.get("workplace") not in (None, "Unspecified") else ("Remote" if job.get("remote") else None),
            "level": job.get("experience") if job.get("experience") not in (None, "N/A") else None,
            "category": job.get("category") if job.get("category") not in (None, "Unclear") else None,
            "hasVisa": job.get("visa_sponsorship") == "available",
            "hasRelocation": job.get("relocation_support") == "available",
            "isEntry": job.get("entry_level") is True}})
    slides.append({"type": "cta", "line": "See every job, every day"})
    return {"series": "Jobs of the Week", "source": "englishjobsgermany.com", "slides": slides}


def render(spec, out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    slides = spec["slides"][:MAX_SLIDES]
    jobs = [{"composition": "Post", "frame": STILL_FRAME, "output": str((out / f"slide_{i + 1:02d}.jpg").resolve()),
             "props": {"slide": sl, "index": i, "total": len(slides), "series": spec.get("series", ""),
                       "site": CH["site"], "source": spec.get("source")}} for i, sl in enumerate(slides)]
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(jobs, f)
        jobs_path = f.name
    rc = subprocess.run(["node", "tools/renderStills.mjs", jobs_path], cwd=RM).returncode
    if rc != 0:
        sys.exit("still render failed")
    paths = [Path(j["output"]) for j in jobs]
    contact(paths, out / "contact.jpg")
    return paths


def contact(paths, dst, w=270):
    ims = [Image.open(p).convert("RGB") for p in paths]
    h = int(ims[0].height * w / ims[0].width)
    cols = min(5, len(ims))
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (w + 8) + 8, rows * (h + 8) + 8), (40, 40, 40))
    for i, im in enumerate(ims):
        sheet.paste(im.resize((w, h), Image.LANCZOS), (8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)))
    sheet.save(dst, quality=88)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("post", nargs="?", help="posts/<post-id> folder with spec.json")
    ap.add_argument("--jobs-from", help="build the Monday jobs carousel from a DB snapshot")
    ap.add_argument("--out", required=True)
    ap.add_argument("--spec-only", action="store_true", help="with --jobs-from: only write spec.json (render later in post.yml)")
    a = ap.parse_args()
    if a.jobs_from:
        spec = build_jobs_spec(a.jobs_from)
        Path(a.out).mkdir(parents=True, exist_ok=True)
        (Path(a.out) / "spec.json").write_text(json.dumps(spec, indent=1, ensure_ascii=False))
        if a.spec_only:
            print(Path(a.out) / "spec.json")
            return
    else:
        spec = json.loads((Path(a.post) / "spec.json").read_text())
    for p in render(spec, a.out):
        print(p)


if __name__ == "__main__":
    main()
