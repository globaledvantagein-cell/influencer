# KIT_WISHLIST.md — new video kit components, ranked by impact

Written 2026-12-11 for the developer who builds the next kit components. Goal (owner): videos that feel **more
immersive and dynamic**. Every item below is **new**: none of them exists in `render/remotion/KIT.md` or
`render/remotion/src/kit/` today (a few are expanded from KIT.md's "Planned elements" table, as marked).

Ranked by impact = how often recent scripts (eg008–eg012) needed it × how weak the stand-in looked on the contact
sheets. The top 5 fix scenes that are faked in almost every video today.

## Rules that apply to every item

- **Look:** the kit's transit-signage style (`KIT.md` → "The look"): flat fields, 3 px ink outlines, one hard offset
  shadow (`EDGE.hard`), Barlow Condensed for numbers and headlines, Inter for rows, yellow = highlighter, red =
  problem / threshold, green = pass. No gradients, glows or soft shadows. **Our own 2-D graphics only**: no outside
  footage, photos, company logos, icons beyond Lucide (ISC) or music. Sounds are synthesised in `audio/music.py`.
- **Motion:** `motion.ts` only (`EASE.*`, `SPRING.*`); entrances 10–20 frames, stagger 2–4, exits ≤ 8. Everything
  that matters lands **on its spoken word**: anything timed goes in `items[]` (or another key that
  `render/pipeline/plan.py` → `resolve()` and `meta/check_package.py` both read). Each item gets a beat every
  2–4 s, so no scene sits still for more than ~4 s.
- **Sound:** today `audio/mix.py` puts a `whoosh` on every scene change and a `pop` on every item. "Sound cue" below
  names a new synthesised SFX to add to `audio/music.py` (tick, stamp, flap clatter, chime, coin) and place on the
  item's time; if none is built yet, the default `pop` is fine.
- **Size / safe area:** every scene sits in `FitBox`: **920 × 1060 px** on Shorts 1080 × 1920 (clear of the
  watermark at the top and the app buttons in the bottom 400 px), **1600 × 760 px** on long 1920 × 1080, where
  Shorts sizes are multiplied by `LONG_SCALE` 0.82. FitBox only shrinks, so design at the Shorts size and check the
  16:9 still. Body text ≥ 44 px on Shorts (≥ 36 px on 16:9).
- **Names:** concept names are kebab-case (below); the component file is `PascalCase.tsx` in `src/kit/`, the
  `cues.json` scene `type` is one lowercase word, `cues.json` keys are `snake_case`, TS props `camelCase`
  (`docs/NAMING_CONVENTIONS.md`).
- **Truth:** components draw only numbers given in `cues.json` (which `check_package.py` matches against
  `factsheet.md`). Axis ticks and scale steps must not invent numbers: label only values that are in the cues.
- **Each new scene type:** add it to `Scenes.tsx` → `SCENES`, `types.ts`, `check_package.py` → `SCENE_TYPES`,
  `render_video.py` → `texts_of()` (so QA sees its text), `Video.tsx` → `transitionInto()`, and a row in `KIT.md`.

---

## 1. `problem-turn` — problem board that flips to "Good news"

- **Shows:** a sign with a red header ("THE PROBLEM"); problem lines land one by one with a red ✕ block. On the turn
  word the board steps back (greyed, lines struck through) and a dark **GOOD NEWS** panel flips up under it with a
  green tick.
- **When:** the problem → turn beat that opens almost every Short ("Most ads don't say if they sponsor … Good news:").
  Replaces `quote` scenes that ran 8–11 s (learnings 4, 9 and 10 Dec) and the 3 quotes in a row in eg012.
- **Fields:** `kicker`, `items: [{text, on}]` (1–3 problem lines), `turn: {label, text, on}`, `icon` (optional).
  ```json
  {"type": "problem", "on": "Most job ads", "kicker": "The problem",
   "items": [{"text": "Most ads don't say if they sponsor", "on": "Most job ads"},
             {"text": "You apply blind and wait", "on": "apply blind"}],
   "turn": {"label": "Good news", "text": "We mark every visa-sponsored job", "on": "Good news"}}
  ```
- **Animation:** board rises with `SPRING.snappy`; each line slides up 22 px + yellow flash + ✕ stamps
  (0.3 → 1.14 → 1); turn: board scales to 0.9 and greys over 16 frames, red strike wipes across every line, the
  GOOD NEWS panel flips from `rotateX(-75°)` with `SPRING.snappy`, tick draws on 6 frames later. Transition in:
  `lift`. **Sound:** `stamp` (low thud) on each ✕, rising two-note `chime` on the turn.
- **Size:** Shorts 920 wide, text 50 px, max 3 lines + turn ≈ 1000 px high. 16:9: put the board and the GOOD NEWS
  panel **side by side** (2 × 760) instead of stacked, or FitBox shrinks it too far.
- **Pipeline:** `plan.resolve()` and `check_package.py` must also time/check the `turn` key (append it after
  `items`, so it is the last entry of the scene's `items` frames).

## 2. `threshold-gauge` — values measured against one line

- **Shows:** a printed chart with a red dashed line standing across all rows and its own tag ("BLUE CARD LINE
  €50,700"). Each row's bar grows on its word, lands, turns green (passes) or red (falls short) and gets a ✓ / ✕
  stamp at its end.
- **When:** salary vs the Blue Card line, state salaries vs the national median, your points vs the 6-point minimum,
  rent vs a budget cap. In eg011 this was faked with two separate `stat` scenes (€5,674 → ×12 → €50,700) that never
  showed the comparison.
- **Fields:** `title`, `unit`, `line: {value, label, display}`, `items: [{label, value, display, on}]`, `axis_min`
  (default 0, keep 0 for honest bars), `axis_max`, `is_higher_better` (default true), `note`.
  ```json
  {"type": "threshold", "on": "Good news. Even", "title": "Above the *Blue Card* line?", "unit": "",
   "line": {"value": 50700, "label": "Blue Card line / year", "display": "€50,700"},
   "items": [{"label": "Lower quarter × 12", "value": 68088, "display": "€68,088", "on": "Even the lower"},
             {"label": "Middle × 12", "value": 85008, "display": "€85,008", "on": "the middle"}],
   "axis_max": 90000}
  ```
- **Animation:** line draws top → bottom over 16 frames (`EASE.inOut`), its tag pops with `SPRING.bouncy`; bars grow
  with `SPRING.soft` (26 frames), value counts up with `Counter`, colour switches ink → green/red when the bar lands,
  stamp hits 2 frames later. Transition in: `wipe`. **Sound:** soft rising `tick` roll while the bar grows, `chime`
  (pass) or low `buzz` (fail) on the stamp.
- **Size:** max 4 rows; Shorts 920 wide, label 46 px, value 66 px, bar 62 px high ≈ 900 px total. Tag must stay inside
  the chart when the line is near an edge (clamp its x). 16:9: 1300 wide, same rows.

## 3. `transit-timeline` — a process as a metro line (KIT.md "Planned: Timeline")

- **Shows:** a thick ink route down the left with one numbered station per step; all stations are on the map from the
  start (dimmed) so the viewer sees the length of the road. On each step's word a yellow marker rides the route to
  that station, the station turns blue and its text lights up; passed stations turn ink with a white tick; the last
  station is a square terminus.
- **When:** visa / law processes (degree → job-search permit → skilled-worker permit / Blue Card), Anmeldung →
  tax ID → bank account → health insurance, applying through the site. Today `steps` draws these as a static list.
- **Fields:** `title`, `items: [{text, sub, on}]` (2–5 stops).
  ```json
  {"type": "timeline", "on": "First, register", "title": "Your first *month*",
   "items": [{"text": "Anmeldung", "sub": "Register your address", "on": "First, register"},
             {"text": "Tax ID", "sub": "Arrives by post", "on": "tax ID"},
             {"text": "Bank account", "on": "open a bank"}]}
  ```
- **Animation:** map fades in with stations dimmed (0.32); the marker moves with a spring (damping 20, stiffness 140);
  the travelled part of the route fills ink behind it; arriving station pops 1 → 1.22 → 1 with a yellow row flash.
  Transition in: `push`. **Sound:** two-tone station `chime` (like a train door) on each stop.
- **Size:** Shorts 920 wide, station 75 px, text 50 px + sub 33 px, row pitch ≈ 170 px → 5 stops ≈ 850 px. 16:9:
  turn the line **horizontal** (stations left → right, text under each) — 5 stops × 300 px fits 1600.

## 4. `unit-plate` — number tiles with a word unit (polish of `stat`)

- **Shows:** the split-flap number plus a separate ink plate with the unit word ("WEEKS", "POINTS", "MONTHS") that
  slides out from behind the tiles once they land.
- **When:** every stat with letters: "4 weeks" (eg009), "6 points" (eg010), "18 months" (eg012). Learnings 8 Dec: a
  value with letters puts lowercase letters on number tiles; scripts now drop the unit into the label.
- **Fields:** existing `stat` + `unit` (or auto-split `value` "4 weeks" → tiles "4" + unit "WEEKS").
  ```json
  {"type": "stat", "on": "And the legal", "value": "4", "unit": "weeks", "label": "Minimum notice after probation"}
  ```
- **Animation:** tiles flip as today; 4 frames after the last tile lands the plate slides 40 px out to the right
  (`EASE.out`) with a yellow underline wipe. **Sound:** existing flap clatter, then a short `tick`.
- **Size:** tile size from `fitFlapSize(number, 920 − plate width)`; plate text = 0.8 × tile height. Under 3 digits
  the plate sits right of the tiles; longer numbers put it below. Same on 16:9 at 0.82.

## 5. `germany-map` — where the jobs are (KIT.md "Planned: GermanyMap")

- **Shows:** a flat outline of Germany (Natural Earth, public domain, drawn as our own SVG path) with the 16 states as
  thin ink lines; city pins drop on their word with a count flag ("Berlin 1,204"); optional state fill shades for
  salary-by-state.
- **When:** jobs of the week by city, "where the English-speaking jobs are", salary by state (eg011 used bars),
  university cities for Study videos.
- **Fields:** `title`, `mode` (`pins` | `states`), `items: [{city, value, display, on}]` or
  `items: [{state, value, display, on}]`, `highlight` (city/state name).
  ```json
  {"type": "map", "on": "Most of them", "title": "Where the jobs *are*", "mode": "pins",
   "items": [{"city": "Berlin", "display": "1,204", "on": "Berlin"},
             {"city": "Munich", "display": "980", "on": "Munich"}]}
  ```
- **Animation:** outline draws on with `strokeDashoffset` over 20 frames; camera eases in (scale 1 → 1.15) towards
  the active pin; pins drop with `SPRING.bouncy` and a `Ripple`; count flag unfolds from the pin. Transition in:
  `zoom`. **Sound:** `pop` per pin, soft `whoosh` on the camera move.
- **Size:** map ≈ 720 × 960 on Shorts (Germany is taller than wide), labels ≥ 40 px, max 6 pins. 16:9: map on the
  left 600 × 720, a ranked list of the same items on the right.
- **Data:** city coordinates are a fixed table in the component (lat/lon of ~30 cities); counts only from
  `state/data/` via the factsheet.

## 6. `points-stack` — points stacking up to a minimum (KIT.md "Planned: PointsMeter")

- **Shows:** a vertical tube with a red "6 POINTS — MINIMUM" line; each criterion drops a labelled block of its height
  into the tube (4 pts, 3 pts, 1 pt …); when the stack crosses the line the line turns green and a PASS tag stamps.
- **When:** Chancenkarte points (eg010 used `bars`), any "do you qualify?" scoring.
- **Fields:** `title`, `goal: {value, label}`, `items: [{label, value, on}]`, `max` (tube height in points).
  ```json
  {"type": "points", "on": "Then you collect", "title": "Your *points*",
   "goal": {"value": 6, "label": "Minimum to apply"}, "max": 8,
   "items": [{"label": "Partial recognition", "value": 4, "on": "Partial recognition in"},
             {"label": "5 years' experience", "value": 3, "on": "five years"}]}
  ```
- **Animation:** blocks fall from above with gravity (`EASE.in` 10 frames) and land with a squash (scaleY 0.9 → 1,
  `SPRING.bouncy`); running total counts up on a split-flap readout beside the tube. Crossing: line flashes, PASS
  stamp rotates in. Transition in: `wipe`. **Sound:** `stamp` thud per block, `chime` on PASS.
- **Size:** tube 260 × 820 on Shorts with labels to its right (600 wide); 16:9 tube 220 × 640, labels right.

## 7. `period-track` — a span of time filling up

- **Shows:** a strip of month (or week) cells like a printed wall planner; cells fill blue one by one up to the
  period ("6 months"), a flag marks the end, optional second marker ("notice: 2 weeks", "after this: 4 weeks").
- **When:** Probezeit 6 months, job-search permit 18 months, Chancenkarte up to 1 year, notice periods, "rules start
  1 January". Today these are a single `stat` number.
- **Fields:** `title`, `unit` (`months` | `weeks` | `days`), `length`, `total` (cells drawn), `start_label`,
  `end_label`, `markers: [{at, label, on}]`.
  ```json
  {"type": "period", "on": "It's valid for", "title": "*18 months* to find a job", "unit": "months",
   "length": 18, "total": 18, "start_label": "Degree", "end_label": "Permit ends"}
  ```
- **Animation:** cells fill left → right, top → bottom in 2-frame stagger (whole fill ≤ 40 frames), a split-flap
  counter above counts the months; end flag springs up. Transition in: `push`. **Sound:** fast `tick` roll while
  filling, `pop` on the flag.
- **Size:** Shorts: grid of 6 per row, cell 130 px (18 months = 3 rows ≈ 450 px). 16:9: one row of up to 18 cells,
  80 px each.

## 8. `official-source` — "Rules can change: check the official page"

- **Shows:** a browser-like sign of the official page (domain only, e.g. `make-it-in-germany.com`, drawn in our style,
  never a screenshot), a big "OFFICIAL" rubber stamp, and a date line ("Checked Dec 2026").
- **When:** the legal disclaimer every visa/tax/law video must carry (`CLAUDE.md` §2). Today it is a `quote`
  ("Rules can change") with a shield in eg009, eg010, eg011 and eg012: the same weak scene in every video.
- **Fields:** `domain`, `title` (page name), `checked` (month + year), `line` (default "Rules can change").
  ```json
  {"type": "source", "on": "Rules can change", "domain": "bamf.de", "title": "Job-search permit after studies",
   "checked": "Dec 2026"}
  ```
- **Animation:** page card slides up, the domain types into its bar (reuse `SearchBar` typing), the stamp slams in
  with a 6° rotation and a short camera shake (2 px, 6 frames), date fades in. Transition in: `lift`.
  **Sound:** `stamp` thud.
- **Size:** card 880 × 560 on Shorts; 16:9 card 1100 × 520. Domain text ≥ 44 px; long domains shrink to fit (no
  paths, learnings 5 Dec: paths get cut).

## 9. `news-flash` — a news headline that breaks

- **Shows:** a dark ticker bar with a red **NEWS** block and the date, the headline sliding in on a white slab, then
  three short rows: *What changes · Who it affects · From when*, each with a pictogram.
- **When:** Wednesday Visa & News videos (Blue Card 2027 thresholds, law changes), site news ("new: lawyers on
  englishjobsgermany.com").
- **Fields:** `date`, `headline`, `items: [{label, text, icon, on}]` (max 3), `source` (short official name).
  ```json
  {"type": "news", "on": "From January", "date": "1 Jan 2027", "headline": "Blue Card salary line *rises*",
   "items": [{"label": "What", "text": "New salary minimum", "icon": "euro", "on": "the salary"},
             {"label": "Who", "text": "New Blue Card applicants", "icon": "card", "on": "new applicants"},
             {"label": "When", "text": "From 1 January", "icon": "calendar", "on": "From January"}],
   "source": "BMI notice"}
  ```
- **Animation:** ticker bar wipes in from the left (8 frames) with the NEWS block blinking twice (on/off, no glow);
  headline words rise with `Kinetic`; rows drop in on their words with the existing list flash. Transition in:
  `wipe`. **Sound:** short two-pulse `alert` beep, then `pop` per row.
- **Size:** Shorts: bar 920 × 90, headline 110 px, rows 48 px ≈ 980 px. 16:9: headline left, rows right.

## 10. `document-checklist` — papers that tick off (KIT.md "Planned: Checklist")

- **Shows:** a clipboard (illustrated in `objectStyle`) holding a list of documents; each item gets a small paper
  icon that slides into a folder and a tick on its word; a counter "3 / 5 ready" at the top.
- **When:** Anmeldung (passport, rental confirmation / Wohnungsgeberbestätigung, form), visa appointment papers,
  university applications, what to bring to a job interview.
- **Fields:** `title`, `items: [{text, sub, on}]` (2–6).
  ```json
  {"type": "checklist", "on": "Bring three things", "title": "Bring *these*",
   "items": [{"text": "Passport", "on": "your passport"},
             {"text": "Landlord's confirmation", "sub": "Wohnungsgeberbestätigung", "on": "landlord"},
             {"text": "Registration form", "on": "the form"}]}
  ```
- **Animation:** clipboard drops with `SPRING.bouncy`; per item: the line writes in (left-to-right clip of the text,
  12 frames), a check draws in the box, a small paper flies into the folder icon (curved path, `EASE.inOut`), the
  counter flips. Transition in: `push`. **Sound:** pen `scratch` (filtered noise, 0.15 s) + `pop`.
- **Size:** clipboard 860 × 1000 on Shorts; 16:9 clipboard 700 × 720 left, the folder and counter on the right.

## 11. `phone-walkthrough` — our site inside a phone (KIT.md "Planned: PhoneFrame")

- **Shows:** a flat phone outline (our drawing, no brand device) with **our own** englishjobsgermany.com screenshots
  scrolling inside; a finger-tap cursor and a yellow highlight box point at the feature being named.
- **When:** Sunday product walk-throughs, "how to filter visa-sponsored jobs", new site services, CTA variants.
- **Fields:** `screens: [{src, scroll_to, highlight: [x, y, w, h], caption, on}]` (src in `public/`, our screenshots
  only), `title`.
  ```json
  {"type": "phone", "on": "Tap the filter", "title": "Filter by *visa*",
   "screens": [{"src": "site/jobs-list.png", "scroll_to": 0, "caption": "All jobs", "on": "Tap the filter"},
               {"src": "site/filter-visa.png", "scroll_to": 0.4, "highlight": [40, 620, 1000, 140],
                "caption": "Visa sponsorship", "on": "visa sponsorship"}]}
  ```
- **Animation:** phone rises with a slight 3-D tilt (`rotateY` 12° → 0) and settles; screen scrolls with
  `EASE.inOut`; between screens a tap ripple then a quick slide; highlight box draws its outline, background dims
  to 60 %. Transition in: `zoom`. **Sound:** soft `tap` click per tap, `whoosh` on screen change.
- **Size:** phone 500 × 1000 on Shorts with captions under it; 16:9 phone 380 × 740 at left, caption + `Kinetic`
  title at right. Screenshots must be ≥ 2× the shown size, contain no personal data (`CLAUDE.md` §3).

## 12. `payslip-breakdown` — from gross to net

- **Shows:** a payslip (the existing `payslip` object style, larger) where the gross figure sits on top and labelled
  deductions (income tax, pension, health, unemployment) peel off as red strips, leaving the net figure in green.
- **When:** salary videos ("€4,000 gross — what's left?"), tax-class explainers, Living: first payslip in Germany.
- **Fields:** `title`, `gross: {value, display}`, `items: [{label, value, display, on}]` (deductions),
  `net: {value, display, on}`, `note` (e.g. "Tax class 1, no children, 2026 rates").
  ```json
  {"type": "payslip", "on": "Your first payslip", "title": "What's *left*?",
   "gross": {"value": 4000, "display": "€4,000"},
   "items": [{"label": "Income tax", "display": "−€…", "on": "income tax"}],
   "net": {"display": "€…", "on": "you keep"}, "note": "Tax class 1 · 2026"}
  ```
  (No numbers in this example on purpose: every figure must come from an official calculator in the factsheet.)
- **Animation:** gross counts up; each deduction strip tears off the slip to the right (rotate 4°, slide 120 px,
  fade) while the remaining bar shrinks; net stamps in green. Transition in: `wipe`. **Sound:** paper `tear`
  (filtered noise burst) per deduction, `coin` chime on net.
- **Size:** slip 820 × 980 on Shorts; 16:9 slip 640 left, deductions list right. Max 5 deductions.

## 13. `side-by-side` — two places, neither wrong

- **Shows:** two equal columns with a city/country tag on top ("IN INDIA" · "IN GERMANY") and matching rows that
  land in pairs, side by side, so the viewer compares line by line. No ✓/✕ (unlike `compare`).
- **When:** India-vs-Germany contrasts (learnings 6 Dec: 3/5 niche outliers use one), Berlin vs Munich rent, public vs
  private university, two allowed visa routes (learnings 3 Dec: `compare` marks the left side ✕, wrong for two
  allowed options).
- **Fields:** `title`, `left: {label}`, `right: {label}`, `items: [{left, right, on}]` (2–4 rows).
  ```json
  {"type": "sides", "on": "Back home", "title": "Notice period",
   "left": {"label": "Your contract says"}, "right": {"label": "German law minimum"},
   "items": [{"left": "Probation", "right": "2 weeks", "on": "During probation"},
             {"left": "After probation", "right": "4 weeks", "on": "After probation"}]}
  ```
- **Animation:** a vertical ink divider draws down the middle; each pair slides in from its own side (±60 px,
  `SPRING.snappy`) and meets the divider together, row flashes yellow. Transition in: `slide`. **Sound:** `pop`
  left + `pop` right 3 frames apart (stereo pan left/right).
- **Size:** two columns of 430 on Shorts, row text 44 px; 16:9 columns of 700.

## 14. `comment-poll` — the ending question as a poll

- **Shows:** the closing question as a heading with 2–4 big answer tiles (A / B / C) that pop in on their words, a
  pointer hovers between them, and a "Comment A, B or C" tag. Nothing is counted: it only invites the comment.
- **When:** the last scene of every Short ("Which state would you pick?", "How long is your Probezeit?"), today a
  `quote` with a chat icon.
- **Fields:** `text`, `options: [{label, on}]` (2–4, ≤ 18 characters each), `by` (default "Tell us in the comments").
  ```json
  {"type": "poll", "on": "So, which state", "text": "Which state would *you* pick?",
   "options": [{"label": "Bavaria", "on": "Bavaria"}, {"label": "Berlin", "on": "Berlin"},
               {"label": "Somewhere else", "on": "somewhere"}]}
  ```
- **Animation:** tiles stamp in with the IconBadge quarter-turn, the `Cursor` glides from tile to tile on the options'
  words and wiggles at the end; chat bubble with typing dots. Holds still for the last 0.5 s so the end frame is
  a clean poster. Transition in: `lift`. **Sound:** `pop` per tile, soft `tap` as the cursor lands.
- **Size:** tiles 920 × 150 stacked on Shorts; 16:9 tiles in one row (3 × 480). `options` must also be read by
  `plan.resolve()` / `check_package.py` (or name them `items`).

## 15. `countdown-calendar` — a date that matters

- **Shows:** a big tear-off calendar page that flips through to a date ("1 JAN 2027"), with a label strip ("New Blue
  Card line") and, optionally, a split-flap "days left" counter.
- **When:** rule start dates, application deadlines (semester applications, Chancenkarte appointment waits), "from
  1 January" news hooks.
- **Fields:** `date` (ISO), `label`, `sub`, `show_days_left` (bool; counted from the video's publish date, written
  into the cues by the script chat, never computed at render).
  ```json
  {"type": "date", "on": "From January", "date": "2027-01-01", "label": "New Blue Card line", "sub": "Rules can change"}
  ```
- **Animation:** pages tear off and fly (rotate + drop, 3-frame stagger, 6 pages) until the target page lands with
  `SPRING.bouncy`; the date is red-circled with the `Underline` marker style. Transition in: `zoom`.
  **Sound:** quick paper `flip` per page, `stamp` on the last one.
- **Size:** calendar 600 × 680 on Shorts with label under it; 16:9 calendar 480 × 560 left, label right.

---

## Quick reference (ranked)

| # | Name | Scene `type` | Component | Replaces today |
|---|---|---|---|---|
| 1 | problem-turn | `problem` | `ProblemTurn.tsx` | long `quote` problem scenes |
| 2 | threshold-gauge | `threshold` | `ThresholdGauge.tsx` | two `stat`s for salary vs line |
| 3 | transit-timeline | `timeline` | `Timeline.tsx` | static `steps` |
| 4 | unit-plate | `stat` + `unit` | `UnitPlate.tsx` | units squeezed into labels |
| 5 | germany-map | `map` | `GermanyMap.tsx` | `bars` by state / city |
| 6 | points-stack | `points` | `PointsStack.tsx` | `bars` for Chancenkarte |
| 7 | period-track | `period` | `PeriodTrack.tsx` | one `stat` for a duration |
| 8 | official-source | `source` | `OfficialSource.tsx` | "Rules can change" `quote` |
| 9 | news-flash | `news` | `NewsFlash.tsx` | `hook` + `list` for news |
| 10 | document-checklist | `checklist` | `DocumentChecklist.tsx` | `list` of papers |
| 11 | phone-walkthrough | `phone` | `PhoneWalkthrough.tsx` | nothing (product videos) |
| 12 | payslip-breakdown | `payslip` | `PayslipBreakdown.tsx` | nothing (net pay) |
| 13 | side-by-side | `sides` | `SideBySide.tsx` | `compare` with a wrong ✕ |
| 14 | comment-poll | `poll` | `CommentPoll.tsx` | closing `quote` |
| 15 | countdown-calendar | `date` | `CountdownCalendar.tsx` | `stat` for a date |

Note for the builder: a draft of items 1–3 (`ProblemTurn.tsx`, `ThresholdGauge.tsx`, `Timeline.tsx`, plus the
`turn` key in `plan.py` / `check_package.py`) was written on 2026-12-11 but not committed (the job changed).
Start fresh from this spec, or ask the owner if the draft should be recovered.
