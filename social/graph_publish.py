#!/usr/bin/env python3
"""MAIN posting route for Instagram + Facebook: the official Meta Graph API, run in GitHub Actions (publish.yml) with
the secrets IG_USER_ID, IG_ACCESS_TOKEN, FB_PAGE_ID, FB_PAGE_TOKEN. No chat tool, no permission prompt, no approval.

  python social/graph_publish.py post  <post-id>  --dir <handoff dir>   # image post / carousel → Instagram + Facebook
  python social/graph_publish.py short <video-id> --dir <handoff dir>   # the Short → Instagram Reel + Facebook video

Each platform is skipped if state/instagram_posts.json already has it (id + platform), so a re-run never doubles.
Slides are fetched by Instagram/Facebook from the public hand-off branch (raw.githubusercontent.com).
"""
import argparse
import datetime as dt
import json
import os
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
CH = json.loads((ROOT / "config" / "channel.json").read_text())
GRAPH = f"https://graph.facebook.com/{CH['instagram'].get('graph_version', 'v23.0')}"
VER = CH["instagram"].get("graph_version", "v23.0")
LOG = ROOT / "state" / "instagram_posts.json"
RAW = "https://raw.githubusercontent.com/globaledvantagein-cell/influencer/handoff/{id}/{f}"


def sec(k):
    v = os.environ.get(k, "").strip()
    if not v:
        raise SystemExit(f"missing secret {k}")
    return v


def call(method, url, tok, **kw):
    r = requests.request(method, url, params={**kw.pop("params", {}), "access_token": tok}, timeout=600, **kw)
    if r.status_code >= 400:
        try:
            msg = r.json().get("error", {}).get("message", "")
        except ValueError:
            msg = r.text[:200]
        raise RuntimeError(f"Meta API error {r.status_code}: {msg}")
    return r.json()


def state():
    return json.loads(LOG.read_text()) if LOG.exists() else {"posts": []}


def done(pid, platform):
    return any(p.get("id") == pid and p.get("platform") == platform and p.get("status") in ("published", "scheduled")
               for p in state()["posts"])


def log(**e):
    st = state()
    e.update(status="published", route="graph", posted_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
    st["posts"].append(e)
    LOG.write_text(json.dumps(st, indent=1, ensure_ascii=False) + "\n")


def ig_wait(cid, tok, timeout=900):
    t0 = time.time()
    while time.time() - t0 < timeout:
        s = call("GET", f"{GRAPH}/{cid}", tok, params={"fields": "status_code,status"})
        if s.get("status_code") == "FINISHED":
            return
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram container {s.get('status_code')}: {s.get('status')}")
        time.sleep(10)
    raise RuntimeError("Instagram container not ready in time")


def ig_publish(cid, uid, tok):
    ig_wait(cid, tok)
    for attempt in range(5):  # Meta can say "Media ID is not available" for a while after FINISHED; nothing is posted then
        try:
            mid = call("POST", f"{GRAPH}/{uid}/media_publish", tok, params={"creation_id": cid})["id"]
            break
        except RuntimeError as e:
            if "not available" not in str(e) or attempt == 4:
                raise
            print(f"instagram: publish not ready yet ({e}); retrying in 30s", flush=True)
            time.sleep(30)
    link = call("GET", f"{GRAPH}/{mid}", tok, params={"fields": "permalink"}).get("permalink")
    return mid, link


def ig_images(urls, caption):
    uid, tok = sec("IG_USER_ID"), sec("IG_ACCESS_TOKEN")
    if len(urls) == 1:
        cid = call("POST", f"{GRAPH}/{uid}/media", tok, params={"image_url": urls[0], "caption": caption})["id"]
    else:
        kids = [call("POST", f"{GRAPH}/{uid}/media", tok, params={"image_url": u, "is_carousel_item": "true"})["id"]
                for u in urls[:10]]
        for k in kids:
            ig_wait(k, tok)
        cid = call("POST", f"{GRAPH}/{uid}/media", tok, params={
            "media_type": "CAROUSEL", "children": ",".join(kids), "caption": caption})["id"]
    return ig_publish(cid, uid, tok)


def raw_video(vid):
    """Public hand-off URL of a Short. A teaser lives in its long video's branch: handoff/<base>/teaser/video.mp4."""
    if vid.endswith("-teaser"):
        return RAW.format(id=vid[:-7], f="teaser/video.mp4")
    return RAW.format(id=vid, f="video.mp4")


def ig_reel(video, caption, vid=None, url=None, cover=None):
    """Reel: first let Instagram fetch the public hand-off file (video_url); if that fails, upload the bytes
    (resumable upload). Every Meta refusal is printed with its message."""
    uid, tok = sec("IG_USER_ID"), sec("IG_ACCESS_TOKEN")
    url = url or (raw_video(vid) if vid else None)
    if url:
        try:
            cid = call("POST", f"{GRAPH}/{uid}/media", tok, params={
                "media_type": "REELS", "video_url": url, "caption": caption, **({"cover_url": cover} if cover else {}),
                "share_to_feed": "true"})["id"]
            return ig_publish(cid, uid, tok)
        except RuntimeError as e:
            print(f"instagram: video_url route failed ({e}); trying resumable upload", flush=True)
    cid = call("POST", f"{GRAPH}/{uid}/media", tok, params={
        "media_type": "REELS", "upload_type": "resumable", "caption": caption, "share_to_feed": "true",
        **({"cover_url": cover} if cover else {})})["id"]
    r = requests.post(f"https://rupload.facebook.com/ig-api-upload/{VER}/{cid}",
                      headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(video.stat().st_size)},
                      data=video.read_bytes(), timeout=900)
    if r.status_code >= 400:
        raise RuntimeError(f"Reel upload failed {r.status_code}: {r.text[:300]}")
    return ig_publish(cid, uid, tok)


