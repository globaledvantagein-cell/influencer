import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { interpolate, spring } from "remotion";
import { blend, loop, puff, soft, toAndFro } from "./calm";
import { blurOf, EASE, SPRING, clamp, swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, Block, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, d, ease, iso, none, o } from "./objectStyle";
import { CITY_OBJECTS } from "./ObjectsCities";
import { CORE_OBJECTS } from "./ObjectsCore";
import { DAILY_OBJECTS } from "./ObjectsDaily";
import { LIFE_OBJECTS } from "./ObjectsLife";
import { JOB_OBJECTS } from "./ObjectsJobs";
import { TOWN_OBJECTS } from "./ObjectsTown";
import { PinObject } from "./ObjectPin";
import { HOME_OBJECTS } from "./ObjectsHome";
import { OFFICE_OBJECTS } from "./ObjectsOffice";
import { WORK_OBJECTS } from "./ObjectsWork";
import { Globe3D } from "./Globe3D";
import { COLORS } from "./theme";
import { IconBadge } from "./UI";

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
/** House: lights come on window by window, the door swings open, smoke curls from the chimney, the bushes rustle. */
const HouseObject: Draw = ({ t }) => {
  const door = soft(t, 20, 48);
  const lit = (at: number) => soft(t, at, at + 16);
  const rustle = Math.sin(t / 13) * 1.8;
  const window = (x: number, at: number) => (
    <g>
      <rect x={x - 3} y="111" width="34" height="38" rx="3" fill={PAPER} {...o} />
      <rect x={x + 2} y="116" width="24" height="28" fill={blend(lit(at), SKY, YELLOW)} {...none} />
      <path d={`M${x + 2} 144 L${x + 14} 116 H${x + 22} L${x + 10} 144 Z`} fill={YELLOW_L} {...none} opacity={lit(at)} />
      <path d={`M${x + 14} 116 V144 M${x + 2} 130 H${x + 26}`} {...d} />
      {/* flower box */}
      <rect x={x - 5} y="149" width="38" height="9" rx="2" fill={RED_D} {...d} />
      {[4, 14, 24].map((fx, i) => (
        <g key={fx} transform={`rotate(${rustle * (i - 1)} ${x + fx} 149)`}>
          <path d={`M${x + fx} 149 v-7`} stroke={GREEN_D} strokeWidth="3" strokeLinecap="round" />
          <circle cx={x + fx} cy="140" r="4" fill={i === 1 ? YELLOW : RED} {...d} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
  return (
    <>
      {/* smoke */}
      {[0, 1, 2].map((i) => {
        const p = ((t + i * 22) % 66) / 66;
        return <circle key={i} cx={146 + Math.sin(p * 4 + i) * 6 * p} cy={42 - p * 38} r={5 + p * 8} fill={PAPER} {...d} opacity={puff(p, 0.25) * soft(t, 0, 20)} />;
      })}
      {/* chimney behind the roof */}
      <rect x="134" y="44" width="22" height="44" fill={RED} {...o} />
      <rect x="146" y="46" width="8" height="40" fill={RED_D} {...none} />
      <rect x="130" y="38" width="30" height="10" rx="2" fill={INK} {...o} />
      {/* walls: front + shaded side */}
      <rect x="40" y="96" width="120" height="80" fill={PAPER} {...o} />
      <rect x="128" y="98" width="30" height="76" fill={PAPER_D} {...none} />
      <path d="M40 104 H160" stroke={PAPER_D} strokeWidth="6" />
      {/* roof with overhang, shaded half and three rows of tiles */}
      <path d="M16 104 L100 30 L184 104 L172 112 L100 50 L28 112 Z" fill={BLUE_D} {...o} />
      <path d="M28 104 L100 42 L172 104 Z" fill={BLUE} {...o} />
      <path d="M100 42 L172 104 H100 Z" fill={BLUE_D} {...none} />
      {[62, 78, 92].map((y, i) => {
        const half = (y - 42) * 1.16;
        return <path key={y} d={`M${100 - half + 6} ${y} Q${100 - half / 2} ${y + 5 + i} 100 ${y} T${100 + half - 6} ${y}`} fill="none" stroke={BLUE_L} strokeWidth="3" strokeLinecap="round" />;
      })}
      <path d="M28 104 L100 42 L172 104" fill="none" {...o} />
      {/* round attic window */}
      <circle cx="100" cy="78" r="11" fill={blend(lit(8), SKY, YELLOW)} {...o} strokeWidth={4} />
      <path d="M100 67 V89 M89 78 H111" {...d} />
      {window(50, 15)}
      {window(123, 24)}
      {/* door: frame, dark inside, the leaf that opens, step */}
      <rect x="84" y="118" width="34" height="58" rx="3" fill={INK} {...o} />
      <path d={`M86 120 L${116 - door * 20} ${120 + door * 7} V${176 + door * 5} L86 176 Z`} fill={RED} {...d} />
      <path d={`M91 127 L${111 - door * 17} ${127 + door * 5} V${144 + door * 4} L91 142 Z M91 150 L${111 - door * 17} ${152 + door * 4} V${170 + door * 4} L91 169 Z`} fill={RED_D} {...none} />
      <circle cx={110 - door * 18} cy={150 + door * 3} r="3.5" fill={YELLOW} {...d} strokeWidth={2} />
      <rect x="78" y="174" width="46" height="8" rx="2" fill={GREY} {...o} strokeWidth={4} />
      {/* bushes */}
      <g transform={`rotate(${rustle} 30 180)`}>
        <path d="M12 182 Q8 160 24 160 Q30 146 42 158 Q56 158 52 182 Z" fill={GREEN} {...o} strokeWidth={4} />
        <path d="M30 182 Q34 166 46 168 Q54 172 52 182 Z" fill={GREEN_D} {...none} />
      </g>
      <g transform={`rotate(${-rustle} 172 180)`}>
        <path d="M150 182 Q146 162 160 162 Q168 150 178 160 Q192 162 188 182 Z" fill={GREEN} {...o} strokeWidth={4} />
        <path d="M170 182 Q174 168 184 170 Q190 174 188 182 Z" fill={GREEN_D} {...none} />
      </g>
      <path d="M6 182 H194" {...o} />
    </>
  );
};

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
    return { transform: `translate(${dx * (1 - p)} ${dy * (1 - p)})`, opacity: soft(t, delay, delay + 12) };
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

/** Graduation cap on its diploma: the tassel swings slowly, the ribbon stirs. */
const CapObject: Draw = ({ t }) => {
  const sway = Math.sin(t / 14) * (5 + 6 * (1 - soft(t, 0, 130)));
  const flutter = Math.sin(t / 15 + 1) * 3;
  return (
    <>
      {/* rolled diploma behind */}
      <g transform="rotate(-12 100 160)">
        <rect x="30" y="146" width="140" height="26" rx="13" fill={PAPER} {...o} />
        <path d="M44 152 H150" stroke={PAPER_D} strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="166" cy="159" rx="6" ry="13" fill={PAPER_D} {...d} />
        <rect x="88" y="142" width="18" height="34" fill={RED} {...d} />
        <path d={`M92 176 l-6 ${16 + flutter} l10 -6 l6 ${8 - flutter} Z`} fill={RED_D} {...d} />
      </g>
      {/* cap: skull band, board with shade, button */}
      <path d="M56 98 V128 Q100 158 144 128 V98" fill={INK} {...o} />
      <path d="M62 118 Q100 144 138 118" fill="none" stroke={GREY} strokeWidth="3" strokeLinecap="round" />
      <path d="M100 38 L190 82 L100 126 L10 82 Z" fill={BLUE} {...o} />
      <path d="M100 126 L190 82 L100 82 Z" fill={BLUE_D} {...none} />
      <path d="M100 38 L190 82 L100 126 L10 82 Z" fill="none" {...o} />
      <path d="M46 78 L100 52" stroke={BLUE_L} strokeWidth="4" strokeLinecap="round" />
      <g transform={`rotate(${sway} 100 82)`}>
        <path d="M100 82 Q142 90 164 102 V134" fill="none" stroke={YELLOW_D} strokeWidth="5" strokeLinecap="round" />
        <rect x="156" y="132" width="16" height="10" rx="3" fill={YELLOW_D} {...d} />
        <path d="M157 142 v22 M161 142 v26 M165 142 v24 M169 142 v20" stroke={YELLOW} strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="82" r="8" fill={YELLOW} {...d} />
    </>
  );
};

/** Document: lines write themselves under a small photo box, a signature is written and a green stamp is laid on. */
const DocObject: Draw = ({ t }) => {
  const sign = soft(t, 26, 50);
  const stamp = soft(t, 44, 64);
  return (
    <>
      <path d="M52 30 H134 L166 62 V184 H52 Z" fill={PAPER_D} {...o} />
      <path d="M40 20 H122 L156 54 V176 H40 Z" fill={PAPER} {...o} />
      <path d="M122 20 V54 H156 Z" fill={PAPER_D} {...o} />
      <rect x="54" y="38" width="30" height="34" rx="3" fill={SKY} {...d} />
      <circle cx="69" cy="50" r="6" fill={BLUE} />
      <path d="M58 70 Q69 56 80 70 Z" fill={BLUE} />
      {[0, 1].map((i) => {
        const p = soft(t, 2 + i * 5, 18 + i * 5);
        return <path key={i} d={`M94 ${46 + i * 14} h${[20, 14][i] * p}`} stroke={INK} strokeWidth="6" strokeLinecap="round" opacity={Math.min(1, p * 5)} />;
      })}
      {[0, 1, 2, 3].map((i) => {
        const w = [86, 92, 74, 56][i];
        const p = soft(t, 8 + i * 5, 30 + i * 5);
        return <path key={i} d={`M56 ${92 + i * 16} h${w * p}`} stroke={GREY} strokeWidth="6" strokeLinecap="round" opacity={Math.min(1, p * 8)} />;
      })}
      <path d="M56 162 H104" {...d} strokeDasharray="1 7" />
      <path d="M58 158 q6 -14 10 -2 t8 -4 t8 6 t10 -8 q6 -2 8 6" fill="none" stroke={BLUE} strokeWidth="3.5" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - sign} />
      <g transform={`translate(128 146) scale(${1.45 - 0.45 * stamp}) rotate(${-8 - 6 * stamp})`} opacity={soft(t, 44, 57)}>
        <circle r="30" fill={GREEN} {...o} />
        <circle r="23" fill="none" stroke={PAPER} strokeWidth="2.5" strokeDasharray="2 5" />
        <path d="M-13 0 L-4 10 L14 -10" fill="none" stroke={PAPER} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
};

/** Globe: the real 3-D dotted globe (Globe3D.tsx) with routes from our viewers' countries landing on Germany. */
const GlobeObject: Draw = ({ t }) => <Globe3D t={t} radius={84} />;

/** Alarm clock: the hands sweep to their time, then the hammer swings between the bells and the sound spreads softly. */
const ClockObject: Draw = ({ t }) => {
  const p = soft(t, 4, 56);
  const ringing = swell((t - 50) / 50);
  const nod = Math.sin(((t - 50) / 25) * Math.PI) * ringing;
  const sound = swell((t - 54) / 44);
  return (
    <g transform={`rotate(${nod * 1.4} 100 108)`}>
      <path d="M64 170 L50 188 M136 170 L150 188" {...o} strokeWidth={8} />
      {[-1, 1].map((sgn) => (
        <g key={sgn} transform={`translate(${100 + sgn * 50} 40) rotate(${sgn * 38})`}>
          <path d="M-24 8 Q-24 -18 0 -18 Q24 -18 24 8 Z" fill={YELLOW} {...o} />
          <path d="M4 -17 Q24 -14 24 8 H10 Q14 -8 4 -17 Z" fill={YELLOW_D} {...none} />
        </g>
      ))}
      <path d={`M100 22 v14`} {...o} strokeWidth={7} transform={`rotate(${nod * 24} 100 36)`} />
      <circle cx="100" cy="108" r="72" fill={RED} {...o} />
      <path d="M100 36 A72 72 0 0 1 100 180 A60 72 0 0 0 100 36 Z" fill={RED_D} {...none} />
      <circle cx="100" cy="108" r="58" fill={PAPER} {...o} strokeWidth={4} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r2 = i % 3 ? 49 : 44;
        return <path key={i} d={`M${100 + Math.cos(a) * 54} ${108 + Math.sin(a) * 54} L${100 + Math.cos(a) * r2} ${108 + Math.sin(a) * r2}`} stroke={INK} strokeWidth={i % 3 ? 3 : 5} strokeLinecap="round" />;
      })}
      <path d="M100 108 V68" {...o} strokeWidth={6} transform={`rotate(${p * 360} 100 108)`} />
      <path d="M100 108 H132" stroke={BLUE} strokeWidth="6" strokeLinecap="round" transform={`rotate(${-90 + p * 150} 100 108)`} />
      <circle cx="100" cy="108" r="7" fill={INK} />
      <circle cx="100" cy="108" r="2.5" fill={YELLOW} />
      {[-1, 1].map((sgn) => <path key={sgn} d={`M${100 + sgn * 82} 34 l${sgn * 10} -8 M${100 + sgn * 88} 52 l${sgn * 12} 0`} {...d} opacity={sound} transform={`translate(${sgn * (sound * 3 - 3)} ${2 - sound * 2})`} />)}
    </g>
  );
};

/** Search: a magnifier sweeps down a list of listings and stops on the one it found, which lights up yellow. */
const SearchObject: Draw = ({ t }) => {
  const p = soft(t, 4, 50);
  const x = -34 + p * 50 + Math.sin(p * Math.PI * 2) * 10;
  const y = -30 + p * 44;
  const found = soft(t, 42, 60);
  return (
    <>
      <rect x="28" y="34" width="130" height="150" rx="12" fill={PAPER_D} {...o} />
      <rect x="20" y="26" width="130" height="150" rx="12" fill={PAPER} {...o} />
      {[0, 1, 2, 3].map((i) => {
        const hit = i === 2 ? found : 0;
        return (
          <g key={i}>
            <rect x="30" y={38 + i * 34} width="110" height="26" rx="6" fill={YELLOW} stroke={INK} strokeWidth="3" opacity={hit} />
            <rect x="36" y={43 + i * 34} width="16" height="16" rx="4" fill={blend(hit, "#C2C9D6", INK)} />
            <path d={`M60 ${47 + i * 34} h${[58, 44, 62, 36][i]} M60 ${56 + i * 34} h${[34, 52, 40, 48][i]}`} stroke={blend(hit, "#C2C9D6", INK)} strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      })}
      <g transform={`translate(${x} ${y})`}>
        <path d="M134 134 L178 178" stroke={INK} strokeWidth="18" strokeLinecap="round" />
        <path d="M140 140 L174 174" stroke={RED} strokeWidth="9" strokeLinecap="round" />
        <circle cx="106" cy="106" r="42" fill={SKY} fillOpacity="0.6" {...o} strokeWidth={8} />
        <circle cx="106" cy="106" r="36" fill="none" stroke={GREY} strokeWidth="2.5" />
        <path d="M82 96 Q88 78 106 78" fill="none" stroke={PAPER} strokeWidth="6" strokeLinecap="round" />
      </g>
    </>
  );
};

/** Office block: windows light up floor by floor, a flag waves on the roof and the entrance awning is in the brand yellow. */
const BuildingObject: Draw = ({ t }) => {
  const wave = Math.sin(t / 11) * 3.5;
  return (
    <>
      <path d="M92 28 V8" {...o} />
      <path d={`M92 8 Q104 ${6 + wave} 116 10 Q104 ${16 - wave} 92 20 Z`} fill={RED} {...d} />
      <rect x="120" y="82" width="62" height="100" fill={SKY} {...o} />
      <rect x="158" y="84" width="22" height="96" fill="#A9C4F5" {...none} />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={130 + c * 22} y={94 + r * 26} width="14" height="16" rx="2" fill={blend(soft(t, 24 + r * 6 + c * 4, 42 + r * 6 + c * 4), PAPER, YELLOW)} {...d} strokeWidth={2.5} />),
      )}
      <rect x="30" y="28" width="100" height="154" fill={PAPER} {...o} />
      <rect x="104" y="30" width="24" height="150" fill={PAPER_D} {...none} />
      <rect x="26" y="22" width="108" height="10" rx="2" fill={INK} {...o} strokeWidth={4} />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2].map((c) => {
          const on = soft(t, 6 + (3 - r) * 8 + c * 3, 24 + (3 - r) * 8 + c * 3);
          return (
            <g key={`${r}${c}`}>
              <rect x={42 + c * 28} y={42 + r * 27} width="18" height="19" rx="2" fill={blend(on, SKY, YELLOW)} {...d} strokeWidth={2.5} />
              <path d={`M${51 + c * 28} ${42 + r * 27} v19`} stroke={INK} strokeWidth="2" />
            </g>
          );
        }),
      )}
      <rect x="64" y="154" width="32" height="28" fill={BLUE} {...o} strokeWidth={4} />
      <path d="M80 154 V182" {...d} />
      <path d="M56 154 H104 L98 142 H62 Z" fill={YELLOW} {...o} strokeWidth={4} />
      <path d="M10 182 H192" {...o} />
    </>
  );
};

