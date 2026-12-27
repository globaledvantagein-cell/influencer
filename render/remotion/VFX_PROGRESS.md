# 27 December, afternoon: second object round

- **29 more new objects**, all passed by the reviewer: offices and arriving (photo booth, waiting numbers, letter boxes, ticket machine, S-Bahn door, night train ...), jobs (plumber, welder, care, hotel, milling machine ...), life (kitchen, washing cellar, Christmas market, allotment ...)
- **Ten more old ones redrawn**: Berlin, Munich, Hamburg, Cologne, Frankfurt, house, building, language, mail, plane
- Thumbnails show the right moment of every new object; `tools/showObjects.mjs ... --at=still` shows them all in one picture

# 27 December, night: the object round

- **35 new objects**, built from photographs and real measures, every one passed by a strict reviewer who looks at every corner large. Office, study and work: ObjectsOffice.tsx. Home, street and seasons: ObjectsHome.tsx. Table in KIT.md, "Objects that work like the real thing"
- **57 older objects redrawn** with real depth, clean corners and nothing hanging over an edge: first the papers (passport, card, ticket, contract, payslip, CV ...), then the plainest of the rest. Portraits on papers are empty photo fields now
- **Every copy of an object on a page has its own ids** (`ownIds.tsx`), so the same object may stand in two neighbouring scenes
- New tool `tools/showObjects.mjs`: objects large, at many moments, in one picture

# 26 December: the 15 fixes from the 60 fps test, and seven new packs

- **All 15 points are done**, see the commits on 26 December. New: words and object are measured on the page, so every effect knows where they stand
- **All 213 effects checked** in a hook with a flap board, a hook, a quote and a stat, at four moments, in both formats (`tools/checkCover.mjs`): nothing covers the words or the site name
- **30 new effects** for the topics of englishjobsgermany.com: jobs of the week (23), visa and news (24), pay (26), study and first job (27), life in Germany (28), the website (29), calm scenery for list, steps, compare, bars, stat and cta (30)
- **Rendering is faster for every video** (26 December, evening): a plain scene takes about a fifth less time, effects up to 40 % less. The grain is painted once, and Chrome paints a scene into one layer instead of up to thirty
- **The slowest effects are fast now** (27 December; a plain scene = 1.0): `rainToSun` 2.0 to 1.33, `borderOpens` 1.9 to 1.2, `alertBells` 1.8 to 1.45, `flowerBloom` 1.75 to 1.32, `siteBuilds` 1.65 to 1.32, `guillocheWeave` 1.65 to 1.32, `compassNeedle` 1.6 to 1.12, `cityFolds` 1.6 to 1.47, `offerRain` 1.6 to 1.33, `tideFoam` 1.6 to 1.25, `roomUnpacks` 1.55 to 1.18, `aurora` 1.2. All calm sceneries cost nothing (1.0)
- **Packs 31 to 34 are in** (27 December): getting the interview, which city, rules and deadlines, first and last second. 16 effects, cost 1.06 to 1.41. Weak spot: with long headlines in 16:9 the scenes of pack 31 are only a thin strip

# Night run of 24 December: progress

Updated after every finished piece, newest first. Goal: as many outstanding new effects as possible, detail before number.
At most 6 builders at a time. Everything lies on the branch `kit/simulated-round-two`; `main` is untouched; no pictures in git.

## Count

| | Finished and checked | Being built |
|---|---|---|
| New effects since the evening of 23 December | 131 | 0 |
| Objects freed from the square | 30 | 0 |

## Log

