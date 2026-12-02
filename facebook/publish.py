#!/usr/bin/env python3
"""Facebook Page posting via the official Graph API (free). Runs in publish.yml with the secrets FB_PAGE_ID and
FB_PAGE_TOKEN (a never-expiring Page token). Nothing secret is printed.

  python facebook/publish.py check                               # read-only: Page + linked Instagram account names
  python facebook/publish.py video <id> --dir <handoff dir>      # the Short as a Page video (file upload)
  python facebook/publish.py photos --url <u1> [--url <u2> ...] --caption-file c.txt   # image post / multi-photo
"""
import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
CH = json.loads((ROOT / "config" / "channel.json").read_text())
GRAPH = f"https://graph.facebook.com/{CH['facebook'].get('graph_version', 'v23.0')}"
LOG = ROOT / "state" / "instagram_posts.json"


def env():
    pid, tok = os.environ.get("FB_PAGE_ID", "").strip(), os.environ.get("FB_PAGE_TOKEN", "").strip()
    if not pid or not tok:
        raise SystemExit("missing secrets FB_PAGE_ID / FB_PAGE_TOKEN")
    return pid, tok


def call(method, url, tok, **kw):
    r = requests.request(method, url, params={**kw.pop("params", {}), "access_token": tok}, timeout=300, **kw)
    if r.status_code >= 400:
        try:
            msg = r.json().get("error", {}).get("message", "")
        except ValueError:
            msg = r.text[:200]
        raise SystemExit(f"Facebook API error {r.status_code}: {msg}")
    return r.json()


def log(entry):
    st = json.loads(LOG.read_text()) if LOG.exists() else {"posts": []}
    entry.update(platform="facebook", route="graph", time=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
    st["posts"].append(entry)
    LOG.write_text(json.dumps(st, indent=1, ensure_ascii=False) + "\n")


def check():
    pid, tok = env()
    page = call("GET", f"{GRAPH}/{pid}", tok, params={"fields": "name,instagram_business_account"})
    out = {"page": page.get("name"), "page_id": pid}
    ig = (page.get("instagram_business_account") or {}).get("id")
    if ig:
        out["instagram"] = call("GET", f"{GRAPH}/{ig}", tok, params={"fields": "username"}).get("username")
        out["instagram_user_id_matches_secret"] = ig == os.environ.get("IG_USER_ID", "").strip()
    igtok = os.environ.get("IG_ACCESS_TOKEN", "").strip()
    if igtok and ig:
        out["ig_token_works"] = bool(call("GET", f"{GRAPH}/{ig}", igtok, params={"fields": "username"}).get("username"))
    print(json.dumps(out))
    if not ig or not out.get("instagram_user_id_matches_secret") or not out.get("ig_token_works"):
        raise SystemExit("check failed: Instagram not linked, IG_USER_ID differs, or IG_ACCESS_TOKEN missing/not working")


def video(vid, d):
    pid, tok = env()
    st = json.loads(LOG.read_text()) if LOG.exists() else {"posts": []}
    if any(p.get("video_id") == vid and p.get("platform") == "facebook" for p in st["posts"]):
        raise SystemExit(f"{vid} is already on Facebook")
    pkg = ROOT / "videos" / (vid[:-7] + "/teaser" if vid.endswith("-teaser") else vid)
    meta = json.loads((pkg / "metadata.json").read_text())
    ig = meta["instagram"]
    text = f"{ig['caption']}\n\n{meta.get('link', '')}\n\n{' '.join(ig.get('hashtags', []))}".strip()
    with open(Path(d) / "video.mp4", "rb") as f:
        r = call("POST", f"{GRAPH}/{pid}/videos", tok, params={"description": text, "title": meta["title"]},
                 files={"source": ("video.mp4", f, "video/mp4")})
    log({"video_id": vid, "type": "video", "fb_id": r.get("id"), "url": f"https://www.facebook.com/{r.get('id')}"})
    print(json.dumps({"id": vid, "facebook_video": r.get("id")}))


def photos(urls, caption):
    pid, tok = env()
    if len(urls) == 1:
        r = call("POST", f"{GRAPH}/{pid}/photos", tok, params={"url": urls[0], "caption": caption})
        post = r.get("post_id") or r.get("id")
    else:
        ids = [call("POST", f"{GRAPH}/{pid}/photos", tok, params={"url": u, "published": "false"})["id"] for u in urls]
        data = {"message": caption}
        for i, m in enumerate(ids):
            data[f"attached_media[{i}]"] = json.dumps({"media_fbid": m})
        post = call("POST", f"{GRAPH}/{pid}/feed", tok, data=data)["id"]
    print(json.dumps({"facebook_post": post}))
    return post


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["check", "video", "photos"])
    ap.add_argument("id", nargs="?")
    ap.add_argument("--dir")
    ap.add_argument("--url", action="append", default=[])
    ap.add_argument("--caption-file")
    a = ap.parse_args()
    if a.action == "check":
        check()
    elif a.action == "video":
        video(a.id, a.dir)
    else:
        photos(a.url, Path(a.caption_file).read_text() if a.caption_file else "")


if __name__ == "__main__":
    main()
