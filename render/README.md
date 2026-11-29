# render/ — everything that turns data into pictures

| Folder | Language | What it does |
|---|---|---|
| `remotion/` | TypeScript (React) | **The video kit.** Every Short and long video is rendered here. Index of every element: `remotion/KIT.md` |
| `pipeline/` | Python | Runs a whole video build: voice → mix → props → Remotion render → poster → captions → QA |
| `images/` | Python (Pillow) | Still images: YouTube thumbnails + Reel cover (`poster.py`), channel banner (`banner.py`), Instagram posts (`instagram_post.py`), shared drawing helpers (`draw.py`) |
| `examples/` | data | A complete example video package (fake demo jobs, never uploaded) |
| `brand/` | images | Logo files (`logo.png` = transparent cut-out of the site logo) |
| `fonts/` | fonts | Inter + Barlow Condensed (OFL licences inside) for the Python image tools |

## Commands

```bash
python render/pipeline/build.py videos/<id> --out build/<id>              # full build (voice needs GitHub Actions)
python render/pipeline/build.py videos/<id> --out build/<id> --preview    # fake timings + music only
python render/pipeline/render_video.py videos/<id> --preview --stills-only --out /tmp/x   # just contact.jpg
python render/images/poster.py videos/<id> --out /tmp/x                   # thumbnails + cover
python render/images/instagram_post.py --jobs-from state/data/latest.json --out /tmp/ig
```

Locally without Remotion's own browser: `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## pipeline/ files

| File | What it does |
|---|---|
| `build.py` | One command for a whole video; the voice stage retries Chatterbox, then falls back to Kokoro |
| `plan.py` | Finds each scene's `on` phrase in the spoken words; caption chunking; preview timings |
| `remotion_props.py` | `cues.json` + `words.json` → `props.json` (every time in frames; transitions centred on words) |
| `render_video.py` | Runs Remotion (stills + video), final H.264 encode, writes `layout.json` + `contact.jpg` |
| `check_video.py` | QA in code: file spec, loudness, numbers vs factsheet, rhythm, thumbnail phone test → `report.json` |
