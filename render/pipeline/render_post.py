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
import re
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


def clean_title(title):
    """Drop gender tags and trailing noise: 'Data Analyst (m/w/d)' -> 'Data Analyst'."""
    import re
    title = re.sub(r"\s*[\(\[](?:[mwfdx]\s*/\s*){1,3}[mwfdx]\s*[\)\]]", "", title or "", flags=re.I)
    title = re.sub(r"\s*\((?:all genders|gn\*?|w\*m\*d)\)", "", title, flags=re.I)
    return title.strip(" -|")


def clean_city(city):
    """'Berlin, Germany' -> 'Berlin'."""
    if not isinstance(city, str):
        return None
    city = city.strip()
    return city[: -len(", Germany")] if city.endswith(", Germany") else city


def format_salary(job):
    """Salary as listed, in its own unit: '€60k–75k', '€15/hour', '€4,000/month'. None if not listed."""
    lo, hi = job.get("salary_min"), job.get("salary_max")
    if not isinstance(lo, (int, float)) or lo <= 0:
        return None
    if (job.get("salary_currency") or "EUR").upper() != "EUR":
        return None  # a job in Germany listed in another currency is almost always a parsing error
    if isinstance(hi, (int, float)) and hi > 2 * lo:
        return None  # ranges like 30k–130k are parsing noise, not a real offer
    if not (10 <= lo <= 80 or 1500 <= lo <= 15000 or 20000 <= lo <= 250000):
        return None  # not a plausible hourly, monthly or yearly figure
    cur = "€"
    interval = (job.get("salary_interval") or "").lower()
    if lo < 200 or interval.startswith("hour"):  # hourly pay (working students, part-time)
        return f"{cur}{lo:g}–{hi:g}/hour" if isinstance(hi, (int, float)) and hi > lo else f"{cur}{lo:g}/hour"
    if lo < 15000 or interval.startswith("month"):
        return f"{cur}{lo:,.0f}–{hi:,.0f}/month" if isinstance(hi, (int, float)) and hi > lo else f"{cur}{lo:,.0f}/month"
    if isinstance(hi, (int, float)) and hi > lo:
        return f"{cur}{round(lo / 1000)}k–{round(hi / 1000)}k"
    return f"{cur}{round(lo / 1000)}k"


GERMAN_CITIES = {"berlin", "munich", "münchen", "hamburg", "frankfurt", "frankfurt am main", "cologne", "köln",
                 "stuttgart", "düsseldorf", "dortmund", "leipzig", "dresden", "hanover", "hannover", "nuremberg",
                 "nürnberg", "bonn", "essen", "bremen", "karlsruhe", "mannheim", "heidelberg", "potsdam", "aachen",
                 "darmstadt", "wiesbaden", "mainz", "freiburg", "augsburg", "regensburg", "ingolstadt", "erlangen",
                 "germany", "remote"}
NOT_A_JOB = ("open application", "initiativbewerbung", "general application", "talent pool", "speculative",
             "muster", "template", "test job")
EMPTY = (None, "", "N/A", "Unclear", "Other", "Unspecified")


def is_postable(job):
    """A real vacancy in Germany with a usable title."""
    title = (job.get("title") or "").lower()
    city = (clean_city(job.get("city")) or "").lower()
    import re
    other_language = re.search(r"\b(?!english)([a-z]+)[- ]speaking\b", title)  # e.g. "Danish-speaking"
    abroad = re.search(r"relocate to|\bbased\)|\b(greece|spain|portugal|cyprus|malta|poland|madrid|lisbon|athens|"
                       r"barcelona|london|dubai|amsterdam|prague|warsaw)\b", title)  # the job itself is not in Germany
    german_ad = re.search(r"willkommen|fahrer|mitarbeiter|teilzeit|vollzeit|minijob|reinigung|\w+kraft\b|\w+/in\b|\bfür\b|\bund\b", title)  # German-language ad title
    stale = False
    try:  # an ad first posted long ago is likely filled or stale: show only fresh ads
        from datetime import datetime, timedelta, timezone
        posted = datetime.fromisoformat(str(job.get("posted"))[:19])
        stale = posted < datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=60)
    except ValueError:
        pass
    company = (job.get("company") or "").strip()
    slug_name = " " not in company and (len(company) >= 12 or re.search(r"[a-z](gmbh|cokg|labs|ag|se)$", company))
    return (bool(title) and not any(x in title for x in NOT_A_JOB) and not other_language and not abroad
            and not german_ad and not stale and not slug_name
            and (city in GERMAN_CITIES - {"remote"} or (job.get("remote") is True
                 and (job.get("salary_currency") or "EUR").upper() == "EUR")))


