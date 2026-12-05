# INSTAGRAM_POSTS.md — Instagram + Facebook rules

Scope: Instagram and the Facebook Page. The Instagram chat never touches YouTube uploads.
Facebook gets **exactly the same content** as Instagram: the day's image post and the day's Short.

## What to post

1. **Reels:** every Short from YouTube, posted the same day after it's public. Caption from
   `metadata.json` → `instagram.caption`. The Sunday long video is never a Reel; its teaser Short is.
2. **Image posts** (1080×1350, from `render/images/`):
   - Mon — carousel "English-speaking jobs this week" (5–8 slides, from `state/data/latest.json`)
   - Wed — news explained (1 image or 3–5 slides)
   - Fri — save-worthy checklist / tips carousel
   - "New on englishjobsgermany.com" single image when a service is onboarded
3. The same truth, privacy and niche rules as videos (`CLAUDE.md`).

## Captions

- First line = the hook (it's all people see before "more").
- 3–6 short lines, then the CTA: "Link in bio → englishjobsgermany.com".
- 3–8 hashtags, niche first: #jobsingermany #englishjobsgermany #workingermany #expatgermany #germanyjobs
  #studyingermany #bluecard. No banned or unrelated tags.
- Put the tracked bio link in the profile, because links in captions aren't clickable.

## How we post

**Main route (from 2026-12-02): Meta Graph API in GitHub Actions** — `publish.yml` actions `social-post` (image
posts/carousels → Instagram + Facebook) and `social-short` (the Short → Instagram Reel + Facebook video), code in
`social/graph_publish.py`, secrets `IG_USER_ID`, `IG_ACCESS_TOKEN`, `FB_PAGE_ID`, `FB_PAGE_TOKEN` (never-expiring Page
token from app `eg-pipeline`). No chat tool and no permission prompt, exactly like YouTube uploads.

**Only route (owner, 2026-12-05): Meta Graph API with our own Meta key. No vidIQ, ever** (the owner disables it).
Instagram account = the one linked to the Page in the Meta key: **@engjobsgermany** (`meta-check` prints it).
Facebook Page = **English Jobs Germany**. If a `social-post` / `social-short` run fails, read the error in the run log,
fix the code or report it to the owner; never post through another tool or account.

**Image post / carousel:**
1. Make `posts/<post-id>/` (`spec.json`, `caption.md`, `factsheet.md` — contract in `posts/README.md`).
   Monday: `python render/pipeline/render_post.py --jobs-from state/data/latest.json --spec-only --out posts/<id>`.
2. `python meta/check_post.py posts/<id>` → PASS, then push to `main`. `post.yml` renders the slides and pushes
   `handoff/<id>` (slide_01.jpg …, contact.jpg).
3. Look only at `contact.jpg`, then `publish.yml` `social-post <id>`: Instagram carousel + Facebook post (with the
   tracked link in the text), logged in `state/instagram_posts.json`.

**Short:** `publish.yml` `social-short <video-id>`: Instagram Reel (Instagram fetches `handoff/<id>/video.mp4`;
resumable upload as fallback, errors printed in full) + Facebook video. The long Sunday video never goes there.

**No approval, ever** (owner's rule): posts and Reels publish automatically once `check_post.py` / QA pass. Never send
the owner a "shall I post?" message; report only what went out.

History: 29 Nov – 2 Dec posts and the eg004/eg006 Reels went out through vidIQ to the SAME account (old
username @globaledvantagein = @engjobsgermany; checked with `social-audit` on 5 Dec). `social-audit` lists what is
really on Instagram and the Facebook Page (read-only).

## Marketer loop (weekly)

Every Sunday: pull reach, saves, shares, profile visits and link taps per post. Keep what gets **saves and shares**,
drop what doesn't. Write 2–3 lines to `state/learnings.md`. Never change the locked niche or calendar on your own;
propose changes to the owner instead.
