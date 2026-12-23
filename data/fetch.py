#!/usr/bin/env python3
"""Read englishjobsgermany.com's MongoDB (read-only) and write a public-fields-only snapshot.

Runs in GitHub Actions (data.yml). The URI comes from the MONGODB_URI secret and is never printed.

  python data/fetch.py discover        # print collection + field NAMES and types only (no values)
  python data/fetch.py fetch           # write state/data/<date>.json and state/data/latest.json
  python data/fetch.py fetch --demo    # write state/data/demo.json from data/demo_snapshot.json (no DB)

Only the fields named in config/mongo_map.json are requested from the DB (projection), and every value is passed
through a scrubber that drops anything that looks like an email address or phone number.
"""
import argparse
import datetime as dt
import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / "config" / "mongo_map.json"
SITE_URL = json.loads((ROOT / "config" / "channel.json").read_text())["site_url"]
OUT = ROOT / "state" / "data"
KEEP_DAYS = 30
WINDOW_DAYS = 7
SAMPLE_JOBS = 300  # newest new jobs kept for picking (public fields only)

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?:\+|00)\d[\d \-/()]{7,}\d|\b0\d{2,4}[ \-/]?\d{5,}\b")


def scrub(v):
    """Drop personal-looking data from a value. Returns None if nothing safe is left."""
    if isinstance(v, str):
        v = EMAIL.sub("", v)
        v = PHONE.sub("", v)
        v = v.strip()
        return v[:400] or None
    if isinstance(v, (int, float, bool)) or v is None:
        return v
    if isinstance(v, (dt.datetime, dt.date)):
        return v.isoformat()
    if isinstance(v, list):
        out = [scrub(x) for x in v[:10]]
        return [x for x in out if x is not None] or None
    if isinstance(v, dict):
        # nested objects (e.g. location: {city: ...}) keep only scalar leaves
        out = {k: scrub(x) for k, x in v.items() if not isinstance(x, (dict, list))}
        return {k: x for k, x in out.items() if x is not None} or None
    return str(v)[:100]


def get_path(doc, path):
    cur = doc
    for part in path.split("."):
        if not isinstance(cur, dict):
            return None
        cur = cur.get(part)
    return cur


def to_dt(v):
    if isinstance(v, dt.datetime):
        return v if v.tzinfo else v.replace(tzinfo=dt.timezone.utc)
    if isinstance(v, str):
        try:
            d = dt.datetime.fromisoformat(v.replace("Z", "+00:00"))
            return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)
        except ValueError:
            return None
    if v is not None and hasattr(v, "generation_time"):  # ObjectId
        return v.generation_time
    return None


def pick(doc, fields):
    out = {}
    for key, path in fields.items():
        val = scrub(get_path(doc, path))
        if val is not None:
            out[key] = val
    return out


def connect():
    uri = os.environ.get("MONGODB_URI")
    if not uri:
        sys.exit("MONGODB_URI is not set (add it as a GitHub Actions secret).")
    from pymongo import MongoClient
    client = MongoClient(uri, serverSelectionTimeoutMS=20000, readPreference="secondaryPreferred",
                         appname="eg-content-snapshot")
    return client


def discover(client):
    """Names and types only. Never prints a value."""
    for dbname in client.list_database_names():
        if dbname in ("admin", "local", "config"):
            continue
        db = client[dbname]
        print(f"database: {dbname}")
        for coll in sorted(db.list_collection_names()):
            n = db[coll].estimated_document_count()
            types = {}
            for doc in db[coll].find({}, limit=50):
                for k, v in flatten(doc).items():
                    types.setdefault(k, set()).add(type(v).__name__)
            print(f"  collection: {coll}  (~{n} docs)")
            for k in sorted(types):
                print(f"    {k}: {'/'.join(sorted(types[k]))}")


def flatten(d, prefix=""):
    out = {}
    for k, v in d.items():
        key = f"{prefix}{k}"
        if isinstance(v, dict):
            out.update(flatten(v, key + "."))
        else:
            out[key] = v
    return out


def load_docs(client, cfg, section):
    s = cfg[section]
    coll = client[cfg["database"]][s["collection"]]
    proj = {p: 1 for p in s["fields"].values()}
    proj[s["created_field"]] = 1
    # No server-side sort: without an index on the date field Atlas refuses large in-memory sorts.
    # The projection keeps each document tiny, so we sort the (few thousand) rows here instead.
    docs = list(coll.find(s.get("active_filter") or {}, proj, batch_size=2000).limit(50000))
    docs.sort(key=lambda d: (to_dt(get_path(d, s["created_field"])) or to_dt(d.get("_id")) or dt.datetime.min.replace(tzinfo=dt.timezone.utc)), reverse=True)
    return docs


