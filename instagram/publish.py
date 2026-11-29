#!/usr/bin/env python3
"""Instagram posting via the official Instagram Graph API (free). Runs in publish.yml with the secrets
IG_USER_ID and IG_ACCESS_TOKEN (long-lived token). Nothing is printed except ids.

  python instagram/publish.py reel <id> --dir <handoff dir>      # the Short as a Reel (uploaded from the file itself)
  python instagram/publish.py image --url <public jpg url> --caption-file c.txt
  python instagram/publish.py carousel --url <u1> --url <u2> ... --caption-file c.txt

Reels use the resumable upload (the video file is sent directly, so it doesn't need a public URL).
Image posts need each image at a public HTTPS URL (Instagram fetches it) — see INSTAGRAM_POSTS.md.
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
VER = CH["instagram"].get("graph_version", "v23.0")
GRAPH = f"https://graph.facebook.com/{VER}"
LOG = ROOT / "state" / "instagram_posts.json"


def env():
    uid, tok = os.environ.get("IG_USER_ID"), os.environ.get("IG_ACCESS_TOKEN")
    if not uid or not tok:
        raise SystemExit("missing secrets IG_USER_ID / IG_ACCESS_TOKEN")
    return uid, tok


def call(method, url, tok, **kw):
    r = requests.request(method, url, params={**kw.pop("params", {}), "access_token": tok}, timeout=120, **kw)
    if r.status_code >= 400:
        try:
            msg = r.json().get("error", {}).get("message", "")
        except ValueError:
            msg = r.text[:200]
        raise SystemExit(f"Instagram API error {r.status_code}: {msg}")
    return r.json()


def wait_ready(cid, tok, timeout=600):
    t0 = time.time()
    while time.time() - t0 < timeout:
        s = call("GET", f"{GRAPH}/{cid}", tok, params={"fields": "status_code,status"})
        if s.get("status_code") == "FINISHED":
            return
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise SystemExit(f"container {s.get('status_code')}: {s.get('status')}")
        time.sleep(10)
    raise SystemExit("container not ready in time")


def publish(uid, tok, cid):
    return call("POST", f"{GRAPH}/{uid}/media_publish", tok, params={"creation_id": cid})["id"]


def caption_for(meta):
    ig = meta["instagram"]
    tags = " ".join(ig.get("hashtags", []))
    return f"{ig['caption']}\n\n{tags}".strip()


def log(entry):
    st = json.loads(LOG.read_text()) if LOG.exists() else {"posts": []}
    entry["time"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    st["posts"].append(entry)
    LOG.write_text(json.dumps(st, indent=1, ensure_ascii=False) + "\n")


def reel(vid, d):
    uid, tok = env()
    st = json.loads(LOG.read_text()) if LOG.exists() else {"posts": []}
    if any(p.get("video_id") == vid and p.get("type") == "reel" for p in st["posts"]):
        raise SystemExit(f"{vid} is already on Instagram")
    pkg = ROOT / "videos" / (vid[:-7] + "/teaser" if vid.endswith("-teaser") else vid)
    meta = json.loads((pkg / "metadata.json").read_text())
    if meta["format"] != "short":
        raise SystemExit("only Shorts become Reels")
    video = Path(d) / "video.mp4"
    c = call("POST", f"{GRAPH}/{uid}/media", tok, params={
        "media_type": "REELS", "upload_type": "resumable", "caption": caption_for(meta), "share_to_feed": "true"})
    cid = c["id"]
    size = video.stat().st_size
    r = requests.post(f"https://rupload.facebook.com/ig-api-upload/{VER}/{cid}",
                      headers={"Authorization": f"OAuth {tok}", "offset": "0", "file_size": str(size)},
                      data=video.read_bytes(), timeout=600)
    if r.status_code >= 400:
        raise SystemExit(f"upload failed {r.status_code}")
    wait_ready(cid, tok)
    mid = publish(uid, tok, cid)
    log({"type": "reel", "video_id": vid, "media_id": mid})
    print(json.dumps({"reel": vid, "media_id": mid}))


def images(urls, caption):
    uid, tok = env()
    if len(urls) == 1:
        c = call("POST", f"{GRAPH}/{uid}/media", tok, params={"image_url": urls[0], "caption": caption})
        cid = c["id"]
    else:
        kids = [call("POST", f"{GRAPH}/{uid}/media", tok, params={"image_url": u, "is_carousel_item": "true"})["id"]
                for u in urls[:10]]
        for k in kids:
            wait_ready(k, tok)
        cid = call("POST", f"{GRAPH}/{uid}/media", tok, params={
            "media_type": "CAROUSEL", "children": ",".join(kids), "caption": caption})["id"]
    wait_ready(cid, tok)
    mid = publish(uid, tok, cid)
    log({"type": "image" if len(urls) == 1 else "carousel", "media_id": mid, "slides": len(urls)})
    print(json.dumps({"media_id": mid}))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("kind", choices=["reel", "image", "carousel"])
    ap.add_argument("id", nargs="?")
    ap.add_argument("--dir")
    ap.add_argument("--url", action="append", default=[])
    ap.add_argument("--caption-file")
    a = ap.parse_args()
    if a.kind == "reel":
        reel(a.id, a.dir)
    else:
        images(a.url, Path(a.caption_file).read_text())
