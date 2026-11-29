# videos/ — one folder per video (the package contract)

Folder name = video id: `eg<NNN>-<slot>-<slug>`, e.g. `eg014-living-anmeldung`. `NNN` = next free number in
`state/videos.json`. A full working example (demo data) lives in `render/examples/eg000-jobs-week-demo/`.

| File | Who writes it | What it is |
|---|---|---|
| `script.md` | script chat | Narration in `[SECTION]` blocks. Lines starting `#` or `>` are notes and are not spoken. |
| `factsheet.md` | script chat | Table of every fact: `\| id \| fact \| type \| source 1 \| source 2 \|`. `type` = `general` (2 URLs, 2 different sites), `official` (2 URLs, ≥ 1 official site), `db` (source 1 = `state/data/<date>.json`). |
| `cues.json` | script chat | Scene plan: which scene appears on which spoken phrase. |
| `metadata.json` | script chat | Title, description, tags, pinned comment, Instagram caption, tracked link. |
| `assets_sources.md` | script chat | Every image used: URL, licence, credit. "No images used" is fine. |
| `assets/` | script chat | Optional images (our own screenshots, press images with rights). |
| `teaser/` | script chat | **Sunday only:** a full Short package (all five files above) for the vertical teaser. Its id is `<id>-teaser`. |

Produced by GitHub Actions (on the `handoff/<id>` branch, never on `main`): `words.json`, `video.mp4`, `contact.jpg`,
`cover.jpg`, `thumbnail_a.jpg`, `thumbnail_b.jpg`, `captions.srt`, `report.json`, `SHA256SUMS`.

## script.md sections

- Short: `[HOOK]` `[PROBLEM]` `[ANSWER]` `[CTA]` `[LOOP]` — 85–145 spoken words.
- Long (Sunday): `[HOOK]` `[THIS WEEK]` `[NEW ON THE SITE]` `[HOW TO USE IT]` `[CTA]` `[LOOP]` — 300–580 words.
  `[NEW ON THE SITE]` may be skipped when nothing new was onboarded.

Write numbers as digits (`60,000 euros`, `€60k`) — the narrator and the word aligner both turn them into words.

## cues.json

```json
{
  "id": "eg000-jobs-week-demo",
  "format": "short",
  "scenes": [
    {"type": "hook", "on": "Four new", "kicker": "THIS WEEK", "headline": "4 new English-speaking jobs", "icon": "briefcase"}
  ],
  "thumbnail": {"words": "4 NEW JOBS", "accent": "No German needed", "icon": "briefcase"}
}
```

`on` = the spoken phrase (2–4 words, copied from the script) where the scene starts. Scenes must appear in script
order. Items inside `list`, `steps`, `jobs` and `bars` can have their own `on` to pop in on a word.
All scene types and fields: `render/README.md`.

## metadata.json

Required: `id`, `slot`, `format`, `sensitive` (true for visa/tax/legal), `title`, `description`, `tags`,
`category_id` (`"27"`), `pinned_comment` (ends with `?`), `instagram.caption`, `instagram.hashtags` (3–8),
`link` (from `python meta/utm.py <id> youtube`). Optional: `publish_at` (ISO time, Berlin). Recommended: `title_pattern` — the title's lead (`jobs-in-germany`,
`from-india`, `number`, `question`) so the weekly review can compare patterns.
Recommended: `localizations.hi` = `{"title", "description"}` — faithful Hindi translation (same facts and numbers).

Check everything with `python meta/check_package.py videos/<id>` → must print `PASS`.
