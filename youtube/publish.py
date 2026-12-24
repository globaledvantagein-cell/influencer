#!/usr/bin/env python3
"""Publish a finished video. Runs inside publish.yml (GitHub Actions) where the YT_* secrets live.

  python youtube/publish.py upload      <id> --dir <handoff dir>   # private (approval phase) or scheduled/public
  python youtube/publish.py make-public <id>                       # after the owner says "approve <id>"
  python youtube/publish.py after-live  <id>                       # check it's live, post the question comment

Every step updates state/videos.json. The API can't pin comments — pin it in YouTube Studio (one tap).
"""
import argparse
import datetime as dt
import hashlib
import json
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "youtube"))
import client  # noqa: E402

CH = json.loads((ROOT / "config" / "channel.json").read_text())
VIDEOS = ROOT / "state" / "videos.json"


def pkg_dir(vid):
    if vid.endswith("-teaser"):
        return ROOT / "videos" / vid[: -len("-teaser")] / "teaser"
    return ROOT / "videos" / vid


def load_state():
    return json.loads(VIDEOS.read_text())


def save_record(vid, **fields):
    st = load_state()
    rec = next((v for v in st["videos"] if v["id"] == vid), None)
    if rec is None:
        rec = {"id": vid}
        st["videos"].append(rec)
    rec.update(fields)
    rec["updated"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    VIDEOS.write_text(json.dumps(st, indent=1, ensure_ascii=False) + "\n")
    return rec


def record(vid):
    return next((v for v in load_state()["videos"] if v["id"] == vid), {})


def verify(d):
    sums = (d / "SHA256SUMS").read_text().split("\n")
    for line in filter(None, sums):
        h, name = line.split("  ", 1)
        if hashlib.sha256((d / name).read_bytes()).hexdigest() != h:
            raise SystemExit(f"checksum mismatch: {name}")
    rep = json.loads((d / "report.json").read_text())
    if not rep.get("pass"):
        raise SystemExit(f"QA did not pass: {rep.get('errors')}")


def publish_time(meta):
    """Next slot time (config youtube.publish_timezone, India), as UTC RFC3339. metadata publish_at is Berlin time."""
    if meta.get("publish_at"):
        t = dt.datetime.fromisoformat(meta["publish_at"])
    else:
        hhmm = CH["youtube"]["long_publish_time" if meta["format"] == "long" else "short_publish_time"]
        tz = ZoneInfo(CH["youtube"].get("publish_timezone", CH["timezone"]))
        now = dt.datetime.now(tz)
        test = CH["youtube"].get("slot_publish_times", {}).get(meta.get("slot", ""))
        if test and meta["format"] == "short" and now.date().isoformat() <= test.get("until", "0000"):
            hhmm = test["time"]  # a publish-time test for this slot (config/channel.json)
        h, m = map(int, hhmm.split(":"))
        t = now.replace(hour=h, minute=m, second=0, microsecond=0)
        if t < now + dt.timedelta(minutes=20):
            t += dt.timedelta(days=1)
    if t.tzinfo is None:
        t = t.replace(tzinfo=ZoneInfo(CH["timezone"]))
    # a publish_at that is already (nearly) past would be refused by YouTube: go live 15 minutes from now
    soon = dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=15)
    if t < soon:
        t = soon
    return t.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def status_body(privacy, publish_at=None):
    s = {"privacyStatus": privacy, "selfDeclaredMadeForKids": CH["youtube"]["made_for_kids"],
         "embeddable": True, "license": "youtube",
         "containsSyntheticMedia": bool(CH["youtube"].get("synthetic_media_disclosure", False))}
    if publish_at:
        s["publishAt"] = publish_at
    return s


