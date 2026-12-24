# requests/ — start publish.yml with a git push (when `gh` is not available)

Add a NEW file `requests/<id>-<action>.json` = `{"id": "<id>", "action": "yt-upload"}` and push it to `main`.
Actions: `yt-upload`, `yt-make-public`, `yt-after-live`, `yt-update-meta` (re-send title/description/tags), `yt-thumbnail` (set the thumbnail from branch `thumbs/<id>`), `yt-replace` (swap a still-scheduled upload for the re-rendered `handoff/<id>`; refuses public videos), `ig-reel`.
Tag research: push a new `requests/tags-<date>.json` containing `{}` → `tags.yml`. One new file per push. Never edit old files.
