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
| `EASE.outBack` | bezier(0.34, 1.36, 0.64, 1) | small overshoot (VS tag, parts of objects landing) |
| `EASE.inOut` | bezier(0.65, 0, 0.35, 1) | camera, transitions, marker swipes |
| `EASE.in` | bezier(0.7, 0, 0.84, 0) | exits: short, get out of the way |
| `EASE.cine` | bezier(0.76, 0, 0.24, 1) | scene transitions: slow out of the old scene, fast through the middle, soft landing (both halves share it, so their speeds agree) |
| `EASE.camera` | bezier(0.37, 0, 0.63, 1) | the camera's push-in over a whole scene |
| `SPRING.snappy` | damping 24, stiffness 220, mass 0.7 (lands without overshoot) | panels, tags, UI |
| `SPRING.bouncy` | damping 13, stiffness 180, mass 0.6 (one overshoot of about 8 %, then still) | signs, objects, logo |
| `SPRING.soft` | damping 200, stiffness 120 (overdamped: slow, heavy settle) | bars, rings, big panels |
| `float()` | sine wobble | idle motion: nothing sits perfectly still |

Rules: animate with `useCurrentFrame()` + `interpolate()`/`spring()` only (CSS animations don't render);
use `scale` / `translate` / `rotate` properties; entrances 10–20 frames; stagger 2–4 frames; exits ≤ 8 frames.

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
| `SplitFlap` | SplitFlap.tsx | **Signature.** Departure-board tiles flip through random letters (real two-half flap) and land left→right with a bounce. Moulded tiles, recessed hinge with pins, stacked flaps under each tile, cast shadow while flipping, flash on landing, passing sheen. `isNumeric` = a number: digits flip through digits only, signs (€ , . %) on narrow fixed tiles | `word`, `start`, `size`, `flips`, `stagger`, `cycle`, `isNumeric` |
| `DepartureBoard` | SplitFlap.tsx | The whole board: framed navy panel with screws, status lights, an amber LED label, a small tricolour and the tiles in a recessed tray. Tile size fits the word to `width` (`fitFlapSize`) | `word`, `label`, `width`, `start`, `maxSize`, `isVisible` |
| `Kinetic` | Text.tsx | Headline: words rise into place with fade + blur→sharp, a small overshoot and tilt (never clipped). `*word*` = ink text on a solid yellow highlighter block that wipes in; numbers turn blue | `text`, `start`, `size`, `stagger`, `align`, `maxWidth` |
| `Counter` | Text.tsx | Counting number in heavy type: keeps its final width from frame 1 (leading zeros dimmed), keeps prefix/suffix/separators (`€60,000`, `7,100+`, `4.5%`), pops when it lands. Text without digits just pops in. (The `stat` scene shows numbers on split-flap tiles instead) | `value`, `start`, `duration`, `size`, `color` |
| `Line` | Text.tsx | Supporting line that fades up; `hasBand` puts it on a flat yellow band with an ink outline (the high-contrast claim strip) | `text`, `start`, `size`, `hasBand` |
| `IconBadge` | UI.tsx | Pictogram sign like in a station: flat square, ink outline, hard offset shadow, heavy icon (yellow with a black pictogram by default; other `bg` = white pictogram). Stamps in with a quarter-turn. For big illustrated objects use `SceneObject` | `name`, `start`, `size`, `bg`, `fg` |
| `Chip` | UI.tsx | Label tag like a printed sticker: flat, squared corners, heavy type. outline / blue / yellow / green / dark, optional icon or live dot | `label`, `variant`, `icon`, `dot`, `size` |
| `LiveDot` | UI.tsx | Flat status-lamp dot with one ring leaving it | `color`, `size` |
| `Card` | UI.tsx | Panel: flat white sign with a 3 px ink outline and a hard offset shadow; rises a short way into place. `isActive` = blue outline and shadow, lifted | `start`, `from`, `isActive`, `width`, `padding` |
| `JobCard` | UI.tsx | Job listing as a ticket: ink monogram block, role in heavy type, company and city with their own pictograms, yellow NEW tag, salary / tags as stickers. Active = blue, lifted, with a yellow reading bar along the bottom | `role`, `company`, `city`, `salary`, `tags`, `isActive`, `scale` |
| `SearchBar` | UI.tsx | Address bar: white, ink outline, hard shadow; types its text with a yellow block caret, padlock for URLs, flat blue button pushed down onto its shadow, then a yellow loading bar along the bottom | `text`, `start`, `button`, `pressAt` |
| `Cursor` | UI.tsx | Pointer glides on a curve and clicks (press) | `from`, `to`, `start`, `clickAt` |
| `LightSweep` | FX.tsx | Diagonal light band crossing a parent once. Not used by the flat elements; kept for special cases | `start`, `duration`, `strength` |
| `Ripple` | FX.tsx | Expanding fading rings: "something happened here" | `start`, `size`, `color`, `rings`, `fill` |
| `Sparks` | FX.tsx | Deterministic confetti burst (dots, streaks, rings, plus signs). Not used by the scenes any more; kept for special cases | `start`, `count`, `radius` |
| `Rays` | FX.tsx | Two layers of soft rays turning against each other. Only the Instagram `stat` slide uses it | `start`, `size`, `color` |
| `Underline` | FX.tsx | Hand-drawn marker underline: a thick stroke, then a thinner pass back under it | `start`, `width`, `color` |
| `FlagStripe` | FX.tsx | Thin black / red / gold stripe that wipes in: the kit's signature under headlines | `start`, `width`, `height`, `isSettled` |
| `DrawMark` | FX.tsx | Check / cross that draws its strokes on | `kind`, `start`, `size` |
| `Bars` | Charts.tsx | Bars drawn like a printed chart: flat ink bars on an ink baseline with ticks, label above in heavy type, value counting up on the right; `highlight` = blue with a yellow end cap. Grow on their word | `bars[]`, `unit` |
| `Ring` | Charts.tsx | Flat progress ring: ink track, blue arc filling to a % around its children | `pct`, `start`, `size` |
| `Watermark` | Brand.tsx | Small logo + site, always on (top centre on Shorts, top right on 16:9) | `site`, `format` |
| `LogoReveal` | Brand.tsx | Big logo springs in with a light sweep over its shape, then breathes | `start`, `size` |
| `JobPoster` | JobPoster.tsx | A whole job on one slide: ink outline and hard shadow, flag-colour band along the top, ink monogram, company, big title, info grid (salary, location, work mode, level), badges (visa, relocation, entry level, no German) | `job`, `start`, `width` |
| `SalaryRange` | SalaryRange.tsx | Salary drawn as a measuring scale: ink axis with ticks and step labels, a flat blue block growing from low to high, both values counting up side by side above it, optional marker planted on the axis with its label (red = threshold, ink = median) | `min`, `max`, `marker`, `markerColor`, `labels`, `unit`, `axisMin`, `axisMax`, `width` |
| `MythFact` | MythFact.tsx | MYTH panel: every line of the myth is struck through in red; then the FACT panel flips up under it with a green shadow and a tick that draws itself | `myth`, `fact`, `start`, `flipAt` |
| `Captions` | Captions.tsx | Burned-in captions: phrase pages pop in, the spoken word turns yellow with a bounce, upcoming words dimmed. **OFF by default** (owner, 2026-12-06): shown only when `config/channel.json` → `video.burned_captions` is true. Don't rely on subtitles: the on-screen graphics must carry the story | `pages`, `bottom`, `size` |
| `SceneObject` | Objects.tsx | **The object library.** A flat illustrated object that animates its meaning, picked by icon name — every icon name has one: `house briefcase plane euro calendar cap doc globe pin clock chat shield search trend building users question language check cross star sparkles arrow`, plus object-only names for hooks, numbers and questions: `passport card laptop ticket` (`card` = a Blue Card style residence card), work objects `cv contract handshake payslip phone mail bank key tools medical coffee` (ObjectsWork.tsx; `tools` = Ausbildung and trades, `medical` = nursing and sick leave, `coffee` = breaks and office habits) and living objects `suitcase train flat bike umbrella university books flag rocket` (ObjectsLife.tsx; `flat` = renting, `umbrella` = insurance, `books` = learning German; `rocket` = a generic small launcher that assembles on its pad, ignites and lifts a little). **Simulated, with a long story** (own table below): `flag cradle hourglass watch glass coin drop snowglobe flock sunflower domino cuckoo lock paperplane ferriswheel typewriter scale harbour canallock daynight thunderstorm candle soapbubble marblerun elevator popupbook hotairballoon steamloco lighthouse musicbox orrery mokapot printingpress parcelsorter pinball windturbine recordplayer vendingmachine safe cablecar drawbridge letterjourney towercrane aquarium beehive airport breadoven`. The six most used ones tell a full story (ObjectsCore.tsx): `check` = a hand stamp approves a form, `euro` = notes, coin stacks and a spinning coin, `shield` = assembles, then blocks attacks, `chat` = a question gets its answer, `cross` = stop sign struck with ✕ while a barrier closes, `briefcase` = the bag opens and a CV and contract rise out. **Jobs, told by their tools, no people** (ObjectsJobs.tsx, for role, salary and jobs videos): `developer` (code on screen) `nurse` (heart, stethoscope, drip) `chef` (range, tossing pan) `electrician` (fuse box) `engineer` (blueprint, gears) `builder` (crane, brick wall) `driver` (truck) `scientist` (flask, microscope) `teacher` (board writes der/die/das) `warehouse` (conveyor, scanner gate) `waiter` (laid table) `interview` (two chairs, CV, tick) `users` (three staff cards = team, colleagues). **Town and home** (ObjectsTown.tsx): `tram` `atm` (cash) `postbox` `doner` `anmeldung` (address registration, gets stamped) `fridge` `heating` (energy bill, winter). **Everyday Germany** (ObjectsDaily.tsx): `calculator` (tax, net pay) `healthcard` `pfand` (bottle deposit) `bakery` `cart` (supermarket) `washer` `car` (Autobahn, driving licence) `christmas` `wifi` (internet contract) `recycling` (the four bins). **Cities** (ObjectsCities.tsx, one per landmark): `berlin munich hamburg cologne frankfurt`. The calendar and trend chart are isometric 3-D (`Block`, `iso()` helpers). One drawing style (5 px ink outline, three tones per surface, brand palette). The plane assembles from an exploded view inside a turning instrument ring. Other icon names fall back to the pictogram sign | `name`, `start`, `size` |
| `Globe3D` | Globe3D.tsx | Real 3-D dotted globe (land dots projected every frame) with routes from India, Turkey, Nigeria, the Philippines and Brazil arcing to a pin on Germany. It is the `globe` object | `t`, `radius` |
| `FitBox` | FitBox.tsx | Safe-area guard: scales a scene's column down until it fits its box | `maxWidth`, `maxHeight`, `gap` |
| `Ruler` | FX.tsx | Ink baseline with rising tick marks, under a hero number | `start`, `width`, `color` |

### Simulated objects with a long story

These objects are small physics simulations (`<name>Motion.ts`, computed once, the same on every machine) with a story
of 240 to 470 frames, researched from photographs, papers and drawings. Most scenes are shorter, so a scene may say
which part it wants: **`icon_from`** (first frame of the story to show) and **`icon_speed`** (story frames per film
frame, 0.25 to 3). Without them the story starts at its beginning at normal speed, as before.

| Icon | What happens | Good for | Parts worth asking for (`icon_from`) | Files |
|---|---|---|---|---|
| `flag` | cloth in gusting wind: folds run along it, it falls slack and fills again | Germany, citizenship | any | ObjectFlag, flagMotion |
| `cradle` | five steel balls pass on the push; the middle ones begin to rock, at last all swing together | cause and effect, momentum | 0 | ObjectCradle, cradleMotion |
| `hourglass` | sand runs, a crater sinks above, a cone grows and slides below, then it is turned over | deadlines, waiting times | 0 | ObjectHourglass, hourglassMotion |
| `watch` | a movement ticks; the camera goes to the escapement in slow motion | punctuality, precision, working hours | 160 close-up | ObjectWatch, watchMotion |
| `glass` | a steel ball breaks a window: rays, cross cracks, falling pieces; then the film runs backwards | breaking a myth, a rule that falls | 30 the hit · 112 pieces fall · 344 it heals | ObjectGlass, glassMotion |
| `coin` | a knock throws a coin up; it lands on its edge, spins, tips, whirrs and stops dead | money, fees, a decision | 14 the throw · 112 it tips · 240 the last whirr | ObjectCoin, coinMotion |
| `drop` | a yellow drop falls into water: crown, crater, column, second drop, rings | small cause, big effect; impact | 24 the fall · 100 the column | ObjectDrop, dropMotion |
| `snowglobe` | a globe with a small German town is turned over; the storm inside calms down | winter, Christmas, a new home town | 5 the turn · 80 storm · 215 the little train | ObjectSnowGlobe, snowMotion |
| `flock` | 520 starlings rise at dusk, avoid a falcon, form a map pin over a house, go to sleep in the reeds | moving to a city, finding a place, community | 24 they rise · 165 the pin forms · 232 its window lights up | ObjectFlock, flockMotion |
| `sunflower` | seed, root, hook, leaves, bud, flower, bee | growth, career, patience | 36 it breaks the soil · 170 bud · 280 it opens | ObjectSunflower, plantMotion |
| `domino` | a marble tips the first of 43 stones; the wave runs through two bends, the stones grow, a slab hesitates and crashes, a last stone falls late | one step leads to the next, chain of paperwork | 26 it starts · 150 the big ones · 178 the slab | ObjectDomino, dominoMotion |
| `cuckoo` | a Black Forest clock is cut open and strikes three: bellows, pipes, wheels, bird | Germany, punctuality, "it is time" | 80 the hour strikes | ObjectCuckoo, cuckooMotion |
| `lock` | a key pushes five pins to one line, the plug turns, the bolt goes back, light falls through the door | flat, access, "what opens the door" | 18 the key goes in · 96 it turns · 184 the door opens | ObjectLock, lockMotion |
| `paperplane` | a CV folds itself into a plane, is shot off a desk, nearly stalls, dives, lands on an office window sill | applying, sending documents | 34 the folds · 152 the launch · 330 the landing | ObjectPaperPlane, paperMotion |
| `ferriswheel` | a fairground wheel on its island of cobbles starts softly while the sun sinks and the moon rises, lamps come on spoke by spoke, it brakes, and every gondola swings in its own way | life in Germany, weekend, city | 100 it gets dark · 215 night, the brake | ObjectFerris, ferrisMotion |
| `typewriter` | a German typewriter writes "DEAR HIRING TEAM, I AM ON MY WAY!", rings and returns; the first letter in slow motion | cover letter, applying | 24 slow first letter · 60 the line · 160 the return | ObjectTypewriter, typeMotion |
| `scale` | a brass beam scale: salary on the left, rent, shopping and travel on the right, a savings jar brings the balance | salary against costs, comparing offers | 20 the salary · 250 the balance | ObjectScale, scaleMotion |
| `harbour` | a crane lifts a container off a small ship and sets it on a truck, then loads one from a second truck into the gap; the load swings and is caught by the way of driving; repeats after 840 frames | logistics jobs, Hamburg, trade | 56 the lift · 104 the ride · 300 the landing · 490 the box from the second truck | ObjectCrane, craneMotion |
| `canallock` | a cut model with both waters: a barge waits below, comes in, the gates close, water lifts it five metres, it leaves for the upper water; a board shows the gates from above | going up a level, step by step | 34 it comes in · 160 the water rises · 288 the gates open | ObjectWaterLock, waterlockMotion |
| `daynight` | a small old town through 24 hours: shadows, sunset, full moon, lamps, windows; sun, clouds, moon and stars float free over it | living in Germany, working hours, one day | 90 day · 200 sunset · 240 night | ObjectDayTown, dayMotion |
| `thunderstorm` | tower cloud, stillness, gust, downpour with two bolts, rainbow | a crisis that passes, bad news then good | 100 the gust · 168 downpour · 270 rainbow | ObjectStorm, stormMotion |
| `candle` | lit, burns down in a time lapse, blown out, catches again through its smoke, put out | winter, energy costs, patience, "it is not over" | 40 lit · 92 time lapse · 255 blown out · 322 lit again | ObjectCandle, candleMotion |
| `soapbubble` | blown from a ring, wobbles, shimmers in true film colours, bursts at a touch | a dream, a bubble, a promise that bursts | 32 blown · 100 colours · 290 the burst | ObjectBubble, bubbleMotion |
| `marblerun` | screw lift, ramps, loop, seesaw switch, funnel, sound steps, bell; runs for ever | a process that runs by itself, many ways to one goal | any | ObjectMarbles, marbleMotion |
| `elevator` | a house cut open: a suitcase rides from the hall to the office, the counterweight comes down | moving up, a career step, a new job | 4 it rolls in · 60 the ride · 184 the arrival | ObjectElevator, elevatorMotion |
| `popupbook` | a book opens and a German old town stands up out of the page | welcome to Germany, a new chapter, the start of a video | 24 it opens · 90 the town stands up · 196 lights | ObjectPopup, popupMotion |
| `hotairballoon` | filled on a meadow, set up by the flame, flies; the island below tips up and shows fields, river and village; lands | a new start, overview, "from above" | 104 it stands up · 176 it lifts off · 240 over the land | ObjectBalloon, balloonMotion |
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
| `cablecar` | valley station of a gondola lift, cut open: a cabin lets go of the rope that never stops, tyres brake it so that its swing dies exactly at the end, it creeps round the flat rope wheel with open doors, is sped up and grips again; round windows show the grip from the side and cut through; the line climbs over a tower into a cloud, where the cabins come from and go to; runs for ever | getting on without stopping the world, onboarding, a smooth start in a new job, "the line keeps moving", weekend in the Alps | 86 the grip opens · 170 the swing · 234 it grips · 270 over the tower | ObjectCableCar, cableCarMotion |
| `drawbridge` | a road bridge with one leaf: yellow, red, barriers, lock pins, then the leaf rises; a magnifying glass on the pier shows the counterweight that sinks in the pit; the ship lights turn green and a sailing boat comes towards us in true depth; everything back in order; runs for ever | one after the other, rules and right of way, waiting for approval, balance, "your turn now", opening a way through | 40 yellow light · 110 the pit · 160 the leaf rises · 290 the boat passes · 416 touch-down | ObjectDrawbridge, drawbridgeMotion |
| `letterjourney` | one light blue letter all the way, on free-standing stages: a gust pushes it into a yellow post box (cut open), a van takes the bag, a sorting machine at true speed, then 12 times slower with a magnifier: stamp roller, reader, orange bar marks; the switch throws it into pocket 87; a truck through the night; sorted again by house number; through a brass slot onto the mat, where a cat pulls it over | sending documents, "your letter from the office", waiting for post, moving and registering an address | 12 into the box · 58 the van · 108 the machine · 148 the postmark · 192 bar marks · 255 the pocket · 312 night drive · 345 the row of houses · 373 the door and the cat | ObjectLetter, letterMotion |
| `towercrane` | a house grows storey by storey on a small free-standing building site: bricks course by course, props, a bucket that pours each slab, a scaffold always one storey ahead; magnifiers show bricks, slab and how the crane climbs one mast section; it sets the rafters and the green tree, then the wind turns it over lit windows | construction and trade jobs, building a career step by step, a new home, Ausbildung | 18 first storey · 204 the crane climbs · 312 the rafters · 372 tiles · 390 the scaffold comes down · 424 evening | ObjectTowerCrane, towerMotion |
| `aquarium` | a planted tank on its cabinet, standing free: twelve neon tetras swim in bursts and glides, a clockwork drum on the lid drops food, the school turns like one fish and snaps up every flake, two angelfish glide through, a catfish dashes to its tablet; true perspective, light net on the sand, a magnifier shows what matters; runs for ever | an evening at home, feeding time, "everybody at once", reacting fast to an offer, calm and patience | 80 the drum turns · 112 the school rushes up · 170 the angelfish · 230 the catfish | ObjectAquarium, aquariumMotion |
| `beehive` | an open hive on a patch of grass, a comb with 3000 cells hangs free above it, bees fly around; a magnifier shows the queen and her court, the dance that shows the way to a lime tree (same 40 degrees on the comb and outside), nectar dries to honey and gets its lid, a young bee gnaws its way out, fanners and a guard at the slot; runs for ever | teamwork, everyone has a job, passing on good tips, nature in Germany, saving for later | 46 the queen · 144 the dance · 200 the angle and the map · 284 honey and birth · 372 a wasp at the slot | ObjectBeehive, beehiveMotion |
| `airport` | a free piece of land under a jet at sunrise: it sinks more and more slowly, main wheels first, one puff, spoilers, reverse, nose down; the land runs on until tower and terminal come; chocks, belt loader and baggage cart, five bags ride down the belt (one box has an ear); a round magnifier shows wheels and bags; calm end | arriving in Germany, moving, visa granted, first day, airport and ground staff jobs | 60 the landing · 180 it rolls to the stand · 290 the hold opens · 330 the bags | ObjectAirport, airportMotion |
| `breadoven` | a free-standing tunnel oven cut open: dough drops, lye, knife, salt, heat; a magnifier goes with one pretzel (it rises for six minutes, then only browns); the basket on its scale tips after seven; runs for ever | bakery jobs and Ausbildung, night shifts, German food, "things need their time", step by step | 20 the lye · 60 the knife · 140 into the oven · 296 the basket | ObjectBreadoven, breadovenMotion |

`STILL_AT` (ObjectsLife.tsx) holds the frame a thumbnail shows of such an object.

Icon names for `icon` fields: `briefcase building calendar check clock euro doc globe cap house pin chat plane rocket
search sparkles star trend users cross question shield language arrow` (each is both a Lucide pictogram, ISC
licence, and an illustrated object). In `list` items only `check` / `cross` change the mark.

## Transitions (`src/kit/transitions.tsx`)

| Name | Look | Chosen automatically when the next scene is |
|---|---|---|
| `lift` | camera cranes up: the old scene sinks back and away, the new one rises from depth | hook, quote, image and anything else (alternating with slide) |
| `push` | vertical push: the old scene is pushed up and back, the new one arrives from below | list, steps |
| `slide` | sideways parallax slide ("the other side") | compare |
| `zoom` | dolly through the old scene into the new one | stat, cta (big reveals) |
| `wipe` | a yellow sign with an ink leading edge sweeps across and uncovers the next scene | bars, salary (data) |
| `flap` | departure-board slats turn shut and open again | jobs |

Each transition is one camera move: both halves use `EASE.cine`, the old scene stays solid until the new
one's own content starts to appear (never an empty frame), and a short blur peaks mid-move and is exactly zero at rest.
`Video.tsx` never uses the same transition twice in a row.

Every transition is 14 frames, centred on the scene's spoken word. CSS only (no WebGL), so renders stay fast.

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
| `rackFocus` | the lens lets go of A and finds B | a detail matters |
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
| `dialTurn` | the rings of a safe dial turn until they show B | bank, blocked account, solving something |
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
| `calendarFlip` | the pages of a wall calendar fly over, the last one is B | time passes, deadlines |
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
  `SEAMLESS_LEAD` (26) frames earlier; items still land on their spoken word.
- Motion blur follows a 180° shutter: half of the way moved in one frame (`smearOf`). Straight moves use an SVG blur along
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
| `Shine` | `duration`, `repeatEvery` (at least 90), `radius`, `color` | a glint over a card or badge; put it last inside the card |
| `CameraShake` | `direction` (90 = downwards) | something heavy lands: a stamp, a sign. Once per second at most |
| `HandheldDrift` | `seed` | a quiet scene that should feel filmed. Not together with a shake |
| `DepthBlur` | - | a back layer goes soft and pale, so the object in front stands out |
| `Grain`, `Vignette` | - | on in every video, on the background only |
| `Shockwave` | `size`, `color`, `children` (the object, for the bent air) | a ring that races away from a hit |
| `ImpactFlash` | `color` | one soft flash, never above 20 %. On the light background use a colour: white cannot be seen |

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
`frostMotion.ts`, `crumpleMotion.ts`, `sparkMotion.ts`). They need time: give the scene 130 frames or more. All of them stay clear of the brand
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

