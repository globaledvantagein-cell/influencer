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
timer ─► dispatcher chat ─► script chat ─► scripts/<id>/ ─► produce.yml ─► handoff/<id>
                                   └──► publish.yml ─► YouTube (private → approve → public) ─► Instagram Reel
```

Details: `WORKFLOW.md`.

## Repo map

| Path | What it is |
|---|---|
| `AGENTS.md`, `CLAUDE.md` | Start here: jobs, hard rules, token rules |
| `WORKFLOW.md` | Step-by-step pipeline and hand-offs |
| `CONTENT_CALENDAR.md` | Locked niche + weekly slots |
| `SCRIPT_STYLE.md` | How scripts must sound |
| `PRODUCTION_SPEC.md` | How videos must look and sound (checked in code) |
| `INSTAGRAM_POSTS.md` | Instagram rules and the weekly marketer loop |
| `config/` | channel, brand, calendar, MongoDB field map, pronunciations, upload defaults |
| `data/` | `fetch.py`: read-only DB snapshot (public job/service fields only) |
| `scripts/<id>/` | one folder per video — `scripts/README.md` is the package contract |
| `meta/` | package checker, word alignment, captions, UTM links |
| `audio/` | narration (Chatterbox / Kokoro), original music + SFX, mix to −14 LUFS |
| `render/kit/` | renderer, scene layouts, icon library, thumbnails, QA, one-command build |
| `render/instagram/` | 1080×1350 post and carousel templates |
| `yt/`, `ig/` | YouTube and Instagram publishing (run inside `publish.yml`) |
| `.github/workflows/` | `data`, `produce`, `publish`, `cleanup` |
| `state/` | the pipeline's memory: videos, topics, learnings, snapshots, analytics |

## Common commands

```bash
python meta/check_package.py scripts/<id>                         # must print PASS
python render/kit/build.py scripts/<id> --out build/<id> --preview  # local preview, no voice needed
python render/instagram/template.py --jobs-from state/data/latest.json --out build/ig
gh workflow run produce.yml -f id=<id>
gh workflow run publish.yml -f id=<id> -f action=yt-upload
```

## Secrets (GitHub → Settings → Secrets and variables → Actions)

| Secret | For |
|---|---|
| `MONGODB_URI` | read-only DB user (`data.yml`) |
| `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` | YouTube upload (`yt/auth.py` explains how to get them) |
| `IG_USER_ID`, `IG_ACCESS_TOKEN` | Instagram Graph API |

Never paste a key into a chat, an issue, or a file in this repo.

## Tools (all free)

Claude for every chat · GitHub + Actions · Chatterbox (voice, MIT) · Kokoro (backup voice, Apache-2.0) ·
faster-whisper (word check, MIT) · Pillow + ffmpeg (render) · Inter font (OFL) · YouTube Data/Analytics APIs ·
Instagram Graph API.