/**
 * Calendar, built in isometric 3-D like a wall of day tiles: 28 tiles rise out of a slab in a wave, the days
 * that have passed get a green tick one by one, and the deadline tile stands taller in red with a ring
 * pulsing on it. A red header bar with two binder rings sits along the back edge.
 */
const CalendarObject: Draw = ({ t }) => {
  const cols = 7;
  const rows = 4;
  const deadline = 13; // the 14th day
  const tiles: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const rise = soft(t, 2 + (r + c) * 1.8, 22 + (r + c) * 1.8);
      const isDeadline = i === deadline;
      const done = i < deadline ? soft(t, 26 + i * 2.2, 40 + i * 2.2) : 0;
      const h = (isDeadline ? 0.3 + 0.75 * soft(t, 48, 72) : 0.3) * rise;
      const x = -4.1 + c * 1.18;
      const y = -1.9 + r * 1.18;
      tiles.push(
        <g key={i} opacity={Math.min(1, rise * 2)}>
          <Block x={x} y={y} w={1} dp={1} h={h} top={isDeadline ? RED : blend(done, PAPER, "#DDF3E5")} left={isDeadline ? RED_D : PAPER_D} right={isDeadline ? "#C4161D" : "#C9D1DF"} sw={1.6} />
          {done > 0 && <path d={`M${iso(x + 0.25, y + 0.55, h)} L${iso(x + 0.45, y + 0.78, h)} L${iso(x + 0.8, y + 0.28, h)}`} fill="none" stroke={GREEN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - done} opacity={Math.min(1, done * 4)} />}
          {isDeadline && <path d={`M${iso(x + 0.5, y + 0.2, h)} L${iso(x + 0.5, y + 0.62, h)} M${iso(x + 0.5, y + 0.78, h)} L${iso(x + 0.5, y + 0.82, h)}`} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" opacity={soft(rise, 0.5, 1)} />}
        </g>,
      );
    }
  }
  const ring = loop(t, 66, 56);
  return (
    <>
      {/* base slab */}
      <Block x={-4.6} y={-3.6} w={9.1} dp={6.9} h={0.35} z={-0.35} top={PAPER} left={PAPER_D} right="#C9D1DF" sw={3} />
      {/* header bar with binder rings */}
      <Block x={-4.6} y={-3.6} w={9.1} dp={1.3} h={0.55} top={RED} left={RED_D} right="#C4161D" sw={2.6} />
      {[-2.6, 2.4].map((x) => (
        <g key={x}>
          <path d={`M${iso(x, -3.2, 0.55)} C${iso(x, -3.2, 2.2)} ${iso(x, -4.4, 2.2)} ${iso(x, -4.4, 0.2)}`} fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d={`M${iso(x, -3.2, 0.55)} C${iso(x, -3.2, 2.2)} ${iso(x, -4.4, 2.2)} ${iso(x, -4.4, 0.2)}`} fill="none" stroke={GREY} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      ))}
      <path d={`M${iso(-3.9, -2.9, 0.56)} L${iso(-0.6, -2.9, 0.56)}`} stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
      {tiles}
      {ring > 0 && (
        <path
          d={`M${iso(-4.1 + 6 * 1.18 - 0.5 - ring, -1.9 + 1.18 - 0.5 - ring, 1.06)} L${iso(-4.1 + 6 * 1.18 + 1.5 + ring, -1.9 + 1.18 - 0.5 - ring, 1.06)} L${iso(-4.1 + 6 * 1.18 + 1.5 + ring, -1.9 + 1.18 + 1.5 + ring, 1.06)} L${iso(-4.1 + 6 * 1.18 - 0.5 - ring, -1.9 + 1.18 + 1.5 + ring, 1.06)} Z`}
          fill="none"
          stroke={RED}
          strokeWidth="2"
          opacity={puff(ring, 0.3)}
        />
      )}
    </>
  );
};