**On without asking:** `Grain` + `Vignette` on the background; `coins` when a `stat` shows money (icon `euro` or a value
with €) and in every `salary` scene; `CameraShake` when the stamp of `check` or `anmeldung` comes down.

**On request:** a `hook`, `stat` or `quote` scene takes one effect by name: `"vfx": "confetti"`. Names: `coins confetti rain
snow dust paper leaves petals hearts notes balloons bubbles stars sparks glow streak shake handheld depthBlur shockwave flash
motionBlur trail grain vignette speedLines fireworks godRays spotlight windGust fog comicBurst radar inkSplash flames smokePuff
lightning orbit scan viewfinder reflection skyline trainView autobahn harbour alps christmasMarket forest sky bunting
fairyLights markerCircle markerArrows markerRays clockSpin gearWorks blueprint growArrow shieldDome questionMarks
notificationPop steam newSticker inkWater paperBurn frost paperCrumple paperOpen grinderSparks ironFilings
smokeRing chladni whirlwind ripples silkReveal glassShatter particleForm prism waveBreak`, plus `shine` on a
`quote` with `by`. `salary` takes the ones that lie behind the scene. `depthBlur` reads `"vfx_back"` (an object name, default
`berlin`). `"none"` switches off the scene's own effects. Demos: 80 scenes with a `vfx` field in `src/demo-props.json`.