def build_snapshot(jobs_raw, services_raw, cfg, prev, now):
    js, ss = cfg["jobs"], cfg["services"]
    since = now - dt.timedelta(days=WINDOW_DAYS)

    jobs = []
    for d in jobs_raw:
        j = pick(d, js["fields"])
        created = to_dt(get_path(d, js["created_field"])) or to_dt(d.get("_id"))
        j["created"] = created.isoformat() if created else None
        if j.get("slug"):
            j["url"] = cfg["job_url_pattern"].format(slug=j["slug"])
        jobs.append((created, j))

    new_jobs = [j for c, j in jobs if c and c >= since]
    city = Counter((j.get("city") or "unknown") for _, j in jobs if isinstance(j.get("city"), str))
    cat = Counter((j.get("category") or "other") for _, j in jobs if isinstance(j.get("category"), str))
    city_new = Counter(j.get("city") for j in new_jobs if isinstance(j.get("city"), str))
    remote = sum(1 for _, j in jobs if j.get("remote") is True)

    services = []
    for d in services_raw:
        s = pick(d, ss["fields"])
        created = to_dt(get_path(d, ss["created_field"])) or to_dt(d.get("_id"))
        s["created"] = created.isoformat() if created else None
        if s.get("slug"):
            s["url"] = cfg["service_url_pattern"].format(slug=s["slug"])
        # images the business uploaded for its own listing, served publicly by our site
        for k in ("logo", "banner"):
            aid = s.pop(f"{k}_asset", None)
            if aid:
                s[f"{k}_url"] = f"{SITE_URL}/api/services/assets/{aid}.webp"
        if isinstance(s.get("price"), dict) and s["price"].get("mode") == "hidden":
            s.pop("price")  # they chose not to show prices
        services.append(s)

    prev_names = {x.get("name") for x in (prev or {}).get("services_all", [])}
    if prev:
        services_new = [s for s in services if s.get("name") not in prev_names]
    else:  # first run: anything created in the window counts as new
        services_new = [s for s in services if s["created"] and to_dt(s["created"]) >= since]

    return {
        "generated_at": now.isoformat(timespec="seconds"),
        "window_days": WINDOW_DAYS,
        "source": "englishjobsgermany.com database (public job-ad fields only)",
        "jobs_active_total": len(jobs),
        "jobs_new_window": len(new_jobs),
        "jobs_remote_total": remote,
        "jobs_visa_sponsorship_total": sum(1 for _, j in jobs if j.get("visa_sponsorship") == "available"),
        "jobs_relocation_total": sum(1 for _, j in jobs if j.get("relocation_support") == "available"),
        "jobs_entry_level_total": sum(1 for _, j in jobs if j.get("entry_level") is True),
        "jobs_visa_sponsorship_new": sum(1 for j in new_jobs if j.get("visa_sponsorship") == "available"),
        "top_cities": city.most_common(10),
        "top_cities_new": city_new.most_common(10),
        "top_categories": cat.most_common(10),
        "jobs_new_sample": new_jobs[:SAMPLE_JOBS],
        "services_total": len(services),
        "services_new": services_new,
        # the Sunday product video: everything that went live in the last 7 days, with its public listing details
        "services_new_week": [s for s in services if s["created"] and to_dt(s["created"]) >= now - dt.timedelta(days=7)],
        "services_all": [{"name": s.get("name"), "category": s.get("category"), "url": s.get("url")}
                         for s in services],
    }


def write(snap, today, demo=False):
    OUT.mkdir(parents=True, exist_ok=True)
    text = json.dumps(snap, indent=1, ensure_ascii=False, default=str)
    if demo:  # never overwrite the real snapshot with demo data
        (OUT / "demo.json").write_text(text)
        return
    (OUT / f"{today}.json").write_text(text)
    (OUT / "latest.json").write_text(text)
    cutoff = dt.date.fromisoformat(today) - dt.timedelta(days=KEEP_DAYS)
    for f in OUT.glob("20*.json"):
        try:
            if dt.date.fromisoformat(f.stem) < cutoff:
                f.unlink()
        except ValueError:
            pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["discover", "fetch"])
    ap.add_argument("--demo", action="store_true", help="use data/demo_snapshot.json instead of the DB")
    a = ap.parse_args()

    now = dt.datetime.now(dt.timezone.utc)
    today = now.date().isoformat()
    cfg = json.loads(MAP.read_text())
    prev_path = OUT / "latest.json"
    prev = json.loads(prev_path.read_text()) if prev_path.exists() else None

    if a.demo:
        demo = json.loads((ROOT / "data" / "demo_snapshot.json").read_text())
        snap = build_snapshot(demo["jobs"], demo["services"], cfg, None, now)
        snap["source"] = "DEMO DATA — not real, never use in a video"
        write(snap, today, demo=True)
        print(f"state/data/demo.json: {snap['jobs_active_total']} jobs, {len(snap['services_new'])} new services")
        return

    client = connect()
    if a.mode == "discover":
        discover(client)
        return
    if cfg["database"] == "CHANGE_ME":
        sys.exit("Fill in config/mongo_map.json first (run discover mode to see collection/field names).")
    snap = build_snapshot(load_docs(client, cfg, "jobs"), load_docs(client, cfg, "services"), cfg, prev, now)
    write(snap, today)
    print(f"snapshot {today}: {snap['jobs_active_total']} active jobs, {snap['jobs_new_window']} new in "
          f"{WINDOW_DAYS} d, {len(snap['services_new'])} new services")


if __name__ == "__main__":
    main()