/**
 * Trend, built in isometric 3-D: four towers rise from a gridded plate, each taller than the last, the tallest
 * in brand blue with a flag planted on top; a red line climbs from roof to roof and ends in an arrowhead.
 */
const TrendObject: Draw = ({ t }) => {
  const heights = [1.6, 2.6, 3.7, 5.2];
  const grown = heights.map((h, i) => h * soft(t, 3 + i * 6, 31 + i * 6));
  const line = soft(t, 36, 64);
  const flag = soft(t, 54, 74);
  const tops = grown.map((h, i) => iso(-3.2 + i * 1.9 + 0.6, 0.6, h));
  return (
    <>
      <Block x={-4.4} y={-2.2} w={8.8} dp={4.6} h={0.4} z={-0.4} top={PAPER} left={PAPER_D} right="#C9D1DF" sw={3} />
      {[-3, -1.5, 0, 1.5, 3].map((x) => (
        <path key={x} d={`M${iso(x, -2.2)} L${iso(x, 2.4)}`} stroke={GREY} strokeWidth="0.9" opacity="0.5" />
      ))}
      {[-1.2, 0, 1.2].map((y) => (
        <path key={y} d={`M${iso(-4.4, y)} L${iso(4.4, y)}`} stroke={GREY} strokeWidth="0.9" opacity="0.5" />
      ))}
      {grown.map((h, i) => {
        const isTop = i === 3;
        const x = -3.2 + i * 1.9;
        return (
          <g key={i}>
            <Block x={x} y={0} w={1.2} dp={1.2} h={Math.max(0.02, h)} top={isTop ? BLUE_L : "#3A3F4B"} left={isTop ? BLUE : INK} right={isTop ? BLUE_D : "#000000"} />
            {/* floor lines on the right face */}
            {Array.from({ length: Math.floor(heights[i]) }).map((_, f) => (
              <path key={f} d={`M${iso(x + 1.2, 0, f + 0.8)} L${iso(x + 1.2, 1.2, f + 0.8)}`} stroke={isTop ? BLUE_L : GREY} strokeWidth="1" opacity={0.7 * soft(h, f + 0.8, Math.min(f + 1.6, heights[i]))} />
            ))}
          </g>
        );
      })}
      <path d={`M${tops.join(" L")}`} fill="none" stroke={PAPER} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
      <path d={`M${tops.join(" L")}`} fill="none" stroke={RED} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
      {tops.map((p, i) => (
        <circle key={i} cx={p.split(" ")[0]} cy={p.split(" ")[1]} r="3.4" fill={PAPER} stroke={RED} strokeWidth="2.2" opacity={soft(line, i / 3 - 0.12, i / 3 + 0.0001)} />
      ))}
      {/* flag on the tallest tower */}
      <g opacity={soft(t, 54, 68)} transform={`translate(0 ${(1 - flag) * -18})`}>
        <path d={`M${iso(3.1, 0.6, 5.2)} L${iso(3.1, 0.6, 8)}`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <path d={`M${iso(3.1, 0.6, 8)} L${iso(4.9, 0.6, 7.4 + Math.sin(t / 11) * 0.18)} L${iso(3.1, 0.6, 6.7)} Z`} fill={YELLOW} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      </g>
    </>
  );
};

/** Question: a signpost at a fork with two boards pointing different ways; the "?" above it bobs and tilts. */
const QuestionObject: Draw = ({ t }) => {
  const bobble = Math.sin(t / 16) * 4;
  const board = (y: number, dir: 1 | -1, fill: string, at: number) => {
    const p = soft(t, at, at + 26);
    return (
      <g transform={`translate(${(1 - p) * dir * -40} 0)`} opacity={soft(t, at, at + 14)}>
        <path d={dir === 1 ? `M96 ${y} H150 L170 ${y + 15} L150 ${y + 30} H96 Z` : `M104 ${y} H50 L30 ${y + 15} L50 ${y + 30} H104 Z`} fill={fill} {...o} />
        <path d={dir === 1 ? `M106 ${y + 11} h34 M106 ${y + 20} h22` : `M94 ${y + 11} h-34 M94 ${y + 20} h-22`} stroke={fill === YELLOW ? INK : PAPER} strokeWidth="3.5" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <>
      <path d="M40 184 Q100 168 160 184" fill="none" stroke={GREEN} strokeWidth="10" strokeLinecap="round" />
      <rect x="94" y="64" width="12" height="118" rx="3" fill="#8A5A3A" {...o} />
      <path d="M102 66 V180" stroke="#6B4127" strokeWidth="4" />
      {board(80, 1, BLUE, 6)}
      {board(118, -1, YELLOW, 12)}
      <g transform={`translate(0 ${bobble}) rotate(${Math.sin(t / 21) * 6} 100 34)`}>
        <circle cx="100" cy="34" r="28" fill={RED} {...o} />
        <path d="M100 6 A28 28 0 0 1 100 62 A20 28 0 0 0 100 6 Z" fill={RED_D} {...none} />
        <path d="M90 28 Q90 18 100 18 Q111 18 111 28 Q111 34 104 37 Q100 39 100 44" fill="none" stroke={PAPER} strokeWidth="6" strokeLinecap="round" />
        <circle cx="100" cy="52" r="3.6" fill={PAPER} />
      </g>
    </>
  );
};

/** Language: two speech cards, "Hello" and "Hallo", swap places front to back, with a small swap arrow between. */
const LanguageObject: Draw = ({ t }) => {
  const swap = toAndFro(t, 60); // 0 → 1 → 0
  const card = (label: string, tag: string, fill: string, ink: string, isFront: boolean) => {
    const f = isFront ? 1 - swap : swap; // 1 = fully in front
    return (
      <g transform={`translate(${(isFront ? -1 : 1) * (22 - f * 14)} ${(isFront ? 1 : -1) * (20 - f * 16)}) scale(${0.86 + f * 0.14})`} style={{ transformOrigin: "100px 100px" }}>
        <path d="M34 62 H166 Q178 62 178 74 V124 Q178 136 166 136 H98 L74 158 L78 136 H34 Q22 136 22 124 V74 Q22 62 34 62 Z" fill={fill} {...o} />
        <path d="M150 64 H166 Q176 64 176 74 V124 Q176 134 166 134 H150 Z" fill="#000" opacity="0.14" />
        <text x="100" y="112" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="44" fill={ink}>
          {label}
        </text>
        <rect x="30" y="50" width="38" height="22" rx="5" fill={INK} />
        <text x="49" y="67" textAnchor="middle" fontFamily="Inter" fontWeight="700" fontSize="15" fill={PAPER}>
          {tag}
        </text>
      </g>
    );
  };
  // which card lies on top passes over softly in the middle of the swap
  const over = soft(swap, 0.3, 0.7);
  return (
    <>
      {over < 1 && card("Hallo", "DE", YELLOW, INK, false)}
      {card("Hello", "EN", BLUE, PAPER, true)}
      {over > 0 && <g opacity={over}>{card("Hallo", "DE", YELLOW, INK, false)}</g>}
      <g transform={`rotate(${swap * 180} 164 168)`}>
        <circle cx="164" cy="168" r="17" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M155 164 A10 10 0 0 1 173 164 M173 172 A10 10 0 0 1 155 172" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M173 164 l1 -6 l-6 2 Z M155 172 l-1 6 l6 -2 Z" fill={INK} />
      </g>
    </>
  );
};

/** Star: a gold medal on a striped ribbon; it swings slowly to rest and the star in its centre turns once. */
const StarObject: Draw = ({ t }) => {
  const swing = Math.sin(t / 13) * (1.2 + 6 * (1 - soft(t, 0, 130)));
  const spin = (1 - soft(t, 4, 56)) * 216;
  const star = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 30 : 13;
    return `${100 + Math.cos(a) * r},${124 + Math.sin(a) * r}`;
  }).join(" ");
  return (
    <g transform={`rotate(${swing} 100 14)`}>
      <path d="M70 12 H94 L112 76 H84 Z" fill={BLUE} {...o} />
      <path d="M106 12 H130 L116 76 H88 Z" fill={RED} {...o} />
      <path d="M78 12 L94 70 M122 12 L108 70" stroke={PAPER} strokeWidth="4" />
      <rect x="82" y="68" width="36" height="14" rx="4" fill={YELLOW_D} {...o} strokeWidth={4} />
      <circle cx="100" cy="124" r="52" fill={YELLOW_D} {...o} />
      <circle cx="100" cy="124" r="42" fill={YELLOW} {...d} />
      <circle cx="100" cy="124" r="42" fill="none" stroke={YELLOW_D} strokeWidth="2.5" strokeDasharray="2 6" />
      <polygon points={star} fill={PAPER} {...o} strokeWidth={4} transform={`rotate(${spin} 100 124)`} />
      <path d="M68 104 Q76 88 94 84" fill="none" stroke={YELLOW_L} strokeWidth="6" strokeLinecap="round" />
    </g>
  );
};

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
        <path id="seal-rim" d="M100 100 m-67 0 a67 67 0 1 1 134 0 a67 67 0 1 1 -134 0" />
      </defs>
      <g transform={`rotate(${t * 0.7} 100 100)`}>
        <text fontFamily="Barlow Condensed" fontWeight="700" fontSize="17" fill="#F7F1E3">
          <textPath href="#seal-rim" textLength="412" lengthAdjust="spacing">
            NEW ON THE SITE ★ NEW ON THE SITE ★
          </textPath>
        </text>
      </g>
      <circle cx="100" cy="100" r="54" fill={YELLOW} {...o} strokeWidth={4} />
      <path d="M100 46 A54 54 0 0 1 100 154 A40 54 0 0 0 100 46 Z" fill={YELLOW_D} opacity="0.55" />
      <circle cx="100" cy="100" r="46" fill="none" stroke={INK} strokeWidth="1.6" strokeDasharray="1.5 5" strokeLinecap="round" />
      <polygon points={star(100, 66, 8)} fill={INK} />
      <polygon points={star(100, 136, 8)} fill={INK} />
      <text x="100" y="118" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="52" letterSpacing="2" fill={INK}>
        NEW
      </text>
      <clipPath id="seal-clip">
        <circle cx="100" cy="100" r="52" />
      </clipPath>
      <path d={`M${92 + glint} 40 l14 0 l-30 120 l-14 0 Z`} fill={PAPER} opacity="0.5" clipPath="url(#seal-clip)" />
    </g>
  );
};