def cmd_upload(vid, d, when_override=None):
    d = Path(d)
    verify(d)
    rec = record(vid)
    if rec.get("youtube_id"):
        raise SystemExit(f"{vid} is already uploaded as {rec['youtube_id']} — not uploading twice")
    meta = json.loads((pkg_dir(vid) / "metadata.json").read_text())
    if CH["approval_required"]:
        privacy, when, state = "private", None, "private"
    else:
        privacy, when, state = "private", when_override or publish_time(meta), "scheduled"
    body = {
        "snippet": {"title": meta["title"], "description": meta["description"], "tags": meta["tags"],
                    "categoryId": CH["youtube"]["category_id"], "defaultLanguage": CH["youtube"]["default_language"],
                    "defaultAudioLanguage": CH["youtube"]["default_language"]},
        "status": status_body(privacy, when),
    }
    hi = (meta.get("localizations") or {}).get("hi")
    if CH["youtube"].get("hindi_localization") and hi and hi.get("title"):
        body["localizations"] = {"hi": {"title": hi["title"][:100], "description": hi.get("description", "")[:5000]}}
    yid = client.upload(d / "video.mp4", body)
    save_record(vid, slot=meta["slot"], format=meta["format"], status=state, youtube_id=yid, publish_at=when,
                url=f"https://youtube.com/watch?v={yid}")
    notes = []
    try:
        # Shorts: YouTube shows a vertical crop of the thumbnail, so a Short gets the 9:16 cover, a long video the 16:9 one
        thumb = d / "cover.jpg" if meta["format"] == "short" and (d / "cover.jpg").exists() else d / "thumbnail.jpg"
        client.set_thumbnail(yid, thumb)
    except Exception as e:  # custom thumbnails need a phone-verified channel; Shorts may ignore them
        notes.append(f"thumbnail not set ({type(e).__name__})")
    pl = ROOT / "config" / "playlists.json"
    if pl.is_file() and meta["slot"] in json.loads(pl.read_text()):
        try:
            client.add_to_playlist(yid, json.loads(pl.read_text())[meta["slot"]])
        except Exception as e:
            notes.append(f"playlist not set ({type(e).__name__})")
    try:
        client.add_captions(yid, d / "captions.srt")
    except Exception as e:
        notes.append(f"captions not set ({type(e).__name__})")
    print(json.dumps({"id": vid, "youtube_id": yid, "status": state, "publish_at": when,
                      "studio": f"https://studio.youtube.com/video/{yid}/edit", "notes": notes}))


def cmd_replace(vid, d):
    """Swap a SCHEDULED, never-public upload for a re-rendered video (owner, 24 Dec: scheduled videos get the VFX).
    Refuses anything that is public or already went live: those are never deleted."""
    rec = record(vid)
    old = rec.get("youtube_id")
    if not old:
        raise SystemExit(f"{vid} has no upload to replace — use yt-upload")
    if rec.get("status") != "scheduled":
        raise SystemExit(f"{vid} is '{rec.get('status')}', not scheduled — never replaced")
    item = client.get_status(old)
    st = (item or {}).get("status", {})
    if item and st.get("privacyStatus") != "private":
        raise SystemExit(f"{vid} ({old}) is {st.get('privacyStatus')} on YouTube — never replaced")
    when = st.get("publishAt")
    if when and dt.datetime.fromisoformat(when.replace("Z", "+00:00")) <= dt.datetime.now(dt.timezone.utc) + dt.timedelta(minutes=30):
        raise SystemExit(f"{vid} goes public at {when}, too soon to replace safely")
    if item:
        client.delete_video(old)
    save_record(vid, youtube_id=None, replaced_youtube_id=old, status="replacing")
    print(json.dumps({"id": vid, "deleted_scheduled": old}))
    cmd_upload(vid, d, when_override=when)  # same go-live time as the upload it replaces


def cmd_make_public(vid):
    rec = record(vid)
    if not rec.get("youtube_id"):
        raise SystemExit(f"{vid} has no youtube_id")
    client.set_status(rec["youtube_id"], status_body("public"))
    save_record(vid, status="public", approved=True)
    print(json.dumps({"id": vid, "status": "public", "url": rec.get("url")}))


