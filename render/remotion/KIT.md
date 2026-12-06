# The video kit (Remotion) — index of every reusable element

**Rule: check this file before drawing anything new.** A new element is added once, here and in `src/kit/`, and
reused forever. A video is data (`cues.json` + `words.json`), never new code.

Built with [Remotion](https://www.remotion.dev) 4.0.547 (free for teams of up to 3 people — see
`.claude/skills/remotion-license`). Agent skills for Remotion: install them in a fresh session with
`npx -y skills add remotion-dev/skills --agent claude-code -y` (they land in `.claude/skills/`, not committed), and
read `remotion-markup` before changing the kit.

## How a video is made

```
cues.json + words.json + mix.wav
   └─ render/pipeline/remotion_props.py   every time → frame numbers; scene transitions centred on their word
        └─ props.json
             └─ npx remotion render Short|Long   (render/pipeline/render_video.py does this + stills + final encode)
```

`python render/pipeline/build.py <pkg> --out <dir> [--preview]` runs everything (voice → mix → render → poster →
captions → QA). Locally without Remotion's browser: `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Motion language (`src/kit/motion.ts`)

| Name | Curve | Use |
|---|---|---|
| `EASE.out` | bezier(0.16, 1, 0.3, 1) | almost every entrance: fast start, long soft landing |
| `EASE.outBack` | bezier(0.34, 1.56, 0.64, 1) | small overshoot (VS badge) |
| `EASE.inOut` | bezier(0.65, 0, 0.35, 1) | camera, transitions, marker swipes |
| `EASE.in` | bezier(0.7, 0, 0.84, 0) | exits: short, get out of the way |
| `SPRING.snappy` | damping 22, stiffness 220 | cards, chips, UI |
| `SPRING.bouncy` | damping 11, stiffness 180 | icons, badges, logo, the active caption word |
| `SPRING.soft` | damping 200 | bars, rings, big panels |
| `float()` | sine wobble | idle motion: nothing sits perfectly still |

