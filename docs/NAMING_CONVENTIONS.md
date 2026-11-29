# NAMING_CONVENTIONS.md

Standards for everything in this repo. Follow them for every new file, folder, function and variable, so any AI or
person can find things without guessing. Based on the englishjobsgermany.com website's conventions, adapted to the
three languages used here (TypeScript, Python, data files).

---

## Files & folders

| Type | Convention | Example |
|---|---|---|
| Folders | `kebab-case` | `render/pipeline/`, `state/analytics/`, `videos/eg014-living-anmeldung/` |
| Rule books & docs | `UPPER_SNAKE_CASE.md` | `CLAUDE.md`, `CODEBASE_MAP.md`, `RESEARCH_2026_11.md` |
| Folder guide | `README.md` (one per code folder) | `audio/README.md` |
| TypeScript React component | `PascalCase.tsx` (one main component per file) | `SplitFlap.tsx`, `Captions.tsx` |
| TypeScript other | `camelCase.ts` / `camelCase.tsx` | `motion.ts`, `theme.ts`, `transitions.tsx` |
| TypeScript barrel | `index.ts` in every `src/` sub-folder | `src/kit/index.ts` |
| Python module | `snake_case.py` (Python can't import camelCase/kebab file names cleanly — PEP 8) | `check_package.py`, `render_video.py` |
| Config / state data | `snake_case.json` | `mongo_map.json`, `instagram_posts.json` |
| Video package folder | `eg<NNN>-<slot>-<slug>` | `eg014-living-anmeldung` |
| GitHub workflow | `kebab-case.yml`, named after its job | `produce.yml`, `voice-test.yml` |

## Variables & parameters

| Type | TypeScript | Python | Example |
|---|---|---|---|
| Local variable | `camelCase` | `snake_case` | `pageStart` / `page_start` |
| Boolean | `is` / `has` / `needs` / `should` prefix | same, snake_case | `isActive`, `hasSweep`, `is_short` |
| Counter | `…Count` | `…_count` | `jobCount`, `new_job_count` |
| Time | `…At` / `…Ms` / `…Frame` | `…_at` / `_s` (seconds) | `startMs`, `created_at`, `t0` (seconds, in timing code only) |
| Arrays / lists | plural noun | plural noun | `scenes`, `captions`, `jobs` |
| Maps / dicts | plural noun or `…By…` | same | `ICONS`, `jobs_by_city` |
| Index | `i`, `j` or `…Index` | same | `activeIndex` |

## Functions

| Type | Convention | Example |
|---|---|---|
| General | verb first | `build()`, `render()`, `mix()`, `placeSfx()` |
| Read / query | `get` / `find` / `load` | `load_words()`, `find_phrase()`, `get_status()` |
| Boolean | `is` / `has` / `should` | `is_official()` |
| Create | `create` / `make` | `createEffect()`, `make()` |
| Transform | `derive` / `normalize` / `extract` / `merge` | `norm_words()`, `merge_site()` |
| Delete / cleanup | `delete` / `clean` / `remove` | `cleanup.yml` |
| React hooks | `use` + noun | `useSpring()`, `useProgress()` |
| React components | `PascalCase` noun | `JobCard`, `LogoReveal` |

## Constants

| Type | Convention | Example |
|---|---|---|
| Module-level constants | `UPPER_SNAKE_CASE` | `COLORS`, `SPRING`, `EASE`, `TRANSITION`, `OFFICIAL` |
| Secrets (env / GitHub secrets) | `UPPER_SNAKE_CASE` | `MONGODB_URI`, `YT_REFRESH_TOKEN` |
| Scoped constants inside a function | `camelCase` / `snake_case` | `const limit = 20` |

## Data fields

| Where | Convention | Example |
|---|---|---|
| Our JSON (cues, metadata, props, state) | `snake_case` keys | `pinned_comment`, `jobs_new_window` |
| Remotion props (TS types in `types.ts`) | `camelCase` keys | `durationInFrames`, `startMs` |
| The website's MongoDB | **never renamed** — read as-is through `config/mongo_map.json` | `JobTitle`, `IsRemote`, `createdAt` |
| Scene types in `cues.json` | lowercase single word | `hook`, `stat`, `jobs`, `cta` |
| Slot ids | `kebab-case` | `jobs-week`, `role-spotlight` |

## Exports & imports (TypeScript)

| Rule | Example |
|---|---|
| Named exports only (no default) | `export const SplitFlap = …` |
| Exception: Remotion entry needs none — `src/index.ts` calls `registerRoot` | |
| Every `src/` sub-folder has an `index.ts` barrel | `src/kit/index.ts` |
| Import from the barrel | `import { Card, COLORS } from "../kit";` |
| Side-effect import stays explicit | `import "./kit/fonts";` |

## Python imports

Scripts are run as files (`python render/pipeline/build.py`), so each script adds the folders it needs to
`sys.path` at the top (`sys.path.insert(0, str(ROOT / "meta"))`) and imports modules by file name.

## Quick reference

```
folder-name/              ← kebab-case
  RULE_BOOK.md            ← UPPER_SNAKE_CASE
  module_name.py          ← snake_case (Python)
  ComponentName.tsx       ← PascalCase (React component)
  helperName.ts           ← camelCase (TypeScript)
  index.ts                ← barrel
    CONSTANT_NAME         ← UPPER_SNAKE_CASE
    localVariable         ← camelCase (TS) / local_variable (Python)
    isBoolean             ← is/has/needs/should prefix
    verbFirst()           ← functions start with a verb
```