/**
 * Passport. It arrives closed, so the first thing you see is the burgundy cover with its gold crest and
 * lettering bars. Then it opens like a real booklet: the cover turns on the spine (its edge catching the
 * light as it passes), the photo page is revealed on the left and a visa page with fine security rings on
 * the right. A red entry stamp is pressed onto the visa page and a boarding-pass stub slides up behind it.
 */
const PassportObject: Draw = ({ t }) => {
  const open = soft(t, 12, 46); // 0 closed, 1 open
  const stamp = soft(t, 44, 64);
  const stub = soft(t, 54, 80);
  const turn = Math.cos(open * Math.PI); // 1 → -1: the cover's apparent width as it turns on the spine
  const shift = (1 - open) * -40; // closed, the booklet sits in the middle; open, the spine does
  const crest = (
    <>
      <circle cx="140" cy="90" r="21" fill="none" stroke={YELLOW} strokeWidth="3.2" />
      <circle cx="140" cy="90" r="15" fill="none" stroke={YELLOW} strokeWidth="1.4" strokeDasharray="1.5 3.5" />
      <path d="M119 90 h42 M140 69 v42 M125 76 q15 13 30 0 M125 104 q15 -13 30 0" fill="none" stroke={YELLOW} strokeWidth="2.2" />
      <path d="M116 126 h48 M122 138 h36" stroke={YELLOW} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M116 52 h48" stroke={YELLOW} strokeWidth="3" strokeLinecap="round" />
      <rect x="131" y="150" width="18" height="10" rx="2" fill="none" stroke={YELLOW} strokeWidth="2" />
      <circle cx="140" cy="155" r="2" fill={YELLOW} />
    </>
  );
  return (
    <g transform={`translate(${shift} 0)`}>
      {/* boarding-pass stub rising behind the visa page */}
      <g transform={`translate(0 ${-stub * 34})`} opacity={soft(open, 0.9, 1)}>
        <g transform="rotate(8 142 70)">
          <rect x="112" y="40" width="60" height="62" rx="5" fill={PAPER} {...o} strokeWidth={4} />
          <rect x="112" y="40" width="60" height="14" rx="5" fill={BLUE} />
          <path d="M120 64 h40 M120 74 h28" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        </g>
      </g>
      {/* page block edges (the booklet's thickness) */}
      <rect x="103" y="38" width="80" height="140" rx="8" fill={PAPER_D} {...o} strokeWidth={4} />
      {/* right-hand visa page */}
      <rect x="100" y="34" width="80" height="140" rx="8" fill="#FBF6EA" {...o} />
      <circle cx="140" cy="84" r="26" fill="none" stroke="#D9CDB4" strokeWidth="1.4" />
      <circle cx="140" cy="84" r="18" fill="none" stroke="#D9CDB4" strokeWidth="1.4" strokeDasharray="2 3" />
      <circle cx="140" cy="84" r="10" fill="none" stroke="#D9CDB4" strokeWidth="1.4" />
      <path d="M110 48 h60 M110 160 h60" stroke="#D9CDB4" strokeWidth="2" strokeDasharray="6 3" />
      <path d="M112 124 h36 M112 136 h52 M112 148 h44" stroke="#C9BDA2" strokeWidth="3.4" strokeLinecap="round" />
      <g transform={`translate(142 92) scale(${1.4 - 0.4 * stamp}) rotate(${-10 - 6 * stamp})`} opacity={soft(t, 44, 58) * 0.94}>
        <rect x="-31" y="-21" width="62" height="42" rx="6" fill="none" stroke={RED} strokeWidth="4" />
        <rect x="-26" y="-16" width="52" height="32" rx="3" fill="none" stroke={RED} strokeWidth="1.6" />
        <text x="0" y="-1" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="13.5" letterSpacing="1.5" fill={RED}>
          EINREISE
        </text>
        <path d="M-17 9 h34" stroke={RED} strokeWidth="2" strokeDasharray="3 3" />
      </g>
      {/* left-hand photo page: revealed once the cover has passed the middle */}
      {turn < 0 && (
        <g transform={`translate(100 0) scale(${-turn} 1) translate(-100 0)`}>
          <rect x="20" y="34" width="80" height="140" rx="8" fill="#FBF6EA" {...o} />
          <rect x="29" y="48" width="36" height="44" rx="4" fill={SKY} {...d} />
          <circle cx="47" cy="64" r="8.5" fill={BLUE} />
          <path d="M33 90 Q47 70 61 90 Z" fill={BLUE} />
          <path d="M71 54 h22 M71 66 h22 M71 78 h14" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M29 106 h64 M29 118 h48" stroke="#C9BDA2" strokeWidth="3.4" strokeLinecap="round" />
          <rect x="27" y="134" width="68" height="30" rx="3" fill={PAPER} stroke="#D9CDB4" strokeWidth="1.4" />
          <path d="M31 143 h60 M31 150 h60 M31 157 h60" stroke={INK} strokeWidth="2.2" strokeDasharray="4 2 2 2 6 2" />
        </g>
      )}
      {/* front cover, turning on the spine at x = 100 */}
      {turn > 0 && (
        <g transform={`translate(100 0) scale(${Math.max(0.03, turn)} 1) translate(-100 0)`}>
          <rect x="100" y="34" width="80" height="140" rx="8" fill="#7A1420" {...o} />
          <path d="M160 36 H172 Q178 36 178 44 V164 Q178 172 172 172 H160 Z" fill="#5C0E18" />
          <rect x="107" y="41" width="66" height="126" rx="5" fill="none" stroke={YELLOW_D} strokeWidth="1.8" />
          <path d="M112 46 L128 46" stroke="#B5404C" strokeWidth="3" strokeLinecap="round" />
          {crest}
        </g>
      )}
      {/* the cover's edge, bright for the moment it faces us */}
      <path d="M100 36 V172" stroke={YELLOW} strokeWidth="5" strokeLinecap="round" opacity={soft(1 - Math.abs(turn), 0.55, 0.95)} />
      {/* spine */}
      <path d="M100 34 V174" {...o} strokeWidth={5} />
      {open > 0.9 && [58, 104, 150].map((y) => <circle key={y} cx="100" cy={y} r="2" fill={PAPER} opacity={soft(open, 0.9, 1)} />)}
    </g>
  );
};

