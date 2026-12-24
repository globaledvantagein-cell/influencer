# OPERATIONS.md — how the whole system works (read this before you change anything)

Owner's rule (24 Dec 2026): every chat follows THIS flow. Don't invent another one. If a change would break a rule
below, stop and ask Mind / the owner first. Job-by-job steps are in `AGENTS.md`; this file is the map.

## 1. Who does what — the hard split

| Who | Does | Never does |
|---|---|---|
| **GitHub Actions** | **Audio only** for videos (`voice.yml` → branch `voice/<id>`); the daily read-only DB snapshot (`data.yml`); post **slide images** (`post.yml`, Remotion stills); the API calls that need secrets (`publish.yml`: YouTube upload/schedule/thumbnail, Instagram/Facebook posting, audits); weekly research data (`research.yml`); cleanup. | Render videos, make Reels, encode video, install ffmpeg for video. Anything creative. |
| **Chats (Claude)** | All creative work and **all video**: topic, facts, script, `cues.json`, render the video with Remotion (`render/pipeline/builder.py`), QA, thumbnail/cover, the slide Reel (`social/slide_reel.py`), then push to a `handoff/<id>` branch and start the upload (`gh api …/workflows/publish.yml/dispatches`; fallback: push `requests/<id>-<action>.json`). | Touch keys, connect to the DB, write to the DB, edit the website repo. |
| **Owner** | Decides niche, money, tests; gives keys; Meta/YouTube settings only a human can change. | — |

Why: chats can't hold keys, so Actions does every keyed API call; renders are slow and need checking, so the chat
renders and looks at the result itself.

## 2. The chats

| Chat | Lives | Started by | Job |
|---|---|---|---|
| **Mind** | permanent | owner | The controller. Owns rules, kit, calendar, scheduled tasks; reviews other chats' work; merges the friend's kit branches on "check and merge"; talks to the owner. Weekly oversight Sun 20:40. |
| **EJG · Dispatcher** | permanent | scheduled tasks | Starts **one fresh chat per video** (`create_session`) with the whole job in message 1. Guards against doubles. Nothing creative. |
| **Video chat** | fresh, one per video | Dispatcher | `AGENTS.md` → "Job: video": research (2 sources, official for visa/tax/legal) → script → cues → `check_package.py` → push → `voice.yml` makes audio → **chat renders** (`builder.py`) → QA → thumbnail + cover → `handoff/<id>` → `yt-upload` request (scheduled public at the slot time) → state. |
| **EJG · Social** | permanent | its own timers | Daily image post (spec → `post.yml` makes slides → chat checks `contact.jpg` → **chat makes `reel.mp4`** → `social-post`), the day's Short to IG Reel + FB at 17:10 (`social-short`), safety net 21:10. |
| **EJG · Research** | permanent | Sun 19:40 timer | Weekly review: YouTube + IG/FB numbers, trends, competitors' formats (never their content) → `state/research/` + max 3 proposals. Mind applies what the owner approves. |
| **Friend's Claude** | outside | the owner | Builds kit objects, transitions, VFX in `render/remotion/` only, on `kit/<topic>` branches with a PR. Mind checks (tsc, eslint, a real render) and merges. |

## 3. The clock (Europe/Berlin unless marked)

| When | What |
|---|---|
| daily ~11:20 | `data.yml` DB snapshot → `state/data/` |
| daily 11:40 | Social: image post (IG + FB) |
| daily 17:10 | Social: the day's Short → IG Reel + FB video |
| daily 18:40 | Dispatcher → video chat for **tomorrow's** Short |
| daily 21:10 | Social safety net |
| daily 22:40 | Dispatcher video-check (restarts a dead video chat) |
| Sat 16:10 | Dispatcher → Sunday long video + teaser |
| Sun 19:40 | Research weekly review |
| Sun 20:40 | Mind weekly oversight |
| YouTube publish | 10:00 IST (`publish_timezone` Asia/Kolkata); test: What It Pays (Thu) 18:40 IST until 7 Jan |

