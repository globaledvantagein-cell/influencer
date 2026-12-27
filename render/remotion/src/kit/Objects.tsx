import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, spring } from "remotion";
import { soft } from "./calm";
import { blurOf, EASE, SPRING, clamp } from "./motion";
import { type Draw, INK, PAPER, YELLOW, YELLOW_D, o } from "./objectStyle";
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
import { Own, OwnIds } from "./ownIds";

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

/**
 * Sparkles — the "NEW" seal, cut like an official stamp: a scalloped navy edge, lettering that runs round the
 * rim and keeps turning, two fine rings, and NEW pressed into a yellow centre with a small star above and
 * below. It turns softly into its place and a glint crosses the centre once.
 */
const SparklesObject: Draw = ({ t }) => {
  const p = soft(t, 0, 26);
  const glint = interpolate(t, [28, 64], [-80, 90], { ...clamp, easing: EASE.camera });
  const scallops = 24;
  const edge = Array.from({ length: scallops }, (_, i) => {
    const a = (i / scallops) * Math.PI * 2;
    const a2 = ((i + 0.5) / scallops) * Math.PI * 2;
    const a3 = ((i + 1) / scallops) * Math.PI * 2;
    return `${i === 0 ? `M${100 + Math.cos(a) * 88} ${100 + Math.sin(a) * 88}` : ""} Q${100 + Math.cos(a2) * 98} ${100 + Math.sin(a2) * 98} ${100 + Math.cos(a3) * 88} ${100 + Math.sin(a3) * 88}`;
  }).join(" ");
  const star = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.44;
      return `${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`;
    }).join(" ");
  return (
    <g transform={`translate(100 100) scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -30 - 8}) translate(-100 -100)`} opacity={soft(t, 0, 14)}>
      <path d={`${edge} Z`} fill="#16264A" {...o} />
      <circle cx="100" cy="100" r="80" fill="none" stroke="#F7F1E3" strokeWidth="1.6" />
      {/* lettering round the rim, turning slowly */}
      <defs>
        <Own.path id="seal-rim" d="M100 100 m-67 0 a67 67 0 1 1 134 0 a67 67 0 1 1 -134 0" />
      </defs>
      <g transform={`rotate(${t * 0.7} 100 100)`}>
        <text fontFamily="Barlow Condensed" fontWeight="700" fontSize="17" fill="#F7F1E3">
          <Own.textPath href="#seal-rim" textLength="412" lengthAdjust="spacing">
            NEW ON THE SITE ★ NEW ON THE SITE ★
          </Own.textPath>
        </text>
      </g>
      <circle cx="100" cy="100" r="54" fill={YELLOW} {...o} strokeWidth={4} />
      <path d="M100 46 A54 54 0 0 1 100 154 A40 54 0 0 0 100 46 Z" fill={YELLOW_D} opacity="0.55" />
      <circle cx="100" cy="100" r="46" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="1.5 5" strokeLinecap="round" />
      <polygon points={star(100, 66, 8)} fill={INK} />
      <polygon points={star(100, 136, 8)} fill={INK} />
      <text x="100" y="115.6" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="43" letterSpacing="1.6" fill={INK}>
        NEW
      </text>
      <Own.clipPath id="seal-clip">
        <circle cx="100" cy="100" r="52" />
      </Own.clipPath>
      <Own.path d={`M${92 + glint} 40 l14 0 l-30 120 l-14 0 Z`} fill={PAPER} opacity="0.5" clipPath="url(#seal-clip)" />
    </g>
  );
};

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
