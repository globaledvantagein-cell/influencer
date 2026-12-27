import React from "react";
import { random } from "remotion";
import { FLAT, FLOOR, LOOP, RUN, SAND, TURN, bulb, heightOf, peakAt, radiusAt, shareAt, turnAt, turningSand, upperAt } from "./hourglassMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { during, soften } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * Hourglass in a turned oak frame, in the proportions of a real one (172 high, 77 wide): two round discs with a groove,
 * three posts with beads at the height of the neck, one of them seen through the glass, pegs as feet. The bulbs are
 * drops, not balls. The eye is at the height of the neck, so both discs show their inner side.
 * It is turned over, and the sand runs (hourglassMotion.ts). Highlights stay where the window is when the timer turns.
 */
const OAK = "#8A5A33";
const OAK_L = "#B98350";
const OAK_D = "#5E3A1E";
const SANDY = "#E7CB8F";
const SANDY_D = "#C39F5E";
const SANDY_L = "#F8E6BC";
const CORK = "#D8B98E";
const GLASS = "#DCEBFF";
const C: [number, number] = [100, 98]; // the neck
const EYE = 0.12; // how much circles above and below the eye open
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
type P2 = [number, number];
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const rnd = (i: number, what: string) => random(`hg-${what}-${i}`);

/** Half width of a post at height y from the middle: long belly, waist, square foot; the beads are drawn on top. */
const postAt = (y: number) => { const h = Math.abs(y); return h > 59 ? 4.1 : h > 57 ? 3 + (h - 57) * 0.55 : 2.7 + 2.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, (57 - h) / 47))) ** 0.8; };
const Post = ({ x, isBack }: { x: number; isBack?: boolean }) => {
  const ys = range(35).map((i) => -68 + i * 4);
  return (
    <g opacity={isBack ? 0.62 : 1} strokeLinejoin="round">
      <path d={poly([...ys.map((y): P2 => [x + postAt(y), y]), ...ys.slice().reverse().map((y): P2 => [x - postAt(y), y])])} fill={OAK} stroke={INK} strokeWidth="2.8" />
      <path d={poly(ys.slice(1, -1).map((y): P2 => [x - postAt(y) * 0.45, y]), true)} fill="none" stroke={OAK_L} strokeWidth="1.8" strokeLinecap="round" strokeDasharray="17 4 9 5" />
      <path d={poly(ys.slice(1, -1).map((y): P2 => [x + postAt(y) * 0.52, y]), true)} fill="none" stroke={OAK_D} strokeWidth="1.9" strokeLinecap="round" />
      {[-59, 59].map((y) => <path key={y} d={`M${x - 4} ${y} H${x + 4}`} stroke={INK} strokeWidth="1.5" />)}
      {[-8, 8, 0].map((y) => <g key={y}><ellipse cx={x} cy={y} rx={y ? 4.7 : 5.3} ry="4.1" fill={OAK} stroke={INK} strokeWidth="2.3" /><path d={`M${x - 3} ${y - 0.8} q1.4 -1.9 3.6 -1.8`} fill="none" stroke={OAK_L} strokeWidth="1.4" strokeLinecap="round" /></g>)}
    </g>
  );
};
/** The lower disc with its feet; the upper one is its mirror image. */
const Disc = () => (
  <g strokeLinejoin="round">
    {[-27, 27, 0].map((x) => <path key={x} d={`M${x - 4.4} 78 V${x ? 88 : 84} q4.4 3.4 8.8 0 V78 Z`} fill={OAK_D} stroke={INK} strokeWidth="2.6" />)}
    <path d="M-38.5 67.5 V79 A38.5 5.4 0 0 0 38.5 79 V67.5 Z" fill={OAK} stroke={INK} strokeWidth="3.4" />
    <path d="M-37 72.4 A38 5 0 0 0 37 72.4" fill="none" stroke={OAK_D} strokeWidth="1.9" /><path d="M-36 75.6 A37 5 0 0 0 -4 80.4" fill="none" stroke={OAK_L} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M19 79 A38.5 5.4 0 0 0 38.5 74 V68 Q30 72 19 72.6 Z" fill={OAK_D} opacity="0.5" />
    <ellipse cy="67.5" rx="38.5" ry={38.5 * EYE} fill={OAK_L} stroke={INK} strokeWidth="2.8" />
    <path d="M-32 67.4 q14 -2.6 30 -2.2 M-24 69.6 q22 1.6 44 -0.4 M6 65.4 q14 0 25 2" fill="none" stroke={OAK} strokeWidth="1.2" strokeLinecap="round" />
    <ellipse cy="67" rx="13" ry="1.9" fill={OAK_D} /><path d="M-7.4 64 H7.4 V66.4 A7.4 1.2 0 0 1 -7.4 66.4 Z" fill={CORK} stroke={INK} strokeWidth="1.4" />
  </g>
);
const both = (part: React.ReactNode) => <>{part}<g transform="scale(1 -1)">{part}</g></>;
const wall = (s: number, off: number, from = 0): P2[] => range(40).map((i) => { const y = from + ((FLOOR - from) * i) / 39; return [s * (radiusAt(y) + off), y]; });
const PILE = Math.tan((33 * Math.PI) / 180);
const CRATER = Math.tan((36 * Math.PI) / 180);