Exact timer ids live in Mind's notes; change timers only from Mind.

## 4. The week (locked slots, `config/calendar.json`)

Mon Jobs of the Week (DB) · Tue Career Tuesday · Wed Visa & News · Thu What It Pays · Fri Study & First Job ·
Sat Life & Work in Germany · Sun This Week on English Jobs Germany (long 16:9 + teaser Short; new businesses on the
site, or "list your service with us" if none). Data-driven slots (Mon jobs, Sun product) are always made the evening
before with the fresh snapshot, never in advance.

## 5. A video's life

1. Dispatcher starts the chat (evening before).
2. Chat writes `videos/<id>/` (script, factsheet, cues, metadata, assets_sources) → `meta/check_package.py` PASS → push.
3. `voice.yml` (Actions) → `voice/<id>` with the audio and word timings.
4. Chat renders with Remotion (`builder.py`), QA, thumbnail (16:9) + cover (9:16) → `handoff/<id>`.
5. Chat starts `publish.yml` `yt-upload <id>` (workflow_dispatch via `gh api`; fallback `requests/<id>-yt-upload.json`)
   → uploaded **scheduled public** at the slot time (approval is off), `state/videos.json` = scheduled. Shorts get
   `cover.jpg` as thumbnail, long videos `thumbnail.jpg`. Advance builds/backlogs set `publish_at` in metadata,
   else it schedules the next slot from now. The chat messages the Dispatcher "done: id, title, link".
6. 17:10 Social: `yt-after-live` (marks live, posts the question comment; the owner pins it in Studio; Sundays:
   long + teaser), then `social-short <id>`: IG Reel (video_url = raw handoff file, resumable upload as fallback) +
   FB video (lands as an FB Reel). The long Sunday video is never cross-posted; its teaser is.
7. `cleanup.yml` deletes the handoff branch once live. Research measures it on Sunday.

## 6. A post's life

Social writes `posts/<id>/` → `check_post.py` → push → `post.yml` (Actions) renders the slides to `handoff/<id>` →
Social checks `contact.jpg` → Social makes `reel.mp4` in the chat and pushes it onto `handoff/<id>` (test while
`instagram.daily_post_as_reel` is true) → Social starts `publish.yml` `social-post <id>` (gh api workflow_dispatch) →
IG (Reel, else carousel) + FB photos, both logged in `state/instagram_posts.json`. Live ~11:45–11:55.
Facts: reuse the matching video's factsheet when there is one, else 2 sources (official for visa/tax/legal).
Social's timers: 11:40 ig-post · 17:10 social-short · 21:10 safety net (posts anything missing, else "all synced").

## 7. Rules that bite (full text in CLAUDE.md)

- Read-only DB, only via `data/fetch.py` in Actions. Website repo read-only. Keys only in Actions secrets.
- No subtitles burned in (`video.burned_captions` false). Long videos fill 16:9 (FitBox `maxGrow`).
- Visa/tax/legal videos say the official site by name, show it, link the exact page; third-party sources only in
  the description.
- New businesses: full public listing details + their logo from the site; never contact details.
- Free tools only, no ads. No other creators' material.
- **`publish.yml` runs strictly one at a time** (every chat): its concurrency group keeps only ONE pending run, and
  a newer pending run cancels the older one (11 Dec: two uploads lost). Before you start one, check nothing is
  queued/running; after, wait for it to finish.
- Diagnostics: `publish.yml` `social-audit` with id `ig<date>-…`; `ig<date>-fb-diagnose` runs the Facebook check.
- `produce.yml` (render in Actions) is retired since 29 Nov: never use it.
- Every video gets the **motion pass** (VFX + seamless transitions + the most specific objects, AGENTS.md step 2);
  `check_package.py` fails without it. After merging kit work, Mind runs `npx tsx tools/listNames.tsx` in
  `render/remotion` so `kit_names.json` lists the new names.
- Hand-offs = git branches + one short message. Learnings → `state/learnings.md`, newest first.
