# englishjobsgermany.com — faceless video + Instagram pipeline

Daily Shorts/Reels and a Sunday product video for **englishjobsgermany.com**, made by AI chats and free
GitHub Actions. No hand editing. Everything the chats need is in this repo, so any new chat can pick up the work.

**Start here:** `AGENTS.md` (which files each job reads) → `CLAUDE.md` (hard rules).

## What gets made

| | |
|---|---|
| Mon–Sat | one Short (35–55 s, 1080×1920): jobs from our DB, career guide, news, role spotlight, study, living |
| Sun | one product video (2–4 min, 1920×1080) + a vertical teaser Short |
| Instagram | every Short as a Reel, plus jobs/news/tips carousels and "new on the site" posts |

The niche and weekly slots are locked: `CONTENT_CALENDAR.md`.

## How it runs

```
data.yml (daily) ─ MongoDB, read-only ─► state/data/latest.json
timer ─► dispatcher chat ─► video chat ─► videos/<id>/ ─► voice.yml (Actions: audio only) ─► voice/<id>
                              video chat builds + renders the graphics itself (builder.py) ─► handoff/<id>
                                   └──► publish.yml ─► YouTube (scheduled public) ─► Instagram + Facebook
```

Details: `WORKFLOW.md`.

## Repo map

Full map with every file: **`docs/CODEBASE_MAP.md`**. Naming rules: **`docs/NAMING_CONVENTIONS.md`**.

| Path | What it is |
|---|---|
| `AGENTS.md`, `CLAUDE.md` | Start here: jobs, hard rules, token rules |
| `WORKFLOW.md`, `CONTENT_CALENDAR.md`, `SCRIPT_STYLE.md`, `PRODUCTION_SPEC.md`, `INSTAGRAM_POSTS.md` | The rule books |
| `docs/` | Codebase map, naming conventions, research, reference designs |
| `config/` | Channel, brand, calendar, MongoDB field map, pronunciations, upload defaults, playlists |
| `data/` | `fetch.py`: read-only DB snapshot (public job/service fields only) |
| `videos/<id>/` | **One folder per video** (script, facts, cues, metadata) — `videos/README.md` is the contract |
| `audio/` | Narration (Chatterbox / Kokoro), original music + SFX, mix |
| `meta/` | Package checker, text helpers, word alignment, captions, tracked links |
| `render/remotion/` | **The video kit** (Remotion) — `render/remotion/KIT.md` |
| `render/pipeline/` | Build, props, render, QA (Python) |
| `render/images/` | Thumbnails, banner, Instagram images (Python) |
| `youtube/`, `instagram/` | Publishing code (runs inside GitHub Actions) |
| `posts/<post-id>/` | **One folder per Instagram image post** — `posts/README.md` |
| `.github/workflows/` | `data`, `produce`, `post`, `publish`, `channel`, `voice-test`, `cleanup` |
| `state/` | The pipeline's memory: videos, topics, learnings, snapshots, analytics |

## Common commands

```bash
python meta/check_package.py videos/<id>                         # must print PASS
python render/pipeline/build.py videos/<id> --out build/<id> --preview  # local preview, no voice needed
python render/pipeline/render_post.py posts/<post-id> --out build/<post-id>     # Instagram slides
gh workflow run voice.yml -f id=<id>      # audio only; then: python render/pipeline/builder.py <id>
gh workflow run publish.yml -f id=<id> -f action=yt-upload
```

## Secrets (GitHub → Settings → Secrets and variables → Actions)

| Secret | For |
|---|---|
| `MONGODB_URI` | read-only DB user (`data.yml`) |
| `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` | YouTube upload (`youtube/auth.py` explains how to get them) |
| `IG_USER_ID`, `IG_ACCESS_TOKEN` | Instagram Graph API |

Never paste a key into a chat, an issue, or a file in this repo.

## Tools (all free)

Claude for every chat · GitHub + Actions · Chatterbox (voice, MIT) · Kokoro (backup voice, Apache-2.0) ·
faster-whisper (word check, MIT) · Pillow + ffmpeg (render) · Inter font (OFL) · YouTube Data/Analytics APIs ·
Instagram Graph API.