Rules: animate with `useCurrentFrame()` + `interpolate()`/`spring()` only (CSS animations don't render);
use `scale` / `translate` / `rotate` properties; entrances 10–20 frames; stagger 2–4 frames; exits ≤ 8 frames.

## Brand (`src/kit/theme.ts`, `src/kit/fonts.ts`)

Colours from englishjobsgermany.com: ink `#141414`, blue `#1F6FEB`, green `#22A05A`, yellow `#FFC53D`, red,
split-flap navy tiles, white background with peach / lavender / mint / sky glows. Fonts: **Barlow Condensed**
(headlines, numbers, tiles — the site's display font) and **Inter** (labels, cards, captions). Both OFL, local files.

## Elements

| Element | File | What it does | Main props |
|---|---|---|---|
| `Background` | Background.tsx | Site hero background; 4 glows drift on noise, film grain 3.5 %; `accent` changes which glow leads per scene | `accent` |
| `Camera` | Camera.tsx | Slow push-in over the scene + tiny hand-held drift | `push` (0.03), `drift` (6 px) |
| `SplitFlap` | SplitFlap.tsx | **Signature.** Departure-board tiles flip through random letters (real two-half flap) and land left→right with a bounce | `word`, `start`, `size`, `flips`, `stagger`, `cycle` |
| `Kinetic` | Text.tsx | Headline: words rise out of a mask, blur→sharp, staggered. `*word*` = blue + yellow marker swipe; numbers turn blue | `text`, `start`, `size`, `stagger`, `align`, `maxWidth` |
| `Counter` | Text.tsx | Rolling number, tabular digits, keeps prefix/suffix/separators (`€60,000`, `7,100+`, `4.5%`), pops when it lands | `value`, `start`, `duration`, `size`, `color` |
| `Line` | Text.tsx | Supporting line that fades up | `text`, `start`, `size` |
| `IconBadge` | UI.tsx | Round icon that pops with a twist and a ripple ring, then floats | `name`, `start`, `size`, `bg`, `fg` |
| `Chip` | UI.tsx | The site's pills: outline / blue / yellow / green / dark, optional icon or live dot | `label`, `variant`, `icon`, `dot`, `size` |
| `LiveDot` | UI.tsx | Pulsing green "live" dot | `color`, `size` |
| `Card` | UI.tsx | White card, site shadow; slides in from a side, spring-settles, floats; light sweep on entry; `active` = blue ring | `start`, `from`, `active`, `sweep` |
| `JobCard` | UI.tsx | The site's "Newest jobs" card: company monogram (colour from name), title, place, "New", salary/tags | `role`, `company`, `city`, `salary`, `tags`, `active`, `scale` |
| `SearchBar` | UI.tsx | Site search / URL bar: types its text with a caret, blue button that gets pressed | `text`, `start`, `button`, `pressAt` |
| `Cursor` | UI.tsx | Pointer glides on a curve and clicks (press + ripple) | `from`, `to`, `start`, `clickAt` |
| `LightSweep` | FX.tsx | Diagonal light band crosses a card once | `start`, `duration`, `strength` |
| `Ripple` | FX.tsx | Expanding fading rings: "something happened here" | `start`, `size`, `color`, `rings`, `fill` |
| `Sparks` | FX.tsx | Deterministic burst of brand-coloured sparks for a key number | `start`, `count`, `radius` |
| `Rays` | FX.tsx | Slow-rotating soft rays behind a hero number | `start`, `size`, `color` |
| `Underline` | FX.tsx | Hand-drawn marker underline that draws itself | `start`, `width`, `color` |
| `DrawMark` | FX.tsx | Check / cross that draws its strokes on | `kind`, `start`, `size` |
| `Bars` | Charts.tsx | Horizontal bars grow on their word; value counts up at the tip; `highlight` = blue | `bars[]`, `unit` |
| `Ring` | Charts.tsx | Progress ring fills to a % around its children | `pct`, `start`, `size` |
| `Watermark` | Brand.tsx | Small logo + site, always on (top centre on Shorts, top right on 16:9) | `site`, `format` |
| `LogoReveal` | Brand.tsx | Big logo springs in with a light sweep over its shape, then breathes | `start`, `size` |
| `JobPoster` | JobPoster.tsx | A whole job on one slide/scene: monogram, company, big title, info grid (salary, location, work mode, level), badges (visa, relocation, entry level, no German) | `job`, `start`, `width` |
| `SalaryRange` | SalaryRange.tsx | Range bar grows in, from/up-to counters, optional marker line (e.g. Blue Card threshold) drops in with its label | `min`, `max`, `marker`, `markerColor`, `labels`, `width` |
| `MythFact` | MythFact.tsx | MYTH card gets struck through, FACT card flips up under it | `myth`, `fact`, `start`, `flipAt` |
| `Captions` | Captions.tsx | Burned-in captions: phrase pages pop in, the spoken word turns yellow with a bounce, upcoming words dimmed. **OFF by default** (owner, 2026-12-06): shown only when `config/channel.json` → `video.burned_captions` is true. Don't rely on subtitles: the on-screen graphics must carry the story | `pages`, `bottom`, `size` |

Icons for `icon` fields (Lucide, ISC licence): `briefcase building calendar check clock euro doc globe cap house
pin chat plane search sparkles star trend users cross question shield language arrow`.

## Transitions (`src/kit/transitions.tsx`)

| Name | Look | Chosen automatically when the next scene is |
|---|---|---|
| `lift` | old scene sinks back + blurs, new one rises from slightly larger and sharpens | hook, quote, image (alternating with push) |
| `push` | new scene pushes up from below, old one slides up and fades | list, steps, bars, salary |
| `zoom` | old scene zooms through the viewer, new one settles in | stat, cta (big reveals) |
| `flap` | navy blinds close and reopen, like the departure board | jobs |

Every transition is 14 frames, centred on the scene's spoken word. CSS only (no WebGL), so renders stay fast.

## Scenes (`src/scenes/Scenes.tsx`) — the `type` values in `cues.json`

| type | Built from | Fields |
|---|---|---|
| `hook` | IconBadge? · Chip (dark, live dot) · Kinetic · **SplitFlap**? · Line | `headline`, `kicker`, `flap` (word on tiles), `sub`, `icon` |
| `stat` | IconBadge · Rays · Sparks · Counter · Kinetic + Underline · Line | `value`, `label`, `sub`, `icon`, `tone: "warn"` |
| `list` | Kinetic title · Cards with drawn ✓/✕ | `title`, `items: [{text, on, icon: check/cross}]` |
| `steps` | Kinetic title · Cards with numbered badges | `title`, `items: [{text, on}]` |
| `jobs` | Chip · up to 4 JobCards (2 columns on 16:9); the job being spoken gets the blue ring | `title`, `jobs: [{role, company, city, salary, tags, on}]` |
| `compare` | Kinetic · two Cards (✕ light / ✓ dark) · Counter values · VS badge | `title`, `left: {label, value, note}`, `right: {...}` |
| `bars` | Kinetic · Card with Bars | `title`, `unit`, `bars: [{label, value, display, highlight, on}]` |
| `salary` | Chip · Kinetic · Card with **SalaryRange** · Line (What It Pays) | `kicker`, `title`, `min`, `max`, `axisMin`, `axisMax` (pick round steps: (max−min)/4 whole thousands), `unit`, `labels: [lo, hi]`, `marker: {value, label, color: ink/red/blue/green}` (red = threshold, ink = median), `note` |
| `image` | rounded frame with Ken Burns · Line caption/credit | `src` (in public/), `caption`, `credit` |
| `quote` | IconBadge (yellow) · Kinetic · Chip with typing dots | `text`, `by`, `icon` |
| `cta` | LogoReveal · Kinetic · SearchBar typing the URL · Cursor click · Line | `line`, `url`, `sub` |

Layout: one vertical centre line; Shorts content between y 300 and y 1320 (logo above, captions below, app
buttons in the bottom 400 px); 16:9 uses the same scenes scaled (`k = 0.62`) with 160 px side margins.

## Instagram posts (`src/posts/Post.tsx`, composition `Post`, 1080×1350 stills)

Images only. Every slide shares one frame: logo + site (top left), series chip (top right), progress dots,
source line, "Swipe →" or "Save it for later". Rendered at frame 85 when every animation has settled, as JPEG.
Render: `python render/pipeline/render_post.py posts/<post-id> --out <dir>` (one bundle, all slides).

| Slide `type` | Built from | Fields |
|---|---|---|
| `cover` | Chip · Kinetic · SplitFlap? · Line · chips | `kicker`, `headline` (`*word*` = blue + marker), `flap`, `sub`, `chips[]` |
| `job` | JobPoster | `label`, `job: {role, company, city, salary, workplace, level, category, hasVisa, hasRelocation, isEntry}` |
| `checklist` | Kinetic · numbered Cards | `title`, `steps: [{text, sub}]` (≤ 5) |
| `stat` | IconBadge · Rays · Counter · Kinetic | `value`, `label`, `sub`, `icon` |
| `salary` | Kinetic · SalaryRange in a Card · chips | `kicker`, `role`, `min`, `max`, `marker: {value, label}`, `labels: [left, right]` (default FROM / UP TO), `unit` (e.g. " / month"), `axisMin`, `axisMax`, `marker.color` (ink = median, default red = threshold), `note`, `openJobs` |
| `mythfact` | Kinetic · MythFact | `title`, `myth`, `fact` |
| `news` | Chip · Kinetic · 3 point Cards | `kicker`, `headline`, `points: [{icon, label, text}]` |
| `numbers` | Kinetic · 2×2 stat tiles | `title`, `tiles: [{value, label, icon}]` |
| `cta` | LogoReveal · Kinetic · SearchBar · chips | `line` |

Per slide, `source` overrides the post's `source` line. Examples: `render/examples/posts/`.

## Planned elements (build when a script first needs one)

| Element | For | Idea |
|---|---|---|
| `GermanyMap` | jobs by city, "where the jobs are" | real outline (Natural Earth, public domain), city pins pop with counts |
| `VisaCard` | Blue Card / Chancenkarte videos | an ID-card-style card that slides out of a passport, fields fill in |
| `PointsMeter` | Chancenkarte points | points stack up item by item towards the 6-point line |
| `Checklist` | Moving to Germany | document list where each item ticks off on its word |
| `Timeline` | step-by-step processes | a path with stops that light up in order (Anmeldung → tax ID → bank) |
| `Payslip` | gross vs net | payslip lines appear, deductions slide out, net counts down |
| `Calendar` | deadlines, notice periods | calendar page flips, days get crossed off |
| `PhoneFrame` | Sunday product walk-throughs | phone mock-up with our own site screenshots scrolling inside |

## Adding a new element

Scripts will need new elements over time — that's expected. A script chat may add one when nothing above fits:

1. Check this list. 2. Build it in `src/kit/` using `motion.ts` and `theme.ts` only. 3. Add a row here.
4. If it's a new scene type: add it to `Scenes.tsx` → `SCENES`, to `types.ts`, to `meta/check_package.py`
   (`SCENE_TYPES`) and to the table above. 5. `npx tsc --noEmit` must pass. 6. Render stills and check the contact sheet.