export const HourglassObject: Draw = ({ t }) => {
  const c = ((Math.max(0, t) % LOOP) + LOOP) % LOOP;
  const { angle, lift, turning, after } = turnAt(c);
  const share = shareAt(c);
  const isBefore = c < TURN[1] - 0.001;
  const peak = isBefore ? peakAt(1) : peakAt(share);
  const settle = c > RUN[1] ? Math.min(1, (c - RUN[1]) / 26) * 0.6 : c < TURN[0] ? 0.6 : 0; // the last slide rounds the top a little
  const up = back(t, 0, 13);

  /* ---- sand above, seen as a cut through its middle */
  const top = upperAt(share);
  const tilt = isBefore ? 0 : Math.tan((33 * 0.9 ** after * Math.PI) / 180);
  const surface = (x: number) => Math.min(top.level === 99 ? 99 : top.level - x * tilt, Math.abs(x) < top.dimple ? top.low + Math.abs(x) * CRATER : 99);
  let roof: P2[] = [];
  const upperSand = (): P2[] => {
    const left: P2[] = [];
    const right: P2[] = [];
    for (let i = 0; i <= 90; i++) {
      const y = (i * 56) / 90;
      const r = radiusAt(y);
      if (y <= surface(-r)) left.push([-r, -y]);
      if (y <= surface(r)) right.push([r, -y]);
    }
    if (!left.length || !right.length) return [];
    const [x0, x1] = [left[left.length - 1][0], right[right.length - 1][0]];
    roof = range(41).map((i): P2 => { const x = x0 + ((x1 - x0) * i) / 40; return [x, -Math.max(0, surface(x))]; });
    return [...left, ...roof, ...right.reverse()];
  };
  /* ---- the cone below, with its foot curving round the glass towards us */
  const cone = (p: number): P2[] => {
    const at = (s: number): P2[] => range(46).map((i): P2 => { const z = (p * i) / 45; return [s * Math.min(radiusAt(FLOOR - z), (p - z) / PILE), FLOOR - z]; });
    const round = (q: P2): P2 => { const d = Math.max(0, 5 - Math.hypot(q[0], q[1] - (FLOOR - p))) / 5; return [q[0], q[1] + d * d * (0.7 + settle * 1.6)]; };
    return [...at(-1).map(round), ...at(1).reverse().map(round)];
  };
  const footOf = (p: number) => { let z = 0; while (z < p && radiusAt(FLOOR - z) < (p - z) / PILE) z += 0.4; return z; };
  const isPouring = c >= RUN[0] && c < RUN[1] + 26;
  const running = share < 1 && !isBefore;
  const above = running ? upperSand() : [];
  const below = isBefore ? (turning ? [] : cone(peakAt(1))) : cone(peak);
  const swirl = turning ? turningSand(c) : [];

  /* ---- the stream: its head and its tail both fall freely, filmed in slow motion */
  const drop = FLOOR - peak;
  const fallen = (age: number) => 0.6 * age + 0.15 * age * age;
  const head = Math.min(drop, fallen(Math.max(0, c - RUN[0] - 3)));
  const tail = Math.min(drop, fallen(Math.max(0, c - RUN[1])));
  const thin = (y: number) => 1.35 * Math.sqrt(1.5 / Math.sqrt(2.25 + 14.2 * y)) + 0.45;

  const specks = (list: { x: number; y: number; i: number }[]) => (
    <>
      {[SANDY_D, SANDY_L, "#8C6A35"].map((color, k) => <path key={color} d={list.filter((q) => (q.i % 12 === 0 ? 2 : q.i % 3 === 1 ? 1 : 0) === k).map((q) => `M${q.x.toFixed(2)} ${q.y.toFixed(2)}h0.01`).join("")} stroke={color} strokeWidth={k === 2 ? 1.1 : 1.25} strokeLinecap="round" />)}
    </>
  );
  // every grain above has a share of the sand below it; the layers sink to the hole as the volume runs out
  const grainsAbove = running ? range(300).map((i) => { const v = (rnd(i, "v") - share) * SAND; if (v <= 0) return null; const y = heightOf(v); const x = (rnd(i, "u") * 2 - 1) * (radiusAt(y) - 0.8); return y < surface(x) - 0.8 ? { x, y: -y, i } : null; }).filter((q) => q !== null) : [];
  const grainsBelow = below.length ? range(330).map((i) => { const x = (rnd(i, "x") * 2 - 1) * 21; const z = rnd(i, "z") * 35; const y = FLOOR - z; return Math.abs(x) < radiusAt(y) - 0.8 && z < peak - Math.abs(x) * PILE - 1 ? { x, y, i } : null; }).filter((q) => q !== null) : [];
  const grainsTurning = turning ? range(300).map((i) => { const [y, x] = [rnd(i, "ty") * 64, (rnd(i, "tx") * 2 - 1)]; const g = ((angle * Math.PI) / 180); const px = x * radiusAt(y); return { x: px * Math.cos(g) - y * Math.sin(g), y: px * Math.sin(g) + y * Math.cos(g), i }; }) : [];

  const swing = angle;
  // the light stays where it is: while the glass turns over, its shading melts into the one of the other way up
  const over = turning ? soften(angle, 40, 140) : 0;
  const rear = 2.4 * Math.cos((angle * Math.PI) / 180); // the rear post ends on the side where it began
  // the grains that turn are not the ones that lie or sink: one lot melts into the other
  const lie = isBefore ? 1 - soften(c, 0, TURN[0]) : soften(c, RUN[0] + (1 - share) * 4, RUN[0] + 26);
  const glassPath = poly([...wall(1, 0.8), ...wall(-1, 0.8).reverse()]);
  return (
    <>
      <path d="M12 186 H188" {...o} opacity={ease(t, 0, 6)} />
      {/* shadow on the table with the line of light that the glass collects in it */}
      <g opacity={ease(t, 4, 12)}><ellipse cx={108 + lift} cy="190" rx={turning ? 38 + 40 * Math.abs(Math.sin((angle * Math.PI) / 180)) : 38} ry="4.2" fill={INK} opacity={0.2 - lift * 0.009} /><path d={`M${100 + lift} 189.6 q14 1.8 30 0.4`} stroke="#FFE9B0" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity={0.9 - lift * 0.06} /></g>
      {/* dust ring when the feet come down */}
      {after >= 0 && after < 34 && c < TURN[1] + 40 && range(8).map((i) => { const k = 1 - (1 - after / 34) ** 2.4; const s = i % 2 ? 1 : -1; return <circle key={i} cx={100 + s * (32 + k * (12 + rnd(i, "d") * 26))} cy={184 - k * rnd(i, "e") * 8} r={(2 + rnd(i, "f") * 3.4) * 0.8} fill="#EEF1F7" stroke={INK} strokeWidth="1.5" opacity={0.8 * swell(after / 34)} />; })}
      <g transform={`translate(${C[0]} ${C[1] - lift + (1 - up) * 46})`} opacity={ease(t, 0, 5)}>
        {/* behind the sand: discs, rear post, the far side of the glass */}
        <g transform={`rotate(${swing.toFixed(3)})`}>
          {both(<Disc />)}
          {over > 0 && <g transform="rotate(180)" opacity={over}>{both(<Disc />)}</g>}
          <g opacity={1 - over}><Post x={rear} isBack /></g>
          {over > 0 && <g transform="rotate(180)" opacity={over}><Post x={-rear} isBack /></g>}
          {both(<path d={glassPath} fill={GLASS} opacity="0.6" />)}
        </g>
        {/* sand */}
        <g strokeLinejoin="round">
          {above.length > 2 && (
            <>
              {/* the far wall of the crater */}
              {top.dimple > 1 && <path d={poly(roof)} fill={SANDY_D} opacity="0.75" />}
              <path d={poly(above)} fill={SANDY} stroke={SANDY_D} strokeWidth="1.4" />
              <g opacity={lie}>{specks(grainsAbove)}</g>
              <path d={poly(above.slice(0, above.length).filter((q) => q[0] < 0 && Math.abs(q[0]) > radiusAt(-q[1]) - 0.4), true)} fill="none" stroke={SANDY_L} strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
          {below.length > 2 && peak > 0.4 && (
            <>
              <path d={poly(below)} fill={SANDY} stroke={SANDY_D} strokeWidth="1.4" />
              {/* shaded side of the cone */}
              <path d={poly([[0, FLOOR - peak + 0.8], ...below.filter((q) => q[0] > 0.5), [3, FLOOR]])} fill={SANDY_D} opacity="0.34" />
              <g opacity={lie}>{specks(grainsBelow)}</g>
              {/* foot of the cone where it meets the glass in front */}
              {(() => { const z = footOf(peak); const r = radiusAt(FLOOR - z); return z > 1 && <path d={`M${-r + 0.6} ${FLOOR - z} A${r} ${r * EYE * 1.5} 0 0 0 ${r - 0.6} ${FLOOR - z}`} fill="none" stroke={SANDY_L} strokeWidth="1.5" strokeLinecap="round" />; })()}
              {/* small slides: a pale tongue runs from the peak to the foot */}
              {c > RUN[0] + 14 && c < RUN[1] + 24 && range(3).map((q) => {
                const every = 36 + q * 9;
                const n = Math.floor((c + q * 5) / every);
                const k = ((c + q * 5) % every) / every;
                const a = (rnd(n + q * 100, "a") - 0.5) * 2.5;
                const far = (peak / PILE) * 0.94;
                const [r0, r1] = [Math.max(0, k * 1.5 - 0.55) * far, Math.min(1, k * 1.5) * far];
                const at = (r: number, w: number): P2 => [Math.sin(a + w) * r, FLOOR - peak + r * PILE + Math.cos(a) * r * EYE * 0.6];
                const inside = (s: P2): P2 => { const lim = radiusAt(s[1]) - 0.8; return [Math.max(-lim, Math.min(lim, s[0])), Math.min(FLOOR - 0.6, s[1])]; };
                return r1 - r0 > 1.4 ? <path key={q} d={poly([at(r0, 0), at(r1 * 0.8, -0.2), at(r1, -0.12), at(r1 * 1.01, 0.12), at(r1 * 0.8, 0.2)].map(inside))} fill={SANDY_L} opacity={0.85 * swell(k) * during(c, RUN[0] + 14, RUN[1] + 24, 16)} /> : null;
              })}
            </>
          )}
          {turning && swirl.length > 2 && (
            <>
              <Own.clipPath id="hourglass-swirl"><path d={poly(swirl)} /></Own.clipPath>
              <path d={poly(swirl)} fill={SANDY} stroke={SANDY_D} strokeWidth="1.4" /><Own.g clipPath="url(#hourglass-swirl)" opacity={during(c, TURN[0], TURN[1], 12)}>{specks(grainsTurning)}</Own.g>
              {/* grains that have come loose fly ahead of the slide */}
              {angle > 60 && angle < 172 && range(12).map((i) => { const b = bulb(angle); const q = b[Math.floor(rnd(i, "fly") * b.length)]; const k = ((c * 0.045 + rnd(i, "ph")) % 1); return <circle key={i} cx={q[0] * (0.3 + k * 0.6)} cy={q[1] * (0.3 + k * 0.6)} r="0.8" fill={SANDY_D} opacity={(swell(k) * during(angle, 60, 172, 30)).toFixed(3)} />; })}
            </>
          )}
          {/* stream, broken up a little; it dents the peak and grains hop out of the dent */}
          {isPouring && head > tail && (
            <>
              <path d={poly([[-thin(tail), tail + 0.5], [-thin(head) * 0.8, head], [thin(head) * 0.8, head], [thin(tail), tail + 0.5]])} fill={SANDY_D} />
              <path d={`M0 ${tail + 1} V${head}`} stroke={SANDY_L} strokeWidth="0.9" strokeDasharray="7 3 4 5" strokeDashoffset={(-c * 5).toFixed(2)} />
            </>
          )}
          {c >= RUN[0] && c < RUN[0] + 24 && [0, 1].map((i) => { const y = fallen(c - RUN[0] - i * 2); return y > 0 && y < FLOOR ? <circle key={i} cy={y} r="1" fill={SANDY_D} /> : null; })}
          {isPouring && head >= drop - 1 && tail < drop - 1 && range(9).map((i) => {
            const k = ((c * 0.05 + rnd(i, "hop")) % 1);
            const s = rnd(i, "side") > 0.5 ? 1 : -1;
            const x = s * k * (3 + rnd(i, "far") * 9);
            return <circle key={i} cx={x} cy={FLOOR - peak + Math.abs(x) * PILE - Math.sin(Math.PI * Math.min(1, k * 1.3)) * (2 + rnd(i, "hi") * 5)} r="0.75" fill={i % 3 ? SANDY_D : SANDY_L} opacity={(swell(k) ** 0.5).toFixed(3)} />;
          })}
          {/* film of dust the sand leaves on the glass above, single grains slip down it */}
          {running && range(26).map((i) => { const y = 14 + rnd(i, "fy") * 36; const s = i % 2 ? 1 : -1; const r = radiusAt(y); if (y < surface(s * r) + 1 || y > FLAT + 2) return null; const slip = i % 5 === 0 ? ((c * 0.35 + rnd(i, "sl") * 20) % 14) : 0; const h = y - slip; return h > 2 && h > surface(s * radiusAt(h)) ? <circle key={i} cx={s * (radiusAt(h) - 0.7 - rnd(i, "in") * 3)} cy={-h} r="0.6" fill={SANDY_D} opacity={i % 5 === 0 ? (0.8 * swell(slip / 14)).toFixed(3) : 0.8} /> : null; })}
        </g>
        {/* in front: near side of the glass, neck, posts */}
        <g transform={`rotate(${swing.toFixed(3)})`} strokeLinejoin="round" strokeLinecap="round">
          {both(
            <>
              <path d={`${poly(wall(1, 0.8, 2), true)}`} fill="none" stroke={INK} strokeWidth="2.6" /><path d={`${poly(wall(-1, 0.8, 2), true)}`} fill="none" stroke={INK} strokeWidth="2.6" />
              <path d={`M-7.4 ${FLOOR + 1} Q0 ${FLOOR + 3} 7.4 ${FLOOR + 1}`} fill="none" stroke={INK} strokeWidth="1.6" />
              {/* thick glass at the neck: two small lenses beside the hole */}
              <path d="M-1.6 0 Q-3.6 3.6 -6 7 Q-3.4 3.4 -3.6 0 Z M1.6 0 Q3.6 3.6 6 7 Q3.4 3.4 3.6 0 Z" fill={PAPER} stroke={INK} strokeWidth="1.1" />
            </>,
          )}
          <path d="M-3.8 -2 Q-2.6 0 -3.8 2 M3.8 -2 Q2.6 0 3.8 2" fill="none" stroke={INK} strokeWidth="2.6" />
          <Post x={-27.5} /><Post x={27.5} />
          {over > 0 && <g transform="rotate(180)" opacity={over}><Post x={-27.5} /><Post x={27.5} /></g>}
        </g>
        {/* light of the window: it stays where it is while the glass turns through it */}
        <Own.clipPath id="hourglass-glass"><path d={`${poly(bulb(swing))}${poly(bulb(swing + 180))}`} /></Own.clipPath>
        <Own.g clipPath="url(#hourglass-glass)" fill="none" stroke={PAPER} strokeLinecap="round">
          {[-1, 1].map((v) => (
            <g key={v} transform={`scale(1 ${v})`}>
              <path d={poly(range(14).map((i): P2 => { const y = 20 + i * 2.6; return [-radiusAt(y) + 4.2, y]; }), true)} strokeWidth="3.4" opacity="0.92" />
              <path d={poly(range(6).map((i): P2 => { const y = 11 + i * 1.6; return [-radiusAt(y) + 3, y]; }), true)} strokeWidth="1.9" opacity="0.9" />
              <path d={poly(range(9).map((i): P2 => { const y = 31 + i * 2.4; return [radiusAt(y) - 3, y]; }), true)} strokeWidth="1.7" opacity="0.75" />
            </g>
          ))}
          <path d="M8 -51 l5.4 1.6 l-1.2 5.6 l-5.2 -1.4 Z M10.6 -50.2 l-1.2 5.6 M7.5 -48 l5.4 1.5" fill={PAPER} stroke={PAPER} strokeWidth="0.8" opacity="0.9" />
        </Own.g>
      </g>
    </>
  );
};