/**
 * Blue Card: a residence card that flips round to face us in 3-D, then fills in: the ring of twelve stars
 * appears one by one, the chip, the photo and the text lines draw, and a light band crosses the card.
 */
const CardObject: Draw = ({ t }) => {
  const flip = soft(t, 0, 28);
  const sx = Math.max(0.04, flip);
  const shine = interpolate(t, [48, 92], [-150, 150], { ...clamp, easing: EASE.camera });
  return (
    <g transform={`translate(100 104) rotate(${-8 + (1 - flip) * 20}) scale(${sx} 1) translate(-100 -104)`} opacity={soft(t, 0, 12)}>
      <rect x="18" y="58" width="172" height="104" rx="14" fill={BLUE_D} {...o} transform="translate(5 6)" />
      <rect x="14" y="52" width="172" height="104" rx="14" fill={BLUE} {...o} />
      <path d="M150 54 H172 Q184 54 184 66 V142 Q184 154 172 154 H150 Z" fill={BLUE_D} opacity="0.6" />
      <rect x="14" y="52" width="172" height="22" rx="0" fill={BLUE_D} opacity="0.7" />
      <path d="M26 63 h56" stroke={PAPER} strokeWidth="5" strokeLinecap="round" />
      <path d="M90 63 h22" stroke={YELLOW} strokeWidth="5" strokeLinecap="round" />
      {/* twelve stars */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const on = soft(t, 20 + i * 1.8, 34 + i * 1.8);
        return <circle key={i} cx={152 + Math.cos(a) * 19} cy={112 + Math.sin(a) * 19} r={3.6 * on} fill={YELLOW} stroke={INK} strokeWidth="1" />;
      })}
      {/* photo */}
      <rect x="26" y="84" width="40" height="50" rx="5" fill={SKY} {...d} opacity={ease(t, 16, 32)} />
      <circle cx="46" cy="102" r="9" fill={PAPER} {...d} strokeWidth={2} opacity={ease(t, 20, 36)} />
      <path d="M30 132 Q46 110 62 132 Z" fill={PAPER} {...d} strokeWidth={2} opacity={ease(t, 20, 36)} />
      {/* chip */}
      <g opacity={ease(t, 24, 40)}>
        <rect x="76" y="86" width="30" height="22" rx="4" fill={YELLOW} {...d} />
        <path d="M76 97 h30 M86 86 v22 M96 86 v22" stroke={YELLOW_D} strokeWidth="2" />
      </g>
      {[0, 1, 2].map((i) => {
        const p = soft(t, 28 + i * 5, 48 + i * 5);
        return <path key={i} d={`M76 ${118 + i * 9} h${[46, 34, 40][i] * p}`} stroke={PAPER} strokeWidth="4" strokeLinecap="round" opacity={0.95 * Math.min(1, p * 6)} />;
      })}
      <path d="M26 146 h148" stroke={PAPER} strokeWidth="2" strokeDasharray="5 2 2 2 8 2" opacity="0.7" />
      <clipPath id="card-clip">
        <rect x="16" y="54" width="168" height="100" rx="12" />
      </clipPath>
      <path d={`M${90 + shine} 40 l22 0 l-34 130 l-22 0 Z`} fill={PAPER} opacity="0.3" clipPath="url(#card-clip)" />
    </g>
  );
};

