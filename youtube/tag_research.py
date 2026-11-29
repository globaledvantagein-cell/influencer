#!/usr/bin/env python3
"""Weekly tag research with the YouTube Data API (runs in GitHub Actions: tags.yml; keys from secrets only).

For every slot's search phrases (config/tag_seeds.json) it finds the videos that rank for that phrase in India and
Germany over the last N days, reads their public tags and counts them, weighted by views. Output:
state/data/tags.json → {"generated_at", "slots": {slot: [{"tag", "score", "videos"}]}}. Video chats pick tags from
their slot's list (config/upload_defaults.md → Tags). Quota: ~100 units per search; ~50 searches a run.
"""
import datetime as dt
import json
import math
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "youtube"))
import client  # noqa: E402

OFF_NICHE = re.compile(r"(canada|australia|dubai|uk |usa|america|japan|poland|portugal|netherlands|vlog|prank|"
                       r"shorts$|#|viral|trending|funny|bollywood)", re.I)


def norm(t):
    t = re.sub(r"\s+", " ", t.strip().lower())
    return t if 2 < len(t) <= 60 and not OFF_NICHE.search(t) else None


def research(api, phrase, region, days):
    after = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    s = api.search().list(part="id", q=phrase, type="video", regionCode=region, relevanceLanguage="en",
                          publishedAfter=after, order="relevance", maxResults=25).execute()
    ids = [i["id"]["videoId"] for i in s.get("items", [])]
    if not ids:
        return []
    v = api.videos().list(part="snippet,statistics", id=",".join(ids)).execute()
    return [(it["snippet"].get("tags", []), int(it.get("statistics", {}).get("viewCount", 0)), it["snippet"]["channelId"])
            for it in v["items"]]


def main():
    cfg = json.loads((ROOT / "config/tag_seeds.json").read_text())
    api = client.yt()
    out, cache = {}, {}
    for slot, phrases in cfg["slots"].items():
        score, seen = defaultdict(float), defaultdict(set)
        for p in phrases:
            score[p] += 1000  # the real search phrase itself always leads
            for region in cfg["regions"]:
                key = (p, region)
                if key not in cache:
                    cache[key] = research(api, p, region, cfg["days"])
                for tags, views, channel in cache[key]:
                    for t in {norm(x) for x in tags} - {None}:
                        score[t] += math.log10(views + 10)
                        seen[t].add(channel)
        ranked = sorted(score, key=lambda t: -score[t])
        # a tag used by only one channel is usually that creator's name or brand: drop it
        out[slot] = [{"tag": t, "score": round(score[t], 1), "channels": len(seen[t])} for t in ranked
                     if len(seen[t]) >= 3 or t in phrases][:80]
    res = {"generated_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
           "source": "YouTube Data API: tags of videos ranking for each phrase (regions " + ", ".join(cfg["regions"]) + ")",
           "slots": out}
    (ROOT / "state/data/tags.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    print({k: len(v) for k, v in out.items()})


if __name__ == "__main__":
    main()
