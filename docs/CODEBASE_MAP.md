# CODEBASE_MAP.md — every folder and file, and who uses it

Read this when you need to find something. Rules first: `CLAUDE.md` (hard rules) and `AGENTS.md` (which files
your job reads). Naming: `docs/NAMING_CONVENTIONS.md`.

```
influencer/
├── AGENTS.md  CLAUDE.md  README.md                     ← start here
├── WORKFLOW.md  CONTENT_CALENDAR.md  SCRIPT_STYLE.md
│   PRODUCTION_SPEC.md  INSTAGRAM_POSTS.md               ← the rule books
├── docs/            maps, conventions, research, reference designs
├── config/          settings (channel, brand, calendar, DB field map, …)
├── data/            reads the website's database (read-only) → state/data/
├── videos/          ONE FOLDER PER VIDEO (the data a video is made from)
├── posts/           ONE FOLDER PER INSTAGRAM IMAGE POST (spec, caption, facts)
├── audio/           voice, music, sound effects, mix
├── meta/            package checker, text helpers, word timings, captions, tracked links
├── render/
│   ├── remotion/    THE VIDEO KIT (TypeScript/React, Remotion)
│   ├── pipeline/    build a video end to end (Python)
│   ├── images/      YouTube thumbnails + Reel cover, channel banner (Python/Pillow)
│   ├── examples/    a complete example video package
│   ├── brand/       logo files
│   └── fonts/       fonts for the Python image tools
├── youtube/         YouTube API: upload, publish, channel setup (runs in GitHub Actions)
├── instagram/       old Instagram Graph API helper (posting now: social/graph_publish.py)
├── state/           the pipeline's memory (records, learnings, snapshots)
└── .github/workflows/   free automation on GitHub Actions
```

## Root

| File | What it is | Read by |
|---|---|---|
| `CLAUDE.md` | Hard rules (repos, niche, truth, privacy, keys, approval, tokens) | every chat, automatically |
| `AGENTS.md` | Which files each job reads, in order | every chat |
| `README.md` | Human overview + common commands | people |
| `WORKFLOW.md` | The pipeline step by step, hand-offs, the job prompt | dispatcher, script chats |
| `CONTENT_CALENDAR.md` | Locked niche, weekly series, publish times, audience, search phrases | script chats |
| `SCRIPT_STYLE.md` | How narration must sound and be shaped | script chats |
| `PRODUCTION_SPEC.md` | How videos must look and sound (checked in code) | script chats, video fixes |
| `INSTAGRAM_POSTS.md` | Instagram rules and growth loop | Instagram chat |
| `requirements.txt` / `requirements-voice.txt` | Python packages (core / heavy voice models) | GitHub Actions |
| `skills-lock.json` | Version lock written by the skills installer (Remotion agent skills) | `npx skills` |

## docs/