def fb_photos(urls, text):
    pid, tok = sec("FB_PAGE_ID"), sec("FB_PAGE_TOKEN")
    if len(urls) == 1:
        r = call("POST", f"{GRAPH}/{pid}/photos", tok, params={"url": urls[0], "caption": text})
        post = r.get("post_id") or r.get("id")
    else:
        ids = [call("POST", f"{GRAPH}/{pid}/photos", tok, params={"url": u, "published": "false"})["id"] for u in urls]
        data = {"message": text, **{f"attached_media[{i}]": json.dumps({"media_fbid": m}) for i, m in enumerate(ids)}}
        post = call("POST", f"{GRAPH}/{pid}/feed", tok, data=data)["id"]
    return post, f"https://www.facebook.com/{post}"


def fb_video(video, text, title):
    pid, tok = sec("FB_PAGE_ID"), sec("FB_PAGE_TOKEN")
    with open(video, "rb") as f:
        r = call("POST", f"{GRAPH}/{pid}/videos", tok, params={"description": text, "title": title},
                 files={"source": ("video.mp4", f, "video/mp4")})
    return r.get("id"), f"https://www.facebook.com/{r.get('id')}"


def tracked(pid, platform):
    sys.path.insert(0, str(ROOT / "meta"))
    try:
        import utm
        return utm.link(pid, platform)
    except Exception:
        return "https://englishjobsgermany.com"


def run(jobs):
    errors = []
    for platform, fn in jobs:
        try:
            fn()
        except RuntimeError as e:
            errors.append(f"{platform}: {e}")
            print(f"{platform} FAILED: {e}", flush=True)
    if errors:
        raise SystemExit("; ".join(errors))


def post(pid, d):
    d = Path(d)
    slides = sorted(f.name for f in d.glob("slide_*.jpg"))
    if not slides:
        raise SystemExit(f"no slides in handoff/{pid}")
    urls = [RAW.format(id=pid, f=s) for s in slides]
    caption = (ROOT / "posts" / pid / "caption.md").read_text().strip()
    kind = "carousel" if len(urls) > 1 else "image"

    reel = d / "reel.mp4"

    def ig():
        if done(pid, "instagram"):
            return print("instagram: already posted")
        if CH["instagram"].get("daily_post_as_reel") and reel.exists():
            try:  # test (config/channel.json _reel_test): the slides as a short Reel; the carousel is the fallback
                mid, link = ig_reel(reel, caption, url=RAW.format(id=pid, f="reel.mp4"))
                log(id=pid, type="slide-reel", platform="instagram", platform_post_id=mid, url=link, slides=len(urls))
                return print(json.dumps({"instagram": link, "as": "reel"}))
            except RuntimeError as e:
                print(f"instagram: slide Reel failed ({e}); posting the {kind} instead", flush=True)
        mid, link = ig_images(urls, caption)
        log(id=pid, type=kind, platform="instagram", platform_post_id=mid, url=link, slides=len(urls))
        print(json.dumps({"instagram": link}))

    def fb():
        if done(pid, "facebook"):
            return print("facebook: already posted")
        text = caption.replace("Link in bio → englishjobsgermany.com", tracked(pid, "facebook"))
        post_id, link = fb_photos(urls, text)
        log(id=pid, type=kind, platform="facebook", platform_post_id=post_id, url=link, slides=len(urls))
        print(json.dumps({"facebook": link}))

    run([("instagram", ig), ("facebook", fb)])


