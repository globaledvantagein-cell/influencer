#!/usr/bin/env python3
"""Weekly numbers + competitor research (GitHub Actions: research.yml, Sunday before the weekly review).
Keys only from secrets. Writes state/research/<date>.json with:

  own.youtube    — every video in state/videos.json: views, likes, comments (Data API) + average % viewed, avg view
                   seconds, subs gained, shares (Analytics API, if the token has that scope)
  own.instagram  — our last 25 Instagram posts: likes, comments, reach, views, saves, shares (Graph API insights)
  winners.youtube — Shorts in our niche from the last N days with the most views per day and the biggest
                   views-to-subscribers ratio ("outliers"): title, channel, views, duration, publish hour (UTC), tags
  winners.instagram — for each account in config/competitors.json: last 25 posts with likes/comments (business_discovery)

The analyst reads this file (AGENTS.md → weekly review). Nothing is posted or changed anywhere.
"""
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "youtube"))
CFG = json.loads((ROOT / "config/competitors.json").read_text())
CH = json.loads((ROOT / "config/channel.json").read_text())
GRAPH = f"https://graph.facebook.com/{CH['instagram'].get('graph_version', 'v23.0')}"
NOW = dt.datetime.now(dt.timezone.utc)


def iso_seconds(d):
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    return sum(int(x or 0) * k for x, k in zip(m.groups(), (3600, 60, 1))) if m else None


def own_youtube(api, notes):
    vids = json.loads((ROOT / "state/videos.json").read_text()).get("videos", [])
    ids = [v["youtube_id"] for v in vids if v.get("youtube_id")]
    out = {}
    for i in range(0, len(ids), 50):
        r = api.videos().list(part="statistics,snippet,contentDetails", id=",".join(ids[i:i + 50])).execute()
        for it in r.get("items", []):
            s = it["statistics"]
            out[it["id"]] = {"title": it["snippet"]["title"], "published": it["snippet"]["publishedAt"],
                             "seconds": iso_seconds(it["contentDetails"]["duration"]),
                             "views": int(s.get("viewCount", 0)), "likes": int(s.get("likeCount", 0)),
                             "comments": int(s.get("commentCount", 0))}
    for v in vids:
        if v.get("youtube_id") in out:
            out[v["youtube_id"]].update(id=v["id"], slot=v.get("slot"))
    try:
        import client
        an = client.analytics()
        start = min((o["published"][:10] for o in out.values()), default=NOW.date().isoformat())
        rep = an.reports().query(ids="channel==MINE", startDate=start, endDate=NOW.date().isoformat(),
                                 metrics="views,averageViewPercentage,averageViewDuration,subscribersGained,shares",
                                 dimensions="video", filters="video==" + ",".join(out), maxResults=200).execute()
        cols = [c["name"] for c in rep.get("columnHeaders", [])]
        for row in rep.get("rows", []):
            d = dict(zip(cols, row))
            out.get(d["video"], {}).update(avg_view_pct=d.get("averageViewPercentage"),
                                           avg_view_s=d.get("averageViewDuration"),
                                           subs_gained=d.get("subscribersGained"), shares=d.get("shares"))
    except Exception as e:  # token may lack the analytics scope; Data API numbers still count
        notes.append(f"YouTube Analytics not available: {type(e).__name__}: {str(e)[:160]}")
    return out


def winners_youtube(api):
    after = (NOW - dt.timedelta(days=CFG["days"])).strftime("%Y-%m-%dT%H:%M:%SZ")
    ids = set()
    for p in CFG["search_phrases"]:
        for region in CFG["regions"]:
            r = api.search().list(part="id", q=p, type="video", videoDuration="short", order="viewCount",
                                  regionCode=region, relevanceLanguage="en", publishedAfter=after,
                                  maxResults=15).execute()
            ids |= {i["id"]["videoId"] for i in r.get("items", [])}
    vids = []
    idl = list(ids)
    for i in range(0, len(idl), 50):
        r = api.videos().list(part="snippet,statistics,contentDetails", id=",".join(idl[i:i + 50])).execute()
        vids += r.get("items", [])
    chans = {}
    cids = list({v["snippet"]["channelId"] for v in vids})
    for i in range(0, len(cids), 50):
        r = api.channels().list(part="statistics,snippet", id=",".join(cids[i:i + 50])).execute()
        for c in r.get("items", []):
            chans[c["id"]] = (c["snippet"]["title"], int(c["statistics"].get("subscriberCount", 0) or 0))
    out = []
    for v in vids:
        pub = dt.datetime.fromisoformat(v["snippet"]["publishedAt"].replace("Z", "+00:00"))
        days = max((NOW - pub).total_seconds() / 86400, 0.5)
        views = int(v["statistics"].get("viewCount", 0))
        name, subs = chans.get(v["snippet"]["channelId"], ("?", 0))
        secs = iso_seconds(v["contentDetails"]["duration"])
        if secs and secs > 180:
            continue
        out.append({"title": v["snippet"]["title"], "channel": name, "channel_id": v["snippet"]["channelId"],
                    "subs": subs, "views": views, "views_per_day": round(views / days),
                    "outlier_x": round(views / max(subs, 100), 1), "seconds": secs,
                    "published_at": v["snippet"]["publishedAt"], "published_utc_hour": pub.hour,
                    "published_berlin_hour": pub.astimezone(ZoneInfo("Europe/Berlin")).hour,
                    "published_ist_hour": pub.astimezone(ZoneInfo("Asia/Kolkata")).hour,
                    "weekday": pub.strftime("%a"),
                    "tags": v["snippet"].get("tags", [])[:15], "url": f"https://youtube.com/shorts/{v['id']}"})
    out.sort(key=lambda x: -x["views_per_day"])
    return {"top_by_views_per_day": out[:25],
            "top_outliers": sorted(out, key=lambda x: -x["outlier_x"])[:15]}