| File | What it is |
|---|---|
| `CODEBASE_MAP.md` | This file |
| `NAMING_CONVENTIONS.md` | Naming rules for files, variables, functions, constants, data |
| `research/RESEARCH_2026_11.md` | Audience, search demand, posting-time and format research with sources |
| `reference/AUTOMATION_DEEP_DIVE.md` | The reference design (Spec or Wreck) + where we differ on purpose |
| `reference/SPEC_OR_WRECK_FLOW.md` | The original reference flow, unchanged (describes *that* repo's paths) |

## config/

| File | What it is |
|---|---|
| `channel.json` | Channel identity, formats (sizes, lengths, word counts), voice settings, approval phase, Hindi option |
| `calendar.json` | Weekly slots + series names, publish and production times |
| `brand.json` | Colours/fonts for the Python image tools |
| `mongo_map.json` | Which DB collections/fields may be read (whitelist), filled from the website's models |
| `channel_setup.json` | YouTube channel description, keywords, playlists (applied by `channel.yml`) |
| `playlists.json` | Playlist id per slot (written by `channel.yml`) |
| `pronunciations.json` | Spoken forms (site name; German words for the Kokoro fallback) |
| `upload_defaults.md` | Title, description, tags, pinned comment and Hindi rules |

## data/

| File | What it does |
|---|---|
| `fetch.py` | `discover` (field names only) and `fetch` (public fields → `state/data/latest.json`). Runs only in `data.yml` |
| `demo_snapshot.json` | Fake jobs/services for tests (`fetch.py fetch --demo` → `state/data/demo.json`, not committed) |

## videos/

`videos/README.md` = the package contract. Each `videos/eg<NNN>-<slot>-<slug>/` holds `script.md`,
`factsheet.md`, `cues.json`, `metadata.json`, `assets_sources.md`, optional `assets/` and (Sunday) `teaser/`.
Built files never live here — they go to the `handoff/<id>` branch.

## posts/

`posts/README.md` = the post contract. Each `posts/ig<YYYYMMDD>-<type>/` holds `spec.json`, `caption.md`,
`factsheet.md`. Slides are rendered by `post.yml` to the `handoff/<post-id>` branch, never stored on `main`.

## audio/

| File | What it does |
|---|---|
| `narrate.py` | Chatterbox voice (Kokoro fallback), sentence by sentence, speed from `channel.json` |
| `music.py` | Original music bed per video + whoosh/pop SFX (synthesised, no samples) |
| `mix.py` | Voice + ducked music + SFX on the spoken word → −14 LUFS |
| `voice_test.py` | Voice audition samples (used by `voice-test.yml`) |

## meta/

| File | What it does |
|---|---|
| `check_package.py` | The video package checker — must print PASS before a push |
| `check_post.py` | The Instagram post checker — slide types, caption, hashtags, numbers vs facts, privacy |
| `textutil.py` | Script parsing, spoken forms, number words, word normalisation (shared) |
| `align_words.py` | Whisper word timings + skipped-word guard (`words.json`) |
| `captions.py` | `captions.srt` for YouTube from `words.json` |
| `utm.py` | Tracked links |

## render/remotion/ — the video kit

`KIT.md` = index of every element, transition and scene, plus planned elements and how to add one.

| Path | What it is |
|---|---|
| `src/index.ts`, `src/Root.tsx` | Entry + the `Short` (1080×1920) and `Long` (1920×1080) compositions |
| `src/Video.tsx` | Background, scenes with transitions, watermark, captions, audio |
| `src/types.ts` | Props contract with `render/pipeline/remotion_props.py` |
| `src/kit/` | Reusable elements (barrel: `src/kit/index.ts`) |
| `src/scenes/` | One component per `cues.json` scene type (barrel: `src/scenes/index.ts`) |
| `src/posts/` | Instagram post kit: the `Post` composition (1080×1350 stills, barrel: `src/posts/index.ts`) |
| `tools/renderStills.mjs` | Renders many stills from one bundle (used by `render_post.py`) |
| `src/demo-props.json` | Preview props for Remotion Studio (generated from the example) |
| `public/` | Fonts and logo used by the kit (`public/build/` = audio copied in at render time, not committed) |

## render/pipeline/, render/images/

See `render/README.md` for every file and the commands. The video chat runs `render/pipeline/builder.py <id>`:
fetch `voice/<id>` (made by `voice.yml`) → render here → QA → push `handoff/<id>`.

## youtube/, instagram/

| File | What it does |
|---|---|
| `youtube/client.py` | Small YouTube API client; keys from env only |
| `youtube/publish.py` | `upload` (private while approval is on), `make-public`, `after-live` |
| `youtube/channel_setup.py` | `check` keys / `apply` description, keywords, banner, playlists |
| `youtube/auth.py` | One-time login helper (the OAuth Playground route is easier — see `youtube/README.md`) |
| `instagram/publish.py` | old Graph API helper; posting is `social/graph_publish.py` via `publish.yml` (no vidIQ) |

Operations (which chat does what, when): `docs/OPERATIONS.md`.

## state/

`state/README.md` lists every file: `videos.json`, `topics.json`, `learnings.md`, `sessions.md`,
`instagram_posts.json`, `music_registry.json`, `policy_notes.md`, `data/`, `analytics/`.

## .github/workflows/

| Workflow | Trigger | Does |
|---|---|---|
| `data.yml` | daily 05:10 / by hand | DB snapshot (`discover` mode prints field names only) |
| `post.yml` | push of `posts/*/spec.json` / by hand | check → render slides → `handoff/<post-id>` (public slide URLs for the Meta Graph API) |
| `research.yml` | Sunday 17:20 Berlin / by hand | own YouTube + Instagram numbers and competitor winners → `state/research/` |
| `tags.yml` | Monday 04:20 Berlin / by hand | YouTube tag research → `state/data/tags.json` |
| `voice.yml` | push of `videos/*/script.md` / by hand | **audio only**: voice → word check → music mix → `voice/<id>` |
| `produce.yml` | by hand (backup) | everything in Actions: voice → mix → render → poster → captions → QA → `handoff/<id>` |
| `publish.yml` | by hand (`gh workflow run`) | YouTube upload / make public / after-live; Instagram Graph fallback |
| `channel.yml` | by hand | `check` YouTube keys, `apply` channel setup |
| `voice-test.yml` | by hand | voice samples + full demo build with a real voice |
| `cleanup.yml` | daily / when `state/videos.json` changes | deletes finished `handoff/*` branches |

## Branches

`main` = code, rules, records (the only working branch). `handoff/<id>` = temporary build output.