/**
 * Laptop: the lid opens, the screen lights up, a list of job rows glides in, a pointer moves to one row and
 * presses it — the row turns yellow and a tick is drawn beside it.
 */
const LaptopObject: Draw = ({ t }) => {
  const lid = soft(t, 0, 30);
  const press = swell((t - 58) / 16);
  const chosen = soft(t, 64, 80);
  const way = soft(t, 34, 60);
  const [px, py] = [150 - 54 * way, 150 - 54 * way - Math.sin(Math.PI * way) * 6];
  return (
    <>
      {/* base */}
      <path d="M10 150 H190 L176 172 H24 Z" fill={PAPER_D} {...o} />
      <path d="M22 156 H178" stroke={GREY} strokeWidth="2" strokeDasharray="6 4" />
      <rect x="82" y="162" width="36" height="6" rx="3" fill={GREY} />
      {/* lid, opening about its bottom edge */}
      <g transform={`translate(0 150) scale(1 ${0.06 + 0.94 * lid}) translate(0 -150)`}>
        <rect x="28" y="34" width="144" height="116" rx="10" fill={INK} {...o} />
        <rect x="36" y="42" width="128" height="100" rx="4" fill={blend(soft(t, 15, 33), "#2B3350", PAPER)} />
        <g opacity={soft(t, 20, 36)}>
          <rect x="36" y="42" width="128" height="14" fill={BLUE} />
          <circle cx="44" cy="49" r="2.5" fill={PAPER} />
          <rect x="52" y="46" width="60" height="6" rx="3" fill={PAPER} opacity="0.85" />
          {[0, 1, 2, 3].map((i) => {
            const row = soft(t, 20 + i * 4, 40 + i * 4);
            const hit = i === 1 ? chosen : 0;
            return (
              <g key={i} opacity={row} transform={`translate(${(1 - row) * 14} 0)`}>
                <rect x="42" y={62 + i * 19} width="116" height="15" rx="3" fill={blend(hit, "#EEF1F6", YELLOW)} stroke={INK} strokeOpacity={hit} strokeWidth="2" />
                <rect x="46" y={65 + i * 19} width="9" height="9" rx="2" fill={blend(hit, BLUE, INK)} />
                <path d={`M60 ${67.5 + i * 19} h${[52, 40, 60, 34][i]} M60 ${72.5 + i * 19} h${[30, 46, 24, 40][i]}`} stroke={blend(hit, GREY, INK)} strokeWidth="2.4" strokeLinecap="round" />
              </g>
            );
          })}
          {t > 68 && <path d="M140 86 l5 5 l9 -10" fill="none" stroke={GREEN} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - soft(t, 68, 88)} opacity={soft(t, 68, 74)} />}
        </g>
        <circle cx="100" cy="38" r="1.8" fill={GREY} />
      </g>
      {/* pointer */}
      <g transform={`translate(${px} ${py}) scale(${1 - 0.14 * press})`} opacity={soft(t, 30, 44)}>
        <path d="M0 0 V22 L6 16 L10 26 L14 24 L10 15 L18 15 Z" fill={INK} stroke={PAPER} strokeWidth="2" strokeLinejoin="round" />
      </g>
    </>
  );
};