# A field like subcategory is free text from the ad source and can hold a recruiter's NAME (privacy). Show it only
# when it reads like a job area.
JOB_AREA_WORDS = ("engineer", "product", "sales", "operation", "research", "r&d", "market", "finance", "data", "design",
                  "human", "people", "customer", "supply", "logistic", "business", "tech", "software", "backend",
                  "frontend", "android", "ios", "robot", "manufactur", "commercial", "analys", "consult", "legal",
                  "health", "science", "information", "infrastructure", "platform", "security", "cyber", "account",
                  "support", "education", "teach", "develop", "quality", "project", "strategy", "communication")


def safe_category(job):
    for c in (job.get("subcategory"), job.get("category")):
        if c in EMPTY or c in ("Technical", "Non-Technical", "Volunteer"):
            continue
        if re.search(r"/in\b|\bund\b|ä|ö|ü|ß", c.lower()):  # German occupation names (e.g. "Techniker/in - ...")
            continue
        if any(w in c.lower() for w in JOB_AREA_WORDS):
            return c
    return None


CITY_EN = {"München": "Munich", "Köln": "Cologne", "Nürnberg": "Nuremberg", "Frankfurt Am Main": "Frankfurt",
           "Frankfurt am Main": "Frankfurt", "Düsseldorf": "Dusseldorf"}  # one spelling per city in chips


def safe_level(job):
    """The ad's level, unless it contradicts the title (e.g. "Senior ..." tagged Entry): then none ("See ad")."""
    level = job.get("experience") if job.get("experience") not in EMPTY else ("Entry level" if job.get("entry_level") else None)
    senior_title = re.search(r"\b(senior|staff|lead|principal|head|director)\b", (job.get("title") or "").lower())
    if senior_title and level and level.lower().startswith(("entry", "junior")):
        return None
    return level


def score_job(job):
    """What makes a job worth featuring for our audience (abroad + in Germany)."""
    return (3 * (job.get("visa_sponsorship") == "available") + 2 * (job.get("relocation_support") == "available")
            + 2 * bool(format_salary(job)) + 1 * ("working student" not in (job.get("title") or "").lower())
            + 1 * (job.get("german_required") is False))


def pick_jobs(jobs, count=5, per_city=2):
    """Best-scoring postable jobs: at most `per_city` per city and one per company, so the carousel mixes."""
    picked, cities, companies = [], {}, set()
    for job in sorted(filter(is_postable, jobs), key=score_job, reverse=True):
        city = clean_city(job.get("city")) or "?"
        company = (job.get("company") or "").lower()
        if cities.get(city, 0) >= per_city or company in companies:
            continue
        companies.add(company)
        picked.append(job)
        cities[city] = cities.get(city, 0) + 1
        if len(picked) == count:
            break
    return picked


def build_jobs_spec(snapshot_path, max_jobs=5):
    """Monday carousel straight from the DB snapshot: cover → one slide per picked job → CTA."""
    snap = json.loads(Path(snapshot_path).read_text())
    jobs = pick_jobs(snap["jobs_new_sample"], max_jobs)
    slides = [{"type": "cover", "kicker": "This week", "headline": f"{snap['jobs_new_window']:,} new English-speaking jobs in",
               "flap": "GERMANY", "sub": "No German needed. Swipe for a few.",
               "chips": list(dict.fromkeys(CITY_EN.get(clean_city(c), clean_city(c)) for c, _ in (snap.get("top_cities_new") or [])
                                           if clean_city(c) not in (None, "Germany")))[:4]}]
    for job in jobs:
        salary = format_salary(job)
        slides.append({"type": "job", "label": "New this week", "job": {
            "role": clean_title(job.get("title", "")), "company": job.get("company"), "city": CITY_EN.get(clean_city(job.get("city")), clean_city(job.get("city"))), "salary": salary,
            "workplace": job.get("workplace") if job.get("workplace") not in EMPTY else ("Remote" if job.get("remote") else None),
            "level": safe_level(job),
            "category": safe_category(job),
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
