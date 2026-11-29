# INSTAGRAM_POSTS.md — Instagram rules

Scope: Instagram only. The Instagram chat never touches YouTube uploads.

## What to post

1. **Reels:** every Short from YouTube, posted the same day after it's public. Caption from
   `metadata.json` → `instagram.caption`. The Sunday long video is never a Reel; its teaser Short is.
2. **Image posts** (1080×1350, from `render/instagram/`):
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

- **Option A (preferred if available):** a connected Instagram connector (e.g. vidIQ, as in the Spec or Wreck setup).
- **Option B (free, official):** Instagram Graph API via `ig/publish.py`. Needs a Business/Creator account linked to a
  Facebook Page, a Meta app, and `IG_USER_ID` + `IG_ACCESS_TOKEN`. The API needs the media at a **public URL**.
- Log every post in `state/instagram_posts.json`.

## Marketer loop (weekly)

Every Sunday: pull reach, saves, shares, profile visits and link taps per post. Keep what gets **saves and shares**,
drop what doesn't. Write 2–3 lines to `state/learnings.md`. Never change the locked niche or calendar on your own;
propose changes to the owner instead.