/**
 * Ticket: a boarding pass slides out of its sleeve, with a tear line and notch, a route from origin to
 * destination that draws with a small plane on it, a barcode that is scanned slowly, and a stub that tips at the tear.
 */
const TicketObject: Draw = ({ t }) => {
  const out = soft(t, 0, 28);
  const route = soft(t, 20, 58);
  const tear = swell((t - 56) / 44) * 6;
  const scan = toAndFro(t - 34, 34);
  return (
    <g transform={`rotate(-10 100 100) translate(${(1 - out) * -50} 0)`} opacity={soft(t, 0, 14)}>
      <rect x="18" y="62" width="172" height="92" rx="12" fill={INK} opacity="0.16" transform="translate(4 7)" />
      {/* main part */}
      <path d="M26 56 H136 A8 8 0 0 0 136 56 V148 H26 Q14 148 14 136 V68 Q14 56 26 56 Z" fill={PAPER} {...o} />
      <rect x="14" y="56" width="122" height="22" fill={BLUE} />
      <path d="M26 56 H136 V78 H14 V68 Q14 56 26 56 Z" fill="none" {...o} />
      <path d="M24 67 h44" stroke={PAPER} strokeWidth="5" strokeLinecap="round" />
      <path d="M118 62 l10 5 l-10 5 Z" fill={YELLOW} />
      {/* route */}
      <circle cx="30" cy="102" r="5" fill={INK} />
      <circle cx="120" cy="102" r="5" fill={RED} {...d} strokeWidth={2} opacity={0.3 + 0.7 * soft(route, 0.85, 1)} />
      <path d="M36 102 Q75 74 114 102" fill="none" stroke={INK} strokeWidth="2.6" strokeDasharray="2 5" strokeLinecap="round" pathLength={1} />
      <path d="M36 102 Q75 74 114 102" fill="none" stroke={BLUE} strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - route} />
      <g transform={`translate(${36 + route * 78} ${102 - Math.sin(route * Math.PI) * 14}) rotate(${-24 + route * 48})`}>
        <path d="M-9 0 L8 -4 Q11 0 8 4 Z M-2 -1 l-5 -8 h4 l8 7 Z M-2 1 l-5 8 h4 l8 -7 Z" fill={INK} />
      </g>
      <path d="M24 122 h30 M24 132 h20 M70 122 h26 M70 132 h34" stroke={GREY} strokeWidth="4" strokeLinecap="round" />
      {/* stub, tipping at the tear line */}
      <g transform={`rotate(${tear} 136 148)`}>
        <path d="M136 56 H174 Q186 56 186 68 V136 Q186 148 174 148 H136 Z" fill={YELLOW} {...o} />
        <path d="M136 56 V148" stroke={INK} strokeWidth="2.4" strokeDasharray="4 5" />
        {[146, 150, 156, 160, 163, 169, 173, 176].map((x, i) => (
          <path key={x} d={`M${x} 70 V118`} stroke={INK} strokeWidth={i % 3 === 0 ? 3.4 : 1.8} />
        ))}
        <path d={`M142 ${70 + scan * 48} H180`} stroke={RED} strokeWidth="2" opacity={0.9 * soft(t, 24, 40)} />
        <path d="M146 130 h30 M146 138 h18" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <circle cx="136" cy="56" r="7" fill="#F1ECE6" {...d} />
      <circle cx="136" cy="148" r="7" fill="#F1ECE6" {...d} />
    </g>
  );
};

