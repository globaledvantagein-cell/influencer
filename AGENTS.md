# AGENTS.md — start here

Every chat does **one job**. Find your job below, read only those files, in that order.
Lost? `docs/CODEBASE_MAP.md` maps every folder and file. Adding code? Follow `docs/NAMING_CONVENTIONS.md`.
`CLAUDE.md` is loaded automatically.

## Job: dispatcher

Read: `state/sessions.md`, `config/calendar.json`.
Do: start a **fresh** script chat with this repo attached and the full job text from `WORKFLOW.md` § "Script job
prompt", filled in with today's slot. No creative work.

## Job: script (daily Short or Sunday product video)

Read, in order:
1. `CONTENT_CALENDAR.md` — today's slot
2. `state/learnings.md` — top 20 lines only
3. `state/data/latest.json` — our site's numbers (jobs, new services)
4. `state/videos.json` — avoid repeats
5. `SCRIPT_STYLE.md`
6. `videos/README.md` — the package contract
6b. `render/remotion/KIT.md` — the scene types and their fields (for `cues.json`)
7. `config/channel.json`, `config/upload_defaults.md`

Make: `videos/<id>/` with `script.md`, `factsheet.md`, `cues.json`, `metadata.json`.
If a scene needs a visual the kit doesn't have, build it first (`render/remotion/KIT.md` → "Adding a new element",
check "Planned elements"), commit it, then use it in `cues.json`. Reuse before you build.
Run: `python meta/check_package.py videos/<id>` until PASS. Push. GitHub Actions does voice + video.
Then follow `WORKFLOW.md` steps 5–7 (approval, upload, Instagram).

## Job: video fix (only if the produce workflow failed QA)

Read: `render/remotion/KIT.md`, the QA report and `contact.jpg` on the hand-off branch, the video's `cues.json`.
Fix the cues (not the renderer, unless the renderer has a bug), re-run only the failed scenes.

## Job: Instagram

Read: `INSTAGRAM_POSTS.md`, `posts/README.md`, `render/remotion/KIT.md` → "Instagram posts",
`state/instagram_posts.json` (last 20), `state/data/latest.json`.
Image post: `posts/<id>/` → `meta/check_post.py` PASS → push → `post.yml` renders → vidIQ publish.
Reel: the public Short's YouTube link → `vidiq_instagram_publish_reel`. Instagram never gets its own videos.

## Job: weekly review (Sunday evening)

Read: `state/analytics/` (latest), `state/instagram_posts.json`, `state/learnings.md`.
Write: a new snapshot in `state/analytics/`, and 3–5 new lines at the top of `state/learnings.md`.