def short(vid, d):
    pkg = ROOT / "videos" / (vid[:-7] + "/teaser" if vid.endswith("-teaser") else vid)
    meta = json.loads((pkg / "metadata.json").read_text())
    if meta["format"] != "short":
        raise SystemExit("only Shorts go to Instagram/Facebook (the long video never does)")
    video = Path(d) / "video.mp4"
    ig_meta = meta["instagram"]
    caption = f"{ig_meta['caption']}\n\n{' '.join(ig_meta.get('hashtags', []))}".strip()

    def ig():
        if done(vid, "instagram"):
            return print("instagram: already posted")
        # our 1080x1920 cover (render/images/poster.py) as the Reel's cover image, when the hand-off has one
        cover = None
        if (Path(d) / "cover.jpg").exists():
            cover = raw_video(vid).rsplit("/", 1)[0] + "/cover.jpg"
        mid, link = ig_reel(video, caption, vid, cover=cover)
        log(id=vid, type="reel", platform="instagram", source_video=vid, platform_post_id=mid, url=link, ai_label=True)
        print(json.dumps({"instagram": link}))

    def fb():
        if done(vid, "facebook"):
            return print("facebook: already posted")
        text = f"{ig_meta['caption']}\n\n{tracked(vid, 'facebook')}\n\n{' '.join(ig_meta.get('hashtags', []))}".strip()
        post_id, link = fb_video(video, text, meta["title"])
        log(id=vid, type="video", platform="facebook", source_video=vid, platform_post_id=post_id, url=link)
        print(json.dumps({"facebook": link}))

    run([("instagram", ig), ("facebook", fb)])


def audit():
    """Read-only: what is really on the Facebook Page and on the Instagram account of our Meta key."""
    uid, itok = sec("IG_USER_ID"), sec("IG_ACCESS_TOKEN")
    pid, ptok = sec("FB_PAGE_ID"), sec("FB_PAGE_TOKEN")
    me = call("GET", f"{GRAPH}/{uid}", itok, params={"fields": "username,media_count"})
    print(f"INSTAGRAM @{me.get('username')} media_count={me.get('media_count')}")
    for m in call("GET", f"{GRAPH}/{uid}/media", itok, params={"fields": "timestamp,media_type,permalink,caption", "limit": 50}).get("data", []):
        print("  IG", m.get("timestamp"), m.get("media_type"), m.get("permalink"), (m.get("caption") or "")[:60].replace("\n", " "))
    page = call("GET", f"{GRAPH}/{pid}", ptok, params={"fields": "name,link"})
    print(f"FACEBOOK {page.get('name')} {page.get('link')}")
    for edge, fields in (("posts", "created_time,permalink_url,message,is_published"),
                         ("videos", "created_time,permalink_url,description,published")):
        try:
            rows = call("GET", f"{GRAPH}/{pid}/{edge}", ptok, params={"fields": fields, "limit": 50}).get("data", [])
        except RuntimeError as e:
            print(f"  FB {edge}: {e}"); continue
        print(f"  FB {edge}: {len(rows)}")
        for r in rows:
            print("   ", r.get("created_time"), r.get("permalink_url"), r.get("is_published", r.get("published")), (r.get("message") or r.get("description") or "")[:60].replace("\n", " "))


def fb_diagnose():
    """Read-only: why do our Facebook posts show 0? Page visibility, each of our last 10 FB posts/videos
    (published? public? on the feed?) and their insights. Meta errors are printed, never the token."""
    pid, ptok = sec("FB_PAGE_ID"), sec("FB_PAGE_TOKEN")

    def get(path, **params):
        try:
            return call("GET", f"{GRAPH}/{path}", ptok, params=params)
        except RuntimeError as e:
            return {"ERROR": str(e)[:300]}

    print("PAGE", json.dumps(get(pid, fields="name,is_published,fan_count,followers_count,country_page_likes,"
                                          "verification_status,link,category")))
    rows = json.loads(LOG.read_text())
    rows = rows if isinstance(rows, list) else rows.get("posts", [])
    fb = [x for x in rows if x.get("platform") == "facebook" and x.get("platform_post_id")][-10:]
    for x in fb:
        oid = x["platform_post_id"]
        print("\n==", x["id"], x.get("type"), oid)
        if x.get("type") == "video":
            print("  video", json.dumps(get(oid, fields="published,status,privacy,permalink_url,created_time,"
                                                         "is_crossposting_eligible,post_id")))
            for m in ("blue_reels_play_count", "post_impressions_unique", "post_video_views", "fb_reels_total_plays",
                      "post_video_followers"):
                print("  vinsight", m, json.dumps(get(f"{oid}/video_insights", metric=m)))
        else:
            print("  post", json.dumps(get(oid, fields="is_published,privacy,status_type,permalink_url,created_time,"
                                                        "is_hidden,timeline_visibility")))
            for m in ("post_media_view", "post_total_media_view_unique", "post_impressions_unique", "post_clicks",
                      "post_reactions_by_type_total"):
                print("  insight", m, json.dumps(get(f"{oid}/insights", metric=m)))
    for m in ("page_media_view", "page_total_media_view_unique", "page_impressions_unique", "page_post_engagements",
              "page_follows", "page_daily_follows_unique"):
        print("PAGE_INSIGHT", m, json.dumps(get(f"{pid}/insights", metric=m, period="week")))
    print("PAGE_INSIGHTS_END")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("kind", choices=["post", "short", "audit"])
    ap.add_argument("id")
    ap.add_argument("--dir", default="handoff")
    a = ap.parse_args()
    (fb_diagnose() if a.id.endswith("fb-diagnose") else audit()) if a.kind == "audit" else (post if a.kind == "post" else short)(a.id, a.dir)
