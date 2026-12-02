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

### Backup route: vidIQ connector (connected 2026-11-29) — only if the main route fails

Account: **@globaledvantagein** ("English Jobs"), vidIQ `platformAccountId` **29331937216433987**
(also in `config/channel.json` → `instagram`). Check it first with `vidiq_social_account_list`
(`connectionActive` and `canPublish` must be true). If access expired: `vidiq_social_account_connect`
(platform INSTAGRAM, mode oauth) and the owner signs in again.

**Reel (a Short that is public on YouTube):**
1. `vidiq_instagram_publish_reel` with `platformAccountId`, `videoUrl` = the YouTube link, `caption` = `metadata.json`
   → `instagram.caption` + hashtags, `isAiGenerated: true` (AI voice and graphics — honest label).
2. If it returns `mcpJobId`: poll `vidiq_job_poll` until ready, then call `vidiq_instagram_publish_reel` again with
   `mcpJobId` (same account). If it returns `containerId`: call again with `containerId` until `PUBLISHED`.
3. Never retry a failed publish automatically; report it. Log the permalink in `state/instagram_posts.json`.
4. Publishing a Reel costs 0 vidIQ credits.

**Image post / carousel (images only — super-detailed, from the Remotion post kit):**
1. Make `posts/<post-id>/` (`spec.json`, `caption.md`, `factsheet.md` — contract in `posts/README.md`).
   Monday: `python render/pipeline/render_post.py --jobs-from state/data/latest.json --spec-only --out posts/<id>`.
2. `python meta/check_post.py posts/<id>` → PASS, then push to `main`. `post.yml` renders the slides on GitHub
   Actions and pushes `handoff/<id>` (slide_01.jpg …, contact.jpg).
3. Look only at `contact.jpg`. Then for each slide: `vidiq_upload_image` with
   `https://raw.githubusercontent.com/globaledvantagein-cell/influencer/handoff/<id>/slide_NN.jpg`.
4. `vidiq_social_post_draft_create` (INSTAGRAM destination, media = the imageIds in order, text = caption.md)
   → `vidiq_social_post_publish` with the draft's revision **right away — never ask the owner, never wait for an
   approval** (owner's rule, same as YouTube). Log in `state/instagram_posts.json`.

**Trial Reels** (`trialParams`) — use them to test a new hook on non-followers once the account qualifies; one test
at a time, written down in `state/learnings.md`.

**No approval, ever** (owner's rule): posts and Reels publish automatically once `check_post.py` / QA pass. Never send
the owner a "shall I post?" message; report only what went out.

Fallback only: Instagram Graph API via `instagram/publish.py` (needs `IG_USER_ID` + `IG_ACCESS_TOKEN` secrets).

## Facebook Page (vidIQ connector — connected 2026-11-29)

Page: **English Jobs Germany**, vidIQ `platformAccountId` **1397216923483239** (also in `config/channel.json` →
`facebook`). Check with `vidiq_social_account_list` first (`connectionActive` and `canPublish` true).

- **Image post / carousel:** add a `FACEBOOK_PAGES` destination to the same `vidiq_social_post_draft_create` call as
  Instagram (same imageIds, same caption; Facebook allows the link in the text, so add the tracked link
  `python meta/utm.py <post-id> facebook`). One draft, two destinations, published at once.
- **Short:** `vidiq_video_upload` with the hand-off video URL
  (`https://raw.githubusercontent.com/globaledvantagein-cell/influencer/handoff/<id>/video.mp4`) → draft with a
  `FACEBOOK_PAGES` destination (text = `metadata.json` → `instagram.caption` + tracked link) → publish at 18:40
  together with the Reel.
- Long Sunday video: not uploaded to Facebook; the Sunday image post links to it.
- Log every Facebook post in `state/instagram_posts.json` with `"platform": "facebook"`.

## Marketer loop (weekly)

Every Sunday: pull reach, saves, shares, profile visits and link taps per post. Keep what gets **saves and shares**,
drop what doesn't. Write 2–3 lines to `state/learnings.md`. Never change the locked niche or calendar on your own;
propose changes to the owner instead.
