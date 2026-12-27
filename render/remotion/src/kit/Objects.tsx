import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, spring } from "remotion";
import { soft } from "./calm";
import { blurOf, EASE, SPRING, clamp, swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREY, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_D, d, none, o } from "./objectStyle";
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
/**
 * Plane — the kit's showpiece, drawn like a technical plate. It ASSEMBLES: fuselage first, then the tail, wings,
 * engines and gear glide in from an exploded view and close softly. Then it comes alive:
 * the gear retracts, both engine fans spin, the beacon and wing-tip lights swell, contrails stream back and
 * the airframe rides a slow pitch. Behind it an instrument ring turns: tick marks, four colour arcs that draw
 * round in turn, a counter-rotating dashed ring and a heading pointer.
 * Detail: window row, cockpit glazing, two doors, panel seams, cheat line, flag tail bands, flap and slat
 * lines, winglet, pylons, intake lips, nav lights, registration marks.
 */
const PlaneObject: Draw = ({ t }) => {
  const part = (delay: number, dx: number, dy: number) => {
    const p = soft(t, delay, delay + 24);
    return { transform: `translate(${dx * 0.5 * (1 - p)} ${dy * 0.5 * (1 - p)})`, opacity: soft(t, delay, delay + 12) };
  };
  const live = soft(t, 40, 64); // 0 while assembling, 1 once it flies
  const pitch = -9 + Math.sin(t / 26) * 1.6 * live;
  const bob = Math.sin(t / 17) * 3 * live;
  const gear = soft(t, 46, 70); // 0 down, 1 retracted
  const fan = t * 20;
  /** A lamp that swells once in every `period`. */
  const blink = (period: number, offset = 0) => 0.12 + 0.88 * swell(((t + offset) % period) / 20);
  const ring = soft(t, 0, 22);
  const arcs: [string, number][] = [
    [BLUE, 0],
    [YELLOW, 1],
    [RED, 2],
    [GREEN, 3],
  ];
  const engine = (x: number, y: number, s: number, delay: number) => (
    <g {...part(delay, 0, 46)}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M2 -6 L8 -14 H20 L16 -6 Z" fill={GREY} {...d} strokeWidth={2.5} />
        <path d="M-16 -7 Q-18 0 -16 7 L14 8 Q22 8 22 0 Q22 -8 14 -8 Z" fill={PAPER} {...o} strokeWidth={3.5} />
        <path d="M-16 2 Q-17 5 -16 7 L14 8 Q22 8 22 0 Q20 5 13 5 Z" fill={PAPER_D} {...none} />
        <path d="M-16 -7 Q-18 0 -16 7 L-9 6 V-6 Z" fill={GREY} {...d} strokeWidth={2} />
        <path d="M-2 -8 V8 M6 -8 V8" stroke={INK} strokeWidth="1.2" opacity="0.4" />
        <ellipse cx="20" cy="0" rx="4.5" ry="8" fill={INK} {...d} strokeWidth={2.5} />
        <ellipse cx="20" cy="0" rx="3.2" ry="6.4" fill="#2B3350" {...none} />
        {[0, 60, 120].map((r) => (
          <path key={r} d="M20 -6 L20 6" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" opacity="0.85" transform={`rotate(${r + fan} 20 0) scale(0.5 1)`} style={{ transformOrigin: "20px 0px" }} />
        ))}
        <circle cx="20" cy="0" r="1.6" fill={YELLOW} />
        <path d="M-20 -3 h-8 M-20 2 h-12" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1 4" strokeDashoffset={-t * 1.5} opacity={live * 0.9} />
      </g>
    </g>
  );
  const wheel = (x: number, len: number, delay: number, swing: number) => (
    <g {...part(delay, 0, 30)}>
      <g transform={`rotate(${gear * swing} ${x} 112)`} opacity={1 - gear}>
        <path d={`M${x} 112 v${len}`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d={`M${x} ${112 + len * 0.5} l5 -6`} stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx={x - 3} cy={112 + len} r="5" fill={INK} />
        <circle cx={x + 4} cy={112 + len} r="5" fill={INK} />
        <circle cx={x - 3} cy={112 + len} r="1.8" fill={GREY} />
        <circle cx={x + 4} cy={112 + len} r="1.8" fill={GREY} />
      </g>
    </g>
  );
  return (
    <>
      {/* ---- instrument ring behind the aircraft ---- */}
      <g opacity={ring}>
        <circle cx="100" cy="100" r="97" fill="none" stroke={INK} strokeWidth="1" opacity="0.25" />
        <g transform={`rotate(${t * 0.35} 100 100)`}>
          {Array.from({ length: 72 }).map((_, i) => {
            const a = (i / 72) * Math.PI * 2;
            const r1 = i % 6 === 0 ? 84 : 88;
            return <path key={i} d={`M${100 + Math.cos(a) * 93} ${100 + Math.sin(a) * 93} L${100 + Math.cos(a) * r1} ${100 + Math.sin(a) * r1}`} stroke={INK} strokeWidth={i % 6 === 0 ? 1.6 : 0.9} opacity={i % 6 === 0 ? 0.7 : 0.35} />;
          })}
          <path d="M100 2 l4 9 h-8 Z" fill={RED} />
        </g>
        {arcs.map(([color, i]) => {
          const p = soft(t, 3 + i * 5, 31 + i * 5);
          return <circle key={color} cx="100" cy="100" r="78" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" pathLength={4} strokeDasharray={`${p * 0.88} 4`} transform={`rotate(${-90 + i * 90 + 5 + t * 0.12} 100 100)`} />;
        })}
        <circle cx="100" cy="100" r="70" fill="none" stroke={INK} strokeWidth="1" strokeDasharray="1 5" opacity="0.5" transform={`rotate(${-t * 0.6} 100 100)`} />
        <path d="M100 14 V30 M100 170 V186 M14 100 H30 M170 100 H186" stroke={INK} strokeWidth="1.2" opacity="0.5" />
      </g>

      {/* ---- the aircraft ---- */}
      <g transform={`translate(0 ${bob}) rotate(${pitch} 100 100)`}>
        {/* contrails */}
        <g opacity={live}>
          {[96, 104].map((y, i) => (
            <path key={y} d={`M24 ${y} H-30`} stroke={PAPER} strokeWidth={5 - i} strokeLinecap="round" strokeDasharray="14 7" strokeDashoffset={t * 3} opacity="0.9" />
          ))}
        </g>
        {/* far wing and far engine (behind the fuselage) */}
        <g {...part(12, 10, -50)}>
          <path d="M98 88 L82 54 L95 53 L128 86 Z" fill={BLUE_D} {...o} strokeWidth={3.5} />
          <path d="M88 62 L118 84" stroke={BLUE_L} strokeWidth="1.3" opacity="0.7" />
        </g>
        {engine(134, 117, 0.7, 18)}
        {/* tailplane */}
        <g {...part(8, -50, 0)}>
          <path d="M34 98 L10 92 L12 85 L44 90 Z" fill={BLUE_D} {...o} strokeWidth={3.5} />
        </g>
        {/* tail fin with the flag bands and rudder line */}
        <g {...part(5, -44, -30)}>
          <path d="M36 88 L20 44 L40 44 L66 86 Z" fill={BLUE} {...o} strokeWidth={4} />
          <path d="M23.6 54 L46 54 L50 61 L26.2 61 Z" fill={INK} {...none} />
          <path d="M26.2 61 L50 61 L54 68 L28.8 68 Z" fill={RED} {...none} />
          <path d="M28.8 68 L54 68 L58 75 L31.4 75 Z" fill={YELLOW} {...none} />
          <path d="M30 46 L50 86" stroke={INK} strokeWidth="1.3" opacity="0.5" />
          <path d="M36 88 L20 44 L40 44 L66 86 Z" fill="none" {...o} strokeWidth={4} />
          <circle cx="30" cy="42" r="2.6" fill={RED} opacity={blink(56)} />
        </g>
        {/* gear */}
        {wheel(86, 15, 20, 70)}
        {wheel(158, 13, 22, -70)}
        {/* fuselage */}
        <g {...part(0, 0, 0)}>
          <path d="M28 97 Q27 87 42 86 L142 84 Q166 84 180 95 Q185 100 180 105 Q168 113 142 113 L54 113 Q34 111 28 97 Z" fill={PAPER} {...o} strokeWidth={4} />
          <path d="M30 101 Q38 111 54 113 L142 113 Q168 113 180 105 Q183 102 183 100 Q170 108 142 108 L56 108 Q40 108 30 101 Z" fill={PAPER_D} {...none} />
          {/* cheat line */}
          <path d="M34 100 H166 Q174 100 180 98" fill="none" stroke={BLUE} strokeWidth="3.4" />
          <path d="M38 104 H160" stroke={YELLOW} strokeWidth="1.4" />
          {/* cockpit glazing and radome seam */}
          <path d="M160 88 Q170 88 176 94 L166 95 L158 92 Z" fill={INK} {...none} />
          <path d="M163 89.5 L166 94" stroke={PAPER} strokeWidth="0.9" />
          <path d="M172 90 Q178 100 172 110" fill="none" stroke={INK} strokeWidth="1" opacity="0.45" />
          {/* window row */}
          {Array.from({ length: 15 }).map((_, i) => (
            <rect key={i} x={58 + i * 6.3} y="90.5" width="3.4" height="5" rx="1.5" fill={INK} opacity={i === 7 ? 0 : 1} />
          ))}
          {/* doors */}
          {[49, 102.5, 150].map((x) => (
            <rect key={x} x={x} y="89" width="6" height="13" rx="2" fill="none" stroke={INK} strokeWidth="1.2" />
          ))}
          {/* panel seams and registration */}
          {[72, 96, 124, 140].map((x) => (
            <path key={x} d={`M${x} 85 V113`} stroke={INK} strokeWidth="0.8" opacity="0.22" />
          ))}
          <path d="M40 94 h3 M45 94 h1.5 M48 94 h3" stroke={INK} strokeWidth="1.6" opacity="0.7" />
          <path d="M28 97 Q27 87 42 86 L142 84 Q166 84 180 95 Q185 100 180 105 Q168 113 142 113 L54 113 Q34 111 28 97 Z" fill="none" {...o} strokeWidth={4} />
          <circle cx="104" cy="83" r="2.2" fill={RED} opacity={blink(64, 28)} />
        </g>
        {/* near wing with flap / slat lines and winglet */}
        <g {...part(14, -8, 52)}>
          <path d="M88 106 L58 156 L78 156 L132 108 Z" fill={BLUE} {...o} strokeWidth={4} />
          <path d="M96 118 L70 156 L78 156 L132 108 Z" fill={BLUE_D} {...none} opacity="0.75" />
          <path d="M84 116 L62 152 M112 116 L74 152 M122 112 L92 138" stroke={BLUE_L} strokeWidth="1.3" opacity="0.8" />
          <path d="M88 106 L58 156 L78 156 L132 108 Z" fill="none" {...o} strokeWidth={4} />
          <path d="M58 156 L50 140 L57 138 L68 156 Z" fill={RED} {...o} strokeWidth={3} />
          <circle cx="60" cy="158" r="2.4" fill={PAPER} stroke={INK} strokeWidth="1" opacity={blink(48, 14)} />
          <circle cx="76" cy="158" r="2" fill={GREEN} />
        </g>
        {engine(112, 126, 1, 20)}
      </g>
    </>
  );
};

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