Rules when adding one:

- **Text is never blurred or covered.** Particles, glows, flashes and grain lie before the text in the page, so text is
  drawn over them. Only `Shine` crosses text, and never stronger than 40 % (contrast stays at 4.8 : 1).
- **A scene effect gets `zone`** (`src/kit/textZone.ts`): where the words and the object of this scene stand, in pixels. What falls
  or flies must go past the words on their left and right, or stay under them. An object effect gets `room`: the free units
  above the object up to the brand mark. An effect may have two parts with one name (in `SCENE_FX` and in `OBJECT_FX`).
- The background is almost white and light cannot be added to white: glows and flares are tinted, in normal blending.
- Nothing flashes more than once a second.
- Same input, same picture: `random(seed)` with a seed per piece, never `Math.random()` and never the frame in the seed.
- Movement is real: free fall for coins, air drag and tumbling for paper, streaks as long as the shutter is open.
- Expensive, so don't: `backdrop-filter`, live `feTurbulence`, one filter per particle.

## Scenes (`src/scenes/Scenes.tsx`) — the `type` values in `cues.json`

| type | Built from | Fields |
|---|---|---|
| `hook` | SceneObject? · Kinetic · FlagStripe · **DepartureBoard**? (kicker = its LED label; without `flap` the kicker is a dark tag) · Line on a yellow band | `headline`, `kicker`, `flap` (word on tiles, any length: tiles shrink to fit), `sub`, `icon` |
| `stat` | SceneObject · the number on **split-flap tiles** (`SplitFlap isNumeric`: digits flip through digits, signs sit on narrow tiles; text values use `Counter`) · Ruler · Kinetic · Line | `value`, `label`, `sub`, `icon`, `tone: "warn"` |
| `list` | Kinetic title · ruled board lines with a ✓/✕ block; the line being spoken flashes yellow | `title`, `items: [{text, on, icon: check/cross}]` |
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
(0.82). A scene that comes out bigger is scaled down to fit, so long text never leaves the frame.
`hook`, `stat` and `quote` also take `icon_from` and `icon_speed` (see "Simulated objects with a long story").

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
an SVG fragment on a 200×200 artboard that takes `t` (frames since it appeared) and nothing else.

