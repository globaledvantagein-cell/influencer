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
   └─ render/pipeline/remotion_props.py   every time → frame numbers at `fps`; scene transitions centred on their word
        └─ props.json
             └─ npx remotion render Short|Long   (render/pipeline/render_video.py does this + stills + final encode)
```

`python render/pipeline/build.py <pkg> --out <dir> [--preview]` runs everything (voice → mix → render → poster →
captions → QA). Locally without Remotion's browser: `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Motion language (`src/kit/motion.ts`, `src/kit/clock.tsx`)

**Slow, soft and smooth (owner, 25 Dec 2026): like Apple animation. Nothing bounces, shakes, flashes or stops at once.**

### Time: ticks, not frames

The kit counts in **ticks of 1/30 second**, as fractions, whatever `fps` the props say. At 60 fps the clock goes 0, 0.5, 1,
1.5 …, so everything has the same speed at 30 and at 60 fps, and at 60 fps every frame is a real moment of its own.
`Video.tsx` turns the frame numbers of the props (`from`, `dur`, `enter`, `items`) into ticks; `fps` and `transition` are read
from the props and never assumed.

- `useKitFrame()` and `useKitConfig()` instead of `useCurrentFrame()` and `useVideoConfig()`; `sec(0.8)` = 24 ticks.
- `t` is a fraction: never `table[t]`, `Math.floor(t)` or one simulation step per tick (that still looks like 30 fps). Use
  `between(table, t)`.
- `node tools/measureMotion.mjs <name>` compares every number of a drawing half a tick apart and reports what stutters or
  jumps. `node tools/demo.mjs scenes.json build/x.mp4 --strip=12 --curve` renders a 60 fps clip without a voice and prints how
  much the picture changes from frame to frame: a transition has to be one soft bell without a spike.
- `node tools/checkCover.mjs [names] [--long] [--keep]` puts every effect into a hook with a flap board, a plain hook, a quote and a
  stat scene, looks at start, middle and end, and names those that cover the words or the site name. Run it for each new effect.
- `node tools/measureReach.mjs` after a change of an effect round an object: how far it reaches above and below (`fxReach.json`).

### How long things take

| What | Time | Where |
|---|---|---|
| scene transition | `transition` of the props (54 frames at 60 fps = 0.9 s), all of it used | transitions*.tsx |
| a word, a line | 0.67 s; all words of a headline stand after 0.9 s, however many there are | `TIME.text`, `TIME.spread` |
| hero object arrives | 0.8 s, then its story runs at 0.8 speed (`STORY_TEMPO`) and starts softly | `TIME.object`, `storyAt` |
| chip, row, tag, board tile | 0.6 s; a flap of the board falls in 0.2 s | `TIME.piece` |
| effect (VFX) | 1.5 to 3 s for its main action; scenery and long stories last as long as the scene | `TIME.fxMin` |

### Curves

| Name | Curve | Use |
|---|---|---|
| `EASE.out` | bezier(0.3, 0.2, 0.15, 1) | almost every entrance: soft start, long landing |
| `EASE.outBack` | bezier(0.32, 0.1, 0.2, 1) | the name is old: it arrives and does **not** run too far any more |
| `EASE.inOut` | bezier(0.5, 0, 0.3, 1) | moves inside the frame, marker swipes |
| `EASE.in` | bezier(0.55, 0, 0.85, 0.5) | exits |
| `EASE.cine` | bezier(0.5, 0, 0.2, 1) | scene transitions (both halves share it, so their speeds agree) |
| `EASE.camera` | bezier(0.37, 0, 0.63, 1) | the camera's push-in, breathing light |
| `EASE.glide` | bezier(0.35, 0.15, 0.65, 0.85) | things that cross the whole picture |
| `SPRING.snappy` / `bouncy` / `soft` | critically damped, stand after 0.6 / 0.75 / 0.9 s | UI / objects, signs, logo / bars, rings, the job wheel |
| `swell(p)` | sin² | light, glows and nods: up and away again without a corner |
| `float()` | sine wobble | idle motion: nothing sits perfectly still |

### Motion blur

`Shutter` draws what is fast at five moments of the same frame and averages them, as a camera does while its shutter is open
(`SHUTTER` = 0.9 of a frame). The smear is as long as the way made in that time, so it is gone by itself before the thing
stands still. It is only switched on in the moments listed in `src/kit/fastParts.json`, measured by the tool: after changing or
adding objects or effects run `node tools/measureMotion.mjs --write <names>`. Never put text inside a `Shutter`; words have
their own blur while they arrive (`blurOf`) and are sharp when they stand.

Rules: animate with the kit's clock + `interpolate()`/`spring()` only (CSS animations don't render); use `scale` /
`translate` / `rotate` properties; entrances 18–27 ticks; everything of a scene but its items stands 0.9 s after its word;
exits 18 ticks or more.

## Brand (`src/kit/theme.ts`, `src/kit/fonts.ts`)

