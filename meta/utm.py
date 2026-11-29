#!/usr/bin/env python3
"""Tracked links. Free UTM tags so clicks from each video/post show up in the site's analytics.

  python meta/utm.py eg014-living-anmeldung youtube        -> https://englishjobsgermany.com/?utm_source=youtube&...
  python meta/utm.py eg014-living-anmeldung instagram /jobs
"""
import json
import sys
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]


def link(video_id: str, source: str = "youtube", path: str = "/") -> str:
    ch = json.loads((ROOT / "config" / "channel.json").read_text())
    base = ch["site_url"].rstrip("/") + (path if path.startswith("/") else "/" + path)
    q = {"utm_source": source, "utm_medium": ch["utm"]["medium"], "utm_campaign": video_id}
    return f"{base}?{urlencode(q)}"


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    print(link(sys.argv[1], *(sys.argv[2:4])))