| Time | What |
|---|---|
| 07:57 | Effect pack 22, time, accepted: word calendar, four seasons on a turning world, sundial garden, layers of coloured sand, cams that open a flower. End of the night run: 131 new effects |
| 07:56 | Repaired: the smoke ring is real smoke now, the punched tape leaves the screen free |
| 07:54 | Effect pack 25, sea, accepted: ABSAGE becomes ZUSAGE in the sand, whirlpool of forms with a rescue, glowing jellyfish, growing reef, message in a bottle to Hamburg |
| 07:42 | Effect pack 20, paperwork, accepted: snail mail with a yes, peacock of folders, forms that fly home, stamp carousel, checklist watered by rain |
| 07:34 | Effect pack 21, travel, accepted: road map that unfolds with landmarks, stamps for Anmeldung, Steuer-ID, Konto and job, baggage belt, compass, hiking route to the job |
| 07:25 | Effect pack 19, money, accepted: notes that sort themselves into envelopes, coin fountain, savings jars, coin towers, price tags on an umbrella with a till |
| 07:04 | Effect pack 18, animals, accepted: life of a swallowtail, fireflies that find one beat, a school of fish, geese carrying the suitcase over Germany, a bee swarm that finds a home. Demo video of the night rendered (81 s) |
| 06:48 | Effect pack 17, minerals and sand, accepted: geode that breaks open, crystals growing on threads, giant snowflake, salt lake with flamingos, walking dune. More than 100 new effects |
| 06:41 | Effect pack 16, physics toys, accepted: rainbow spring on an escalator, marbles that need three tries, gyroscope, domino bridge, pendulum wave. Ink in water repaired for long scenes; all story objects and earlier effects tested for hidden faults |
| 06:08 | Effect pack 15, music, accepted: organ, bell tower over an old town, metronomes that fall into step, swallows as notes, mixing desk. Every effect of the packs is now also tested for ghost copies in videos; two faults found and fixed |
| 05:48 | Effect pack 12, building, accepted: brick arch, crane delivery with a crate, scaffold round an old CV, paint roller, tape measure |
| 05:43 | Effect pack 13, traces of travel, accepted: car tracks in the snow, steam train, stunt plane with smoke rings, parasail behind a boat, bicycle lights at night |
| 05:40 | Effect pack 14, kitchen, accepted: toast that pops, flour cloud, latte art, salt and pepper, noodles and letter soup. Grid shock repaired and accepted: words are free now, only about 5 % slower |
| 05:25 | Effect pack 08, plants, accepted: tree through the seasons with a hedgehog, dandelion seeds, water lily that opens round the object, summer meadow in the wind, climbing vine |
| 05:17 | Effect pack 10, data, accepted: circuit board with a missing skill, telegraph line with swallows, server rack with a cat, rain of old data carriers, teleprinter with punched tape. Known: the tape covers part of the object |
| 05:05 | Effect pack 11, celebration, accepted: party poppers with paper rosettes, sky lanterns over a lake, confetti frozen in the air, flying cork, struck medal |
| 04:49 | Effect pack 05, energy, four accepted: hologram that becomes real, plasma under a glass bell, magnetic liquid, wind-up clockwork with tin toys. The fifth (grid shock) goes back |
| 04:44 | Effect pack 09, heat, accepted: ring of candles, camp fire with embers, volcano cut open, sparkler, warm air with storks. Drive C was full from about 700 leftover test renders: being cleaned, new renders use drive D |
| 03:59 | Effect pack 07, thick liquids, accepted: honey and bees, lava lamp, liquid metal signs, oil colours on a puddle, marbled paint |
| 03:44 | Effect pack 06, space, accepted: solar eclipse, planet rings, star warp with a cockpit, meteor shower over Europe, constellation |
| 03:35 | Effect pack 04, cloth and paper, accepted: gift ribbon, theatre curtain, wax seal, origami crane, paper streamers. Known: the curtain renders 37 % slower in 16:9 |
| 03:10 | Effect pack 03, light, accepted: neon sign mirrored in a puddle, rose window, light trails of night traffic, light net in a pool, mirror ball |
| 03:01 | Effect pack 02, sky, accepted: northern lights, hailstorm under an umbrella, rainbow, sunrise over the sea, tornado |
| 02:50 | Effect pack 01, water, accepted: splash crown, melting ice, rain on the window, waterfall, bubble column |
| 02:44 | New effects accepted: silk cloth pulled off the object, breaking glass, object built from sand, prism that gives the colours back, breaking wave | 131 | 0 | Four corrected effects accepted: sparks and saw work under the words, leaves and ash go round them, ink settles on the floor, smoke ring goes round the object. New helper keeps effects clear of words and logo. Looked at 20 older objects: none has a square |
| 01:46 | Freed from the square: cable car, drawbridge, harbour, canal lock, lighthouse, steam engine, balloon, ferris wheel, old town. That was the last group |
| 01:22 | Freed from the square: orrery, printing press, parcel sorter, record player, candle, soap bubble, thunderstorm, wind turbine, paper plane |
| 01:15 | Freed from the square: airport, bread oven. Softer changes between the stages of letter's journey and tower crane |
| 00:57 | Freed from the square: aquarium, beehive. Second look at vending machine, safe, letter's journey, tower crane: accepted |
| 00:50 | Rules for effects raised: at least 12 real details for each one, before drawing |
| 00:45 | Effect packs set up: one file per pack, so several builders can add effects side by side. 34 packs planned (170 ideas) |
| 00:40 | Freed from the square: vending machine, safe, tower crane, letter's journey |
| 00:32 | Demo video of ten effects (57 s, no sound). Four weak points found and sent back: smoke ring, grinder sparks, whirlwind, empty lower half |
| 00:15 | Freed from the square: music box, moka pot, pinball, starlings |
| 00:10 | New effects: ink in water, burning paper, frost, crumpling paper, opening paper, grinder sparks, iron filings, smoke ring, sand figures, whirlwind, ripples |

## Still open

- Tested with a real voice on 24 December: the Short eg021 passed the quality check. No script asks for one of the new effects yet
- For you to decide: `skyLanterns` (pack 11). Its builder reports that letting real sky lanterns fly is forbidden in nearly all German states (not checked with an official source). Use it only as a dream picture, or tell me to remove it
- Slow to render, use once per video: `autumnTree` (about twice the computing time of a plain scene), `flowerBloom` (about a third more), `routeDraw` in 16:9 (about 40 % more). A repair for the first two was tried and did not help
- `formsFly` (pack 20) and `seasonsTurn` (pack 22) are exactly at the flicker limit in a Short (6 light changes per second, counted on only a tenth of the picture)
- Demo video of 14 effects (81 s, no sound), on the laptop only: `build/kit-preview/night-demo.mp4`
