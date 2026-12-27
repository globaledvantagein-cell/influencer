import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { spring } from "remotion";
import { blurOf, SPRING } from "./motion";
import { type Draw } from "./objectStyle";
import { CITY_OBJECTS } from "./ObjectsCities";
import { CORE_OBJECTS } from "./ObjectsCore";
import { DAILY_OBJECTS } from "./ObjectsDaily";
import { LIFE_OBJECTS } from "./ObjectsLife";
import { JOB_OBJECTS } from "./ObjectsJobs";
import { TOWN_OBJECTS } from "./ObjectsTown";
import { CalendarObject } from "./ObjectCalendar";
import { CardObject } from "./ObjectCard";
import { DocObject } from "./ObjectDoc";
import { PassportObject } from "./ObjectPassport";
import { TicketObject } from "./ObjectTicket";
import { PinObject } from "./ObjectPin";
import { PlaneObject } from "./ObjectPlane";
import { HOME_OBJECTS } from "./ObjectsHome";
import { OFFICE_OBJECTS } from "./ObjectsOffice";
import { WORK_OBJECTS } from "./ObjectsWork";
import { Globe3D } from "./Globe3D";
import { COLORS } from "./theme";
import { IconBadge } from "./UI";
import { SearchObject } from "./ObjectSearch";
import { TrendObject } from "./ObjectTrend";
import { BuildingObject } from "./ObjectBuilding";
import { QuestionObject } from "./ObjectQuestion";
import { ClockObject } from "./ObjectClock";
import { StarObject } from "./ObjectStar";
import { LaptopObject } from "./ObjectLaptop";
import { ArrowObject } from "./ObjectArrow";
import { HouseObject } from "./ObjectHouse";
import { CapObject } from "./ObjectCap";
import { LanguageObject } from "./ObjectLanguage";
import { OwnIds } from "./ownIds";
import { SparklesObject } from "./ObjectSparkles";

/**
 * The object library: flat 2-D illustrated objects that ANIMATE THEIR MEANING (coins stack up, a document gets
 * stamped, a plane crosses its route, a calendar day gets circled, a house lights up and opens its door).
 *
 * One drawing style for every object, so they look like one illustrator made them:
 *  - 200×200 artboard, 5 px ink outline with round joins; inner detail lines are 3 px
 *  - every surface has three tones: the fill, a darker shade on the right / underside, a light highlight top-left
 *  - brand palette only: ink, white, blue, yellow, flag red, green (+ their shade tones below)
 *  - small props give scale and place (a bush, a path, a luggage tag); no gradients, no blur
 *
 * <SceneObject name="euro" start={10} size={320} />   — `name` is the icon name cues.json already uses.
 * A name without an object falls back to the pictogram sign (IconBadge), so every icon name works.
 * Reuse, never redraw: add a new object here once and register it in OBJECTS.
 */

/** Globe: the real 3-D dotted globe (Globe3D.tsx) with routes from our viewers' countries landing on Germany. */
const GlobeObject: Draw = ({ t }) => <Globe3D t={t} radius={84} />;

export const OBJECTS: Record<string, Draw> = {
  plane: PlaneObject,
  calendar: CalendarObject,
  cap: CapObject,
  house: HouseObject,
  doc: DocObject,
  globe: GlobeObject,
  pin: PinObject,
  clock: ClockObject,
  search: SearchObject,
  trend: TrendObject,
  building: BuildingObject,
  question: QuestionObject,
  language: LanguageObject,
  star: StarObject,
  sparkles: SparklesObject,
  arrow: ArrowObject,
  passport: PassportObject,
  card: CardObject,
  laptop: LaptopObject,
  ticket: TicketObject,
  ...CITY_OBJECTS,
  ...CORE_OBJECTS,
  ...DAILY_OBJECTS,
  ...JOB_OBJECTS,
  ...TOWN_OBJECTS,
  ...WORK_OBJECTS,
  ...LIFE_OBJECTS,
  ...OFFICE_OBJECTS,
  ...HOME_OBJECTS,
};

/**
 * A scene's hero object. It grows softly into its place with a small turn, casts a flat ground shadow, then plays its
 * own animation and keeps a slow idle sway. Names without an illustrated object get the pictogram sign instead.
 */
/** Object stories run a little slower than they are written: calm, and the eye can follow every part. */
export const STORY_TEMPO = 0.8;
const WAKE = 14; // ticks an object takes to come up to its own speed, so its story starts softly
/** The moment of an object's story `t` ticks after it appeared, and the other way round (for what has to happen together with it). */
export const storyAt = (t: number, speed = 1) => STORY_TEMPO * speed * (t <= 0 ? 0 : t < WAKE ? (t * t) / (2 * WAKE) : t - WAKE / 2);
export const whenStory = (moment: number, speed = 1) => { const run = Math.max(0, moment) / (STORY_TEMPO * speed); return run < WAKE / 2 ? Math.sqrt(2 * WAKE * run) : run + WAKE / 2; };

/** While its parts gather, some rise from below: they come out of the ground, not out of the words of the scene. */
const ARRIVED = 26; // ticks
const GROUND = "inset(-100% -100% -6% -100%)"; // open on all other sides
/** `from` and `speed`: which part of a long story (snow globe, flock, splash) is shown, and how fast; it still arrives the same way. */
export const SceneObject: React.FC<{ name: string; start?: number; size?: number; from?: number; speed?: number }> = ({ name, start = 0, size = 300, from = 0, speed = 1 }) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  const Draw = OBJECTS[name];
  if (!Draw) return <IconBadge name={name} start={start} size={size * 0.6} />;
  const t = frame - start;
  const s = spring({ frame: t, fps, config: SPRING.bouncy });
  const sway = Math.sin(t / 34) * 1.4 * Math.min(1, Math.max(0, t) / 40);
  return (
    // the mark lets the matchMorph transition find the hero object
    <div data-scene-object={name} style={{ position: "relative", width: size, height: size * 1.04 }}>
      <div style={{ position: "absolute", left: "14%", right: "14%", bottom: 0, height: size * 0.07, borderRadius: "50%", background: COLORS.ink, opacity: 0.14 * s, scale: `${0.5 + 0.5 * s} 1` }} />
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        style={{ position: "absolute", left: 0, top: 0, overflow: "visible", clipPath: t < ARRIVED ? GROUND : undefined, scale: String(0.72 + 0.28 * s), translate: `0px ${((1 - s) * size * 0.05).toFixed(2)}px`, rotate: `${((1 - s) * -5 + sway).toFixed(3)}deg`, transformOrigin: "50% 90%", opacity: Math.min(1, s * 1.6), filter: blurOf((1 - s) * size * 0.014) }}
      >
        <OwnIds>
          <Draw t={from + storyAt(t, speed)} />
        </OwnIds>
      </svg>
    </div>
  );
};