def ig_get(path, tok, **params):
    r = requests.get(f"{GRAPH}/{path}", params={**params, "access_token": tok}, timeout=60)
    return r.json() if r.status_code < 400 else {"error": r.json().get("error", {}).get("message", r.text[:120])}


def own_instagram(notes):
    uid, tok = os.environ.get("IG_USER_ID", "").strip(), os.environ.get("IG_ACCESS_TOKEN", "").strip()
    if not uid or not tok:
        notes.append("Instagram secrets missing")
        return []
    media = ig_get(f"{uid}/media", tok, fields="id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count", limit=25)
    out = []
    for m in media.get("data", []):
        ins = ig_get(f"{m['id']}/insights", tok, metric="reach,views,saved,shares,total_interactions")
        vals = {x["name"]: x["values"][0]["value"] for x in ins.get("data", []) if x.get("values")}
        out.append({"permalink": m.get("permalink"), "type": m.get("media_product_type") or m.get("media_type"),
                    "time": m.get("timestamp"), "caption_start": (m.get("caption") or "")[:90],
                    "likes": m.get("like_count"), "comments": m.get("comments_count"), **vals})
    if "error" in media:
        notes.append("Instagram media: " + media["error"])
    return out


def winners_instagram(notes):
    uid, tok = os.environ.get("IG_USER_ID", "").strip(), os.environ.get("IG_ACCESS_TOKEN", "").strip()
    out = {}
    for user in CFG.get("instagram", []):
        f = (f"business_discovery.username({user}){{followers_count,media_count,"
             "media.limit(25){caption,media_type,media_product_type,like_count,comments_count,permalink,timestamp}}")
        r = ig_get(uid, tok, fields=f)
        if "error" in r:
            notes.append(f"business_discovery {user}: {r['error']}")
            continue
        bd = r.get("business_discovery", {})
        posts = sorted(bd.get("media", {}).get("data", []), key=lambda m: -(m.get("like_count") or 0))
        out[user] = {"followers": bd.get("followers_count"),
                     "top_posts": [{"likes": m.get("like_count"), "comments": m.get("comments_count"),
                                    "type": m.get("media_product_type") or m.get("media_type"),
                                    "time": m.get("timestamp"), "caption_start": (m.get("caption") or "")[:120],
                                    "permalink": m.get("permalink")} for m in posts[:8]]}
    return out


def main():
    import client
    api = client.yt()
    notes = []
    def safe(name, fn, empty):
        try:
            return fn()
        except Exception as e:  # one failing part must not sink the report
            notes.append(f"{name} failed: {type(e).__name__}: {str(e)[:200]}")
            return empty

    res = {"generated_at": NOW.isoformat(timespec="seconds"), "window_days": CFG["days"], "notes": notes,
           "own": {"youtube": safe("own.youtube", lambda: own_youtube(api, notes), {}),
                   "instagram": safe("own.instagram", lambda: own_instagram(notes), [])},
           "winners": {"youtube": safe("winners.youtube", lambda: winners_youtube(api), {}),
                       "instagram": safe("winners.instagram", lambda: winners_instagram(notes), {})}}
    (ROOT / "state/research").mkdir(parents=True, exist_ok=True)
    out = ROOT / "state/research" / f"{NOW.date().isoformat()}.json"
    out.write_text(json.dumps(res, indent=1, ensure_ascii=False))
    (ROOT / "state/research/latest.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    print(json.dumps({"own_youtube": len(res["own"]["youtube"]), "own_instagram": len(res["own"]["instagram"]),
                      "yt_winners": len(res["winners"]["youtube"].get("top_by_views_per_day", [])), "notes": notes}))


if __name__ == "__main__":
    main()