/** Arrow: a road sign with a big arrow; chevrons run across it one after another, pointing the way. */
const ArrowObject: Draw = ({ t }) => {
  const p = soft(t, 0, 28);
  return (
    <>
      <rect x="92" y="110" width="16" height="80" fill={GREY} {...o} />
      <path d="M102 112 V188" stroke="#7C8594" strokeWidth="5" />
      <g transform={`translate(${(1 - p) * -50} 0)`} opacity={soft(t, 0, 16)}>
        <rect x="16" y="30" width="168" height="92" rx="14" fill={BLUE} {...o} />
        <rect x="24" y="38" width="152" height="76" rx="9" fill="none" stroke={PAPER} strokeWidth="3" />
        <path d="M150 32 H170 Q182 32 182 44 V108 Q182 120 170 120 H150 Z" fill={BLUE_D} opacity="0.7" />
        <path d="M40 76 H128 M104 50 L132 76 L104 102" fill="none" stroke={PAPER} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        {[0, 1, 2].map((i) => {
          const on = swell(loop(t, 14 + i * 9, 48) * 1.6);
          return <path key={i} d={`M${142 + i * 12} 60 l12 16 l-12 16`} fill="none" stroke={YELLOW} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={0.3 + 0.7 * on} />;
        })}
      </g>
    </>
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
        <Draw t={from + storyAt(t, speed)} />
      </svg>
    </div>
  );
};
