# render/ — how a video is built

**Videos are rendered by the Remotion kit in `render/remotion/` — see `render/remotion/KIT.md`** (every element,
transition and scene). The Python renderer in `render/kit/render.py` (below) is kept only as a fallback
(`build.py --renderer pillow`). Thumbnails, covers and Instagram images still use the Python/Pillow tools.

No per-video code. A video is data: `cues.json` (what to show) + `words.json` (when each word is spoken).

```bash
python render/kit/build.py scripts/<id> --out build/<id>            # full: voice → mix → render → QA
python render/kit/build.py scripts/<id> --out build/<id> --preview  # fake timings, music only (fast)
python render/kit/render.py scripts/<id> --preview --stills-only --out /tmp/x   # just contact.jpg (1 s)
```

| File | What it does |
|---|---|
| `kit/plan.py` | Finds each scene's `on` phrase in the spoken words → exact times. Caption chunks. |
| `kit/scenes.py` | Layout of every scene type. Shrinks a scene until it fits the safe area. |
| `kit/draw.py` | Fonts, text, cards, shadows, pills and the icon library. |
| `kit/render.py` | Draws every frame (Pillow) and pipes them to ffmpeg. Writes `layout.json` + `contact.jpg`. |
| `kit/poster.py` | `thumbnail_a/b.jpg` (1280×720) and `cover.jpg` (1080×1920). |
| `kit/check.py` | QA in code → `report.json`. |
| `kit/build.py` | Runs all of the above, plus the voice stage with the skipped-word guard. |
| `instagram/template.py` | Instagram posts and carousels. |
| `fonts/` | Inter (OFL licence in `fonts/OFL.txt`). |

## Scene types (`cues.json` → `scenes[]`)

Every scene has `type` and `on` (a 2–4 word phrase copied from the script where the scene starts).

| type | fields |
|---|---|
| `hook` | `headline`, optional `kicker`, `sub`, `icon`. Numbers in the headline turn red. |
| `stat` | `value` (counts up if ≥ 10), `label`, optional `sub`, `icon`, `tone: "warn"` (red) |
| `list` | `title`, `items: [{text, on, icon}]` — icons `check` (green) / `cross` (red) / any icon |
| `steps` | like `list`, with numbered badges |
| `jobs` | `title`, `jobs: [{role, company, city, salary, on}]` — max 5 |
| `compare` | `title`, `left: {label, value, note}`, `right: {...}` (right side is dark) |
| `bars` | `title`, `unit`, `bars: [{label, value, display, highlight, on}]` — bars grow in |
| `image` | `src` (in the package's `assets/`), `caption`, `credit` — slow push-in |
| `quote` | `text`, `by`, `icon` |
| `cta` | `line`, `url`, `sub` — the site in a search bar + arrow |

Icons: `check cross briefcase pin clock chat euro cap house doc calendar star question search globe arrow flag dot`.
New icons go in `kit/draw.py` (`ICONS`) — check the list before drawing anything new.

## Look

Colours and fonts come only from `config/brand.json`. Safe areas and checks: `PRODUCTION_SPEC.md`.
