#!/usr/bin/env python3
"""Channel setup from config/channel_setup.json. Runs in channel.yml (keys are Actions secrets).

  python youtube/channel_setup.py check     # do the keys work? which channel? (prints no secrets)
  python youtube/channel_setup.py apply     # description, keywords, country, language, playlists, banner

Writes config/playlists.json (slot -> playlist id). Safe to run again: existing playlists are reused.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "youtube"))
import client  # noqa: E402
from googleapiclient.http import MediaFileUpload  # noqa: E402

SETUP = json.loads((ROOT / "config" / "channel_setup.json").read_text())
PLAYLISTS = ROOT / "config" / "playlists.json"


def me(y):
    r = y.channels().list(part="snippet,brandingSettings,statistics,status", mine=True).execute()
    if not r.get("items"):
        raise SystemExit("These keys aren't linked to a YouTube channel. Log in with the channel's account "
                         "(and pick the channel, not the personal profile) when you make the refresh token.")
    return r["items"][0]


def check():
    print(json.dumps(client.secret_shapes(), indent=1))
    y = client.yt()
    c = me(y)
    print(json.dumps({"channel_id": c["id"], "title": c["snippet"]["title"],
                      "custom_url": c["snippet"].get("customUrl"),
                      "subscribers": c["statistics"].get("subscriberCount"),
                      "videos": c["statistics"].get("videoCount"),
                      "long_uploads_allowed": c["status"].get("longUploadsStatus")}, indent=1))
    return c


def apply():
    y = client.yt()
    c = me(y)
    cid = c["id"]
    done = []

    # branding: send the whole object back so nothing else is wiped
    b = c.get("brandingSettings", {})
    ch = b.get("channel", {})
    ch["description"] = SETUP["description"]
    ch["keywords"] = " ".join(f'"{k}"' if " " in k else k for k in SETUP["keywords"])
    ch["country"] = SETUP["country"]
    ch["defaultLanguage"] = SETUP["default_language"]
    ch.pop("title", None)  # read-only now
    y.channels().update(part="brandingSettings", body={"id": cid, "brandingSettings": {"channel": ch}}).execute()
    done.append("description, keywords, country, language")

    # banner
    banner = ROOT / "build" / "branding" / "banner.jpg"
    if banner.is_file():
        try:
            up = y.channelBanners().insert(media_body=MediaFileUpload(str(banner), mimetype="image/jpeg")).execute()
            c2 = me(y)
            b2 = c2.get("brandingSettings", {})
            b2.setdefault("image", {})["bannerExternalUrl"] = up["url"]
            b2.get("channel", {}).pop("title", None)
            y.channels().update(part="brandingSettings", body={"id": cid, "brandingSettings": b2}).execute()
            done.append("banner")
        except Exception as e:
            done.append(f"banner NOT set ({type(e).__name__}: {str(e)[:120]})")

    # playlists, one per calendar slot
    have = {}
    req = y.playlists().list(part="snippet", mine=True, maxResults=50)
    while req is not None:
        r = req.execute()
        for p in r.get("items", []):
            have[p["snippet"]["title"]] = p["id"]
        req = y.playlists().list_next(req, r)
    ids = json.loads(PLAYLISTS.read_text()) if PLAYLISTS.exists() else {}
    for slot, p in SETUP["playlists"].items():
        if p["title"] in have:
            ids[slot] = have[p["title"]]
            continue
        body = {"snippet": {"title": p["title"], "description": p["description"],
                            "defaultLanguage": SETUP["default_language"]},
                "status": {"privacyStatus": "public"}}
        ids[slot] = y.playlists().insert(part="snippet,status", body=body).execute()["id"]
    PLAYLISTS.write_text(json.dumps(ids, indent=1) + "\n")
    done.append(f"{len(ids)} playlists")
    print(json.dumps({"channel_id": cid, "title": c["snippet"]["title"], "done": done}, indent=1))


if __name__ == "__main__":
    {"check": check, "apply": apply}[sys.argv[1] if len(sys.argv) > 1 else "check"]()