1. Draw it with the style in `objectStyle.tsx`: 5 px ink outline, three tones per surface (fill, shade, highlight),
   palette colours only, no gradients or blur, plenty of small true-to-life detail, no invented numbers or names.
2. Make it animate its meaning: parts assemble in the first second, one clear action follows (a stamp presses,
   coins stack), then a small idle motion. It must read as finished by frame 60 and never leave the artboard.
3. Register it under its icon name in that file's map (`OBJECTS`, `CORE_OBJECTS`, `WORK_OBJECTS`, `LIFE_OBJECTS`, `JOB_OBJECTS`, `DAILY_OBJECTS`, `TOWN_OBJECTS` or `CITY_OBJECTS`) and add the
   name to the `SceneObject` row above. Scripts then use it through the ordinary `icon` field.
   **Never draw people** (owner's decision, 23 Dec 2026): no figures, faces or hands. A job is shown by its workplace
   and tools that work by themselves. Tools that travel use `reach` (soft start and stop); other timing helpers are in
   `objectStyle.tsx`.
   **Never guess how a thing looks or moves.** Look at real photos and documents first (REA, web search), copy how it is
   really built and the order in which it really works, then simulate what has weight: `physics.ts` gives `simulate`,
   `spring` and a perspective `camera`. Models to follow: `ObjectFridge`, `ObjectAnmeldung`, `ObjectAtm`, `ObjectPostbox`
   with their `…Motion.ts`, and the simulated objects above. An object with a long story gets a row in their table and a
   frame in `STILL_AT`. No company logos or state emblems: draw a neutral one.
4. Render it at three moments and look at it before using it in a video.