def cmd_after_live(vid):
    rec = record(vid)
    item = client.get_status(rec["youtube_id"])
    if not item or item["status"]["privacyStatus"] != "public":
        raise SystemExit(f"{vid} is not public yet")
    meta = json.loads((pkg_dir(vid) / "metadata.json").read_text())
    if not rec.get("comment_id"):
        cid = client.comment(rec["youtube_id"], meta["pinned_comment"])
        save_record(vid, comment_id=cid)
    save_record(vid, status="live", live_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
    print(json.dumps({"id": vid, "status": "live", "url": rec.get("url"),
                      "todo": "pin the question comment in YouTube Studio"}))


def cmd_reschedule(vid):
    """Move a scheduled (not yet public) video to its new slot time (metadata publish_at, or the slot)."""
    rec = record(vid)
    if not rec.get("youtube_id"):
        raise SystemExit(f"{vid} has no youtube_id")
    if rec.get("status") not in ("scheduled", "private"):
        raise SystemExit(f"{vid} is {rec.get('status')}, not scheduled")
    meta = json.loads((pkg_dir(vid) / "metadata.json").read_text())
    when = publish_time(meta)
    client.set_status(rec["youtube_id"], status_body("private", when))
    save_record(vid, status="scheduled", publish_at=when)
    print(json.dumps({"id": vid, "status": "scheduled", "publish_at": when}))


def cmd_update_meta(vid):
    """Re-send title, description, tags (+ Hindi) from metadata.json to an uploaded video."""
    rec = record(vid)
    if not rec.get("youtube_id"):
        raise SystemExit(f"{vid} has no youtube_id")
    meta = json.loads((pkg_dir(vid) / "metadata.json").read_text())
    body = {"id": rec["youtube_id"],
            "snippet": {"title": meta["title"], "description": meta["description"], "tags": meta["tags"],
                        "categoryId": meta["category_id"], "defaultLanguage": "en", "defaultAudioLanguage": "en"}}
    parts = "snippet"
    if meta.get("localizations"):
        body["localizations"], parts = meta["localizations"], "snippet,localizations"
    client.yt().videos().update(part=parts, body=body).execute()
    save_record(vid, meta_updated=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
    print(json.dumps({"id": vid, "updated": parts, "tags_chars": client.tags_chars(meta["tags"])}))


def cmd_thumbnail(vid, d):
    """Replace the thumbnail of an uploaded video with <dir>/thumbnail.jpg (e.g. after a thumbnail redesign).
    Batch: when <dir> has no thumbnail.jpg, every <video-id>.jpg in it is set on that video."""
    if not (Path(d) / "thumbnail.jpg").exists():
        done, failed = [], []
        for f in sorted(Path(d).glob("eg*.jpg")):
            try:
                rec = record(f.stem)
                client.set_thumbnail(rec["youtube_id"], f)
                save_record(f.stem, thumbnail_updated=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
                done.append(f.stem)
            except Exception as e:  # one bad video must not stop the rest
                failed.append(f"{f.stem}: {type(e).__name__} {str(e)[:120]}")
        print(json.dumps({"updated": done, "failed": failed}, indent=1))
        if failed and not done:
            raise SystemExit("no thumbnail could be set")
        return
    rec = record(vid)
    if not rec.get("youtube_id"):
        raise SystemExit(f"{vid} has no youtube_id")
    client.set_thumbnail(rec["youtube_id"], Path(d) / "thumbnail.jpg")
    save_record(vid, thumbnail_updated=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
    print(json.dumps({"id": vid, "thumbnail": "updated"}))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["upload", "make-public", "after-live", "update-meta", "reschedule", "thumbnail", "replace"])
    ap.add_argument("id")
    ap.add_argument("--dir")
    a = ap.parse_args()
    if a.action == "upload":
        if not a.dir:
            sys.exit("--dir is required for upload")
        cmd_upload(a.id, a.dir)
    elif a.action == "reschedule":
        cmd_reschedule(a.id)
    elif a.action == "update-meta":
        cmd_update_meta(a.id)
    elif a.action == "replace":
        cmd_replace(a.id, a.dir or "handoff")
    elif a.action == "thumbnail":
        cmd_thumbnail(a.id, a.dir or "handoff")
    elif a.action == "make-public":
        cmd_make_public(a.id)
    else:
        cmd_after_live(a.id)


if __name__ == "__main__":
    main()
