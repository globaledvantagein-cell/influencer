# PRODUCTION_SPEC.md — how videos must look and sound

Everything here is checked in code by `render/pipeline/check_video.py`. A video can't hand off until it passes.

## Formats

| | Short / Reel / teaser | Sunday product video |
|---|---|---|
| Size | 1080×1920, 30 fps | 1920×1080, 30 fps |
| Length | 30–58 s (hard cap 59 s) | 120–240 s |
| Codec | H.264 High, yuv420p, AAC 48 kHz 192 kb/s, `+faststart` | same |
| File size | aim 5–15 MB | aim 30–90 MB |
| Loudness | −14 LUFS integrated (±1.5), true peak ≤ −1 dBTP | same |

## Renderer

Remotion kit (`render/remotion/`, index in `render/remotion/KIT.md`): smooth eased/spring motion, scene
transitions centred on the spoken word, camera push-in, split-flap tiles, word-by-word captions.
Final encode: H.264 `-preset slow -tune animation -crf 20`, max 4 Mb/s (Shorts), yuv420p TV range, +faststart.

## Look

- Brand colours and fonts follow englishjobsgermany.com: `render/remotion/src/kit/theme.ts` for video
  (Barlow Condensed + Inter), `config/brand.json` for thumbnails and Instagram images.
- Flat warm background, centred layout, one idea per scene.
- **Burned-in captions** on every video, word-by-word highlight (most viewers watch muted).
- **Safe area (Shorts):** nothing in the top 220 px, the bottom 400 px, or within 64 px of the sides.
  Captions sit just above the bottom safe line. **Long:** 80 px margins all round.
- No element overlaps another (except a card's own text on the card).
- Text contrast ≥ 4.5 : 1 against what's behind it.
- At least **3 on-screen numbers** per Short (salaries, counts, dates, steps). Every on-screen number must appear
  in `factsheet.md` or `state/data/latest.json`.
- A visual change at least every **4 s** (new scene, new item, or a number counting up).
- The site URL appears in the `cta` scene of every video, and as a small watermark in every frame.

## Images

- Own 2-D graphics first (icons, cards, charts made by the renderer).
- Photos only if we have the rights: our own site screenshots, official press images, or CC0/public-domain images.
  Every image is listed in `videos/<id>/assets_sources.md` with URL, licence and credit.
- No other creators' footage. No company logos unless the company is on our site and allowed it.

## Scene types (`cues.json`)

`hook`, `stat`, `list`, `steps`, `jobs`, `compare`, `bars`, `image`, `quote`, `cta`.
Fields of each: `render/remotion/KIT.md`. Full example: `render/examples/eg000-jobs-week-demo/`.

## Sound

- Voice: Chatterbox with `audio/voices/ref.wav` (locked once chosen), speed from `config/channel.json`.
- Music: original bed from `audio/music.py`, seeded by video id, ducked under the voice. Never copyrighted music.
- Small synth SFX on scene changes (whoosh) and list reveals (pop), placed on the spoken word.

## Thumbnail and cover

- `thumbnail.jpg` 1280×720 (YouTube), `cover.jpg` 1080×1920 (Reel cover; key content in the centre 1080×1350).
- 1–4 big words that add to the title, one accent number or icon, the brand colours.
- Two versions (`thumbnail_a.jpg`, `thumbnail_b.jpg`) for A/B tests.
- Phone-size test: the headline must stay ≥ 12 px tall when the thumbnail is shown 168 px wide.