Colours from englishjobsgermany.com: ink `#141414`, blue `#1F6FEB`, green `#22A05A`, yellow `#FFC53D`, red, the
split-flap navy tiles, and the logo's flag colours (black / red / gold: the thin `FlagStripe`). Fonts: **Barlow
Condensed** (headlines, numbers, tiles — the site's display font) and **Inter** (labels, rows). Both OFL, local files.

**The look (owner's direction, 6 Dec 2026): transit signage and technical illustration, not app UI.**
- Flat fields, 3 px ink outlines, one hard offset shadow (`EDGE.hard`). No gradients, gloss, glows, soft
  shadows, sparkles or pill shapes on elements. Yellow is the highlighter (`*word*` in a headline).
- Lists and steps are ruled lines on a board with big index numbers, not floating cards. Charts are drawn like a
  printed chart (ink baseline with ticks), not a dashboard widget.
- Every hook, big number and question carries a **hero object** from `Objects.tsx` that animates its meaning. On Shorts `heroSize` (Scenes.tsx) grows it into the height the text leaves free.
- **The logo and the background stay exactly as they are. No burned-in captions** (the scenes carry the words).
- Nothing is clipped by a mask, and every scene sits in a `FitBox` that shrinks it to the safe area.

## Elements

| Element | File | What it does | Main props |
|---|---|---|---|
| `Background` | Background.tsx | Site hero background; 4 glows drift on noise, film grain 3.5 %; `accent` changes which glow leads per scene | `accent` |
| `Camera` | Camera.tsx | Virtual camera around every scene: an eased push-in over the whole scene (soft start and end), a tiny drift that fades in, and with `hasLanding` a small counter-move so the scene lands after its transition. Frame 0 of the video is exactly at rest | `push` (0.03), `drift` (6 px), `hasLanding` |
| `SplitFlap` | SplitFlap.tsx | **Signature.** Departure-board tiles flip through random letters (real two-half flap) and land softly left→right. Moulded tiles, recessed hinge with pins, stacked flaps under each tile, cast shadow while flipping, soft light on landing, passing sheen. `isNumeric` = a number: digits flip through digits only, signs (€ , . %) on narrow fixed tiles | `word`, `start`, `size`, `flips`, `stagger`, `cycle`, `isNumeric` |
| `DepartureBoard` | SplitFlap.tsx | The whole board: framed navy panel with screws, status lights, an amber LED label, a small tricolour and the tiles in a recessed tray. Tile size fits the word to `width` (`fitFlapSize`) | `word`, `label`, `width`, `start`, `maxSize`, `isVisible` |
| `Kinetic` | Text.tsx | Headline: words rise into place with fade + blur→sharp (never clipped). `*word*` = ink text on a solid yellow highlighter block that wipes in; numbers turn blue | `text`, `start`, `size`, `stagger`, `align`, `maxWidth` |
| `Counter` | Text.tsx | Counting number in heavy type: keeps its final width from frame 1 (leading zeros dimmed), keeps prefix/suffix/separators (`€60,000`, `7,100+`, `4.5%`). Text without digits fades in. (The `stat` scene shows numbers on split-flap tiles instead) | `value`, `start`, `duration`, `size`, `color` |
| `Line` | Text.tsx | Supporting line that fades up; `hasBand` puts it on a flat yellow band with an ink outline (the high-contrast claim strip) | `text`, `start`, `size`, `hasBand` |
| `IconBadge` | UI.tsx | Pictogram sign like in a station: flat square, ink outline, hard offset shadow, heavy icon (yellow with a black pictogram by default; other `bg` = white pictogram). Grows into place with a small turn. For big illustrated objects use `SceneObject` | `name`, `start`, `size`, `bg`, `fg` |
| `Chip` | UI.tsx | Label tag like a printed sticker: flat, squared corners, heavy type. outline / blue / yellow / green / dark, optional icon or live dot | `label`, `variant`, `icon`, `dot`, `size` |
| `LiveDot` | UI.tsx | Flat status-lamp dot with one ring leaving it | `color`, `size` |
| `Card` | UI.tsx | Panel: flat white sign with a 3 px ink outline and a hard offset shadow; rises a short way into place. `isActive` = blue outline and shadow, lifted | `start`, `from`, `isActive`, `width`, `padding` |
| `JobCard` | UI.tsx | Job listing as a ticket: ink monogram block, role in heavy type, company and city with their own pictograms, yellow NEW tag, salary / tags as stickers. Active = blue, lifted, with a yellow reading bar along the bottom | `role`, `company`, `city`, `salary`, `tags`, `isActive`, `scale` |
| `SearchBar` | UI.tsx | Address bar: white, ink outline, hard shadow; types its text with a breathing yellow block caret, padlock for URLs, flat blue button pushed down onto its shadow, then a yellow loading bar along the bottom | `text`, `start`, `button`, `pressAt` |
| `Cursor` | UI.tsx | Pointer glides on a curve and clicks (press) | `from`, `to`, `start`, `clickAt` |
| `LightSweep` | FX.tsx | Diagonal light band crossing a parent once. Not used by the flat elements; kept for special cases | `start`, `duration`, `strength` |
| `Ripple` | FX.tsx | Expanding fading rings: "something happened here" | `start`, `size`, `color`, `rings`, `fill` |
| `Sparks` | FX.tsx | Deterministic confetti burst (dots, streaks, rings, plus signs). Not used by the scenes any more; kept for special cases | `start`, `count`, `radius` |
| `Rays` | FX.tsx | Two layers of soft rays turning against each other. Only the Instagram `stat` slide uses it | `start`, `size`, `color` |
| `Underline` | FX.tsx | Hand-drawn marker underline: a thick stroke, then a thinner pass back under it | `start`, `width`, `color` |
| `FlagStripe` | FX.tsx | Thin black / red / gold stripe that wipes in: the kit's signature under headlines | `start`, `width`, `height`, `isSettled` |
| `DrawMark` | FX.tsx | Check / cross that draws its strokes on | `kind`, `start`, `size` |
| `Bars` | Charts.tsx | Bars drawn like a printed chart: flat ink bars on an ink baseline with ticks, label above in heavy type, value counting up on the right; `highlight` = blue with a yellow end cap. The labels and full pale bars stand there from the start; each bar fills on its word | `bars[]`, `unit`, `start` |
| `Ring` | Charts.tsx | Flat progress ring: ink track, blue arc filling to a % around its children | `pct`, `start`, `size` |
| `Watermark` | Brand.tsx | Small logo + site, always on (top centre on Shorts, top right on 16:9) | `site`, `format` |
| `LogoReveal` | Brand.tsx | Big logo grows in with a light sweep over its shape, then breathes | `start`, `size` |
| `JobPoster` | JobPoster.tsx | A whole job on one slide: ink outline and hard shadow, flag-colour band along the top, ink monogram, company, big title, info grid (salary, location, work mode, level), badges (visa, relocation, entry level, no German) | `job`, `start`, `width` |
| `SalaryRange` | SalaryRange.tsx | Salary drawn as a measuring scale: ink axis with ticks and step labels, a flat blue block growing from low to high, both values counting up side by side above it, optional marker planted on the axis with its label (red = threshold, ink = median) | `min`, `max`, `marker`, `markerColor`, `labels`, `unit`, `axisMin`, `axisMax`, `width` |
| `MythFact` | MythFact.tsx | MYTH panel: every line of the myth is struck through in red; then the FACT panel flips up under it with a green shadow and a tick that draws itself | `myth`, `fact`, `start`, `flipAt` |
| `Captions` | Captions.tsx | Burned-in captions: phrase pages pop in, the spoken word turns yellow, upcoming words dimmed. **OFF by default** (owner, 2026-12-06): shown only when `config/channel.json` → `video.burned_captions` is true. Don't rely on subtitles: the on-screen graphics must carry the story | `pages`, `bottom`, `size` |
| `SceneObject` | Objects.tsx | **The object library.** A flat illustrated object that animates its meaning, picked by icon name — every icon name has one: `house briefcase plane euro calendar cap doc globe pin clock chat shield search trend building users question language check cross star sparkles arrow` (`pin` = a road map of Germany unfolds, five pins go in, a red thread joins them), plus object-only names for hooks, numbers and questions: `passport card laptop ticket` (`card` = a Blue Card style residence card), work objects `cv contract handshake payslip phone mail bank key tools medical coffee` (ObjectsWork.tsx; `tools` = Ausbildung and trades, `medical` = nursing and sick leave, `coffee` = breaks and office habits) and living objects `suitcase train flat bike umbrella university books flag rocket` (ObjectsLife.tsx; `flat` = renting, `umbrella` = insurance, `books` = learning German; `rocket` = a generic small launcher that assembles on its pad, ignites and lifts a little). **Simulated, with a long story** (own table below): `flag cradle hourglass watch glass coin drop snowglobe flock sunflower domino cuckoo lock paperplane ferriswheel typewriter scale harbour canallock daynight thunderstorm candle soapbubble marblerun elevator popupbook hotairballoon steamloco lighthouse musicbox orrery mokapot printingpress parcelsorter pinball windturbine recordplayer vendingmachine safe cablecar drawbridge letterjourney towercrane aquarium beehive airport breadoven`. The six most used ones tell a full story (ObjectsCore.tsx): `check` = a hand stamp approves a form, `euro` = notes, coin stacks and a spinning coin, `shield` = assembles, then blocks attacks, `chat` = a question gets its answer, `cross` = stop sign struck with ✕ while a barrier closes, `briefcase` = the bag opens and a CV and contract rise out. **Jobs, told by their tools, no people** (ObjectsJobs.tsx, for role, salary and jobs videos): `developer` (code on screen) `nurse` (heart, stethoscope, drip) `chef` (range, tossing pan) `electrician` (fuse box) `engineer` (blueprint, gears) `builder` (crane, brick wall) `driver` (truck) `scientist` (flask, microscope) `teacher` (board writes der/die/das) `warehouse` (conveyor, scanner gate) `waiter` (laid table) `interview` (two chairs, CV, tick) `users` (three staff cards = team, colleagues). **Town and home** (ObjectsTown.tsx): `tram` `atm` (cash) `postbox` `doner` `anmeldung` (address registration, gets stamped) `fridge` `heating` (radiator with thermostat: energy bill, winter). **Everyday Germany** (ObjectsDaily.tsx): `calculator` (tax, net pay) `healthcard` `pfand` (bottle deposit) `bakery` `cart` (supermarket) `washer` `car` (Autobahn, driving licence) `christmas` `wifi` (internet contract) `recycling` (the four bins). **Cities** (ObjectsCities.tsx, one per landmark): `berlin munich hamburg cologne frankfurt`. The calendar and trend chart are isometric 3-D (`Block`, `iso()` helpers). One drawing style (5 px ink outline, three tones per surface, brand palette). The plane assembles from an exploded view inside a turning instrument ring. Other icon names fall back to the pictogram sign | `name`, `start`, `size` |
| `Globe3D` | Globe3D.tsx | Real 3-D dotted globe (land dots projected every frame) with routes from India, Turkey, Nigeria, the Philippines and Brazil arcing to a pin on Germany. It is the `globe` object | `t`, `radius` |
| `FitBox` | FitBox.tsx | Safe-area guard: scales a scene's column down until it fits its box; `onPlaced` tells where the words and the object really lie | `maxWidth`, `maxHeight`, `gap` |
| `Ruler` | FX.tsx | Ink baseline with rising tick marks, under a hero number | `start`, `width`, `color` |

### Simulated objects with a long story

These objects are small physics simulations (`<name>Motion.ts`, computed once, the same on every machine) with a story
of 240 to 470 ticks (8 to 16 s), researched from photographs, papers and drawings. Most scenes are shorter, so a scene may say
which part it wants: **`icon_from`** (first tick of the story to show) and **`icon_speed`** (1 = its normal calm
speed, 0.25 to 3). Without them the story starts at its beginning at normal speed, as before.

| Icon | What happens | Good for | Parts worth asking for (`icon_from`) | Files |
|---|---|---|---|---|
| `flag` | cloth in gusting wind: folds run along it, it falls slack and fills again | Germany, citizenship | any | ObjectFlag, flagMotion |
| `cradle` | five steel balls pass on the push; the middle ones begin to rock, at last all swing together | cause and effect, momentum | 0 | ObjectCradle, cradleMotion |
| `hourglass` | sand runs, a crater sinks above, a cone grows and slides below, then it is turned over | deadlines, waiting times | 0 | ObjectHourglass, hourglassMotion |
| `watch` | a movement ticks; the camera goes to the escapement in slow motion | punctuality, precision, working hours | 160 close-up | ObjectWatch, watchMotion |
| `glass` | a steel ball breaks a window: rays, cross cracks, falling pieces; then the film runs backwards | breaking a myth, a rule that falls | 16 the hit · 98 pieces fall · 330 it heals | ObjectGlass, glassMotion |
| `coin` | a knock throws a coin up; it lands on its edge, spins, tips, whirrs and stops dead | money, fees, a decision | 14 the throw · 112 it tips · 240 the last whirr | ObjectCoin, coinMotion |
| `drop` | a yellow drop falls into water: crown, crater, column, second drop, rings | small cause, big effect; impact | 24 the fall · 100 the column | ObjectDrop, dropMotion |
| `snowglobe` | a globe with a small German town is turned over; the storm inside calms down | winter, Christmas, a new home town | 5 the turn · 80 storm · 215 the little train | ObjectSnowGlobe, snowMotion |
| `flock` | 520 starlings rise at dusk, avoid a falcon, form a map pin over a house, go to sleep in the reeds | moving to a city, finding a place, community | 23 the pin forms · 90 its window lights up · 254 they rise | ObjectFlock, flockMotion |
| `sunflower` | seed, root, hook, leaves, bud, flower, bee | growth, career, patience | 36 it breaks the soil · 170 bud · 280 it opens | ObjectSunflower, plantMotion |
| `domino` | a marble tips the first of 43 stones; the wave runs through two bends, the stones grow, a slab hesitates and crashes, a last stone falls late | one step leads to the next, chain of paperwork | 10 it starts · 134 the big ones · 162 the slab | ObjectDomino, dominoMotion |
| `cuckoo` | a Black Forest clock is cut open and strikes three: bellows, pipes, wheels, bird | Germany, punctuality, "it is time" | 60 the hour strikes | ObjectCuckoo, cuckooMotion |
| `lock` | a key pushes five pins to one line, the plug turns, the bolt goes back, light falls through the door | flat, access, "what opens the door" | 16 it turns · 76 the door opens · 324 the key goes in | ObjectLock, lockMotion |
| `paperplane` | a CV folds itself into a plane, is shot off a desk, nearly stalls, dives, lands on an office window sill | applying, sending documents | 34 the folds · 152 the launch · 330 the landing | ObjectPaperPlane, paperMotion |
| `ferriswheel` | a fairground wheel on its island of cobbles starts softly while the sun sinks and the moon rises, lamps come on spoke by spoke, it brakes, and every gondola swings in its own way | life in Germany, weekend, city | 24 it gets dark · 139 night, the brake | ObjectFerris, ferrisMotion |
| `typewriter` | a German typewriter writes "DEAR HIRING TEAM, I AM ON MY WAY!", rings and returns; the first letter in slow motion | cover letter, applying | 24 slow first letter · 60 the line · 160 the return | ObjectTypewriter, typeMotion |
| `scale` | a brass beam scale: salary on the left, rent, shopping and travel on the right, a savings jar brings the balance | salary against costs, comparing offers | 20 the salary · 250 the balance | ObjectScale, scaleMotion |
| `harbour` | a crane lifts a container off a small ship and sets it on a truck, then loads one from a second truck into the gap; the load swings and is caught by the way of driving; repeats after 28 s | logistics jobs, Hamburg, trade | 0 the lift · 38 the ride · 234 the landing · 424 the box from the second truck | ObjectCrane, craneMotion |
| `canallock` | a cut model with both waters: a barge waits below, comes in, the gates close, water lifts it five metres, it leaves for the upper water; a board shows the gates from above | going up a level, step by step | 34 it comes in · 160 the water rises · 288 the gates open | ObjectWaterLock, waterlockMotion |
| `daynight` | a small old town through 24 hours: shadows, sunset, full moon, lamps, windows; sun, clouds, moon and stars float free over it | living in Germany, working hours, one day | 60 sunset · 100 night · 310 day | ObjectDayTown, dayMotion |
| `thunderstorm` | tower cloud, stillness, gust, downpour with two bolts, rainbow | a crisis that passes, bad news then good | 100 the gust · 168 downpour · 270 rainbow | ObjectStorm, stormMotion |
| `candle` | lit, burns down in a time lapse, blown out, catches again through its smoke, put out | winter, energy costs, patience, "it is not over" | 40 lit · 92 time lapse · 255 blown out · 322 lit again | ObjectCandle, candleMotion |
| `soapbubble` | blown from a ring, wobbles, shimmers in true film colours, bursts at a touch | a dream, a bubble, a promise that bursts | 32 blown · 100 colours · 290 the burst | ObjectBubble, bubbleMotion |
| `marblerun` | screw lift, ramps, loop, seesaw switch, funnel, sound steps, bell; runs for ever | a process that runs by itself, many ways to one goal | any | ObjectMarbles, marbleMotion |
| `elevator` | a house cut open: a suitcase rides from the hall to the office, the counterweight comes down | moving up, a career step, a new job | 56 the arrival · 296 it rolls in · 352 the ride | ObjectElevator, elevatorMotion |
| `popupbook` | a book opens and a German old town stands up out of the page | welcome to Germany, a new chapter, the start of a video | 24 it opens · 90 the town stands up · 196 lights | ObjectPopup, popupMotion |
| `hotairballoon` | filled on a meadow, set up by the flame, flies; the island below tips up and shows fields, river and village; lands | a new start, overview, "from above" | 0 it stands up · 58 it lifts off · 122 over the land | ObjectBalloon, balloonMotion |
| `steamloco` | a small engine on its piece of track starts: hiss, slipping wheels, sand, then beat after beat; trees and houses pass, runs on for ever | getting started is the hardest part, trains, Ausbildung | 32 the start · 180 it runs | ObjectLoco, locoMotion |
| `lighthouse` | four beams turn over a round piece of night sea, waves break on the rock, a coaster passes, the lens is shown | orientation, help, finding your way | 40 the big wave · 158 the lens | ObjectLighthouse, lightMotion |
| `musicbox` | the lid opens, a pinned cylinder plays "Alle meine Entchen" on a steel comb: every pin lifts its tooth and lets it go; a tin tree with paper boats turns; runs for ever | a routine that runs by itself, childhood, Christmas, "the same tune every month" | 34 it starts · 130 comb close-up · 300 the fan brake | ObjectMusicBox, musicBoxMotion |
| `orrery` | a brass planet model: a falling weight drives counted gears, every planet has its true speed, it stands free on its round table; a magnifying glass glides over the wheels and then holds earth and moon; from above Venus and earth draw a five-petal flower in eight years | long-term plans, "everything is connected", time and deadlines, years of residence | 24 it starts · 172 the gears · 245 earth and moon · 335 from above | ObjectOrrery, orreryMotion |
| `mokapot` | a stove-top coffee maker cut open: warm air presses the water up through the coffee, drops become a stream, it gurgles; a tilting arm pours a glass | pressure that builds up, patience then a fast finish, coffee break, morning routine | 14 the flame · 130 first drop · 320 the gurgle · 362 it pours | ObjectMoka, mokaMotion |
| `printingpress` | an old flat-bed press: the type bed runs to and fro under a cylinder that carries the paper; two boards on the machine show type (mirrored) and page side by side; a magnifying glass stands over the contact line and the ink rollers; the third sheet turns to us as a front page "GUTEN MORGEN"; runs for ever | news, "new rule", announcements, documents, a weekly news video | 0 one sheet · 124 contact line · 182 ink rollers · 262 the front page | ObjectPress, pressMotion |
| `parcelsorter` | a sorter on its own piece of floor, from above: parcels leave a tunnel, belts pull parcels apart, a gate reads them, tilting trays throw each one into the chute with its number; a magnifying glass follows a yellow parcel; runs for ever | logistics and warehouse jobs, "the right place for everyone", applications being sorted, matching | 44 the gate · 125 onto the tray · 274 the tilt · 300 the chute | ObjectSorter, sorterMotion |
| `pinball` | a table plays itself, seen from above: plunger, arch, a storm between three bumpers, three saves by the flippers, the drain; the score reels count more slowly than the ball hits, a magnifier follows the ball; runs for ever | luck against skill, "do not leave it to chance", bouncing between offices, a second try | 0 the launch · 85 the storm · 191 first save · 340 the drain | ObjectPinball, pinballMotion |
| `windturbine` | a turbine in a rape field: the vane feels a new wind, motors turn the head, the blades turn their flat side to the wind and the rotor starts slowly; a flight to the side opens the machine room (slow shaft, planet gears, brake, fast shaft, generator); a gust runs through the field, bends blades and tower and hardly makes the rotor faster; live wind, rpm, power and time factor | green jobs, engineers and technicians, energy costs, "turn into the wind", a slow start, staying steady under pressure | 0 the wind turns · 120 the start · 266 the machine room · 350 the gust | ObjectTurbine, turbineMotion |
| `recordplayer` | an automatic record player from above: marks on the platter creep back and stand still at the right speed, the arm sinks on its oil piston, a magnifier shows the needle on both walls of the groove (1000 times slower) while evening becomes night; one turn of a cam wheel brings the arm home; runs for ever | an evening at home, a routine that runs by itself, "do not sound like a broken record", precision, listening | 20 it starts · 104 the slow landing · 194 inside the groove · 342 the cam wheel | ObjectRecord, recordMotion |
| `vendingmachine` | a village snack machine at dusk: a worn token fails the coin test and drops into the cup, a euro passes; the view walks round to the side, a wire coil turns once, the whole row steps forward, a bottle hesitates on the edge, topples, falls and bumps the flap; change comes back | prices, cost of living, "what do you get for your money", a check that rejects or accepts, waiting for the last push | 50 the coin test · 164 walk round the machine · 200 the coil · 272 the pause and the fall · 376 the change | ObjectVending, vendingMotion |
| `safe` | a dialling machine opens a safe: the door turns to glass, three wheels are picked up one after the other (47, 74, 30), the fence drops, the lock bolt goes back, the handle falls, eight bolts slide, the heavy door swings open on letters, a cactus and a tin box | savings, documents, security, "the right order opens the door", requirements that must all fit, revealing something | 20 the first turn · 66 inside the lock · 204 three gates in line · 258 the bolts · 300 the door opens · 400 what is inside | ObjectSafe, safeMotion |
| `cablecar` | valley station of a gondola lift, cut open: a cabin lets go of the rope that never stops, tyres brake it so that its swing dies exactly at the end, it creeps round the flat rope wheel with open doors, is sped up and grips again; round windows show the grip from the side and cut through; the line climbs over a tower into a cloud, where the cabins come from and go to; runs for ever | getting on without stopping the world, onboarding, a smooth start in a new job, "the line keeps moving", weekend in the Alps | 56 the grip opens · 140 the swing · 204 it grips · 240 over the tower | ObjectCableCar, cableCarMotion |
| `drawbridge` | a road bridge with one leaf: yellow, red, barriers, lock pins, then the leaf rises; a magnifying glass on the pier shows the counterweight that sinks in the pit; the ship lights turn green and a sailing boat comes towards us in true depth; everything back in order; runs for ever | one after the other, rules and right of way, waiting for approval, balance, "your turn now", opening a way through | 34 the pit · 84 the leaf rises · 214 the boat passes · 340 touch-down · 424 yellow light | ObjectDrawbridge, drawbridgeMotion |
| `letterjourney` | one light blue letter all the way, on free-standing stages: a gust pushes it into a yellow post box (cut open), a van takes the bag, a sorting machine at true speed, then 12 times slower with a magnifier: stamp roller, reader, orange bar marks; the switch throws it into pocket 87; a truck through the night; sorted again by house number; through a brass slot onto the mat, where a cat pulls it over | sending documents, "your letter from the office", waiting for post, moving and registering an address | 17 into the box · 81 the van · 178 the machine · 238 the postmark · 300 bar marks · 405 the pocket · 495 night drive · 549 the row of houses · 616 the door and the cat | ObjectLetter, letterMotion |
| `towercrane` | a house grows storey by storey on a small free-standing building site: bricks course by course, props, a bucket that pours each slab, a scaffold always one storey ahead; magnifiers show bricks, slab and how the crane climbs one mast section; it sets the rafters and the green tree, then the wind turns it over lit windows | construction and trade jobs, building a career step by step, a new home, Ausbildung | 18 first storey · 204 the crane climbs · 312 the rafters · 372 tiles · 390 the scaffold comes down · 424 evening | ObjectTowerCrane, towerMotion |
| `aquarium` | a planted tank on its cabinet, standing free: twelve neon tetras swim in bursts and glides, a clockwork drum on the lid drops food, the school turns like one fish and snaps up every flake, two angelfish glide through, a catfish dashes to its tablet; true perspective, light net on the sand, a magnifier shows what matters; runs for ever | an evening at home, feeding time, "everybody at once", reacting fast to an offer, calm and patience | 13 the drum turns · 56 the school rushes up · 133 the angelfish · 213 the catfish | ObjectAquarium, aquariumMotion |
| `beehive` | an open hive on a patch of grass, a comb with 3000 cells hangs free above it, bees fly around; a magnifier shows the queen and her court, the dance that shows the way to a lime tree (same 40 degrees on the comb and outside), nectar dries to honey and gets its lid, a young bee gnaws its way out, fanners and a guard at the slot; runs for ever | teamwork, everyone has a job, passing on good tips, nature in Germany, saving for later | 29 the dance · 104 the angle and the map · 216 honey and birth · 333 a wasp at the slot · 459 the queen | ObjectBeehive, beehiveMotion |
| `heating` | a ribbed radiator on its own feet: the thermostat head turns to 3, hot water spreads rib by rib and warm air rises; a round window shows the liquid in the head closing the valve at 20 °C, an open window lets cold air in and the valve opens again, the heat cost allocator counts | heating bill, winter, flat | 60 the heat spreads · 325 the open window | ObjectHeating, heatingMotion |
| `doner` | the grill of a snack shop: the spit turns between glowing burners, the knife peels strips that fall into the pan, a shovel tips them into a wedge of flat bread in its paper bag, then herb sauce, cabbage, tomato and chilli sauce | lunch, food prices, daily life | 0 the cut · 92 meat into the bread · 344 finished | ObjectDoner, donerMotion |
| `pfand` | a bottle deposit machine, side cut open: a bottle goes in, is turned and scanned, the amount counts up and the slip comes out; then three more bottles and the empty crate, 1,98 € in all | deposit, saving, living in Germany | 45 the scan · 60 the first slip | ObjectPfand, pfandMotion |
| `airport` | a free piece of land under a jet at sunrise: it sinks more and more slowly, main wheels first, one puff, spoilers, reverse, nose down; the land runs on until tower and terminal come; chocks, belt loader and baggage cart, five bags ride down the belt (one box has an ear); a round magnifier shows wheels and bags; calm end | arriving in Germany, moving, visa granted, first day, airport and ground staff jobs | 86 the landing · 189 it rolls to the stand · 306 the hold opens · 346 the bags | ObjectAirport, airportMotion |
| `breadoven` | a free-standing tunnel oven cut open: dough drops, lye, knife, salt, heat; a magnifier goes with one pretzel (it rises for six minutes, then only browns); the basket on its scale tips after seven; runs for ever | bakery jobs and Ausbildung, night shifts, German food, "things need their time", step by step | 36 into the oven · 192 the basket · 336 the lye · 376 the knife | ObjectBreadoven, breadovenMotion |

### Objects that work like the real thing

Built on 27 December from photographs and real measures, every one with its own file `Object<Name>.tsx` and its movement in
`<name>Motion.ts`. The office and study ones are registered in ObjectsOffice.tsx, the home and street ones in ObjectsHome.tsx. The last
column is the tick a thumbnail shows (`STILL_AT`), in the object's own story time: 24 x seconds on screen - 5.6.

| Icon | What happens | Good for | Parts worth asking for (`icon_from`) | Still |
|---|---|---|---|---|
| `ringbinder` | a German lever arch file lies open: application sheets fly onto the posts, lever and clamp close, the file stands up in a row | paperwork, keeping documents, applying, tax | any | 260 |
| `noticeboard` | the cork board of a university: slips are pinned one after another, a draught runs along them, a pen on a string rings the job slip | student jobs, finding a room, offers | any | 215 |
| `timeclock` | an old time clock with its rack of cards: a card drops in, the lever is pulled, the hammer prints, the card goes home | working hours, overtime, first day at work | any | 104 |
| `diploma` | a certificate leaves its cardboard tube, unrolls on a desk pad, gets ribbon, gold seal and stamp | degree, recognition of qualifications, graduation | any | 215 |
| `filingcabinet` | a steel cabinet: the key turns, the drawer runs out on its rails, a work contract rises from its folder | documents, contract, authorities | any | 185 |
| `videocall` | a desk with monitor, camera, ring light and headset: the call is accepted, rooms without people appear, the CV is shared | interview from abroad, remote work | any | 200 |
| `datestamp` | a self-inking stamp, cut open: the band turns to ERLEDIGT, it is pushed down and turns its text over, the form is marked | authorities, approval, "done" | any | 200 |
| `shredder` | ABSAGE runs into a shredder and becomes strips, EINLADUNG stands beside it | after a rejection, a new try | any | 135 |
| `officechair` | an office chair is raised, tilts, turns once and rolls | desk jobs, first day, a free position | any | 72 |
| `bookshelf` | a library shelf: the ladder rolls along its rail, a book comes out, the globe turns, the lamp goes on | studying, learning, research | any | 230 |
| `whiteboard` | a mind map round JOB grows by pens that write by themselves; SPÄTER is wiped away and becomes INTERVIEW | job plan, strategy, steps | any | 230 |
| `labbench` | a titration: drop after drop falls, the stirrer turns, at last the flask stays pink | science jobs, chemistry, studying | any | 215 |
| `robotarm` | a robot arm puts the missing cog in, the wheels turn, the lamp goes green | engineering, industry, automation | any | 205 |
| `applicationfolder` | the German Bewerbungsmappe opens in three parts: letter, CV and certificate; a pen signs | how to apply in Germany, documents that belong together | any | 180 |
| `microscope` | the objective turns in, the light comes on, leaf cells become sharp in a round window | research jobs, looking closely, details | any | 200 |
| `forklift` | a fork-lift truck drives into a pallet, tilts and lifts it | warehouse and logistics jobs | any | 170 |
| `turnstile` | a staff card is held to the reader, the glass wings of the gate open | starting a job, access, requirements met | any | 114 |
| `serverrack` | a server slides out of its rack, gets a memory module, its light goes green | IT jobs, system administration | any | 74 |
| `printer3d` | a 3-D printer lays a small house down in layers | engineering, building something step by step | any | 113 |
| `cementmixer` | sand and water go into the turning drum, the mix becomes wet | construction and trade jobs, the right mix | any | 95 |
| `doorbell` | the entrance of an apartment house: the strip NEU HIER slides under its cover, the bell is pushed, the stairs light up, the door opens | new flat, Anmeldung, neighbours | any | 166 |
| `movingbox` | a flat removal box is unfolded, taped, filled and shut, label NEUES ZUHAUSE, a plant on top | moving to Germany, moving house | 0 unfolded · 95 it is filled · 162 shut | 266 |
| `tiltwindow` | the German window: handle up and it leans in, handle sideways and it swings wide open, fresh air fills the curtain | living in Germany, airing, flat rules | 14 tilt · 134 wide open | 191 |
| `keybundle` | a bunch of keys and a lock cut open: the cuts lift the pins, the core turns, the bolt goes | flat, keys, "the right key" | 38 it goes in · 98 it turns | 126 |
| `beachchair` | a Strandkorb: the hood goes back, foot rests and awning come out, a glass on the small table, a gust | holidays, days off, Baltic and North Sea | any | 186 |
| `powersocket` | a foreign plug does not fit the German socket; the adapter goes in between and the lamp grows bright | what to pack, first days, "what fits" | any | 194 |
| `supermarketbelt` | a till: goods ride on the belt, slide over the scanner and go into the cloth bag, the receipt grows | cost of living, shopping, side jobs | any | 122 |
| `bikeparking` | a city bike rolls in, leans on its hoop and is locked | commuting, city life, costs without a car | any | 154 |
| `schoolcone` | a Schultüte is filled with gifts and tied with a bow | first day, family in Germany, a new start | any | 210 |
| `adventwreath` | a long match lights the four candles of an Advent wreath | December, traditions, counting down | any | 210 |
| `barbecue` | a kettle grill on a balcony: tongs turn the sausages, one goes into its roll | summer, weekend, neighbours | any | 186 |
| `trailsign` | three boards swing round a signpost in the Alps into place, the sun comes out | choosing a way, career paths, free time | any | 162 |
| `rotarydryer` | a rotary clothes dryer opens like an umbrella, washing is hung up and turns in the wind | daily life, house rules, sharing a garden | any | 258 |
| `raclette` | a pan of cheese melts under the coil and runs over the potatoes | winter evenings, New Year, eating together | any | 194 |
| `snowshovel` | a pavement is cleared of snow in two lanes, grit is spread | winter, tenant duties, house rules | any | 201 |
| `photobooth` | a passport photo booth: the curtain closes, soft light, a strip of four empty photo fields drops into the tray | documents, visa, Anmeldung | any | 205 |
| `ticketnumber` | the waiting-number machine of an office: ticket 44 comes out, the board counts up to it | appointments, authorities, waiting | any | 200 |
| `departureboard` | split flaps turn to MÜNCHEN, BERLIN, HAMBURG | which city, moving, travel | any | 175 |
| `drone` | a drone lifts a parcel off its pad and lands again | new technology, logistics, engineering | any | 130 |
| `lecturehall` | an empty lecture hall: blinds go down, the projector shows slides | studying, first semester | any | 100 |
| `hospitalbed` | a bed raises its back part, drip and monitor run | nursing and hospital jobs | any | 125 |
| `languageapp` | a tablet asks der, die or das; the gap fills, tick, next word | learning German | any | 80 |
| `solarroof` | the sun wanders over solar panels, the meter runs, the battery fills | green jobs, energy costs | any | 120 |
| `toolboxcart` | one drawer after another opens and shows its tools in foam | trades, workshop, skills | any | 48 |
| `weldingbench` | a torch on its carriage welds a seam that glows and cools | welders, metal trades | any | 115 |
| `bluecollarbench` | a plumber's bench: a pipe is cut, a fitting with a gauge goes on, the needle turns to green | plumbing and heating trades, skilled worker shortage | any | 205 |
| `careroom` | a rollator rolls to a wing chair, the lids of a Mo-So pill box open day by day | elderly care jobs | any | 118 |
| `hotelreception` | a luggage trolley rolls in, the bell rings, a key card comes out | hotel jobs, arriving | any | 180 |
| `cncmachine` | behind the window a pocket and two holes are milled with chips and coolant | industry, engineering, Ausbildung | any | 165 |
| `paycheckphone` | "Gehalt" arrives in a banking app without a name or a figure, coins drop | salary, first pay, net and gross | any | 255 |
| `probationcalendar` | the sheets Monat 1 to 6 fall, below them stands GESCHAFFT | probation period (six months is the legal maximum, a contract may set less) | any | 300 |
| `salarytable` | a marker climbs Stufe 1 to 6 while the TARIFTABELLE lights up (six steps as in the public service; other agreements differ) | collective agreements, pay rise | any | 290 |
| `examhall` | papers come down on six desks, a pen writes, the clock goes round | language test, exams, qualification | any | 290 |
| `smokedetector` | a detector cut open: burnt toast, smoke in the chamber, alarm, the window is tilted | flat rules, tenant duties | any | 135 |
| `mailboxkey` | a key opens a letter box in the hallway, a letter from the Bürgeramt comes out | official letters, tax ID, new flat | any | 210 |
| `sbahndoor` | the button lights up, the doors of a city train slide open and shut | commuting, city life | any | 186 |
| `ticketmachine` | a ticket is printed and stamped at the blue validator, a dot travels over the network map | public transport, first days | any | 258 |
| `kitchenette` | an empty wall with its connections becomes a kitchen, unit by unit | flats rented without a kitchen, moving costs | any | 330 |
| `washingmachine` | the shared Waschküche: a token starts the machine, suds, tumbling clothes, the basket fills | house rules, flat, daily life | any | 162 |
| `christmasmarket` | a snowy stall with gingerbread hearts, a ladle fills the mugs | December, traditions, seasonal jobs | any | 210 |
| `bakerycounter` | tongs put three rolls into a paper bag in front of a wall of bread | bakery jobs, daily life | any | 220 |
| `allotment` | beans climb their poles, tomatoes turn red, a butterfly comes | free time, patience, growth | any | 306 |
| `sleepertrain` | a bunk folds down, night passes the window, the sun rises over Berlin Hbf | arriving in Germany, travel | any | 306 |
| `firstaidbox` | a Verbandkasten opens, the warning triangle unfolds, the vest hangs on the crash barrier | driving in Germany, safety at work | any | 222 |

`STILL_AT` (ObjectsLife.tsx) holds the story tick a thumbnail shows of such an object (135 without an entry). The same object may
stand in two neighbouring scenes: every copy has its own ids (`ownIds.tsx`, use `Own.clipPath` and friends in new drawings).

Icon names for `icon` fields: `briefcase building calendar check clock euro doc globe cap house pin chat plane rocket
search sparkles star trend users cross question shield language arrow` (each is both a Lucide pictogram, ISC
licence, and an illustrated object). In `list` items only `check` / `cross` change the mark.

## Transitions (`src/kit/transitions.tsx`)

| Name | Look | Chosen automatically when the next scene is |
|---|---|---|
| `lift` | camera cranes up: the old scene sinks back and away, the new one rises from depth | hook, quote, image and anything else (alternating with slide) |
| `push` | vertical push: the old scene is pushed up and stays visible until the new one, arriving from below, fills the page | list, steps |
| `slide` | sideways parallax slide ("the other side") | compare |
| `zoom` | dolly through the old scene into the new one | stat, cta (big reveals) |
| `wipe` | a yellow sign with an ink leading edge sweeps across and uncovers the next scene | bars, salary (data) |
| `flap` | departure-board slats turn shut and open again | jobs |
| `crossDissolve` | the old scene melts into the next one along a wide soft edge | only when asked for: calm changes, time passing |
| `smashCut` | a short breath, then the camera is pulled back at once | only when asked for: a surprise; one per video |

Each transition is one camera move: both halves use `EASE.cine`, the old scene stays solid until the new
one's own content starts to appear (never an empty frame), and a short blur peaks mid-move and is exactly zero at rest.
`Video.tsx` never uses the same transition twice in a row.

Every transition takes the `transition` of the props (0.9 s), centred on the scene's spoken word. CSS only (no WebGL), so renders stay fast.

### Seamless transitions (`src/kit/transitions-seamless.tsx`, shared parts in `seamlessTools.tsx`)

The cuts film editors hide: the eye follows one movement and does not see where scene A ends. They are **never picked
automatically**. A scene in `cues.json` asks for one with `"transition_in": "whipPan"` (any name from both tables
works); `maskReveal` also reads `"transition_shape": "stamp"`. One or two per video, where the picture gives a reason.
Each has a demo scene in `src/demo-props.json` (compositions `Short` and `Long`).

| Name | What you see | Good for |
|---|---|---|
| `matchMorph` | the hero object flies into the place of the next scene's hero object and becomes it | two scenes that both have an `icon`: the same thing seen in a new way |
| `zoomThrough` | the camera dives into the middle of A and comes out in B | "let's look closer" |
| `maskReveal` | B opens inside a shape: `circle` (default), `stamp`, `pin`, `house`, `keyhole` | stamp = offices and papers, pin = places, house = renting, keyhole = moving in |
| `whipPan` / `whipTilt` | the camera is thrown sideways / upwards, with real directional blur | speed, a quick "and then" |
| `lightSweep` | warm light passes diagonally, the scenes swap under it | good news, a new morning |
| `cameraRoll` | the camera rolls a quarter turn | things turn around |
| `tramPass` | a tram drives past close to the camera, the cut is behind it | cities, commuting, arriving |
| `paperStorm` | forms, letters and tickets blow past the camera | bureaucracy, applications |
| `pagePeel` | A is peeled off like the top sheet of a pad | next step, next day |
| `ticketTear` | A is torn in two | a myth, an old rule, "forget that" |
| `doorsOpen` | A is on two tram doors that slide apart | welcome, opening up |
| `cubeTurn` | the scenes are two sides of a box | the other side of the same thing |
| `mapFold` | A folds up like a road map while B unfolds | travel, moving, regions |
| `rackFocus` | the lens lets go of A and finds B; large words can be read all the time | a detail matters |
| `inkSpread` | a drop of ink runs over the page | signing, contracts |
| `rollerPaint` | a paint roller rolls B on | flat, renovating, a fresh start |
| `routeGrow` | a tram line draws itself and widens until it is the next scene | commuting, "the way to ..." |
| `mapHop` | A shrinks into a map pin, a route runs to the next pin, that one opens as B | from one city to another |
| `sheetToss` | A turns out to be a sheet of paper and is thrown away | "that was the old way", next page |

Sixteen more with a thing from daily life in the picture (`src/kit/transitions-world.tsx`). They are the loudest ones:
one per video.

| Name | What you see | Good for |
|---|---|---|
| `stampSlam` | a giant wooden office stamp comes down on A and lifts off B | approved, visa, Anmeldung |
| `cloudDive` | the camera flies through clouds | flying in, a big topic change |
| `phoneSwipe` | A is on a phone (a tablet on 16:9), one swipe, and we are in B | apps, the website, job alerts |
| `rollerShutter` | a roller shutter comes down over A and goes up on B | closing times, shops, evening and morning |
| `unzip` | a zip opens the picture from top to bottom | packing, "what is inside" |
| `floorDown` | down through the ceiling of a house (boards, beams, pipe) into the next room | flats, housing |
| `bookTurn` | A and B are pages of a book | learning German, studying |
| `dialTurn` | one dial turns a third round and opens, B stands still inside it | bank, blocked account, solving something |
| `lensPass` | a magnifying glass slides in, shows B and takes over | job search, details |
| `foamRise` | a glass is filled past the camera | after work, social life |
| `leafStorm` | autumn leaves blow past | seasons, winter semester |
| `movingVan` | a removal van (UMZUG) drives past | moving |
| `craneLift` | a crane lifts A away on its hook | building jobs, "take this away" |
| `paperPlane` | A folds itself into a paper plane and flies off | sent, off you go |
| `mailAway` | A slips into an envelope and is posted | applications, letters from offices |
| `jigsaw` | B is laid piece by piece | putting the parts together. The slowest to render |

Twelve more things that turn, roll, fall and open (`src/kit/transitions-things.tsx`), one per video as well.

| Name | What you see | Good for |
|---|---|---|
| `calendarFlip` | one sheet of a wall calendar turns up over its rings, B lies under it | time passes, deadlines |
| `windowOpen` | A is on two window wings that swing open | flats, a fresh start |
| `newsSpin` | B comes spinning in on the front page of a newspaper | news, a new rule |
| `scissorCut` | scissors cut A in two, the lower half falls | cutting costs, taxes, an old rule |
| `dominoes` | A stands on dominoes that knock each other over | one thing leads to another |
| `curtain` | a stage curtain closes over A and opens on B | a big reveal |
| `coinRoll` / `gearRoll` | a giant coin / gear wheel rolls through the picture | salary / engineering jobs |
| `carWiper` | rain runs over A, one sweep of the wiper and we see B | driving, weather, "now it gets clear" |
| `wallpaper` | B is rolled down the wall strip by strip | flat, renovating |
| `coinFlood` | coins pour past the camera | salary, savings |
| `luggageBelt` | suitcases go by on an airport belt | arriving in Germany |

How they work, and what to keep when adding one:

- Scenes are transparent, so B never hides A: A is always clipped with exactly the opposite shape. Background and
  brand mark stay outside and never move.
- Under a hidden cut the next scene is seen from the middle on. `Video.tsx` therefore starts its content
  `SEAMLESS_LEAD` (34) ticks earlier, and that of the other transitions `SCENE_LEAD` (20) ticks; items still land on their spoken word.
- Motion blur follows the shutter in `clock.tsx`: 0.9 of the way moved in one frame (`smearOf`). Straight moves use an SVG blur along
  one axis (`DirectionalBlur`), turns and zooms average 8 moments (`Smear`). Both are off in slow frames and at rest.
- Checked for every one on both formats: no empty frame, and over a quarter of the frame at most 6 changes between
  light and dark, which is the most that is allowed (WCAG 2.3.1: three flashes in a second). Five reach it: `movingVan`,
  `calendarFlip`, `coinRoll` and `gearRoll` on Shorts, `luggageBelt` on 16:9; `tramPass` has 5. Use one of them per video,
  and never two loud ones within a second.
- `matchMorph` finds the objects through `data-scene-object` (set by `SceneObject`). A scene without one lets the other
  object grow out of, or shrink into, the middle.

## VFX (`src/kit/VFX.tsx`)

Effects made in code only: no footage, no overlays. Every one takes `start` (frame of the scene), `intensity` (1 = as
designed, 0 = off) and `lite` (the cheap version). `"vfx": "full" | "lite" | "off"` in the video props switches the whole video.

| Effect | Own props | When to use |
|---|---|---|
| `MotionTrail` | `width`, `height`, `kind` (`blur` / `trail`), `duration` (12), `samples` (5) | ONE object that flies in fast. Draws it `samples` + 1 times, so only while it moves. The object inside must read the frame itself |
| `Particles` | `preset`, `duration`, `count`, `seed`, `origin` | `coins` money, `confetti` something achieved, `paper` offices, `rain` `snow` weather and seasons, `dust` old or quiet things |
| `Glow` | `size`, `color` | a soft light behind one important object |
| `LensStreak` | `width`, `color` | one horizontal flare when something is revealed |
| `Shine` | `duration`, `repeatEvery` (at least 120), `radius`, `color` | a glint over a card or badge; put it last inside the card |
| `CameraShake` | `direction` (90 = downwards) | something heavy lands: the picture gives way softly and comes back (1 s). It no longer shakes |
| `HandheldDrift` | `seed` | a quiet scene that should feel filmed. Not together with `shake` |
| `DepthBlur` | - | a back layer goes soft and pale, so the object in front stands out |
| `Grain`, `Vignette` | - | on in every video, on the background only |
| `Shockwave` | `size`, `color`, `children` (the object, for the bent air) | a ring that swells away from where something landed (1.6 s) |
| `ImpactFlash` | `color` | one light that swells and dies away in 1.5 s, never above 20 %. On the light background use a colour: white cannot be seen |

More `Particles` presets (`src/kit/particleDrawings.tsx`): `leaves` autumn, winter semester; `petals` spring; `hearts` care jobs,
thanks; `notes` banknotes, salary; `balloons` birthday, anniversary; `bubbles` home, washing; `stars` night, wishes; `sparks`
welding, electricians.

Sixteen more effects (`src/kit/VFXMore.tsx`). The first six lie behind the whole scene, the others belong to the hero object:

| Effect | What you see | When to use |
|---|---|---|
| `SpeedLines` | comic lines rush in from the edges | urgent, fast, "now" |
| `Fireworks` | rockets climb and open in the brand colours | New Year, a record, a milestone |
| `GodRays` | sunbeams with dust from a corner | hope, a new start, calm |
| `Spotlight` | two stage lamps search and find the object | a winner, one name, one number |
| `WindGust` | curling wind lines with leaves | autumn, change, moving |
| `Fog` | banks of mist along the lower edge | unclear rules, early shift |
| `ComicBurst` | a comic star with printing dots behind the object | "wow", a price |
| `Radar` | a radar screen searches behind the object | job search |
| `InkSplash` | ink hits the paper behind the object | contracts, signing, creative jobs |
| `Flames` | flames lick up behind the object | in demand, kitchen jobs |
| `SmokePuff` | dust at the foot when the object lands | heavy things |
| `Lightning` | electricity crawls round the object | electricians, power, IT |
| `Orbit` | four small things circle round the object | "everything around ...", benefits |
| `Scan` | a scanner reads the object and says yes | "we check every ad", ID, documents |
| `Viewfinder` | a camera focus frame hunts, finds, turns green | "look here", photos |
| `Reflection` | the object stands on a polished floor | cars, phones, elegant things |

**Scenery** (`src/kit/VFXScenery.tsx`) moves along the lower edge, where a Short has empty room, and never stops:

| Effect | What you see | When to use |
|---|---|---|
| `Skyline` | a German town passes, the lights go on | city jobs, renting |
| `TrainView` | hills, wind turbines, villages and poles seen from a train | commuting, travelling |
| `Autobahn` | traffic both ways and the blue signs | driving, licence |
| `Harbour` | cranes load, a container ship, seagulls | logistics, export, Hamburg |
| `Alps` | snowy mountains, a cable car, firs, huts | Bavaria, winter jobs |
| `ChristmasMarket` | stalls, tree, coloured lamps, snow | December, seasonal jobs |
| `Forest` | trees pass, light falls in, a signpost | free time, nature |
| `Sky` | clouds, birds, an airliner with its trail (whole height) | flying in, a new start |
| `Bunting` | pennants across the top | opening, celebration |
| `FairyLights` | warm lamps across the top go on | evening, comfort |

**Marks and small stories round the object** (`src/kit/VFXMarks.tsx`):

| Effect | What you see | When to use |
|---|---|---|
| `MarkerCircle`, `MarkerArrows`, `MarkerRays` | someone draws with a red marker | "look at this", "ta-da" |
| `ClockSpin` | a big clock races through five hours and brakes | deadlines, waiting |
| `GearWorks` | three meshing gears behind the object | engineering, how it works |
| `Blueprint` | a technical drawing builds up behind it | planning, building |
| `GrowArrow` | bars grow, an arrow climbs over them | rising pay, more jobs |
| `ShieldDome` | a glass dome closes, things bounce off | insurance, rights |
| `QuestionMarks` | question marks rise and pop | "but how?" |
| `NotificationPop` | messages, ticks, hearts pop up | replies, job alerts |
| `Steam` | steam curls up | coffee, food, a hot topic |
| `NewSticker` | a sticker is slapped on; `text` (default `NEU`) | new things |

**Computed from nature** (`src/kit/VFXNatureA.tsx`; the calculations lie in `natureAMotion.ts` (ink), `burnMotion.ts`,
`frostMotion.ts`, `crumpleMotion.ts`, `sparkMotion.ts`). They need time: give the scene 4.5 seconds or more. All of them stay clear of the brand
mark and end above the text; next to a small object they are drawn smaller for that.

| Effect | What you see | When to use | Own props |
|---|---|---|---|
| `InkWater` | ink drops sink into water, open into umbrellas, break into 4-6 smaller ones, dissolve; heavy ones sink past the words on both sides and spread as a dark layer on the floor | something spreads, creative jobs, "one drop at a time" | `color`, `dark` |
| `PaperBurn` + `PaperAsh` | a sheet behind the object burns away from a corner: glowing edge, brown rim, flames; ash and embers fall beside the words and gather low in the picture | old rules, a contract ends, debts, going paperless | - |
| `Frost` | ice flowers grow in from all edges with branches at 60°, single faces glint; object and text stay clear | winter, cold, "frozen" | - |
| `PaperCrumple` | a printed sheet is squeezed into a ball in three goes, drops beside the object and jumps | a rejected application, "forget that rule" | `isOpening` |
| `PaperOpen` | the other way round: a paper ball falls in, jumps up and unfolds behind the object | a second chance, news, "look what we found" | - |
| `GrinderSparks` / `GrinderFloor` | a cut-off saw on a steel beam throws sparks: they slow down in the air, burst, jump on the floor. On a Short under the words, on 16:9 beside the object | trades, metal, hard work | - |

**Nature by the book** (`src/kit/VFXNatureB.tsx`, laws and numbers in one motion file each): computed, not drawn by eye. They need
about 5 seconds to tell their story; a longer scene ends calmly or goes on.

| Effect | What you see | When to use |
|---|---|---|
| `IronFilings` | filings strewn round the object, a bar magnet slides in behind it, taps on the sheet: the field lines appear, then follow the turning magnet | attraction, "what draws people here", networks, physics and engineering |
| `SmokeRing` | firm smoke rings rise round the object from its foot to its shoulders, one after the other: they roll, widen, get wavy and dissolve; half behind it, half in front | a statement that should hang in the air, trains and kitchens, "ta-da" without noise |
| `Chladni` | sand on a metal plate runs to the lines that stand still and finds new ones with every tone (1479 to 4543 Hz). Two plates on 16:9 | sound, music, languages, order out of chaos, science jobs |
| `Whirlwind` | leaves lie on the ground, a small whirlwind wanders past behind the object, lifts them and dies, they flutter down | autumn, winter semester, a whirl of news, moving |
| `Ripples` | drops fall into a puddle, their rings cross and add up, a paper boat rides them; never stops | small cause, big effect; reach, rain, calm endings |

**With the object** (`src/kit/VFXPlay.tsx`, one motion file each: `silkMotion.ts`, `shatterMotion.ts`, `grainMotion.ts`, `prismMotion.ts`,
`waveMotion.ts`): the object is covered, revealed, built, coloured or lifted. They get the object as their child and decide
when it is seen, so they go round `SceneObject` (props `name`, `start`, `size`; see `PLAY_FX` in Scenes.tsx). Give the scene 5 to 7 seconds.

| Effect | What you see | When to use |
|---|---|---|
| `SilkReveal` | a red silk cloth with gold fringe lies over the object, takes its shape; a cord with a tassel pulls it off, it slides over the top, billows and is gone after 3 seconds | "here it is": a new feature, a launch, a surprise |
| `GlassShatter` | the object is a blur behind frosted glass; a steel ball hits, rays and cross cracks run, the pane comes down in 180 pieces that break again, tip over and lie still | a barrier falls, "finally clear", breakthrough |
| `ParticleForm` | about 2,700 coloured grains swirl in like water round a drain and build a sand picture of the object; a gust strips it and the object stands there | something is built step by step, data, many small things make one |
| `Prism` | white light meets a glass prism on a turntable and opens into the true colours; the fan wanders over the grey object and gives it its colours | variety, "all in one", creative and science jobs, from grey to colourful |
| `WaveBreak` | the object stands on the beach below the words; a sea wave rolls in, curls round a tube of air, breaks over its foot, lifts it, runs up the sand and pours back as foam | a fresh start, summer, "a wave of ...", moving to the coast |

`SilkReveal` and `ParticleForm` know the outline and the colours of every object from `src/kit/objectShapes.json`. Run
`node tools/buildObjectShapes.mjs` after adding objects; one that is missing there counts as a blue disc.

**On without asking:** `Grain` + `Vignette` on the background; `CameraShake` when the stamp of `check` or `anmeldung` comes down.
Coins only come on request (`"vfx": "coins"`): they fall beside the words, roll along the lower edge and lie down there.

**On request:** a `hook`, `stat` or `quote` scene takes one effect by name: `"vfx": "confetti"`. Names: `coins confetti rain
snow dust paper leaves petals hearts notes balloons bubbles stars sparks glow streak shake handheld depthBlur shockwave flash
motionBlur trail grain vignette speedLines fireworks godRays spotlight windGust fog comicBurst radar inkSplash flames smokePuff
lightning orbit scan viewfinder reflection skyline trainView autobahn harbour alps christmasMarket forest sky bunting
fairyLights markerCircle markerArrows markerRays clockSpin gearWorks blueprint growArrow shieldDome questionMarks
notificationPop steam newSticker inkWater paperBurn frost paperCrumple paperOpen grinderSparks ironFilings
smokeRing chladni whirlwind ripples silkReveal glassShatter particleForm prism waveBreak`, plus `shine` on a
`quote` with `by`. `list`, `steps`, `jobs`, `compare`, `bars`, `salary` and `cta` take the ones that lie behind the scene. `depthBlur` reads `"vfx_back"` (an object name, default
`berlin`). `"none"` switches off the scene's own effects. Demos: 80 scenes with a `vfx` field in `src/demo-props.json`.

Rules when adding one:

- **Text is never blurred or covered.** Particles, glows, flashes and grain lie before the text in the page, so text is
  drawn over them. Only `Shine` crosses text, and never stronger than 40 % (contrast stays at 4.8 : 1).
- **A scene effect gets `zone`** (`src/kit/textZone.ts`): where the words and the object of this scene stand, in pixels, measured from the page by `FitBox`
  (it may come one render later, so never keep the first one). What falls
  or flies must go past the words on their left and right, or stay under them. An object effect gets `room`: the free units
  above the object up to the brand mark. If an object effect reaches further than there is room, object and effect are drawn smaller
  together (`Roomy` in Scenes.tsx, `fxReach.json`). An effect may have two parts with one name (in `SCENE_FX` and in `OBJECT_FX`).
  `fxLists.ts` holds three more lists: `TIGHT_FX` (drawn a little smaller below the site name), `MELTING_FX` (thrown things melt away in
  front of it) and `MIST_FX` (in 16:9 a soft mist keeps the words readable where the ground lies behind them).
- **Check it with `node tools/checkCover.mjs name [--long]`:** a hook with a flap board, a hook, a quote and a stat, at four moments, compared with
  the same page without the effect. Words up to 4.5 % and round up to 8.5 % are only half-pixel noise of the letters.
- The background is almost white and light cannot be added to white: glows and flares are tinted, in normal blending.
- Nothing flashes more than once a second.
- **Blur only with `softBlur(px)` / `blurOf(px)`** (`src/kit/softBlur.tsx`), never `filter: "blur(...)"` for a blur that changes: the
  browser rounds that one to whole pixels (nothing below 0.8 px, then 1.4, 1.9, 2.4 ...), so focus snaps in one frame.
- **What makes a frame slow is not your code (about 5 ms) but the layers Chrome builds.** No `<canvas>` on the page (each is a layer; draw into one
  off the page and show it as `<Img>`), no `will-change` or 3-D transforms inside an effect, no SVG filter over a large area that has to be worked out every
  frame. Measure with `node tools/measureCost.mjs name`; aim for 1.3 or less.
  Two habits help most (`packs/layerTools.tsx`): put `LayerFloor` first into a group with `opacity` < 1 whose pieces stand far apart, and use `CutOut`
  instead of a `clipPath`, which makes Chrome paint the whole page twice.
- Same input, same picture: `random(seed)` with a seed per piece, never `Math.random()` and never the frame in the seed.
- Movement is real: free fall for coins, air drag and tumbling for paper, streaks as long as the shutter is open.
- Expensive, so don't: `backdrop-filter`, live `feTurbulence`, one filter per particle.

<!-- packs:start -->
## Effect packs (`src/kit/packs/`)

A scene asks for one by name, like every other effect: `"vfx": "eclipse"`. Each tells a small story of 5 to 11 seconds that fits a headline, uses the
lower part of a Short and keeps clear of the words and the logo. One per scene, a different one each time. Hints on objects and lengths: `PackNN.md`.

**Water** (pack 01)

| Effect | What you see | When to use |
|---|---|---|
| `splashCrown` | the object lands in water: a crown of water rises round it, with fingers that throw off drops; the drops fall past the words into a pool in the lower page, which drips on for ever: two small crowns, their rings meet and a jet stands up. Two side puddles on 16:9 | an entrance, "make a splash", a first day, something that has an effect |
| `meltingIce` | the object is frozen into a block of ice: it cracks, two corners break off, fall past the words and slide over the lower page, water runs down, the ice melts to a pool, and snowdrops come up on a bank of grass | a thaw: "the hiring freeze is over", winter to spring, something gets moving again, a locked account opened |
| `rainWindow` | the page is a misted window: the place for the words is wiped free, the mist clears round the object, drops run down in crooked ways and swallow others, a finger draws a sun and a rising arrow; rain goes on for ever. A strong cool colour over the whole page | rainy days, home office, evenings, staying in and applying, autumn |
| `waterfall` | a river comes over the edge between two mossy boulders and falls behind the object on its shelf of rock; foam boils up, the water runs off at both ends past the words into a pool, where a salmon leaps. Never stops | going up against the stream, careers, energy, hydro power, nature and holidays |
| `bubbleColumn` | the page fills with water; a shell on the sandy ground opens again and again and lets bubbles go: they swing upwards, part before the words, close round the object to one big quivering bubble that breaks up into many. Never stops | something keeps coming up, new jobs, ideas, "take a deep breath", a protected place, holidays, the sea |

**Sky** (pack 02)

| Effect | What you see | When to use |
|---|---|---|
| `aurora` | northern lights hang round the object: a quiet green arc, a surge of light runs along it, big folds with a pink hem, then slow patches; below, a winter night with mountains, a hut and a lake that mirrors them | winter, the north, "work where others go on holiday", a wow without noise |
| `hailstorm` | an umbrella springs open over the object, hail dents its cloth, jumps off, piles up beside a pot of tulips; a giant stone cracks open and shows its rings, then the sun melts it all | insurance, protection, notice periods, "you are covered" |
| `rainbowArc` | a shower falls on the object, its cloud opens in two and each half draws one side of the rainbow while it slides down to the foot of it; drops change colour on their way through the bow, a pond mirrors it, ducks cross | the reward after hard work, approval, good news, April weather |
| `sunriseGlow` | the sun rises over the sea behind the object: green flash, flat red disc, foot on the water, clouds lit from below, rays, glitter on the waves, a sailing boat | a new start, the first day, morning, hope |
| `tornado` | the object stands in the calm eye of a tornado: papers, folders and a chair fly round it, a tree, a windsock and a bale in the fields below feel the wind; then it dies as a rope and everything falls | paperwork chaos, "stay calm", rule changes, stress |

**Light** (pack 03)

| Effect | What you see | When to use |
|---|---|---|
| `neonSign` | hot glass is bent round the object into a big arrow with stars, on a board cut to its shape and held by chains; the switch is thrown, the gas lights up from both ends, bulbs run, moths come, a puddle on the cobbles mirrors it all | "now hiring", opening, "look here", evening and restaurant jobs |
| `roseWindow` | a rose window is set together pane by pane behind the object; the sun wanders past behind it and its coloured picture slides over a round stone floor, a cloud passes once | culture, Cologne and old towns, hope, "in a new light", calm endings, December |
| `lightTrails` | night traffic in one long exposure: a road loops round the object on pillars, a second one winds towards us; every car leaves white, red, amber or blue lines until both are rivers of light | night shift, commuting, driving, logistics, city life, speed |
| `caustics` | sunlight in a pool: a net of light runs over the tiles and a second one dances round the object; a swim ring drops in and its waves bend everything | summer, holidays, free time, swimming pool and hotel jobs, calm |
| `mirrorBall` | a mirror ball rises on a small stage, three coloured lamps go on, it starts to turn: spots of light wander over page and object | first salary, party, end of work, anniversary, "you got the job" |

**Cloth and paper** (pack 04)

| Effect | What you see | When to use |
|---|---|---|
| `ribbonWrap` | a satin ribbon runs off its spool on the gift table, up the side of the page and twice round the object; scissors cut it, the ring closes and a bow with a tag "Für dich" opens. Needs 6.3 s | a good offer, benefits, a present, "this is for you" |
| `curtainOpen` | a velvet curtain hides the object, is drawn open with a swinging hem and tied back; lamps find the object, their light falls on the theatre seats below. The object is hidden for the first 1.6 s | a reveal, "here it is", the winner, a new feature |
| `waxSeal` | red wax is melted over a candle, poured onto the object over two ribbon ends, stamped and cools to a raised seal; candle, stamp and letters stand on the desk below. Needs 7 s | a signed contract, official papers, "accepted", promises. Objects with a calm middle: mail, contract |
| `origamiFold` | a printed square of paper is folded to a crane as in a folding book, two smaller ones follow; they beat their wings, fly up past the text and circle the object for ever. Needs 7.8 s | step by step, learning, degrees, patience, small things become big |
| `paperStreamers` | paper rolls fall unrolling from the top, curl up, others are thrown behind and in front of the object; dots jump on the dance floor | probation passed, birthday, New Year, carnival, a first day |

**Energy** (pack 05)

| Effect | What you see | When to use |
|---|---|---|
| `plasmaDome` | the object stands under a glass bell; a knife switch falls, filaments of plasma climb the glass round it, five gas tubes on a lab bench below light up without a wire, then an earthed brass ball swings in and draws all the lightning to itself | electricians, engineers, science, power, "full of energy" |
| `gridShock` | the coil under the object loads and strikes, the shock runs down two cables beside the words into a net of cords and throws rings of colour through it, each stronger than the last: marbles jump, lamps on a power line flare, and house after house in the sleeping town behind it gets its light | impact, "one thing changes everything", networks, big news |
| `ferrofluid` | black oil full of iron round the object and in a dish below: the magnets go on, it breaks up into rows of shining spikes and climbs an iron spiral, nuts, a key and a paper clip fly to it, then a wave runs round for ever | attraction, "employers come to you", research, technology |
| `hologram` | a plate projects the object layer by layer as blue light while a small town is written on a table below; then an orange ring makes both real from the top down | plans that come true, new city, digital, IT, "make it real" |
| `windUp` | a key winds the big mainspring of a clockwork behind the object, click by click; let go, the object jumps, the balance swings and three tin toys run along a ruler until their energy is gone; then it is wound again | motivation, a new week, first day, time, energy |

**Space** (pack 06)

| Effect | What you see | When to use |
|---|---|---|
| `eclipse` | the moon slides over the sun behind the object: crescent, beads of light, diamond ring, then the corona in a dusk that is orange all round; in the land below a telescope throws the crescent on a white disc, small crescents lie under the tree, birds go to roost, flowers close, the lamp goes on, then it is day again (needs 9 s) | a rare chance, "do not miss it", a date that comes once, finding a flat |
| `planetRings` | an icy moon sinks towards a planet behind the object, is torn open by the tides and spreads into rings that pass in front of the object; a lander watches from a world of ice and geysers | "every piece falls into place", order out of chaos, moving, building a life |
| `starWarp` | the round window of a ship opens behind the object, the lever goes forward, stars become coloured streaks, a blue planet grows out of a point; on the panel the speed climbs, the days run down to 0, coffee floats out of its glass | a jump ahead, deadlines, "fast forward to ...", arriving |
| `meteorShower` | a comet passes behind the object and loses stones; they burn up over Europe at night, and the biggest one makes the lights of Germany shine gold | wishes, jobs all over Germany, "it lands here", a big announcement |
| `constellation` | an old star atlas opens under the words; its brightest stars leave the charts, fly up beside the words and join to a line round the object, which fills with night | connecting the dots, finding one's way, plans, networks |

**Thick liquids** (pack 07)

| Effect | What you see | When to use |
|---|---|---|
| `liquidMetal` | the object lands in a pool of liquid metal that mirrors sky, horizon and ground; drops leave its rim, fall past the words, roll together to a quivering ball that stands up as €, tick, arrow and heart, each pair of new drops makes the next sign. Never stops; on 16:9 one sign on each side | pay, "turn X into Y", something takes shape, a goal reached |
| `honeyDrip` | the object stands on a shelf of honeycomb and presses the honey out: lobes over the edge, two strands past the words that wind up in coils and fill a big comb cell by cell until the bees put lids on; one bee dances the figure of eight. On 16:9 a comb on each side, fed from the top | perks and benefits, saving bit by bit, teamwork, "sweet deal", spring |
| `lavaLamp` | the object stands inside a giant lava lamp: the switch tips, the bulb warms the wax, lumps let go, squeeze past the words along the glass, cool down at the top and sink again. Never stops; two slim lamps on 16:9 | evenings, free time, work-life balance, flat and home, "take it easy", ideas that rise |
| `paintMarble` | marbled paint: drops fall round the object and on the lower page and spread to rings, a stylus draws the rings behind the object to a flower, a comb feathers the lower page; the words stand in a clear opening that no paint can enter. Very colourful, over the whole page | creative and design jobs, variety, many cultures, "find your own pattern" |
| `oilFilm` | rain fills the hollows of a cobbled German street, drops of oil spread on the dark water in the real rainbow colours of a thin film, whirls and raindrops bend the rings, a leaf floats by | grey days, rain, city life, "look closer", mechanics and chemistry, something ordinary turns out beautiful |

**Plants** (pack 08)

| Effect | What you see | When to use |
|---|---|---|
| `flowerBloom` | a water lily bud closes round the object, the green sepals fold down, the petals open one after the other and the object stands in the golden heart, pollen rises; the page below becomes a pond: leaves unfold, three small lilies come up and open, dew from the big petals makes rings | "opens up", a new life, a new home, spring, something that has been waiting is ready now |
| `vineGrow` | a watering can waters a clay pot; two shoots of a morning glory climb past the words (on 16:9 up canes and along a cord), wind round the object in front and behind, unfold their leaves and open blue and pink flowers; a ladybird walks up | growth: a career, savings, a skill, a company; "it takes a little time" |
| `grassWind` | a meadow with poppies, cornflowers, daisies and rye grows in the lower page, the object stands on a piece of the same meadow; gusts run over it in bright waves, bend everything, tear off petals. Never stops | summer, cycling, free time, fresh wind, change, life in the country |
| `dandelion` | a dandelion blooms, closes and opens as a ball of seeds next to a second one; gusts carry the seeds past the words to the object, some land beside it, take root and bloom; a snail crosses the lawn | sending out applications, spreading the word, many small tries and one takes root, moving far away |
| `autumnTree` | a tree grows up the side of the page, holds the object on one limb and roofs it with another; the leaves come, turn yellow and red and fall on the limb and on a heap, out of which a hedgehog looks | autumn, the start of term, settling in, a home, time passes. For `quote` and `hook` scenes without a flap board: there the scene knows where the object stands |

**Heat** (pack 09)

| Effect | What you see | When to use |
|---|---|---|
| `candleRing` | one match is struck on its box in the lower page, climbs past the words, goes round the object from wick to wick (nine candles, those behind it too), lights three big candles below and is shaken out; wax runs, then draughts go through all flames for ever. 16:9: big candles in both lower corners | "one yes changes everything", a home, warmth, patience, winter evenings |
| `emberRise` | a spark falls from the object and lights a camp fire in the lower page; bread on sticks turns brown, a log breaks, and hundreds of embers rise, part before the words and whirl round the object until they are ash. 16:9: two fire bowls beside the object, their embers meet over it. Burns for ever | "one spark is enough", networks, team spirit, evenings, a chat that leads to more |
| `volcano` | the page is cut open: under the words lies a chamber of molten rock, it climbs through two cracks beside them, piles up a volcano behind the object and erupts for ever; every burst is a gas bubble that was seen coming. Bombs, ash cloud, lava on the slopes. Best with an object that is not higher than 150 units, so that the crater stays free | quiet work and a big moment, breakthroughs, big news, pressure that builds up |
| `sparklerDraw` | a sparkler comes out of its jar, catches fire at a tea light and draws one long line of light: past the words, in loops round the object, and a lucky clover below (16:9: a star and a clover beside it); the burnt wire hisses in a glass of water, the line goes on twinkling | New Year, birthdays, good luck, a contract signed, a milestone |
| `thermalRise` | the sun warms a ploughed field in the lower page; warm air shimmers, comes loose, passes the words and winds up round the object, a glider and three storks circle in it up to the cloud that grows at its top; the windsock shows the air streaming in. Goes on for ever | support that lifts you, training, a career that takes off, summer, travelling |

**Data** (pack 10)

| Effect | What you see | When to use |
|---|---|---|
| `circuitTrace` | the page is a white circuit board, the object stands on its pin strip: copper traces grow, parts fall into place and are soldered, the switch goes over, but the current stops at a gap; a chip marked SKILL drops in, the loop closes, lamps light up one after another, a small fan starts, the display counts and stops at "JObS" | skills, German courses, "the missing piece", requirements |
| `networkPulse` | pole after pole is set up from a far village to the object, wires swing, swallows settle on them; then JOB runs along the whole line in Morse code, the birds hop, and the yellow phone box at its end rings | networking, contacts, being reached, messages from employers |
| `serverLights` | a server rack rolls in with a cat asleep on it, units are pushed in, the plug goes into the wall, lamps wake up, cables climb to a router under the object; one disk fails, is swapped and filled again while everything goes on | "online day and night", job portals, reliability, IT jobs |
| `dataRain` | seventy years of data carriers in their real sizes rain past the object and pile up (punched cards that say ENGLISH JOBS IN GERMANY in card code, tape, floppies, cassettes, discs, disks, memory cards); a small stick lands on top and all of it streams as zeros and ones into the object | digital copies of documents, uploads, "keep your papers safe", archives |
| `codeTyping` | a German teleprinter types 10 PRINT HALLO 20 GOTO 10, its tape is punched in the real five-unit code, climbs the page and winds round the object twice, low at its foot and high at its top, so that its middle stays free; chads fall into their box; it types on for ever | IT jobs, coding, applications, "write it down" (`object`: the tape passes in front of the object) |

**Celebration** (pack 11)

| Effect | What you see | When to use |
|---|---|---|
| `partyPoppers` | three weights count down 3, 2, 1 and pull three party poppers on a table with a cake and presents; folded paper fans fly past the words like arrows and open to a wreath of rosettes round the object | "3, 2, 1", a new job, an opening, a birthday, an anniversary |
| `skyLanterns` | night falls on a lake with a village; lanterns with wishes (JOB, VISUM, TEAM ...) fill on a jetty and in a boat, rise past the words and get small in the distance; a great lantern fills behind the object, so the object is the wish it carries. Never stops. A dream picture only: letting real sky lanterns fly is forbidden in nearly all of Germany and selling them is too, so never use it for tips on what to do | wishes, big plans, hope, New Year, calm endings |
| `confettiCannon` | a circus cannon fires confetti, a stopwatch stops the world: we walk round the cloud that hangs round the object, everything runs back into the barrel and out again. Needs 8.7 s | "remember this moment", graduation, a first day, a milestone |
| `corkPop` | a bottle in a tub of ice is opened: the wire is turned off, the cork creeps, pops, bounces off the edge of the page, flies over the object and falls on a hotel bell; foam runs down, the cap runs down on its rim. The label says 0,0 % | a signed contract, "done", an offer accepted |
| `medalDrop` | an old screw press strikes a medal, a spring throws it past the words, its ribbon in black, red and gold slips over the object and the medal swings and gleams; on a Short the press goes on with silver and bronze | "you earned it", probation passed, ranking, recognition of a qualification |

**Building** (pack 12)

| Effect | What you see | When to use |
|---|---|---|
| `brickAssemble` | bricks leap from their pallets past the words and build a stepped gable like in Lübeck round the object: piers, a wooden centring, the ring of the arch from both sides, keystone with a star, sandstone copings; the centring swings away, lanterns go on. In the yard below a mixer turns, sparrows come back when it is done. Needs 8 s | a new life, a home, building a career, "piece by piece" |
| `craneDelivery` | a tower crane sets down a crate over the object, its walls fall open one by one, straw flies; then the hook goes down past the words and fetches a wreath with ribbons from a truck on the building site. The object is hidden for the first 1.7 s. Needs 8.3 s | "it has arrived": a job, a contract, a new feature, a flat; topping-out feast |
| `scaffoldRise` | two scaffold towers rise beside the object, a printed sheet ("Wir bauen um", we are rebuilding) rolls down over it; every knock behind it sends rubble down a long chute past the words into a skip, watched by a cat; the sheet goes up and the object shines. It is hidden from 3.2 s to 6.8 s. Needs 8.5 s | improving a CV or profile, renovation, new rules, before and after |
| `paintRoller` | a wall is masked with tape, a roller takes yellow paint from its tray and rolls lane after lane behind the object, a small one adds a blue stripe; the tape is pulled off and leaves a house (or arrow up) with sharp edges. Below an empty flat with moving boxes, ladder, radio. Needs 8.6 s | a new flat, a fresh start, a career change, "make it yours" |
| `tapeMeasure` | a steel tape runs up beside the words and round the object, a folding rule on the workbench turns into a house, a pencil notes width and height; the tape snaps back, its case jumps, the pencil writes "Passt!" (it fits) and the rule becomes a tick. Needs 9.7 s | "does it fit you?", requirements, sizes, comparing, checking twice |

**Traces of travel** (pack 13)

| Effect | What you see | When to use |
|---|---|---|
| `tireTracks` | fresh snow seen from above: a car with a whole flat on its roof drives round the object, its tread stays in the snow, then it backs into the one swept parking space between snowed-in cars; a crow flies off (needs 8.7 s) | finding a flat, arriving, moving house, "there is a place for you" |
| `trainSmoke` | a steam train stops at a small station above lit shops, the signal goes up, it leaves with the luggage; its smoke climbs beside the words and curls round the object as a cloud (needs 9.3 s) | next stop, connections, departure, on time, commuting |
| `contrailLoop` | a stunt plane takes off from an airfield, draws two rings of blue and yellow smoke round the object and lands again; the smoke breaks up into a chain of links (needs 9.3 s) | career take-off, a start, showing what you can do |
| `boatWake` | a parasail opens behind the object and carries it on a swing seat; its line goes down beside the words to a motor boat whose wake fills a lake with mountains, sails, buoys and ducks | make waves, being pulled up, holidays, summer, a new life |
| `bikeLights` | a bicycle wheel behind the object paints a small town with the lamps in its spokes; below, on a river path at night, bicycles pass and only the lines of their lights stay | cycling to work, night shift, commuting, city life |

**Kitchen** (pack 14)

| Effect | What you see | When to use |
|---|---|---|
| `toastPop` | bread gets brown in a long-slot toaster while the giant slice behind the object toasts with it; at the pop four slices with burnt-in signs (briefcase, letter, house, tick) fly over into the rack beside the job pages, the object jumps, butter melts and runs down | morning, new jobs every day, alerts, "ready" |
| `flourCloud` | a spring throws the object into flour: a thick cloud rolls out, and when it has gone, white rays stand on the slate behind it; below a mixer makes dough, a shaken sieve dusts a rye loaf through a cut-out plate that lifts off and leaves a house with a heart | arriving, first impression, leaving a mark, crafts, bakers |
| `milkInCoffee` | the object stands on a big cup seen from above, drops of milk fall in and two whisks draw them out to spirals; below two jugs on rails pour a leaf and a heart into two cups | colleagues, breaks, team, settling in, "the right mix" |
| `saltShake` | shakers on arms salt and pepper the object until it sneezes; below a spring scale counts exactly "1 PINCH" of crystals, throws them across into a glass pot, and the water boils up | courage, small extras, tips, "the missing ingredient" |
| `noodleSwirl` | a press lets noodles down to the turning plate under the object, they wind a nest round it, cheese and basil follow; below letters fall into a soup and find together to HALLO, a fork on a motor winds up spaghetti | learning German, step by step, patience, canteen, lunch break |

**Music** (pack 15)

| Effect | What you see | When to use |
|---|---|---|
| `organStops` | a pipe organ is built round the object, stop by stop: bellows breathe in the lower page, the knobs of the console come out by themselves and each one brings its rank (tin pipes, mixture, trumpets, a turning star with bells); keys go down, pipes that sound glow and show the swinging air. Plays a chorale for ever. 16:9: a whole front of pipes, bellows left, console right | "pull out all the stops", an application with full force, tradition, craft, step by step to something big |
| `bellTower` | two bells (16:9: four) swing in a timber frame over the object, their ropes dance down past the words; rings of sound run over a sleeping old town, and where they arrive the shutters fly open and the light goes on. Pigeons take off and come back. Goes on for ever | good news, an acceptance, a new home, a start, reach |
| `inStep` | five metronomes (16:9: six) start one after the other on a board that rolls on tins; each writes its swing as a coloured line that runs past the words and round the object: first a tangle, after about seven seconds one striped ribbon with gold marks at every common beat | teams, onboarding, routine, "from chaos to rhythm", integration |
| `wireSong` | swallows land on five telephone wires over a flower meadow and are the notes of "Alle Vögel sind schon da"; what they sing rises past the words and settles on a staff that turns round the object, half behind and half in front. 16:9: the wires run behind the object. Goes on for ever | a new life, your own way, arriving, spring, languages, culture, travelling |
| `soundDesk` | the faders of a mixing desk go up by themselves (ENGLISH, CV, SKILLS, GERMAN, COURAGE); each wakes its part of an equalizer as high as the page, loudspeakers pump, a cactus and a mug hop on them; at last the master fader CHANCES goes to the top | "turn up your chances", skills that add up, IT and media jobs, energy |

**Physics toys** (pack 16)

| Effect | What you see | When to use |
|---|---|---|
| `slinkySteps` | a rainbow spring is thrown over the object, pours itself down beside the words and walks down an escalator; the stairs wake up and run against it, so it walks on for ever while a display counts its steps. The side of the escalator is open: steps, chain, motor | "one step at a time", patience, learning a language, keep going |
| `bouncingMarbles` | glass marbles roll over the object, slide down a pole and jump over tuned drums: the first two miss, each time a screw is turned, the third one flies through the ring to the goal, then all of them do. A board keeps count. Never stops. Needs 9.3 s | "try again", applications, exams, second chances, practice |
| `gyroscope` | a falling weight spins up a toy gyroscope, it walks round its tower and draws its nodding way in red, survives the knock of a hammer; beside the words a belt drives three rings that tumble round the object, which stays calm. Best with a compact object. Needs 8.7 s | balance, "stay calm", work and life, stability |
| `dominoRing` | two waves of dominoes run round the object and send off a ball, it starts a row in which every domino is bigger than the last; the biggest falls across a gorge and is the bridge to the sign JOB. Needs 9 s | small cause, big effect, the first step, one mail that changes everything |
| `pendulumWave` | eleven balls hang from a bent beam on strings of eleven lengths, two combs let them go in two rows; they run through zigzag, waves and one long curve until all meet in one line and a bell rings. A star of brass spokes behind the object shows the same swings: star, flower, circle. Never stops; the meeting comes after 8.3 s | teamwork, finding a rhythm, the first weeks in a job, patience pays |

**Minerals and sand** (pack 17)

| Effect | What you see | When to use |
|---|---|---|
| `geodeOpen` | a plain round stone hides the object; a geologist's hammer hits it three times, the front breaks off and the object stands in a hollow full of amethyst; the pieces fall past the words into a basalt quarry with the sign "Glück auf" and hit three more stones, which split and show yellow, blue and green crystals; a lizard runs off and comes back. The object is hidden for the first 1.9 s | "look inside", hidden talent, a strength nobody has seen, a surprise. Needs 5.3 s |
| `crystalGrow` | crystals from a kit: two threads hang from the pencil under the object into glasses with blue and yellow solution, the liquid climbs past the words, crystals start on the thread and grow to a big crown behind the object, blue and yellow meet as green; in the third glass the best crystal turns on its thread and a label counts day 1 to 30 | step by step, patience, learning, saving, a career that grows. Needs 5.7 s |
| `giantSnowflake` | a snow crystal grows round the object as the thermometer has it: plate at -2 °C, star at -15, plates on the tips at -11; five others, each of another kind, sink past the words onto dark velvet beside a microscope, a robin watches; snow lies down round the foot of the object | "no two are alike", CVs, your own way, winter, December. Needs 5.7 s |
| `saltFlat` | a salt lake dries out under the words: the water sinks into six-sided fields, the salt ridges grow, the ponds turn from turquoise to pink, heaps of salt stand in them; stepped salt cubes grow at the foot of the object, two flamingos fly up past the words, land beside it and bow to each other for ever | "worth your salt", pay, value, something that stays when the rest has gone, wide calm pictures. Needs 5.3 s |
| `sandDune` | the object is half buried; the wind takes the sand off it, a stream of sand falls beside the words, and in the desert below the big dune walks on and uncovers a signpost (JOBS, Hamburg, Berlin, München) and a chest full of papers; camels with luggage pass, a fennec comes out. The lower part of the object is covered at first | "uncover", the hidden job market, searching, a long way, patience. Needs 5.7 s |

**Animals** (pack 18)

| Effect | What you see | When to use |
|---|---|---|
| `butterflies` | the whole life of a swallowtail on one fennel stem under the words: the caterpillar walks up, ties itself on, becomes a chrysalis, sun and moon pass, it opens, the butterfly fills its wings, flies past the words and sits down on top of the object; eight others join it. A new caterpillar is already on its way | a career change, a new start, change that takes time, spring |
| `fireflies` | the object lies in the shade of a bush, below lie a wood and a meadow at night with an owl on a post; fireflies wander, five of them light an old lantern, the others fly up, sit down round the object and fall into one common beat that lights it up | job search, "no longer in the dark", help, a team that finds its rhythm, winter evenings |
| `fishSchool` | one small orange fish is alone in the sea under the words, big striped ones pass by, then a blue school comes and takes it along; the tide rises over the page (text stays clear) and the school swims round the object, half of it behind | schools and kindergarten, finding friends or a team, arriving, joining in |
| `geeseFormation` | two wild geese pick up the cords of a swing on which the object stands and carry it; under the words Germany passes by from the Alps over the Rhine and an old town to the lighthouse on the North Sea, while seven more geese find their V and change the leader | moving to Germany, relocation, a long way made together, teamwork, travelling |
| `beeTrails` | a swarm of bees hangs in an apple tree; scouts look at a boot, a nest box and the house (dashed trails), dance on the bunch for the house, then the whole swarm lets go, flies round it and moves in at the round window (made for `house`) | looking for a flat, moving in, word of mouth, deciding together |

**Money** (pack 19)

| Effect | What you see | When to use |
|---|---|---|
| `coinFountain` | a coin is tossed into a stone fountain; after a gurgle water and coins rise: a water bell carries the coin of the wish, two arcs leap up beside the object, fall past the words and splash into the basin, the object floats on its own jet in a dish; a pigeon on the rim moves over | wishes and plans, new year, a fresh start, "what if" |
| `banknoteWhirl` | a fan takes the month's pay out of a tin box, the notes fly up the edge of the page, whirl round the object in space and land in four envelopes: home, food, way to work, trip; each full one gets a tick | budget, what the pay is for, fixed costs, planning a month |
| `savingsJar` | the object stands in a big preserving jar that fills with coins until the last one runs round the rim; below a calendar loses a page a month, three coins roll down a sorting rail and each finds the gap of its size and the jar of its goal | saving, monthly habits, goals, patience, deposits |
| `coinTowerRise` | a dispenser on a gantry builds five towers of coins along a pencilled plan, a step higher each; with every step a big coin slides in under the object, which hops up on it; the last tower sways, then gets a flag (on 16:9 a room is furnished as well) | steps to a goal, a flat of one's own, moving up, progress |
| `priceTagRain` | price tags with signs (no amounts) rain on the object and jump off it, fall past the words and catch the thing they belong to on a shop conveyor; the scanner reads them, the till prints the list, at the end tick and open drawer | cost of living, shopping, first weeks, being prepared, insurance (umbrella) |

**Paperwork** (pack 20)

| Effect | What you see | When to use |
|---|---|---|
| `formsFly` | forms of all colours sit on telephone wires like swallows, get a fright, fly round the object as a swarm (behind it and in front of it) and home into a loft with a hole for each; lamps go on, a cat looks after them, and a small yellow note that overslept finds the last hole, the heart under the roof. Needs 10.8 s | registering, applications sent, "everything in its place", a home, arriving |
| `stampStorm` | rubber stamps ride a chairoplane (a stamp carousel), let go, bounce on an ink pad and print a wreath of real German desk words round the object; at last the object jumps and prints the big ring "Angekommen" itself. Needs 9.3 s | approved, visa, Anmeldung, many steps to one aim, "you have arrived" |
| `folderFan` | a peacock made of a ring binder walks through a castle park and spreads folders for feathers; the same fan, big and with tabs (CV, B.Sc., Deutsch B1 ...), opens behind the object; a hole punch is the fountain, and the hen answers with her own small fan. Needs 8.7 s | qualifications, CV, strengths, applications, "show what you can do" |
| `envelopeBurst` | snail mail: a snail with a lamp carries one letter through a day and a night, past the signs 3 cm, 2 cm, 1 cm, up the post and into the letter box, which bursts with letters and a card "JA!"; the big envelope behind the object swells with it and flies open. Needs 10.3 s | waiting for an answer, good news, an offer, patience |
| `checklistRain` | rain runs through gutter, tipping bucket and rain chain into the four boxes of a list (a home, a job, German, friends); a green tick grows in each, a big one behind the object; then sun, rainbow, a butterfly, and the frog goes for a swim. Needs 9.7 s | checklists, first weeks, step by step, settling in, patience |

**Travel** (pack 21)

| Effect | What you see | When to use |
|---|---|---|
| `mapUnfold` | a folded road map slides over a wooden table, opens crease by crease, towns of card stand up from it (harbour, television tower, cathedral, Alps); a paper balloon flies from it to the object, which stands in a pop-up book of hills (needs 9 s) | moving to Germany, planning, "where to live", choosing a city |
| `passportStamps` | a huge wooden stamp comes down on the object and leaves it in a round "Willkommen" print; below, stamps leap from their carousel to the ink pad and into an open booklet, step 1 to 4, then the desk bell rings (needs 8.3 s) | Anmeldung, papers, permits, steps done one by one, welcome |
| `luggageBelt` | the object comes through a strip curtain on a belt; in the baggage hall below the lamp turns, the belt starts, all sorts of cases come round and the blue one with the heart stops in the middle (needs 8.7 s) | arriving, moving, what to pack, first days |
| `compassNeedle` | a brass compass behind the object swings to north; then you turn on the spot: sea, wind farm, capital, Alps go by until the green mark meets the home town (needs 8.7 s) | finding your way, career direction, choosing where to go |
| `routeDraw` | a flat map grows into a relief of card plates, the best way up draws itself past the stations CV, interview and contract, and a cabin rides from the summit to the object, where the goal flag goes up (needs 9.7 s) | step by step to the job, roadmap, application process |

**Time** (pack 22)

| Effect | What you see | When to use |
|---|---|---|
| `sundialShadow` | the sun goes over the object on its real summer path and passes two clouds, two tall sunflowers beside the words turn after it; in the garden below the shadow of a sundial moves from VI to VI, and the flower bed it points at opens (some close again in the afternoon, as in the flower clock of Linnaeus). Bees from a straw hive, a butterfly rests on the gnomon at noon. 16:9: the dial lies below or beside the words. Needs about 9 s, then a quiet evening | "every hour counts", working hours, summer, patience, "your time will come" |
| `seasonsTurn` | a round world turns on by a quarter: FRÜHLING with stork and cherry tree, SOMMER at the lake, HERBST with vines and kite, WINTER with a lit fir, each with its months; the arch over the object changes with it from blossom to cherries, red leaves and snow, and petals, leaves or flakes fall. Goes round for ever, one season is about 3.9 s. 16:9: a world in each lower corner | living in Germany, a year abroad, seasonal jobs, winter and summer semester, "stay all year" |
| `calendarPages` | a tear-off calendar on a desk: from Monday to Saturday sheet after sheet is torn off, flies up beside the words and is pegged to a cord behind the object, each with a German word (der blue, die red, das green), its sign and later its English side; a plant gets a leaf and a list a tick for each. Sunday stays: die Ruhe. The words are fixed: Vertrag, Wohnung, Gehalt, Termin, Feierabend, Brötchen. Full after about 8.7 s, then the sheets turn for ever | learning German, a daily habit, "one step every day", language courses, first week at work |
| `clockworkBloom` | an automaton: wheels turn coloured cams, rods ride on them and lift tin birds, flowers and a butterfly; two long rods beside the words push a ratchet, and with every stroke one more petal of blue or red enamel springs open round the object. All fifteen are open after about 9.7 s, the machine runs on. 16:9: one box of wheels in each lower corner | small steps with big results, engineering, Ausbildung, teamwork, a career that opens up |
| `hourSand` | sand in eight colours runs from two glass globes beside the object through hoses past the words, swinging spouts lay it into a big glass bowl, layer on layer, with real slopes; when the globes are empty (about 9 s) a small house, two trees and a flag are set on the landscape. Brass plate: STÜCK FÜR STÜCK (bit by bit). 16:9: a bowl in each lower corner | "little by little", savings, experience that adds up, building a life, patience |

**Visa & News** (pack 24)

| Effect | What you see | When to use |
|---|---|---|
| `guillocheWeave` | the fine security lines of passports and banknotes weave round the object, hundreds of thin curves in ink that shifts its colour; narrow ribbons run past the words to the edges, a round foil with a star catches the light as it tilts. Below, an intaglio press: ink roller, engraved copper plate cylinder, sheet after sheet slides towards us, a magnifier shows the wet lines. Never stops. Needs 5 s | explaining a card or paper: "What is the EU Blue Card?", "Chancenkarte explained", documents, how to check a paper, "read the small print" |
| `borderOpens` | a road in the morning mist ends at a barrier; the lamps go from red to green, both arms rise, the mist parts, also round the object, and the view glides through past apple trees and delineator posts towards painted hills, a town and the sun; birds, a sign "WILLKOMMEN". Goes on softly for ever. Needs 6.5 s | arriving, first steps, "Your way to Germany", "How to apply", a new route or programme opens. It shows a way, never a promise: do not put it on "you will get the visa" |
| `ruleBreaks` | a heavy paragraph sign of stone and a stone ring round the object get glowing cracks, break into 57 fitting pieces, fall in slow motion and pile up in dust; a light new sign in blue and yellow rises out of it, the ring closes in blue, the board turns from ALT (old) to NEU (new), green shoots come up. Needs 6 s, the break is at 1.9 s | "The rule has changed", new law, a requirement is gone, myth and fact, before and after |
| `newsWave` | a radio mast stands in the middle of a turning relief map of Europe at dusk and sends calm rings of light; where they pass, villages, a train and newsstands light up and papers unfold; news slips fly past the words and circle the object in two tilted rings. Never stops. Needs 5 s | "Visa news this week", news round-ups, announcements, "did you hear?", what is new on the site |

**Sea** (pack 25)

| Effect | What you see | When to use |
|---|---|---|
| `tideFoam` | the word ABSAGE stands in the sand of a North Sea beach. A big wave wipes out AB, the next one leaves ZU behind in shells: ZUSAGE. Sanderlings run before the foam, a crab cheers, round the object the same waves lap at a sandbank with two gulls. Small waves keep coming. Needs 9.7 s | a refusal is not the end, applications, "try again", good news by mail |
| `whirlpool` | forms and a paper boat circle in a whirlpool. From the quay under the object a rescue crane lets down a ring buoy, pulls the boat out, the hole closes and a file marked ERLEDIGT comes up; the last forms jump into it. Needs 9.7 s | paperwork, visa, taxes, Anmeldung, "we help you out" |
| `jellyfish` | in the dark sea one jellyfish starts to glow, its ring of light wakes the next one and so on; sparks rise beside the words and the big one behind the object lights up last. Even the angler fish switches its lamp on. Never stops. Needs 8.7 s | talent, ideas, learning from each other, confidence |
| `coralGrow` | a larva settles on a bare stone, year by year (a board counts) a reef grows from it, fish, a clown fish and a turtle move in; the same reef grows round the object, some of it in front. Never stops. Needs 9.3 s | building a home, small steps, a network, the first years in Germany |
| `messageBottle` | a letter in a bottle crosses the sea: palm island, storm, night with moon and whale, dawn, the lighthouse and the quay of Hamburg, a buoy counts the kilometres. The cork pops and the letter opens: WILLKOMMEN. Round the object a small bottle goes round on a ring of sea; best with the globe. Needs 10.3 s | applying from abroad, moving to Germany, "your message arrives" |

**What It Pays** (pack 26)

| Effect | What you see | When to use |
| --- | --- | --- |
| `bruttoNetto` | gold runs from a big glass vessel BRUTTO through tubes, valves and bulbs on the lower page; thin streams branch off to five small vessels (Steuer, Rente, Kranken, Pflege, Arbeitslos.), the rest fills NETTO, with drops, foam and a swaying surface; round the object a ring of liquid gold. The levels are a picture, not real shares. Needs 7 s | What It Pays: brutto and netto, payslip, tax class, "what is left of your pay" |
| `mintStrike` | a coin press at work: a blank slides in, the dies close, the metal glows, a ring of light runs out, the coin rolls away to a growing row; round the object metal flakes fly in slow motion. Needs 6 s | What It Pays: salary of a role, minimum wage, first pay, "how much do you earn?" |
| `payClimb` | a mountain railway climbs from the valley over forest and cloud to a sunny summit, past the stations EINSTIEG, ERFAHRUNG, EXPERTE, LEITUNG; the picture rises with it and the object stands above the clouds. Needs 7 s | What It Pays: pay with experience, Ausbildung to expert, career steps, asking for a raise |
| `goldDust` | coins and notes dissolve into dust that streams up beside the words, circles the object and comes back; on the lower page it falls together as a house, a bike, a suitcase and a train ticket, one after the other (on 16:9 left and right of the object). Needs 8 s, all four pictures 20 s | What It Pays: what your pay is for, cost of living, saving, moving, travel |

**Study & First Job** (pack 27)

| Effect | What you see | When to use |
|---|---|---|
| `chalkAlive` | chalk draws E = mc², a gear, a tied arch bridge and the caffeine molecule on a school board, dust trickles into the tray; the drawings start to glow, come off the board as line models in space, pass beside the words and circle round the object for ever. Then the chalk writes "Studium + Job". On 16:9 two boards, left and right of the object. Needs 7.2 s, good from 4 s on | Study & First Job: "English-taught degrees", student jobs, working while you study, knowledge, technical jobs |
| `capsInTheAir` | a crowd of graduation caps is thrown up from a round square in front of a university; at the top time nearly stops and the camera walks round them, tassels swing; then they sail down, one lands beside the object, petals drift for ever. Needs 7.5 s, good from 4 s on | Study & First Job: "Your first job after graduation", the visa after a degree, good news, an exam passed |
| `workshopBuild` | one glide along a workbench: a pillar drill, a plane, a soldering iron and a caliper at the vice make one part after the other for a model steam engine on a trolley; it starts to run and lights a lamp. Round the object an exploded drawing of a ball bearing closes at the same time. On 16:9 the object stands on the bench. Needs 8 s | Ausbildung, apprenticeships, skilled trades, "learn on the job", "step by step", how something is put together |
| `cvAssemble` | the loose papers of a messy CV go to pieces, fly like a flock beside the words and round the object and settle row by row into one clean Lebenslauf with a green tick; a few pieces go on circling. No readable personal data. On 16:9 the heap lies left, the sheet grows right. Needs 7 s | Career Tuesday: CV, cover letter, documents, "from messy to clear", before and after |

**Jobs of the Week** (pack 23)

| Effect | What you see | When to use |
|---|---|---|
| `jobMagnet` | 288 small job cards drift in like a flock of starlings, the object draws them in along its field lines and they turn into one ordered ring in three rows; one card is lifted out, gets a green tick and glides to the desk below, where tidy stacks grow under the town signs Hamburg, Berlin, München. After that a new card every 2.7 s. Needs 6 s | "3 jobs this week", hundreds of jobs and we pick the right ones, job search, filters, matching |
| `searchBeam` | the object stands in a brass lighthouse lens with dust in its light; its beam sweeps over a painted German town at dusk, the roofs show their day colours in it and window after window stays warm; it rests on a half-timbered house, whose door opens with light. Needs 7 s | "find your job", where the jobs are, a hidden job market, finding a flat, a city of the week |
| `hiringStreet` | the camera glides along a shopping street in six planes: bakery with its oven, office with a lift, workshop with a car on the hoist, clinic, laboratory; in front of each a sign turns from "WIR STELLEN EIN" to "WE'RE HIRING". Round the object an awning is cranked out over a doorstep with box trees. Needs 6 s, the street goes on for ever | "who is hiring?", jobs by branch, shortage jobs, English at work, opening of a weekly job video |
| `offerRain` | letters and offers flutter down over a market square; at 1.5 s time almost stands still and the view turns more than half round them, thin lines show the air they stirred up; then one opens (JOB, ENGLISH, VISUM get their ticks), the others settle softly on the stones. Needs 7 s | "your job offer", an offer with visa sponsorship, applications that pay off, good news, end of a job video |

**Life and work in Germany** (pack 28)

| Effect | What you see | When to use |
|---|---|---|
| `officeMaze` | a maze of filing cabinets, binder shelves, screens, doors, waiting chairs and counters, filmed from a crane that rises slowly; a ball of warm light finds its way, passes Anmeldung, Steuer-ID, Konto and Krankenkasse, each sign gets a green tick, the walls behind it sink into the floor, until a sunny square with trees, benches and a sun in its paving is left and the town outside can be seen. Round the object the same way as a ribbon of light with four signs that go green at the same moments. Needs 7 s | the first weeks in Germany, what to do first, paperwork made easy, "step by step", Anmeldung, tax ID, bank account, health insurance |
| `cityFolds` | a street with half-timbered houses, town houses and stepped gables grows out of the ground, rolls up like the inside of a giant drum and closes over the object in true perspective, while the camera pulls the rows apart (dolly zoom); two trams run on round the loop, over our heads too, swifts circle, in the end the windows light up. Behind the scene only; needs 5 s, goes on for ever | a wow opening: "Work in Germany", moving, choosing a city, finding a flat, a new life, a series title |
| `roomUnpacks` | a day in a new flat as a time-lapse: floor boards run in, wallpaper unrolls, moving boxes open, a shelf and a sofa put themselves together with hex keys, radiator, balcony door, books, plants, pictures, a rug; the hands of the clock run, sunlight wanders over the floor, then it is evening and the lamp goes on. Round the object shelves are built like stairs and filled. Needs 7 s | the first flat, moving in, furnishing, rent and deposit, Wohnungsgeberbestätigung, "make it your home" |
| `rainToSun` | a grey street with a café, wet cobbles and puddles that mirror the houses; the rain thins out, the clouds part behind the object, the sun comes with wandering shafts of light, puddles turn blue, steam rises, the blind is cranked out and tables, chairs, parasols and a board "Heute Sonne" (sunny today) come out by themselves; the umbrella goes into its stand. Behind the scene only; needs 5 s | hope, "it gets better", after a rejection, homesickness, insurance and protection, spring, end of probation, work-life balance |

**This week on English Jobs Germany** (pack 29)

| Effect | What you see | When to use |
|---|---|---|
| `filterFunnel` | hundreds of coloured beads roll out of gutters on to three round sieves that hang under each other and swing: ENGLISH, VISA, CITY. Most run off at the sides, a green one now and then finds its way through all three (its lamp lights up), rolls along the shelf and opens into a job card with a city; later ones turn a card over to a new job. Round the object a slow ring of beads. On 16:9 two sets of sieves left and right. Never stops; first card after 2 s, all five after 6 s | "filter the noise", "only jobs in English", search and filters of the site, checked ads, too many listings |
| `worldRoutes` | a big earth made of dots, with raised mountains, day and night, turns slowly from Asia to Europe; planes of light fly in from everywhere and meet in Germany: a pulse, a long lens flare, and the map of Germany comes up as a thick plate in black, red and gold with five cities. Round the object the ends of the ways land on a ring. On 16:9 the globe is left, the map right, the light runs on behind the object and under the words. Never stops; the map stands after 4.5 s | "from every country", visa and moving, who uses the site, "the world works here" |
| `siteBuilds` | the parts of the website float in space as thick plates (window, search field, filters, job cards, map, bell, heart), fly together to one page under a camera that turns; the search is typed, the pointer presses FIND, a ring of light runs through all layers, they lift and breathe. Chips and buttons gather round the object. On 16:9 a tablet with the search and a phone with APPLY. Never stops; the press comes after 5.3 s, needs 7 s | "one website for it all", how the site works, a new feature, call to action, launch |
| `alertBells` | a rope with bells, bows and pennants over a town at dusk with far lights out of focus; the big bell swings, its ring of light runs to the next bell and makes it ring, and so on down the row; every first ring becomes a job card that flies out over the edge and docks behind the object like a petal. All seven stand after 7.5 s, then the bells go on softly and the petals answer | job alerts, "never miss a new job", new jobs this week, notifications, newsletter |

**Calm sceneries** (pack 30)

| Effect | What you see | When to use |
|---|---|---|
| `calmTown` | the market square of an old town, pale: half-timbered houses, a stepped and a curved gable, church tower with a running clock, fountain, lamp, bicycle, lime tree; windows warm up one after the other, the shadow of a cloud wanders over the roofs. On a low 16:9 strip only the gables look in. Any length, best from 5 s | lists and steps about moving, registering, finding a flat, living in Germany |
| `calmTrain` | a red regional train of two cars slowly crosses a stone viaduct between wooded hills, then one comes back the other way; mist drifts, a brook glitters, trees move. The train is whole from the first moment, stays in the picture for 12 s and more | commuting, tickets, relocation, "on the way", lists with a trip or a career path |
| `calmRiver` | an old stone bridge with a gate tower mirrored in a broad river; a cargo barge with the skipper's car on deck drifts by, waves come and go, reeds lean in the wind. Any length | comparisons, "take your time", cities on a river, logistics and shipping jobs |
| `calmDesk` | the front of a wooden desk: laptop with a quiet landscape on its screen, steaming mug, plant, papers, notebook, pens; the lamp goes on softly. 16:9 has books and a picture as well. Any length | applications, CV tips, documents to prepare, office jobs, home office |
| `calmMeadow` | a meadow with a lime tree, bench and bicycle, a path to a village, wind turbines turning slowly far away, grass and flowers in front in the same wind. Any length | holidays, work-life balance, health, green jobs, energy, weekend topics |
| `calmCrane` | a building site at the edge of a town: two tower cranes turn slowly, a house in the shell gets one more storey, block by block (stands after 13.5 s), then the cranes go on. Needs 8 s to be seen growing, may be cut at any time | salaries and bars that grow, "step by step", building a career, trades and engineering |

All six are backgrounds: tints near the page colour, thin blue-grey lines, no text, no story to follow. They take the room below the words, whatever
is left of it: 500 to 830 px on a Short, down to a strip of 130 px on 16:9. Made for `list`, `steps`, `jobs`, `compare`, `bars`, `salary` and `cta`; in
`hook`, `stat` and `quote` they work too, but there an effect that plays with the object says more. One per scene, not twice in one video.

**First second and last second** (pack 34)

| Effect | What you see | When to use |
|---|---|---|
| `portalOpen` | a tunnel of layered paper rings stands open round the object and widens; through it, far away in the sun, an old German town under its castle. The inner rings turn slowly against each other, the outer ones frame the page and carry a town cut out of blue paper with lit windows, a tram, trees. Light, letters, sheets and paper planes stream out and part before the words. Finished picture on frame 0, fully open after 2.6 s, never stops | opener: "Moving to Germany", "Your new life", visa, arrival, first weeks. For `hook`, works in `quote` too. From 3 s |
| `giantLetters` | a workshop with crane, scaffold, paint and tools builds the word JOB from sheet metal in black, red and gold: a hanging roller paints the O, the crane sets down the B, the bulbs come on one after the other and stay on. The object stands on the girder over it, lit by two lamps. On 16:9 the letters stand beside the object and an arrow with bulbs points at it. JOB can be read on frame 0; all is lit after 2.9 s, then a slow wave of light | opener: "Jobs of the week", new jobs, "now hiring", career news. For `hook`, works in `quote` too. From 3.5 s |
| `threadsHome` | threads of light run in from all edges with job cards, half-timbered houses, red trains and globes hanging on them, come together below and beside the address bar and are tied to one web that breathes slowly; pearls of light go on running home. Everything has arrived after 3.5 s, never stops | ending: "Find it on our website", "all in one place". Made for `cta`; also `list`, `stat`, `steps` |
| `sunriseTown` | dawn over an old town: the sun comes up, the blue goes off the roofs, windows and street lamps go out one by one, a paper plane flies a loop with a dotted trail and lands on the wall below the button, over a sign VIEL GLÜCK (good luck). Birds, clouds and the church clock go on. The plane lands after 4.7 s | ending: "Good luck!", "See you in Germany", a friendly goodbye. Made for `cta`; also `list`, `stat`, `steps`. From 5.5 s |

The two openers have a part behind the scene and one at the object, the two endings only the part behind the scene. One opener and one ending
per video are enough. All still planes (towns, letters, paper sheets) are drawn once when the scene opens.

**Getting the interview** (pack 31)

| Effect | What you see | When to use |
|---|---|---|
| `scannerGate` | the software that reads applications as a machine: a long row of CVs comes in on a grey belt from far left, runs through the blue portal CV SCAN; a curtain of light reads each sheet from its edge on, the words ENGLISH, TEAM, SKILLS light up on the good ones, they get a green tick and are lifted onto the bright upper track; the others go grey, get three dots (no answer) and roll on. Round the object a ring of the same machine glides down and up, tags with green ticks come out beside it. Needs 6 s, good from 3 s on, goes on for ever | Career Tuesday: "Why your CV gets no answer", ATS, keywords in a CV, how companies sort applications, before you press send |
| `doorsOpen` | a cold blue corridor of an office floor in true perspective; the camera glides past shut doors, then one after the other opens, warm morning light falls out across the floor, the signs JOB, TEAM, ENGLISH, START go green, at last the double door WILLKOMMEN at the end opens. Behind the object a double door swings open to us. On 16:9 the camera glides past one side of the corridor. Needs 6 s | interviews, a second chance, a new start, career change, "companies that hire in English", after a rejection |
| `callComesIn` | a round table from above: the telephone rings, rings of light run out over the wood, and what they reach goes to its place: papers become a pile, the list lies straight, the coffee ripples and steams. A red pen draws a ring round one day of the calendar INTERVIEW (no date), then CV, QUESTIONS, ROUTE get their ticks. Round the object the ringing arcs, then three signs for the same points. On 16:9 also a laptop and glasses. Needs 7.5 s, good from 4 s on | interview invitation, phone or video interview, how to prepare, "you got the interview", a checklist before the day |
| `answerPuzzle` | loose jigsaw pieces hang over a river, turn and come down one after the other and lock into a bridge from both banks to the middle, on a timber frame as real arches are built; the yellow last piece clicks in with a soft ring of light, the frame sinks away, a road rolls out and suitcases roll from SKILLS to JOB for ever. Round the object a frame of larger pieces closes at the same moment. On 16:9 three arches, five when the headline leaves little room. Needs 6 s, with the suitcase 8 s | interview questions and answers, "what they really want to hear", matching your skills to the advert, strengths, recognition of a degree |

**Rules & Deadlines** (pack 33)

| Effect | What you see | When to use |
|---|---|---|
| `paperMachine` | a big chain reaction on a workbench: a form (ANTRAG) rolls in on a cart, trips a switch, a marble runs down its track, tips a row of dominoes, a pedal pulls the cord, the stamp comes down, wheels carry the paper on, it slides down a chute into the press, and a finished card (FERTIG) lands in the tray. Every cause makes the next thing happen. Round the object marbles run on a rail with a chain lift for ever. Needs 7 s (Short), 9 s (16:9, the way is longer) | "How the visa process works, step by step", "What happens after you apply?", any process with stages. It shows a way through the stages, never a promise of the result |
| `mythBreaks` | the object floats in a shimmering soap bubble, below a second one holds a wobbling picture of a myth, a castle in the air; the film gets thin, a hole opens and runs round it in slow motion, droplets fly, and what was inside stands there solid and clear, with a green tick. Small bubbles rise on for ever. Needs 5 s, the bursts are at 1.6 s and 2.1 s | "Myth or fact?", common mistakes, "what people get wrong about ...", before the right answer is given |
| `deadlineSand` | a wide land of dunes paved with calendar sheets; wind comes from the left and carries the days away, bit by bit, until only sand is left. One row of days stays and lights up as a path to the flag (DEADLINE) on the crest, an old alarm clock comes out of the sand. Round the object the days of a half circle crumble one after another, one stays under its little flag. No date is written. Needs 6.5 s | deadlines, application periods, "Do this before ...", "Don't wait too long", semester start |
| `pointsClimb` | blocks with signs (degree, language, work, money, papers) are set down one after another and add up to a stair; a ball climbs it in soft hops, every step it stands on lights up and gets a tick, and at the top a double door opens on a bright morning. Round the object a winding stair of small blocks lights up the same way. No numbers. Needs 7 s, the door opens at 5 s | Chancenkarte points, requirements, checklists, "What do you need for ...?". It shows how things add up, never a promise: do not put it on "you will get the visa" |

**Which city?** (pack 32)

| Effect | What you see | When to use |
|---|---|---|
| `statesPuzzle` | Germany's 16 federal states as thick, softly lit pieces fly in from the sides and lock together, Berlin last; rivers and forests appear, then the cathedral of Cologne, the Elbphilharmonie, the television tower, the Frauenkirche, Neuschwanstein, the Alps and more grow out of the map; from then on one state after the other lifts and shows its name. On 16:9 the map stands left of the words, the states with name and landmark on the right. Round the object a few states float. Needs 7 s, goes on for ever | "Best cities for English speakers", regions, federal states, where to study, public holidays by state, a tour through Germany |
| `rentScale` | a large brass balance on a marble foot: three homes are put on the pan RENT, gold coins stream on the pan SALARY; the beam swings with real damped physics, first to one side, then to the other, and comes to rest level; behind it, pale, the roofs of Munich and Leipzig. On 16:9 it hangs from above and the object is its middle. Behind the scene only; needs 6 s | salary against cost of living, rent, "Munich or Leipzig?", budget, is the offer good enough, gross and net |
| `railNight` | a dark blue relief of Germany by night with its real mountains; the railway lights up from Berlin, Cologne and Munich, line by line, until the whole net shines; then trains run as bright beads, slow down, stop, and the station glows. On 16:9 the line Hamburg to Munich stands on the right with all its stations and the same train. Round the object a ring line with two trains. Needs 6 s, goes on for ever | commuting, moving, Deutschlandticket, travel, where the jobs are, "live here, work there" |
| `cityMorph` | a skyline on the water: the landmarks of Hamburg flow roof by roof into those of Berlin, then Cologne, then Munich with the Alps behind; the reflection, the houses and the yellow town sign change with them, a boat passes, the sun wanders. Behind the scene only; a city every 2.8 s: 5 s for two cities, 8 s for three, 11 s for all four | city comparison, "Where should you live?", moving, best cities, a series about cities |

<!-- packs:end -->

## Film language: camera, speed, look (`src/kit/film.tsx`)

Optional fields of a scene in `cues.json`. They work on the hero object and on the effect behind it; **words, items, brand mark
and background never move**, so everything stays readable from 0.9 s on. All may be used together. A name the kit does
not know is ignored. Best in `hook`, `stat` and `quote` (they have an object); `image` moves the photo inside its frame; in
the other scenes only the air behind the words moves.

```json
{ "type": "hook", "headline": "Your Blue Card", "icon": "passport", "vfx": "skyline",
  "camera": "orbit", "speed": "bulletTime", "look": ["grade", "rimLight"] }
```

### `"camera"` (`src/kit/cameraShots.tsx`)

A pinhole camera looks at three depths: words (on the lens), object (distance 1), effect (distance 2.6). A shot is a path
of the camera (`shotOf`); how much each depth moves, grows, turns and blurs follows from the perspective. The far depth is always made
large enough that no edge shows, and scenery on the lower edge (skyline, alps ...) keeps its feet in the picture. Shots take 4.5 to 6 s, or the whole scene if that is shorter, with a soft start and a longer
soft stop (`feather`), and then go on breathing by a few pixels.

| Name | What it does | When to use it | Example |
|---|---|---|---|
| `establishing` | begins wide and a little above, settles nearer | first look at a place or topic | `{"type":"hook","headline":"Berlin","icon":"berlin","vfx":"skyline","camera":"establishing"}` |
| `closeUp` | a larger object, the far depth soft, a slow turn | one thing that matters | `{"type":"quote","text":"Is it valid?","icon":"passport","camera":"closeUp"}` |
| `macro` | glides over the details; only the middle is in focus | clockwork, documents, small print. Not for plain objects | `{"type":"quote","text":"Look at the details","icon":"watch","camera":"macro"}` |
| `dollyIn` | moves closer; the background goes soft | it becomes important, a reveal | `{"type":"stat","value":"€48,300","label":"Blue Card salary","icon":"coin","camera":"dollyIn"}` |
| `dollyOut` | moves away; the background becomes sharp | the bigger picture, an ending | `{"type":"hook","headline":"All of Germany","icon":"pin","vfx":"alps","camera":"dollyOut"}` |
| `tracking` | goes along sideways, the background passes | progress, travel, trams and trains | `{"type":"hook","headline":"On the way","icon":"tram","vfx":"skyline","camera":"tracking"}` |
| `craneUp` | rises from below to above the object | growth, careers, hope | `{"type":"hook","headline":"Move up","icon":"towercrane","camera":"craneUp"}` |
| `craneDown` | sinks from above down to it | arriving, "let us look at this" | `{"type":"hook","headline":"Landed","icon":"plane","vfx":"sky","camera":"craneDown"}` |
| `orbit` | goes round the object, which shows its thickness | a product, a document, one winner | `{"type":"hook","headline":"Your passport","icon":"passport","camera":"orbit"}` |
| `dollyZoom` | the background grows, the object keeps its size | "wait, what?", a shock in a calm way. Needs a `vfx` behind | `{"type":"hook","headline":"Rents doubled","icon":"house","vfx":"skyline","camera":"dollyZoom"}` |
| `oneTake` | one endless slow loop that goes on through the next scenes, by the clock of the video | a whole chapter as one shot. Ends at the next scene with a `camera` of its own, or `"none"`. Without `transition_in` those cuts are `rackFocus` | `{"type":"hook","headline":"One day","icon":"tram","camera":"oneTake"}` |

### `"speed"` (`src/kit/speedTools.ts`)

Time for the object's story and its effect only. The rate always changes along a soft S. The slow part comes at the first fast
moment of the object (`fastParts.json`), or in the middle; `"speed_at"` (0 to 1, part of the scene) sets it by hand.

| Name | What it does | When to use it | Example |
|---|---|---|---|
| `slowMotion` | 40 % speed once the object has arrived | weight, beauty, drops and glass. Start a long story later with `icon_from` | `{"type":"hook","headline":"Every drop","icon":"drop","speed":"slowMotion"}` |
| `speedRamp` | fast, 26 %, fast; the story still ends in time | a stamp, a landing, a splash | `{"type":"hook","headline":"Stamped","icon":"anmeldung","speed":"speedRamp","speed_at":0.4}` |
| `bulletTime` | time nearly stands (3.5 %) for half the scene while the camera goes round; brings `orbit` along if no `camera` is given | one great moment per video | `{"type":"hook","headline":"This moment","icon":"coin","speed":"bulletTime"}` |
| `freezeFrame` | eases to a stop and holds | "remember this", a result | `{"type":"stat","value":"90 days","label":"to register","icon":"calendar","speed":"freezeFrame"}` |

### `"look"` (`src/kit/looks.tsx`): one name or a list

| Name | What it does | When to use it | Example |
|---|---|---|---|
| `grade` | colour mood on object and effect: `"look_mood"` `tealOrange` (default), `golden`, `blueHour`. Brand colours stay recognisable | one mood for a chapter | `{"type":"hook","headline":"After work","icon":"tram","vfx":"skyline","look":"grade","look_mood":"blueHour"}` |
| `rimLight` | a lamp behind the object: a bright line along its real outline, a cool one on the other side; it wanders slowly | the object has to stand out | `{"type":"hook","headline":"Open doors","icon":"lock","look":"rimLight"}` |
| `anamorphic` | two long blue lines of light behind the object, tall oval bokeh | big, wide, cinema | `{"type":"hook","headline":"City lights","icon":"tram","look":"anamorphic"}` |
| `bokeh` | round soft lights far behind, slowly drifting, pale behind words | evening, calm, no other effect behind | `{"type":"quote","text":"Home at last","icon":"house","look":"bokeh"}` |
| `filmGrain` | fine living grain on the background only | memories, history. Makes the file larger | `{"type":"hook","headline":"Since 1961","icon":"watch","look":"filmGrain"}` |
| `lensFlare` | one warm lamp with a streak and pale ghosts, wandering with the camera | sunrise, flight, a new start | `{"type":"hook","headline":"Take off","icon":"plane","look":"lensFlare"}` |

The object also gets a thick edge on the side it turns away from (`BodyFilter`), so it is a body and not a sheet of card, and dust in
the air passes at its own depth when no effect lies behind. In `Scenes.tsx` the crew is three wrappers: `FilmBack`
(layer behind), `FilmHero` (object with its effect), `FilmObject` (the drawing alone).

Adding a shot: one line in `shotOf`. Adding a speed: a list of rates in `speedKeys`. Then the name in `CAMERAS` / `SPEEDS` / `LOOKS`, this
table, and `npx tsx tools/listNames.tsx`.

## Scenes (`src/scenes/Scenes.tsx`) — the `type` values in `cues.json`

| type | Built from | Fields |
|---|---|---|
| `hook` | SceneObject? · Kinetic · FlagStripe · **DepartureBoard**? (kicker = its LED label; without `flap` the kicker is a dark tag) · Line on a yellow band | `headline`, `kicker`, `flap` (word on tiles, any length: tiles shrink to fit), `sub`, `icon` |
| `stat` | SceneObject · the number on **split-flap tiles** (`SplitFlap isNumeric`: digits flip through digits, signs sit on narrow tiles; text values use `Counter`) · Ruler · Kinetic · Line | `value`, `label`, `sub`, `icon`, `tone: "warn"` |
| `list` | Kinetic title · ruled board lines with a ✓/✕ block; all lines stand there in pale grey, the one being spoken glows yellow and turns dark | `title`, `items: [{text, on, icon: check/cross}]` |
| `steps` | Kinetic title · ruled board lines with big index numbers (01, 02 …) | `title`, `items: [{text, on}]` |
| `jobs` | tag · **3-D wheel of JobCards**: the job being spoken sits in the middle, its neighbours tilt away above and below; two ink markers point at the reading line | `title`, `jobs: [{role, company, city, salary, tags, on}]` |
| `compare` | Kinetic · two panels (✕ white / ✓ ink) with flat red / green mark blocks · Counter values · yellow VS tag | `title`, `left: {label, value, note}`, `right: {...}` |
| `bars` | Kinetic · Bars drawn straight on the page (no card) | `title`, `unit`, `bars: [{label, value, display, highlight, on}]` |
| `salary` | tag · Kinetic · **SalaryRange** drawn straight on the page · Line (What It Pays) | `kicker`, `title`, `min`, `max`, `axisMin`, `axisMax` (pick round steps: (max−min)/4 whole thousands), `unit`, `labels: [lo, hi]`, `marker: {value, label, color: ink/red/blue/green}` (red = threshold, ink = median), `note` |
| `image` | frame with an ink outline and hard shadow, Ken Burns · Line caption/credit | `src` (in public/), `caption`, `credit` |
| `quote` | SceneObject (default `chat`) · Kinetic · yellow tag with typing dots | `text`, `by`, `icon` |
| `cta` | LogoReveal · Kinetic · SearchBar typing the URL · Cursor click · Line | `line`, `url`, `sub` |

Layout: one vertical centre line. Every scene sits in a `FitBox`: 920 × 1060 px on Shorts (below the logo, above
the app buttons in the bottom 400 px), 1600 × 760 px on 16:9, where the same scenes are drawn at `LONG_SCALE`
(0.82). Headlines break into lines of about equal length (`breakLines`), so no word stands alone at the end. A scene that comes out bigger is scaled down to fit, so long text never leaves the frame.
`hook`, `stat` and `quote` also take `icon_from` and `icon_speed` (see "Simulated objects with a long story"). Every scene takes
`camera`, `speed` and `look` (see "Film language").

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

## Thumbnails (`src/thumbs/Thumbnail.tsx`, compositions `Thumbnail` 1280×720 and `Cover` 1080×1920)

Made for every video by `render/images/poster.py` from `cues.json` → `thumbnail` {`words`, `accent`, `icon`}.
Python measures the real display font and passes `lines` + `size` (headline ≥ 140 px, so it is readable at
168 px wide; QA checks it), then renders the stills here. If the kit can't render, poster.py falls back to the
old simple images.

| Output | Look |
|---|---|
| `thumbnail_a.jpg` (= `thumbnail.jpg`) | light board grid, flag stripe, ink headline with numbers on a yellow sign block, ink accent pill, the icon's object on a yellow disc (right) |
| `thumbnail_b.jpg` | dark departure-board field, cream headline with numbers in LED amber, yellow accent pill, object on a navy disc (left) |
| `cover.jpg` | Short/Reel cover: object disc, stripe, centred headline + accent, all inside y 285–1635 (Instagram grid crop) |

`icon` is any `SceneObject` name (passport, card, euro, cv, house, rocket …): new objects work in thumbnails automatically.

## Planned elements (build when a script first needs one)

| Element | For | Idea |
|---|---|---|
| `GermanyMap` | jobs by city, "where the jobs are" | real outline (Natural Earth, public domain), city pins pop with counts |
| `PointsMeter` | Chancenkarte points | points stack up item by item towards the 6-point line |
| `Checklist` | Moving to Germany | document list where each item ticks off on its word |
| `Timeline` | step-by-step processes | a path with stops that light up in order (Anmeldung → tax ID → bank) |
| `PhoneFrame` | Sunday product walk-throughs | phone mock-up with our own site screenshots scrolling inside |

## Adding a new element

Scripts will need new elements over time — that's expected. A script chat may add one when nothing above fits:

1. Check this list. 2. Build it in `src/kit/` using `motion.ts` and `theme.ts` only. 3. Add a row here.
4. If it's a new scene type: add it to `Scenes.tsx` → `SCENES`, to `types.ts`, to `meta/check_package.py`
   (`SCENE_TYPES`) and to the table above. 5. `npx tsc --noEmit` must pass. 6. Render stills and check the contact sheet.

### Adding an object to the library

Objects live in `src/kit/Objects.tsx`, `ObjectsCore.tsx`, `ObjectsWork.tsx`, `ObjectsLife.tsx`, `ObjectsJobs.tsx`, `ObjectsDaily.tsx`, `ObjectsTown.tsx` and `ObjectsCities.tsx`; the shared drawing style (palette,
outline presets, `ease` / `back`, isometric helpers) is `src/kit/objectStyle.tsx`. An object is a `Draw` component:
an SVG fragment on a 200×200 artboard that takes `t` (ticks since it appeared, a fraction) and nothing else.

1. Draw it with the style in `objectStyle.tsx`: 5 px ink outline, three tones per surface (fill, shade, highlight),
   palette colours only, no gradients or blur, plenty of small true-to-life detail, no invented numbers or names.
2. Make it animate its meaning: parts assemble in the first second, one clear action follows (a stamp presses,
   coins stack), then a small idle motion. The main picture (the tick, the stamp, the sign) must be there 1.2 s after it appears, which is
   23 ticks of its story, and it must never leave the artboard.
3. Register it under its icon name in that file's map (`OBJECTS`, `CORE_OBJECTS`, `WORK_OBJECTS`, `LIFE_OBJECTS`, `JOB_OBJECTS`, `DAILY_OBJECTS`, `TOWN_OBJECTS` or `CITY_OBJECTS`) and add the
   name to the `SceneObject` row above. Scripts then use it through the ordinary `icon` field.
   **Never draw people** (owner's decision, 23 Dec 2026): no figures, faces or hands. A job is shown by its workplace
   and tools that work by themselves. Tools that travel use `reach` (soft start and stop); other timing helpers are in
   `objectStyle.tsx`.
   **Never guess how a thing looks or moves.** Look at real photos and documents first (REA, web search), copy how it is
   really built and the order in which it really works, then simulate what has weight: `physics.ts` gives `simulate`,
   `spring` and a perspective `camera`. Models to follow: `ObjectFridge`, `ObjectAnmeldung`, `ObjectAtm`, `ObjectPostbox`,
   `ObjectWasher`, `ObjectPin` and `ObjectTram` with their `…Motion.ts`, and the simulated objects above. An object with a long story gets a row in their table and a
   frame in `STILL_AT`. No company logos or state emblems: draw a neutral one. Things lying or standing on a tabletop share one
   view, `desk.tsx` (`P`, `flat`, `lying`, `Turned`, `Shadow`).
4. Render it at three moments and look at it before using it in a video.
