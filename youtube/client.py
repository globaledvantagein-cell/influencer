"""Small YouTube Data + Analytics API client. Credentials come only from environment variables
(GitHub Actions secrets): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN. Nothing is ever printed."""
import os
import time

from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl",
          "https://www.googleapis.com/auth/yt-analytics.readonly"]


def creds():
    missing = [k for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN") if not os.environ.get(k)]
    if missing:
        raise SystemExit(f"missing secrets: {', '.join(missing)}")
    v = {k: os.environ[k].strip().strip('"').strip("'") for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN")}
    return Credentials(None, refresh_token=v["YT_REFRESH_TOKEN"], client_id=v["YT_CLIENT_ID"],
                       client_secret=v["YT_CLIENT_SECRET"], token_uri="https://oauth2.googleapis.com/token")


def secret_shapes():
    """Shape of each secret for troubleshooting. Never the values."""
    out = {}
    for k, ok in (("YT_CLIENT_ID", lambda x: x.endswith(".apps.googleusercontent.com")),
                  ("YT_CLIENT_SECRET", lambda x: x.startswith("GOCSPX-")),
                  ("YT_REFRESH_TOKEN", lambda x: x.startswith("1//"))):
        raw = os.environ.get(k, "")
        val = raw.strip().strip('"').strip("'")
        out[k] = {"set": bool(raw), "length": len(val), "had_spaces_or_quotes": raw != val,
                  "looks_right": ok(val)}
        if k == "YT_CLIENT_ID":  # the client id is not a secret (it appears in every Google login URL)
            out[k]["starts_with"] = val[:6]
    return out


def tags_chars(tags):
    """Length of the tags the way YouTube counts it (limit 500): commas between tags, quotes around multi-word tags."""
    return sum(len(t) + (2 if " " in t else 0) for t in tags) + max(len(tags) - 1, 0)


def yt():
    return build("youtube", "v3", credentials=creds(), cache_discovery=False)


def analytics():
    return build("youtubeAnalytics", "v2", credentials=creds(), cache_discovery=False)


def upload(path, body):
    media = MediaFileUpload(str(path), mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True)
    parts = "snippet,status" + (",localizations" if "localizations" in body else "")
    req = yt().videos().insert(part=parts, body=body, media_body=media)
    resp, tries = None, 0
    while resp is None:
        try:
            _, resp = req.next_chunk()
        except HttpError as e:
            if e.resp.status in (500, 502, 503, 504) and tries < 5:
                tries += 1
                time.sleep(2 ** tries)
                continue
            raise
    return resp["id"]


def set_thumbnail(video_id, path):
    yt().thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(path), mimetype="image/jpeg")).execute()


def add_captions(video_id, path, lang="en", name="English"):
    body = {"snippet": {"videoId": video_id, "language": lang, "name": name, "isDraft": False}}
    yt().captions().insert(part="snippet", body=body,
                           media_body=MediaFileUpload(str(path), mimetype="application/octet-stream")).execute()


def set_status(video_id, status):
    yt().videos().update(part="status", body={"id": video_id, "status": status}).execute()


def delete_video(video_id):
    yt().videos().delete(id=video_id).execute()


def get_status(video_id):
    r = yt().videos().list(part="status,snippet", id=video_id).execute()
    return r["items"][0] if r.get("items") else None


def comment(video_id, text):
    """Top-level comment from the channel. The API can't pin comments: pin it in YouTube Studio."""
    body = {"snippet": {"videoId": video_id, "topLevelComment": {"snippet": {"textOriginal": text}}}}
    return yt().commentThreads().insert(part="snippet", body=body).execute()["id"]


def video_stats(ids):
    r = yt().videos().list(part="statistics,contentDetails", id=",".join(ids)).execute()
    return {i["id"]: i["statistics"] for i in r.get("items", [])}


def trending_tags(query, n=15, region="DE"):
    """Tags used by recent popular videos on a query (for ideas only, still filtered by the niche rules)."""
    s = yt().search().list(part="id", q=query, type="video", order="viewCount", regionCode=region,
                           relevanceLanguage="en", maxResults=15, publishedAfter=_days_ago(30)).execute()
    ids = [i["id"]["videoId"] for i in s.get("items", [])]
    if not ids:
        return []
    v = yt().videos().list(part="snippet", id=",".join(ids)).execute()
    from collections import Counter
    c = Counter(t.lower() for i in v.get("items", []) for t in i["snippet"].get("tags", []))
    return [t for t, _ in c.most_common(n)]


def _days_ago(d):
    import datetime as dt
    return (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=d)).strftime("%Y-%m-%dT%H:%M:%SZ")


def add_to_playlist(video_id, playlist_id):
    body = {"snippet": {"playlistId": playlist_id, "resourceId": {"kind": "youtube#video", "videoId": video_id}}}
    yt().playlistItems().insert(part="snippet", body=body).execute()
