import React, { createContext, useContext, useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { COLORS, FONT } from "../theme";
import { Full, INK, mix, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { box, n1, n2, oval, placeOf, poly, type Spot, springAt, usePage, wire } from "./pack15Page";
import { hump, inOut, soft } from "./packTiming";
import { bowlsOf, colourAt, COLUMNS, DEEP, ENDS, EPOCHS, FALL_TIME, FLOWS, grainsAt, HALF, heightAt, landedAt, landsAt, levelOf, nextAt, type Nozzle, restAt, type SandBowl, sandOf, shotAt, spoutAt, wallAt } from "./pack22Sand";
import { BASE, type Bed, bedsOf, beeAt, beeLook, brightAt, butterflyAt, type Cloud, cloudsAt, DIAL, FOOT, frameOf, HIGH, hourAt, HOURS, INNER, onLine, openAt, OUTER, petalsOf, PLINTH, plotOf, seen as onGround, shadowAt, sunAt, sunSpot, TILT } from "./pack22Sundial";
import { camPath, crankAt, gearPath, liftAt, type Machine, machinesOf, opensAt, petalOpen, PETALS, petalsAround, petalShape, PITCH, ratchetAt, type Unit } from "./pack22Bloom";
import { cordsOf, cordY, COUNT, crumbsAt, crumbsSeen, type Day, DAYS, dayTime, flightAt, GENDER, hangsAt, hopAt, ripOf, SHEET_H, SHEET_W, straightAt, swingOf, tornAt, turnedAt } from "./pack22Calendar";
import { archOf, calmAt, fallAt, type Flake, isSeen, leanAt, placeSeason, R as YEAR_R, shareAt, type Twig, type World, worldsOf, yearAt } from "./pack22Seasons";

/**
 * Time passes: a garden that tells the hour, a year that turns, a calendar that teaches. The laws and numbers are in the
 * motion file of each effect; here they are only drawn. `usePage` says where the object and the free floor are.
 */
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle" } as const;
const GOLD = { body: "#F0B93A", lit: "#FFE694", dark: "#B97A14" };
const STONE = { body: "#E6DCC8", lit: "#FBF5E6", dark: "#BBAA8C", deep: "#8D7B5F" };
const GREEN = { body: "#4E9E4B", lit: "#86C75C", dark: "#2F7340", deep: "#1D5233" };

/** Five round petals. */
const blossom = (x: number, y: number, r: number, turn: number) => range(5).map((i) => { const a = turn + (i * Math.PI * 2) / 5; return oval(x + r * 0.62 * Math.cos(a), y + r * 0.62 * Math.sin(a), r * 0.5); }).join("");
const leafShape = (x: number, y: number, [dx, dy]: Spot, long: number, wide = 0.34) => { const [ex, ey] = [x + dx * long, y + dy * long]; const [nx, ny] = [-dy * long * wide, dx * long * wide]; return `M${n1(x)} ${n1(y)}Q${n1(x + dx * long * 0.4 + nx * 1.5)} ${n1(y + dy * long * 0.4 + ny * 1.5)} ${n1(ex)} ${n1(ey)}Q${n1(x + dx * long * 0.4 - nx * 1.5)} ${n1(y + dy * long * 0.4 - ny * 1.5)} ${n1(x)} ${n1(y)}Z`; };

/* ------------------------------------------------------------------ SundialShadow */
/** A woodcut sun: disc, straight and waved rays that turn slowly. */
const Sun: React.FC<{ at: Spot; r: number; turn: number; bright: number }> = ({ at: [x, y], r, turn, bright }) => {
  const ray = (i: number, kind: number) => { const a = (i * Math.PI) / 8; const [c, s] = [Math.cos(a), Math.sin(a)]; const [inner, outer, w] = [r * 1.2, r * (kind ? 1.52 : 1.74), r * (kind ? 0.1 : 0.17)]; return `M${n1(c * inner - s * w)} ${n1(s * inner + c * w)}L${n1(c * outer)} ${n1(s * outer)}L${n1(c * inner + s * w)} ${n1(s * inner - c * w)}Z`; };
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <g transform={`rotate(${n1(turn)}) scale(${n2(mix(0.86, 1, bright))})`}>
        <path d={range(8).map((i) => ray(i * 2, 0)).join("")} fill={GOLD.body} stroke={INK} strokeWidth="1.6" /><path d={range(8).map((i) => ray(i * 2 + 1, 1)).join("")} fill="#F2803A" stroke={INK} strokeWidth="1.4" />
      </g>
      <circle r={r} fill="#FFC93C" stroke={INK} strokeWidth="2.4" />
      <path d={`M${n1(r * 0.2)} ${n1(-r * 0.92)}A${r * 0.94} ${r * 0.94} 0 0 1 ${n1(-r * 0.5)} ${n1(r * 0.8)}A${r * 1.15} ${r * 1.15} 0 0 0 ${n1(r * 0.2)} ${n1(-r * 0.92)}Z`} fill="#F4A629" transform="rotate(180)" />
      <path d={`M${n1(-r * 0.7)} ${n1(-r * 0.1)}A${r * 0.72} ${r * 0.72} 0 0 1 ${n1(-r * 0.05)} ${n1(-r * 0.7)}`} fill="none" stroke="#FFF3BE" strokeWidth="2.6" />
    </g>
  );
};
const CloudShape: React.FC<Cloud> = ({ x, y, k }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`}>
    <path d="M-30 10Q-40 9 -39 0Q-37 -8 -27 -7Q-25 -19 -12 -18Q-4 -27 8 -21Q19 -21 20 -10Q34 -13 36 0Q36 10 25 10Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" />
    <path d="M-35 3Q-30 7.6 -20 5Q-8 10 4 5Q16 9 33 2Q33 8 25 8H-30Q-35 8 -35 3Z" fill="#C5D3EA" /><path d="M-22 -8Q-20 -14 -12 -14M-2 -19Q4 -21 9 -17" fill="none" stroke="#DCE6F5" strokeWidth="2" />
  </g>
);
/** Clipped box: a straight hedge with balls on it, `y` = foot, all leaves in few paths. */
const Hedge: React.FC<{ from: number; to: number; y: number; high: number; balls: readonly number[] }> = ({ from, to, y, high, balls }) => {
  const bumps = Math.ceil((to - from) / 9);
  const top = `M${n1(from)} ${y}V${n1(y - high)}${range(bumps).map(() => "q4.5 -4.4 9 0").join("")}V${y}Z`;
  const ball = (x: number) => oval(x, y - high - 9, 11.5, 11);
  const dab = (x: number, yy: number) => `M${n1(x)} ${n1(yy)}q2.2 -2.6 4.4 0`;
  return (
    <>
      <path d={balls.map((x) => box(x - 1.6, y - high - 3, 3.2, 6)).join("")} fill="#7A4E2A" stroke={INK} strokeWidth="1.4" />
      <path d={balls.map(ball).join("") + top} fill={GREEN.dark} stroke={INK} strokeWidth="2.2" />
      <path d={balls.map((x) => `M${n1(x - 8.6)} ${n1(y - high - 7)}A9.4 9 0 0 1 ${n1(x + 5)} ${n1(y - high - 17)}A13 13 0 0 0 ${n1(x - 8.6)} ${n1(y - high - 7)}Z`).join("") + box(from, y - high + 1, to - from, 3.4)} fill={GREEN.body} />
      <path d={range(Math.round((to - from) / 5)).map((i) => dab(from + 4 + (to - from - 10) * pick(i, "hedge-x"), y - high + 7 + (high - 8) * pick(i, "hedge-y"))).join("") + balls.flatMap((x, b) => range(5).map((i) => dab(x - 6 + 8 * pick(b * 5 + i, "ball-x"), y - high - 13 + 9 * pick(b * 5 + i, "ball-y")))).join("")} fill="none" stroke={GREEN.lit} strokeWidth="1.2" />
    </>
  );
};
/** A straw beehive on its bench; the hole is dark, the straw is sewn in rings. */
const Skep: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => {
  const half = (s: number) => 21 * Math.sqrt(1 - (1 - s) ** 2.4);
  const rings = range(8).map((i) => (i + 1) / 8);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)})`}>
      <ellipse cx="4" cy="0" rx="32" ry="4" fill={INK} opacity="0.2" />
      <path d="M-22 -16L-25 0M22 -16L25 0M-14 -16L-15 -3M14 -16L15 -3" stroke={INK} strokeWidth="5.4" /><path d="M-22 -16L-25 0M22 -16L25 0" stroke="#A9713C" strokeWidth="2.4" />
      <path d={box(-30, -20, 60, 5.6)} fill="#C98F55" stroke={INK} strokeWidth="2" /><path d="M-27 -16.4H28" stroke="#8A5A2C" strokeWidth="1.2" />
      <path d={`M-21 -20${range(9).map((i) => `L${n1(-half(1 - i / 8))} ${n1(-20 - i * 5)}`).join("")}${range(9).map((i) => `L${n1(half(i / 8))} ${n1(-60 + i * 5)}`).join("")}Z`} fill="#E9B95A" stroke={INK} strokeWidth="2.4" />
      <path d={`M7 -58${rings.map((s) => `L${n1(half(s) - 1.4)} ${n1(-60 + s * 40)}`).join("")}L9 -20.6Q15 -40 7 -58Z`} fill="#C28B32" />
      <path d={rings.slice(0, 7).map((s) => `M${n1(-half(s))} ${n1(-60 + s * 40)}Q0 ${n1(-56 + s * 40)} ${n1(half(s))} ${n1(-60 + s * 40)}`).join("")} fill="none" stroke="#8F5F1B" strokeWidth="1.3" />
      <path d={rings.slice(1).flatMap((s, r) => range(6).map((i) => { const q = (i - 2.5) / 3 + (r % 2 ? 0.08 : -0.05); return `M${n1(half(s) * q)} ${n1(-63.6 + s * 40 + 3 * (1 - q * q))}l1.2 3`; })).join("")} stroke="#8F5F1B" strokeWidth="0.8" />
      <path d="M-16 -40Q-13 -51 -5 -56" fill="none" stroke="#FFE9A8" strokeWidth="2.2" /><path d="M-5.4 -20.8V-25Q-5 -30.4 0 -30.4Q5 -30.4 5.4 -25V-20.8Z" fill="#3A2412" stroke={INK} strokeWidth="1.4" />
      <path d="M0 -60V-64" stroke={INK} strokeWidth="4.4" /><path d="M0 -60V-64" stroke="#C28B32" strokeWidth="2" />
    </g>
  );
};
const Bee: React.FC<{ at: Spot; before: Spot; look: number; t: number; way: string; k: number }> = ({ at: [x, y], before, look, t, way, k }) => {
  const lift = Math.sin(t * 0.85);
  return (
    <g opacity={n2(k)}>
      <path d={way} fill="none" stroke={INK} strokeWidth="1.1" strokeDasharray="1.6 3" opacity="0.6" />
      <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(look)} 1) rotate(${n1(24 * Math.tanh((y - before[1]) * 0.36))})`}>
        <path d={`M-1 -3Q${n1(-7)} ${n1(-9 - lift)} -2.4 ${n1(-10.4 - lift * 2)}Q2 ${n1(-10 - lift * 2)} 0.6 -3ZM0.6 -3Q0 ${n1(-10 + lift * 2)} 4 ${n1(-9 + lift * 2)}Q6.4 ${n1(-6 + lift)} 1.6 -3Z`} fill="#DCEBFF" stroke={INK} strokeWidth="0.9" />
        <ellipse rx="5.6" ry="3.9" fill="#FFC53D" stroke={INK} strokeWidth="1.5" /><path d="M-2.6 -3.2V3.2M0.4 -3.7V3.7" stroke={INK} strokeWidth="1.7" /><circle cx="4.7" cy="-0.6" r="2.4" fill={INK} /><path d="M5.6 -2.6l2 -2.4M-5.6 0l-1.8 0.5" stroke={INK} strokeWidth="0.9" />
      </g>
    </g>
  );
};
/** Wings seen from the side to the front: `wing` = how far they are open. */
const Butterfly: React.FC<{ at: Spot; wing: number; seen: number }> = ({ at: [x, y], wing, seen }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(-14)`} opacity={n2(seen)}>
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${n2(side * mix(0.16, 1, wing))} 1)`}>
        <path d="M0.4 -4Q5 -15 13 -14Q15 -7 8.4 -2.4Q12.6 0 11 6.4Q6 9.4 0.4 0.6Z" fill="#F2803A" stroke={INK} strokeWidth="1.5" />
        <path d="M2.4 -4.6Q6 -11 10.4 -11.6Q10 -7 5.6 -3.6ZM3 0.4Q7 0 9 4.4Q6 5.6 3 0.4Z" fill="#FFD25A" /><circle cx="10.4" cy="-10.6" r="1.7" fill={COLORS.blue} stroke={INK} strokeWidth="0.7" /><circle cx="8.4" cy="4.2" r="1.3" fill={COLORS.blue} />
      </g>
    ))}
    <path d="M0 -7V5M0 -7L-3 -12M0 -7L3 -12" stroke={INK} strokeWidth="1.1" /><path d="M0 -6V5" stroke={INK} strokeWidth="2.6" />
  </g>
);
/** The dial of stone on its plinth: hour lines, numbers, gnomon of brass, and the shadow that tells the time. */
const Dial: React.FC<{ hour: number; bright: number }> = ({ hour, bright }) => {
  const [top, step] = [-PLINTH * 0.93, 7];
  const drum = (r: number, y0: number, y1: number) => `M${n1(-r)} ${n1(y0)}A${r} ${n1(r * TILT)} 0 0 1 ${n1(r)} ${n1(y0)}V${n1(y1)}A${r} ${n1(r * TILT)} 0 0 1 ${n1(-r)} ${n1(y1)}Z`;
  const shade = (r: number, y0: number, y1: number) => `M${n1(r * 0.42)} ${n1(y0 + r * TILT * 0.9)}A${r} ${n1(r * TILT)} 0 0 0 ${n1(r)} ${n1(y0)}V${n1(y1)}A${r} ${n1(r * TILT)} 0 0 1 ${n1(r * 0.42)} ${n1(y1 + r * TILT * 0.9)}Z`;
  const up = (e: number, n: number, h = 0) => onGround(e, n, PLINTH + h);
  const [a, b, c] = [up(0, FOOT), up(0, FOOT + BASE), up(0, FOOT + BASE, HIGH)];
  const [c2, a2] = [up(-3.4, FOOT + BASE, HIGH), up(-3.4, FOOT)];
  const at = (s: number, q: number): Spot => { const [lx, ly] = [mix(a[0], b[0], s), mix(a[1], b[1], s)]; return [lx + (c[0] - b[0]) * s * q, ly + (c[1] - b[1]) * s * q]; };
  const line = (h: number, from: number, to: number) => { const [e0, n0] = onLine(h, to); const k = from / Math.hypot(e0, n0 - FOOT); return wire([up(e0 * k, FOOT + (n0 - FOOT) * k), up(e0, n0)]); };
  return (
    <>
      <path d={drum(DIAL + 9, -step, 0)} fill={STONE.dark} stroke={INK} strokeWidth="2.4" /><path d={shade(DIAL + 9, -step, 0)} fill={STONE.deep} />
      <ellipse cx="0" cy={-step} rx={DIAL + 9} ry={n1((DIAL + 9) * TILT)} fill={STONE.body} stroke={INK} strokeWidth="1.8" />
      <path d={drum(DIAL - 3, top + 4, -step)} fill={STONE.body} stroke={INK} strokeWidth="2.2" /><path d={shade(DIAL - 3, top + 4, -step)} fill={STONE.dark} />
      <path d={drum(DIAL + 2, top, top + 4.4)} fill={STONE.dark} stroke={INK} strokeWidth="2" />
      <ellipse cx="0" cy={n1(top)} rx={DIAL + 2} ry={n1((DIAL + 2) * TILT)} fill={STONE.lit} stroke={INK} strokeWidth="2.2" />
      <ellipse cx="0" cy={n1(top)} rx={DIAL - 2} ry={n1((DIAL - 2) * TILT)} fill="none" stroke={GOLD.dark} strokeWidth="1.5" /><ellipse cx="0" cy={n1(top)} rx={DIAL - 20} ry={n1((DIAL - 20) * TILT)} fill="none" stroke={STONE.dark} strokeWidth="1.2" />
      <path d={HOURS.map((h) => line(h, 12, DIAL - 20)).join("") + HOURS.slice(1).map((h) => line(h - 0.5, 0, DIAL - 2).replace(/^M[^L]+/, () => { const [e, n] = onLine(h - 0.5, DIAL - 7); return `M${up(e, n).map(n1).join(" ")}`; })).join("")} stroke={STONE.deep} strokeWidth="1.1" />
      <path d={range(8).map((i) => { const q = (i * Math.PI) / 4; const w = q + Math.PI / 8; const r = i % 2 ? 6 : 10; return `${i ? "L" : "M"}${up(r * Math.sin(q), FOOT + 1 + r * Math.cos(q)).map(n1).join(" ")}L${up(3 * Math.sin(w), FOOT + 1 + 3 * Math.cos(w)).map(n1).join(" ")}`; }).join("") + "Z"} fill={GOLD.body} stroke={GOLD.dark} strokeWidth="0.8" />
      <path d={poly(shadowAt(hour))} fill="#33405E" opacity={n2(0.2 + 0.58 * bright)} />
      {HOURS.map((h) => { const [x, y] = up(...onLine(h, DIAL - 11)); const isNow = 1 - soft(Math.abs(h - hour), 0.25, 0.95); const k = mix(1, 1.28, isNow); return <g key={h} transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)} ${n2(0.66 * k)})`}><text {...LETTERS} y="4" fontSize="11" fill={interpolateColors(isNow, [0, 1], [INK, COLORS.red])}>{["VI", "VII", "VIII", "IX", "X", "XI", "XII", "I", "II", "III", "IV", "V", "VI"][h - 6]}</text></g>; })}
      {/* gnomon: thickness, face with a cut-out, bright edge */}
      <path d={poly([a, a2, c2, c])} fill={GOLD.lit} stroke={INK} strokeWidth="1.7" />
      <path d={poly([a, b, c])} fill={GOLD.body} stroke={INK} strokeWidth="2" />
      <path d={poly([at(0.5, 0.16), at(0.88, 0.1), at(0.9, 0.62)])} fill={STONE.lit} stroke={INK} strokeWidth="1.2" /><path d={wire([at(0.2, 0.1), at(0.94, 0.1)]) + wire([at(0.94, 0.1), at(0.96, 0.8)])} stroke={GOLD.dark} strokeWidth="1.3" />
      <circle cx={n1(at(0.77, 0.27)[0])} cy={n1(at(0.77, 0.27)[1])} r="3" fill={GOLD.body} stroke={INK} strokeWidth="1" />
      <circle cx={n1((c[0] + c2[0]) / 2)} cy={n1(c[1] - 2.4)} r="3.2" fill={GOLD.body} stroke={INK} strokeWidth="1.5" />
    </>
  );
};
/** One bed: soil with its stone edge is drawn before, here are stems, leaves and flowers. */
const Flowers: React.FC<{ bed: Bed; t: number; sprout: number; sway: number }> = ({ bed, t, sprout, sway }) => {
  const heads = bed.blooms.map((bloom) => ({ ...bloom, open: openAt(bed, bloom, t), px: bloom.x + bloom.tilt * 7 + sway * bloom.up * 0.05, py: bloom.y - bloom.up * sprout }));
  const { kind } = bed;
  const wide = heads.reduce((sum, { open }) => sum + Math.min(1, Math.max(0, open)), 0) / heads.length;
  const isOpen = heads.map(({ open }) => soft(open, 0.3, 0.85));
  return (
    <>
      <path d={heads.map(({ x, y, px, py }) => `M${n1(x)} ${n1(y)}Q${n1(x)} ${n1(mix(y, py, 0.5))} ${n1(px)} ${n1(py)}`).join("")} fill="none" stroke={GREEN.deep} strokeWidth="2.4" />
      <path d={heads.map(({ x, y, up, tilt }) => [-1, 1].map((side) => { const long = up * 0.62 * sprout; return `M${n1(x)} ${n1(y + 0.6)}Q${n1(x + side * long * 0.3)} ${n1(y - long * 0.85)} ${n1(x + side * long * (0.72 + tilt * 0.4) + sway * 0.4)} ${n1(y - long * 0.82)}Q${n1(x + side * long * 0.72)} ${n1(y - long * 0.12)} ${n1(x)} ${n1(y + 0.6)}Z`; }).join("")).join("")} fill={GREEN.body} stroke={GREEN.deep} strokeWidth="0.9" />
      <path d={heads.map(({ px, py, r, open, tilt }) => petalsOf(px, py, r * sprout, kind, open, tilt)).join("")} fill={kind.tone} stroke={INK} strokeWidth={n2(mix(0.4, 1, wide))} />
      <path d={heads.map(({ px, py, r, open, tilt }) => petalsOf(px, py, r * sprout, kind, open, tilt, mix(0.7, 0.52, wide))).join("")} fill={interpolateColors(soft(wide, 0.12, 0.62), [0, 1], [GREEN.body, kind.dark])} />
      <path d={heads.map(({ px, py, r }, i) => oval(px, py, r * 0.3 * isOpen[i] + 0.05, r * 0.24 * isOpen[i] + 0.05)).join("")} fill={kind.heart} stroke={INK} strokeWidth="0.8" />
    </>
  );
};
/** The whole flower clock in its own units, the middle of the dial is 0/0. */
const FlowerClock: React.FC<{ t: number; bright: number; isLite: boolean }> = ({ t, bright, isLite }) => {
  const beds = bedsOf();
  const hour = hourAt(t);
  const { east, north, up } = sunAt(hour);
  const long = Math.min(1.35, 1 / up);
  const sway = Math.sin(t / 17) + 0.5 * Math.sin(t / 7.3);
  const back = beds.filter(({ stone }) => stone[1] < 4);
  const front = beds.filter((bed) => !back.includes(bed)).sort((a, b) => a.stone[1] - b.stone[1]);
  const sprout = (bed: Bed) => springAt(t - 8 - Math.abs(bed.hour - 12) * 1.5, 0.105);
  const flowers = (bed: Bed) => <Flowers key={bed.hour} bed={bed} t={t} sprout={sprout(bed)} sway={sway} />;
  const shadows = beds.flatMap(({ blooms }) => blooms.map(({ x, y, up: h }) => { const [dx, dy] = onGround(-east * long * h * 0.5, -north * long * h * 0.5); return `M${n1(x)} ${n1(y)}L${n1(x + dx)} ${n1(y + dy)}`; })).join("");
  const young = beds.map((bed) => ({ bed, age: t - frameOf(bed.hour) - 4 })).filter(({ age }) => age > 0 && age < 66);
  return (
    <>
      <ellipse cx="0" cy="1" rx={OUTER + 9} ry={n1((OUTER + 9) * TILT)} fill="#E9D9B4" stroke="#A98E5C" strokeWidth="2" />
      <path d={range(70).map((i) => { const a = pick(i, "gravel-a") * Math.PI * 2; const r = mix(DIAL + 8, INNER - 1, pick(i, "gravel-r")) + (i % 3 ? 0 : OUTER + 5 - INNER); return oval(r * Math.cos(a), r * TILT * Math.sin(a) + 1, 1.3, 0.8); }).join("")} fill="#BFA271" />
      <path d={beds.map(plotOf).join("")} fill="#7B4C2C" stroke={INK} strokeWidth="3.6" /><path d={beds.map(plotOf).join("")} fill="#7B4C2C" stroke="#F4EEE0" strokeWidth="1.6" />
      <path d={shadows} stroke="#3E2413" strokeWidth="3" opacity={n2(0.6 * bright)} />
      {back.map(flowers)}
      <Dial hour={hour} bright={bright} />
      {front.map(flowers)}
      {!isLite && young.map(({ bed, age }) => <path key={bed.hour} d={bed.blooms.map((b, i) => { const s = age - i; if (s <= 0) return ""; const [px, py] = [b.x + b.tilt * 7 + 2.5 * Math.sin(s / 10 + i) + (pick(i, "pollen") - 0.5) * s * 0.35, b.y - b.up - 5 - 24 * (1 - Math.exp(-s / 26))]; const k = 1.7 * inOut(s, 61, 12, 30); return oval(px, py, k) + oval(px + 5, py + 6, k * 0.7); }).join("")} fill={GOLD.body} stroke={GOLD.dark} strokeWidth="0.5" />)}
    </>
  );
};
/** A sunflower that turns after the sun: `yaw` -1 ... 1 = looks left ... right. The stem runs past the words. */
const Sunflower: React.FC<{ root: Spot; head: Spot; r: number; yaw: number; grown: number; words: Spot; side: number; sway: number; seed: number }> = ({ root, head, r, yaw, grown, words: [wordsTop, wordsBottom], side, sway, seed }) => {
  if (grown <= 0.01) return null;
  const along = (s: number): Spot => { const bend = Math.max(0, (s - 0.62) / 0.38) ** 2; return [mix(root[0], head[0], bend) + sway * 1.6 * s * s, mix(root[1], head[1] + 5, s)]; };
  const stem = range(15).map((i) => along((i / 14) * grown));
  const [hx, hy] = stem[14];
  const bloom = soft(grown, 0.62, 1);
  const turn = Math.cos(yaw * 1.05);
  const face = Math.sin(yaw * 1.05) * r * 0.26;
  const petal = (count: number, long: number, wide: number, off: number) => range(count).map((i) => { const a = ((i + off) / count) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const l = r * long * (0.94 + 0.1 * pick(i + seed, "sun-petal")); const m = r * 0.74; return `M${n1(c * r * 0.42)} ${n1(s * r * 0.42)}Q${n1(c * m - s * wide)} ${n1(s * m + c * wide)} ${n1(c * l)} ${n1(s * l)}Q${n1(c * m + s * wide)} ${n1(s * m - c * wide)} ${n1(c * r * 0.42)} ${n1(s * r * 0.42)}Z`; }).join("");
  const leaves = range(7).map((i) => (i + 1) / 8.4).filter((s) => s < grown - 0.06).map((s, i) => { const [x, y] = along(s); const isByWords = y > wordsTop - 6 && y < wordsBottom + 6; const k = (isByWords ? 0.42 : 1) * soft(grown - s, 0.06, 0.4); const way = i % 2 ? side : -side; return { x, y, k, way }; });
  const leaf = ({ x, y, k, way }: (typeof leaves)[number], inner = 1) => `M${n1(x)} ${n1(y)}Q${n1(x + way * 7 * k)} ${n1(y - 14 * k * inner)} ${n1(x + way * 24 * k)} ${n1(y - (5 + sway) * k)}Q${n1(x + way * 13 * k)} ${n1(y + 7 * k * inner)} ${n1(x)} ${n1(y)}Z`;
  return (
    <>
      <path d={wire(stem)} fill="none" stroke={INK} strokeWidth="7.6" /><path d={wire(stem)} fill="none" stroke={GREEN.body} strokeWidth="4.4" /><path d={wire(stem.map(([x, y]) => [x - 1, y]))} fill="none" stroke={GREEN.lit} strokeWidth="1.3" />
      <path d={leaves.map((l) => leaf(l)).join("")} fill={GREEN.body} stroke={INK} strokeWidth="1.7" /><path d={leaves.map(({ x, y, k, way }) => `M${n1(x)} ${n1(y)}Q${n1(x + way * 10 * k)} ${n1(y - 5 * k)} ${n1(x + way * 20 * k)} ${n1(y - 4.6 * k)}`).join("")} fill="none" stroke={GREEN.lit} strokeWidth="1.2" />
      <g transform={`translate(${n1(hx)} ${n1(hy - 5)}) rotate(${n1(yaw * 9 + sway)}) scale(${n2(mix(0.2, 1, bloom))})`}>
        <path d={`M${n1(-face * 1.5)} ${n1(-r * 0.5)}Q${n1(-face * 3.2)} 0 ${n1(-face * 1.5)} ${n1(r * 0.5)}L${n1(r * 0.4)} ${n1(r * 0.4)}V${n1(-r * 0.4)}Z`} fill={GREEN.dark} stroke={INK} strokeWidth="1.6" />
        <g transform={`translate(${n1(face * 0.45)} 0) scale(${n2(turn)} 1)`}>
          <circle r={n1(r * 0.6)} fill="#E8931C" />
          <path d={petal(18, 1.08, r * 0.2, 0.5)} fill="#E8931C" stroke={INK} strokeWidth="1.5" /><path d={petal(18, 0.98, r * 0.17, 0)} fill="#FFC62E" stroke={INK} strokeWidth="1.3" />
          <path d={range(18).map((i) => { const a = (i / 18) * Math.PI * 2; return `M${n1(Math.cos(a) * r * 0.5)} ${n1(Math.sin(a) * r * 0.5)}L${n1(Math.cos(a) * r * 0.76)} ${n1(Math.sin(a) * r * 0.76)}`; }).join("")} stroke="#E8931C" strokeWidth="1" />
        </g>
        <g transform={`translate(${n1(face)} 0) scale(${n2(turn)} 1)`}>
          <circle r={n1(r * 0.54)} fill="#6B3A1C" stroke={INK} strokeWidth="1.8" /><circle r={n1(r * 0.3)} fill="#8E5A2A" />
          {/* seeds in the golden angle */}
          <path d={range(44).map((i) => { const [a, q] = [i * 2.39996, r * 0.076 * Math.sqrt(i + 0.6)]; return oval(q * Math.cos(a), q * Math.sin(a), 0.75); }).join("")} fill="#E3A54B" />
        </g>
      </g>
    </>
  );
};

/**
 * One summer day: the sun goes over the object, two sunflowers turn after it, and in the garden below the shadow of a
 * sundial moves from hour to hour; the bed it points at opens. In the evening every hour has had its flower.
 */
export const SundialShadow: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const hour = hourAt(t);
  const drawn = mix(5.2, 19.4, soft(t, 4, 56)); // the way of the sun appears from the morning on
  const headFar = isShort ? 0 : Math.max(128, floor.words - 16);
  const far = Math.min(isShort ? 190 : headFar + 44, (board.right - board.left) / 2 - 26);
  const highest = board.top + 38;
  const sun = sunSpot(hour, far, 104, highest);
  const clouds = cloudsAt(t, far, highest);
  const bright = brightAt(sun, clouds);
  const come = soft(t, 0, 40);
  const corner = (floor.edge + floor.words) / 2 + 4;
  // a wide picture has room for the dial beside short words, or else below them
  const [beside, below] = [Math.min(0.86, (floor.edge - floor.words - 10) / 2 / (OUTER + 9)), Math.min(0.8, (floor.high - 14) / 124)];
  const scale = isShort ? 1.06 : Math.max(beside, below);
  const spare = isShort ? Math.min(46, Math.max(0, floor.high - 216)) : 0; // a headline of one line leaves more room
  const clock: Spot = isShort ? [0, -69 - spare * 0.45] : [beside >= below ? corner : 0, -(beside >= below ? 12 : 3) - (OUTER + 9) * TILT * scale];
  const garden = (at: Spot): Spot => [clock[0] + at[0] * scale, clock[1] + at[1] * scale];
  const skep = isShort ? { x: -128, y: -113 - spare * 0.8, k: 0.66 } : { x: -corner - 14, y: -34, k: 1.5 };
  const lawn = isShort ? 118 + spare * 0.8 : 46;
  const sway = Math.sin(t / 21) + 0.4 * Math.sin(t / 9);
  const late = sunSpot(hourAt(t - 7), far, 104, highest); // plants answer late
  const [, wordsBottom] = [0, -floor.high];
  const [, wordsTop] = page.toFloor([0, board.textTop]);
  const suns = [-1, 1].map((side) => {
    const [headX, headY] = page.toFloor([100 + side * (isShort ? far + 2 : headFar), isShort ? 168 : 150]);
    const root: Spot = [side * (isShort ? floor.half - 8 : floor.words + 15), isShort ? -100 : -40];
    const [boardX] = [100 + side * far];
    return { side, root, head: [headX, headY] as Spot, yaw: Math.max(-1, Math.min(1, (late[0] - boardX) / 210)) };
  });
  const beds = bedsOf();
  const spikes = range(isShort ? 44 : 60).map((i) => { const q = (i + pick(i, "lavender")) / (isShort ? 44 : 60); const x = isShort ? mix(-floor.half, floor.half, q) : mix(-floor.words - 6, floor.words + 6, q); return { x, y: -lawn + 9 + 4 * pick(i, "lavender-y"), h: mix(13, 19, pick(i, "lavender-h")) * springAt(t - 6 - i * 0.4, 0.105), lean: 5 * (pick(i, "lavender-lean") - 0.5) }; });
  const daisies = range(isShort ? 16 : 40).map((i): Spot => [mix(-floor.half + 4, floor.half - 4, (i + pick(i, "daisy")) / (isShort ? 16 : 40)), -4 - (isShort ? 12 + spare * 0.3 : 26) * pick(i, "daisy-y")]);
  const hive: Spot = [skep.x, skep.y - 26 * skep.k];
  const flower = (i: number, n: number): Spot => { const b = beds[i].blooms[n]; return garden([b.x, b.y - b.up - 5]); };
  const inGarden = [[0, 0], [2, 2], [4, 3], [6, 1], [8, 4], [10, 2]].map(([i, n]) => flower(i, n));
  const roundHead = ({ head: [x, y], side }: (typeof suns)[number]): Spot[] => [[x, y - 5], [x - side * 34, y - 30], [x - side * 8, y - 44], [x + side * 10, y - 20]];
  const flights = [[hive, inGarden[5], inGarden[4], inGarden[2]], [inGarden[1], inGarden[0], inGarden[3]], ...suns.map(roundHead)].slice(0, isLite ? 1 : 4);
  const [tipX, tipY] = onGround(-1.7, FOOT + BASE, PLINTH + HIGH);
  const hasButterfly = isShort || beside >= below; // its seat is too near to the words otherwise
  const butterfly = !hasButterfly ? undefined : butterflyAt(t, garden([tipX, tipY - 6]), garden([150, -70]), garden([-160, -74]));
  const long = Math.min(2.4, 1 / sunAt(hour).up);
  const cast = -((sun[0] - 100) / far) * 40 * long;
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}sun`}><stop offset="0" stopColor="#FFC24A" stopOpacity="0.62" /><stop offset="0.5" stopColor="#FFD27A" stopOpacity="0.26" /><stop offset="1" stopColor="#FFE3B0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}lawn`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7DBB57" /><stop offset="1" stopColor="#A9D66C" /></linearGradient>
      </defs>
      <g transform={placeOf(board)}>
        <circle cx={n1(sun[0])} cy={n1(sun[1])} r="118" fill={`url(#${id}sun)`} opacity={n2(come * mix(0.5, 1, bright))} />
        {/* the way of the sun: hours behind it are gold */}
        <path d={range(53).map((i) => mix(5.6, 18.7, i / 52)).filter((h) => h < drawn).map((h) => { const [x, y] = sunSpot(h, far, 104, highest); return oval(x, y, soft(drawn - h, 0, 0.7)); }).join("")} fill="#C98B2C" />
        <path d={HOURS.filter((h) => h < hour).map((h) => { const [x, y] = sunSpot(h, far, 104, highest); return oval(x, y, 3.1 * soft(hour - h, 0, 1)); }).join("")} fill={GOLD.body} stroke={INK} strokeWidth="1.2" />
        <g transform={`translate(0 ${n1((1 - come) * 30)})`} opacity={n2(soft(t, 0, 22))}><Sun at={sun} r={21} turn={t * 0.45} bright={bright} /></g>
        <g opacity={n2(soft(t, 6, 36))}>{clouds.map((cloud, i) => <CloudShape key={i} {...cloud} />)}</g>
        <path d={oval(100 + cast * 0.62, 193, 50 + Math.abs(cast) * 0.42, 5.4) + oval(100 + cast * 0.2, 191, 50, 4)} fill="#33405E" opacity={n2(come * (0.12 + 0.2 * bright))} />
      </g>
      <g transform={`${placeOf(floor)} translate(0 ${n1((1 - come) * 170)})`}>
        <Hedge from={-floor.half - 8} to={floor.half + 8} y={-lawn + 4} high={isShort ? 24 + spare * 0.3 : 20} balls={isShort ? [-floor.half + 24, floor.half - 24] : [-corner - 100, -floor.words + 8, floor.words - 8, floor.edge - 16].slice(1, 3)} />
        <path d={box(-floor.half - 8, -lawn, floor.half * 2 + 16, lawn + 8)} fill={`url(#${id}lawn)`} stroke={INK} strokeWidth="2.2" />
        <path d={range(9).filter((i) => i % 2 === 0).map((i) => { const [a, b] = [(i - 4.5) / 9, (i - 3.5) / 9]; const w = floor.half * 2; return poly([[a * w, -lawn + 1], [b * w, -lawn + 1], [b * w * 1.7, 6], [a * w * 1.7, 6]]); }).join("")} fill="#5FA348" opacity="0.35" />
        <path d={range(isShort ? 20 : 44).map((i) => { const [x, y] = [mix(-floor.half, floor.half, pick(i, "tuft-x")), -(lawn - 6) * pick(i, "tuft-y")]; return `M${n1(x - 3)} ${n1(y - 4)}L${n1(x - 1)} ${n1(y)}L${n1(x)} ${n1(y - 6)}L${n1(x + 1)} ${n1(y)}L${n1(x + 3.4)} ${n1(y - 4.4)}`; }).join("")} fill="none" stroke={GREEN.dark} strokeWidth="1.2" />
        <path d={daisies.map(([x, y]) => blossom(x, y, 3.2, x)).join("")} fill="#FFFFFF" stroke={GREEN.dark} strokeWidth="0.7" /><path d={daisies.map(([x, y]) => oval(x, y, 1.1)).join("")} fill={GOLD.body} />
        <Skep {...skep} />
        {/* lavender along the hedge */}
        <path d={spikes.map(({ x, y, h, lean }) => `M${n1(x)} ${n1(y)}Q${n1(x)} ${n1(y - h * 0.6)} ${n1(x + lean + sway * 0.8)} ${n1(y - h)}`).join("")} fill="none" stroke={GREEN.dark} strokeWidth="1.2" />
        <path d={spikes.map(({ x, y, h, lean }) => range(2).map((n) => oval(x + (lean + sway * 0.8) * (0.76 + n * 0.2), y - h * (0.76 + n * 0.2), 2.1 - n * 0.6, 2.4)).join("")).join("")} fill="#8D6BE8" stroke="#4B3390" strokeWidth="0.7" />
        <g transform={`translate(${n1(clock[0])} ${n1(clock[1])}) scale(${n2(scale)})`}><FlowerClock t={t} bright={bright} isLite={isLite} /></g>
      </g>
      <g transform={placeOf(floor)}>
        {suns.map(({ side, root, head, yaw }) => <Sunflower key={side} root={root} head={head} r={isShort ? 27 : 30} yaw={yaw} grown={EASE.inOut(ramp(t, 4 + (side > 0 ? 8 : 0), 80 + (side > 0 ? 8 : 0)))} words={[wordsTop, wordsBottom]} side={-side} sway={sway * side} seed={side > 0 ? 40 : 0} />)}
        {butterfly && <Butterfly {...butterfly} />}
        {t > 60 && flights.map((stops, i) => <Bee key={i} at={beeAt(stops, t - 60, i)} before={beeAt(stops, t - 62, i)} look={beeLook(stops, t - 60, i)} k={soft(t, 60, 84)} t={t + i * 3} way={wire(range(9).map((n) => beeAt(stops, t - 62 - n * 1.8, i)))} />)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ SeasonsTurn */
const WOOD = { body: "#A9713C", lit: "#D19A5C", dark: "#6E4320" };
const SNOW = { body: "#FFFFFF", dark: "#C3D6F0" };
/** Round shapes that grow into one: a common outline, then the filling, a shaded and a lit side. */
const Blob: React.FC<{ spots: readonly (readonly [number, number, number])[]; fill: string; dark: string; lit: string }> = ({ spots, fill, dark, lit }) => {
  const all = spots.map(([x, y, r]) => oval(x, y, r)).join("");
  return (
    <>
      <path d={all} fill={INK} stroke={INK} strokeWidth="4.4" /><path d={all} fill={dark} />
      <path d={spots.map(([x, y, r]) => oval(x - r * 0.1, y - r * 0.16, r * 0.88)).join("")} fill={fill} />
      <path d={spots.map(([x, y, r]) => `M${n1(x - r * 0.62)} ${n1(y - r * 0.2)}Q${n1(x - r * 0.5)} ${n1(y - r * 0.76)} ${n1(x + r * 0.06)} ${n1(y - r * 0.72)}`).join("")} fill="none" stroke={lit} strokeWidth="2" />
    </>
  );
};
/** From where to where (radians from the middle of its quarter) the ground lies inside the picture; the rest is not drawn. */
const InPicture = createContext<readonly [number, number]>([-2, 2]);
/** A thing that stands on the round world: `s` = place along the ground, 0 = the middle of its quarter. */
const Stand: React.FC<{ s: number; lean?: number; k?: number; children: React.ReactNode }> = ({ s, lean = 0, k = 1, children }) => {
  const [from, to] = useContext(InPicture);
  const a = s / YEAR_R;
  return a < from || a > to ? null : <g transform={`rotate(${n2(a * 57.2958)}) translate(0 ${-YEAR_R + 1.5}) skewX(${n2(-lean)}) scale(${k})`}>{children}</g>;
};

/** A half-timbered cottage; in winter it has snow on the roof and light in the windows. */
const Cottage: React.FC<{ t: number; isWinter?: boolean }> = ({ t, isWinter }) => (
  <>
    <path d={box(10, -72, 9, 20)} fill="#B5533C" stroke={INK} strokeWidth="2" /><path d="M10.6 -66h7.8M10.6 -61h7.8M14.6 -72v6M13 -66v5" stroke="#7D3222" strokeWidth="0.9" /><path d={box(8.4, -74.4, 12.2, 3.6)} fill={isWinter ? SNOW.body : "#D9CDB8"} stroke={INK} strokeWidth="1.7" />
    {[0, 1, 2].map((i) => { const s = ((t * 0.45 + i * 17) % 51) / 51; return <circle key={i} cx={n1(15 + 9 * s + 3 * Math.sin(s * 6))} cy={n1(-78 - 20 * s)} r={n1(2.4 + 5 * s)} fill={isWinter ? "#E9EFF8" : "none"} stroke="#7C879C" strokeWidth="1.3" opacity={n2((isWinter ? 1 - s : 0.5 * (1 - s)) * soft(s, 0, 0.26))} />; })}
    <path d="M-30 1V-35H30V1Z" fill="#FFF6E2" stroke={INK} strokeWidth="2.4" /><path d="M14 0V-34H29V0Z" fill="#E6D5B4" />
    <path d="M-29 -33L-17 -1M-29 -17H-9M9 -17H29M-9 -34V0M9 -34V0M29 -33L18 -1M-29 -1H29" stroke={WOOD.dark} strokeWidth="2.8" />
    <path d="M-5.6 0V-19Q0 -24 5.6 -19V0Z" fill={isWinter ? "#B23A2C" : "#2F7D5B"} stroke={INK} strokeWidth="1.8" /><path d="M0 -20V-1" stroke={INK} strokeWidth="0.8" /><circle cx="3" cy="-9.6" r="1" fill={GOLD.body} />
    <path d={box(-25, -28, 11, 11) + box(14.6, -28, 11, 11)} fill={isWinter ? "#FFD25A" : "#A9D4F2"} stroke={INK} strokeWidth="1.8" /><path d="M-19.5 -28v11M-25 -22.5h11M20.1 -28v11M14.6 -22.5h11" stroke={INK} strokeWidth="1.1" />
    <path d={box(-26.6, -17, 14, 3.4) + box(13, -17, 14, 3.4)} fill={WOOD.body} stroke={INK} strokeWidth="1.3" /><path d={range(8).map((i) => oval((i < 4 ? -24.4 : 15.2) + (i % 4) * 3.3, -18, 1.9)).join("")} fill={isWinter ? SNOW.body : COLORS.red} stroke={INK} strokeWidth="0.7" />
    <path d="M-39 -31L-25 -61H25L39 -31Z" fill="#C65A3E" stroke={INK} strokeWidth="2.6" /><path d="M20 -60H25L38 -32H30Z" fill="#97402B" />
    <path d={[0, 1, 2, 3].flatMap((r) => { const y = -37 - r * 6.4; const half = 36 - r * 3; return range(9).map((i) => `M${n1(-half + (i * half * 2) / 9)} ${n1(y)}q${n1(half / 9)} 3.4 ${n1((half * 2) / 9)} 0`); }).join("")} fill="none" stroke="#8C3A26" strokeWidth="1" />
    {isWinter && <><path d="M-41 -31L-27 -63Q0 -70 27 -63L41 -31Q37 -25.6 33 -31Q29 -35 25 -30Q20 -24 15 -31Q10 -35 5 -30Q0 -25 -6 -31Q-11 -35 -16 -29Q-20 -25 -25 -31Q-30 -35 -34 -29Q-38 -26 -41 -31Z" fill={SNOW.body} stroke={INK} strokeWidth="2.4" /><path d="M22 -61L35 -33M14 -58Q22 -50 24 -38" fill="none" stroke={SNOW.dark} strokeWidth="3" /><path d="M-32 -28l1.6 8l1.6 -8M-13 -28l1.5 9l1.5 -9M18 -27l1.4 7l1.4 -7" fill="#CFE4FA" stroke={INK} strokeWidth="0.9" /></>}
  </>
);
/** A stork on its nest; now and then it throws its head back and clatters. */
const Stork: React.FC<{ t: number }> = ({ t }) => {
  const back = Math.max(0, Math.sin(t / 15)) ** 3;
  const clatter = 2.4 * soft(back, 0.4, 0.9) * Math.sin(t * 0.3) ** 2;
  return (
    <g transform="translate(-12 -61)">
      <path d="M-13 1Q0 8 13 1L11 -5H-11Z" fill={WOOD.body} stroke={INK} strokeWidth="1.8" /><path d="M-14 -4L6 1M-6 -7L14 -1M-12 1L4 -7M14 -5L-4 2" stroke={WOOD.dark} strokeWidth="1.4" />
      <path d="M-1 -5V-13M3 -5V-13" stroke={COLORS.red} strokeWidth="1.6" />
      <path d="M-11 -14Q-3 -24 8 -19Q11 -14 4 -11Q-4 -10 -11 -14Z" fill="#fff" stroke={INK} strokeWidth="1.8" /><path d="M-14 -12Q-8 -20 2 -17Q-2 -11 -14 -12Z" fill={INK} />
      <g transform={`translate(6 -18) rotate(${n1(-back * 62)})`}><path d="M-2 1Q2 -5 0 -12Q3 -15 6 -12Q6 -4 3 2Z" fill="#fff" stroke={INK} strokeWidth="1.6" /><path d={`M5 -13L17 ${n1(-10.6 - clatter)}L5 -11Z`} fill={COLORS.red} stroke={INK} strokeWidth="0.9" /><path d={`M5 -11L17 ${n1(-9.6 + clatter * 0.5)}L4.6 -9.6Z`} fill="#F2803A" stroke={INK} strokeWidth="0.9" /><circle cx="3.2" cy="-11.8" r="0.9" fill={INK} /></g>
    </g>
  );
};
const Lamb: React.FC<{ t: number; seed: number }> = ({ t, seed }) => {
  const nod = 16 * Math.max(0, Math.sin(t / 17 + seed)) ** 2;
  return (
    <>
      <path d="M-7 -6V0M-3 -6V0M4 -6V0M8 -6V0" stroke={INK} strokeWidth="2.8" />
      <Blob spots={[[-6, -11, 5], [0, -13, 5.6], [6, -11, 5], [0, -8.6, 5]]} fill="#FFFDF4" dark="#D8D0BC" lit="#FFFFFF" />
      <g transform={`translate(9 -14) rotate(${n1(nod)})`}><path d="M-3 -4Q3 -7 6 -2Q8 3 4 4Q-1 4 -3 0Z" fill="#40342F" stroke={INK} strokeWidth="1.5" /><path d="M-2 -4Q-7 -5 -7 -1Q-4 0 -2 -2Z" fill="#40342F" stroke={INK} strokeWidth="1.2" /><circle cx="2.6" cy="-1.4" r="1" fill="#fff" /></g>
    </>
  );
};
const Spring: React.FC<{ t: number; lean: number }> = ({ t, lean }) => {
  const tulips = range(17).map((i) => ({ s: 74 + i * 5.4 + 2 * pick(i, "tulip"), h: mix(11, 17, pick(i, "tulip-h")), tone: i % 3 }));
  const spot = (s: number, up: number): Spot => { const a = s / YEAR_R; return [(YEAR_R + up) * Math.sin(a), -(YEAR_R + up) * Math.cos(a)]; };
  return (
    <>
      <path d={range(13).map((i) => { const [x, y] = spot(-172 + i * 10, -2); const [u, v] = spot(-172 + i * 10, 13); return `M${n1(x)} ${n1(y)}L${n1(u)} ${n1(v)}`; }).join("")} stroke={INK} strokeWidth="5" /><path d={wire(range(13).map((i) => spot(-172 + i * 10, 8)))} fill="none" stroke={INK} strokeWidth="4" />
      <path d={range(13).map((i) => { const [x, y] = spot(-172 + i * 10, -2); const [u, v] = spot(-172 + i * 10, 13); return `M${n1(x)} ${n1(y)}L${n1(u)} ${n1(v)}`; }).join("") + wire(range(13).map((i) => spot(-172 + i * 10, 8)))} fill="none" stroke="#F4EBDA" strokeWidth="2.2" />
      <Stand s={-122} lean={lean * 0.3}><Lamb t={t} seed={0} /></Stand><Stand s={-152} lean={lean * 0.3} k={0.82}><g transform="scale(-1 1)"><Lamb t={t} seed={2} /></g></Stand>
      <Stand s={-54} k={1.12}><Cottage t={t} /><Stork t={t} /></Stand>
      <Stand s={32} lean={lean}>
        <path d="M-5 1Q-2 -16 -4 -30L-14 -42M-3 -26L10 -42M5 1Q3 -14 3 -30" fill="none" stroke={INK} strokeWidth="6" /><path d="M-6 1Q-2 -16 -3 -32H3Q3 -14 6 1Z" fill="#7B4A34" stroke={INK} strokeWidth="2" />
        <Blob spots={[[-19, -46, 13], [18, -47, 13], [0, -44, 13], [-10, -62, 14], [11, -63, 13], [0, -74, 11]]} fill="#FBB7CE" dark="#E487A9" lit="#FFE6EF" />
        <path d={range(22).map((i) => { const [a, far] = [i * 2.39996, Math.sqrt((i + 0.6) / 22)]; return blossom(27 * far * Math.cos(a), -57 + 22 * far * Math.sin(a), 2.5 + 0.7 * pick(i, "cherry"), i); }).join("")} fill="#FFFFFF" stroke="#D66C93" strokeWidth="0.6" />
      </Stand>
      <path d={tulips.map(({ s, h }) => { const [x, y] = spot(s, -2); const [u, v] = spot(s + lean * 0.3, h); return `M${n1(x)} ${n1(y)}L${n1(u)} ${n1(v)}`; }).join("")} stroke={GREEN.dark} strokeWidth="2" />
      {[COLORS.red, "#FFC62E", "#C566D6"].map((tone, n) => <path key={tone} d={tulips.filter((q) => q.tone === n).map(({ s, h }) => { const [x, y] = spot(s + lean * 0.3, h); return `M${n1(x - 3.6)} ${n1(y - 7)}L${n1(x - 1.4)} ${n1(y - 4.6)}L${n1(x)} ${n1(y - 8)}L${n1(x + 1.4)} ${n1(y - 4.6)}L${n1(x + 3.6)} ${n1(y - 7)}Q${n1(x + 4.6)} ${n1(y + 2)} ${n1(x)} ${n1(y + 2)}Q${n1(x - 4.6)} ${n1(y + 2)} ${n1(x - 3.6)} ${n1(y - 7)}Z`; }).join("")} fill={tone} stroke={INK} strokeWidth="1.1" />)}
    </>
  );
};
const Summer: React.FC<{ t: number; lean: number }> = ({ t, lean }) => {
  const rim = (s: number, up: number): Spot => { const a = s / YEAR_R; return [(YEAR_R + up) * Math.sin(a), -(YEAR_R + up) * Math.cos(a)]; };
  const water = [...range(13).map((i) => rim(4 + i * 13.4, -3)), ...range(13).map((i) => rim(165 - i * 13.4, -3 - 25 * Math.sin((Math.PI * i) / 12) ** 0.6))];
  const wave = (up: number, shift: number) => range(8).map((i) => { const s = 14 + i * 18.6 + shift; const [x, y] = rim(s, up); const [mx, my] = rim(s + 5, up + 2.4); const [u, v] = rim(s + 10, up); return `M${n1(x)} ${n1(y)}Q${n1(mx)} ${n1(my)} ${n1(u)} ${n1(v)}`; }).join("");
  const bob = Math.sin(t / 11);
  return (
    <>
      <path d={poly(water)} fill="#4FA8E8" stroke={INK} strokeWidth="2.6" /><path d={wave(-7, 3 * Math.sin(t / 14)) + wave(-14, -4 * Math.sin(t / 17))} fill="none" stroke="#D9F0FF" strokeWidth="1.8" />
      {/* bicycle against a sign post */}
      <Stand s={-146} lean={lean * 0.4}>
        <path d="M-1 0V-42" stroke={INK} strokeWidth="5" /><path d="M-1 0V-42" stroke={WOOD.lit} strokeWidth="2.4" /><path d="M-4 -41H20L26 -35.5L20 -30H-4Z" fill={GOLD.body} stroke={INK} strokeWidth="2" /><text {...LETTERS} x="9.4" y="-32.4" fontSize="9" fill={INK}>SEE</text>
        <path d={oval(-9, -8, 8) + oval(17, -8, 8)} fill="none" stroke={INK} strokeWidth="2.6" /><path d={range(6).map((i) => { const a = (i * Math.PI) / 6; return [-9, 17].map((x) => `M${n1(x - 7 * Math.cos(a))} ${n1(-8 - 7 * Math.sin(a))}L${n1(x + 7 * Math.cos(a))} ${n1(-8 + 7 * Math.sin(a))}`).join(""); }).join("")} stroke="#8D97AA" strokeWidth="0.7" />
        <path d="M-9 -8L-4 -20H11L17 -8M11 -20L3 -8H-9M-4 -20L3 -8M-6 -24H-1M11 -20L10 -26H15" fill="none" stroke={COLORS.red} strokeWidth="2.4" /><path d="M-8 -24H-1" stroke={INK} strokeWidth="3" />
      </Stand>
      {/* sunshade, wicker beach chair, ball */}
      <Stand s={-94} lean={lean * 0.7} k={1.1}>
        <path d="M0 1L5 -56" stroke={INK} strokeWidth="4.4" /><path d="M0 1L5 -56" stroke="#F4EBDA" strokeWidth="1.8" />
        <path d="M-27 -38Q-20 -62 5 -59Q31 -57 34 -34Q28 -39 22 -34Q15 -40 8 -36Q0 -42 -6 -37Q-13 -43 -18 -38Q-23 -42 -27 -38Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" /><path d="M-18 -38Q-13 -54 5 -59Q-4 -52 -6 -37Q-13 -43 -18 -38ZM8 -36Q10 -52 5 -59Q19 -52 22 -34Q15 -40 8 -36Z" fill={COLORS.red} stroke={INK} strokeWidth="1.2" />
      </Stand>
      <Stand s={-52} k={1.12}>
        <path d="M-20 1V-36Q-20 -50 0 -50Q20 -50 20 -36V1Z" fill="#E0B878" stroke={INK} strokeWidth="2.6" /><path d="M13 0V-46Q20 -44 19 -34V0Z" fill="#B98B48" />
        <path d={range(5).map((i) => `M-19 ${-6 - i * 8}q4.7 -3 9.4 0t9.4 0t9.4 0t9.4 0`).join("")} fill="none" stroke="#A3763A" strokeWidth="1.1" />
        <path d="M-15 -8V-36Q-15 -45 0 -45Q15 -45 15 -36V-8Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.9" /><path d="M-11.6 -8V-41.4L-6 -44V-8ZM-1.8 -8V-45H3.8V-8ZM8 -8V-43.6L13 -40V-8Z" fill={COLORS.blue} />
        <path d="M-16 -7H16V0H-16Z" fill="#E0B878" stroke={INK} strokeWidth="1.7" /><path d="M-14.6 -13H14.6V-7H-14.6Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.7" /><path d="M-10 -12.2h5v4.4h-5ZM0 -12.2h5v4.4h-5ZM9.4 -12.2h4v4.4h-4Z" fill={COLORS.blue} />
      </Stand>
      <Stand s={-20 + lean * 0.6}><g transform={`translate(0 -7) rotate(${n1(lean * 6)})`}><circle r="7.4" fill="#fff" stroke={INK} strokeWidth="2" /><path d="M0 -7.4Q-6 0 0 7.4Q-10 5 -7.4 0Q-6 -6 0 -7.4Z" fill={COLORS.red} /><path d="M0 -7.4Q6 0 0 7.4Q10 5 7.4 0Q6 -6 0 -7.4Z" fill={COLORS.blue} /></g></Stand>
      {/* jetty and sailing boat */}
      <Stand s={16}><path d="M-6 4V-7M8 8V-7M20 10V-7" stroke={INK} strokeWidth="4.4" /><path d="M-13 -9H25V-4.6H-13Z" fill={WOOD.lit} stroke={INK} strokeWidth="1.9" /><path d="M-5 -9v4M3 -9v4M11 -9v4M19 -9v4" stroke={WOOD.dark} strokeWidth="1.1" /></Stand>
      <Stand s={90}>
        <g transform={`translate(0 ${n1(1 + bob)}) rotate(${n1(3 * Math.sin(t / 16) - lean)}) scale(1.16)`}>
          <path d="M0 -8V-66" stroke={INK} strokeWidth="3.8" /><path d="M0 -8V-66" stroke={WOOD.lit} strokeWidth="1.6" />
          <path d={`M3 -62Q${n1(24 + 2 * bob)} -34 26 -13H3Z`} fill="#FFFFFF" stroke={INK} strokeWidth="2.2" /><path d="M3 -30Q15 -29 23 -25L25 -17H3Z" fill={GOLD.body} stroke={INK} strokeWidth="1.2" /><path d={`M-3 -58Q${n1(-17 - bob)} -32 -20 -13H-3Z`} fill={COLORS.red} stroke={INK} strokeWidth="2.2" /><path d="M0 -66L9 -63L0 -60Z" fill={COLORS.blue} stroke={INK} strokeWidth="1.1" />
          <path d="M-25 -10H28Q24 3 14 3H-14Q-22 3 -25 -10Z" fill="#2B5FA8" stroke={INK} strokeWidth="2.4" /><path d="M-23 -6.6H26" stroke="#fff" strokeWidth="2" />
        </g>
        <path d="M-32 6q7 -4 14 0t14 0t14 0t14 0t14 0V14H-32Z" fill="#4FA8E8" /><path d="M-32 6q7 -4 14 0t14 0t14 0t14 0t14 0" fill="none" stroke="#D9F0FF" strokeWidth="1.8" />
      </Stand>
      <Stand s={172} lean={lean * 1.3}><path d="M-9 2Q-10 -16 -13 -30M-3 2Q-3 -20 -2 -36M3 2Q5 -14 9 -28" fill="none" stroke={GREEN.dark} strokeWidth="2.4" /><path d={box(-14.6, -34, 4, 11) + box(-4, -40, 4, 12) + box(6.6, -32, 4, 11)} fill="#7B4A34" stroke={INK} strokeWidth="1.3" /></Stand>
    </>
  );
};
const Pumpkin: React.FC = () => <><path d={oval(-6, -7, 6, 7) + oval(6, -7, 6, 7)} fill="#E8742A" stroke={INK} strokeWidth="2" /><path d={oval(0, -7.4, 5.4, 7.6)} fill="#F8923C" stroke={INK} strokeWidth="1.8" /><path d="M0 -15Q0 -19 4 -19.6" fill="none" stroke={INK} strokeWidth="4" /><path d="M0 -15Q0 -19 4 -19.6" fill="none" stroke={GREEN.body} strokeWidth="1.9" /><path d="M-9 -10Q-8.6 -12 -7 -12.4" stroke="#FFD0A0" strokeWidth="1.5" fill="none" /></>;
const Autumn: React.FC<{ t: number; lean: number }> = ({ t, lean }) => {
  const kite: Spot = [30 + 7 * Math.sin(t / 19), -66 + 5 * Math.sin(t / 11)];
  return (
    <>
      <Stand s={-120} k={1.1}>
        <path d="M-17 1L-14 -58H14L17 1Z" fill="#CFC5B4" stroke={INK} strokeWidth="2.6" /><path d="M5 0L7 -57H13L16 0Z" fill="#A3967F" /><path d="M-18 -58V-70H-11V-65H-3.6V-70H3.6V-65H11V-70H18V-58Z" fill="#DDD4C4" stroke={INK} strokeWidth="2.3" />
        <path d="M-12 -48h7M2 -44h7M-13 -30h6M3 -26h8M-14 -12h7M6 -10h8M-6 -20h6" stroke="#8D7B5F" strokeWidth="1.5" /><path d="M-3 -36V-42Q0 -46 3 -42V-36Z" fill={INK} /><path d="M-5 1V-9Q0 -15 5 -9V1Z" fill={WOOD.dark} stroke={INK} strokeWidth="1.6" />
        <path d="M0 -66V-88" stroke={INK} strokeWidth="2.4" /><path d={`M0 -88Q8 ${n1(-91 + 2 * Math.sin(t / 10))} 12 ${n1(-86 + 2 * Math.sin(t / 10 + 1))}T23 ${n1(-84 + 3 * Math.sin(t / 10 + 2))}V${n1(-76 + 3 * Math.sin(t / 10 + 2))}Q16 -74 12 ${n1(-78 + 2 * Math.sin(t / 10 + 1))}T0 -78Z`} fill={COLORS.red} stroke={INK} strokeWidth="1.8" />
      </Stand>
      {/* vines on wires with ripe grapes */}
      <Stand s={-46}><path d="M-34 -24H38M-34 -13H38" stroke="#6D7A94" strokeWidth="1.2" /></Stand>
      {[0, 1, 2, 3, 4].map((i) => (
        <Stand key={i} s={-78 + i * 17} lean={lean * 0.6}>
          <path d="M0 2V-36" stroke={INK} strokeWidth="4.6" /><path d="M0 2V-36" stroke={WOOD.lit} strokeWidth="2.2" />
          <Blob spots={[[-4, -27, 6], [4, -30, 6], [0, -20, 6.4]]} fill={["#F2A03A", "#E2662E", "#F5C242"][i % 3]} dark={["#C46F1D", "#A83F1A", "#C98F1C"][i % 3]} lit="#FFE6A8" />
          <path d={[-5, 5].flatMap((x) => [[0, 0], [2.6, 0], [-2.6, 0], [1.3, 2.6], [-1.3, 2.6], [0, 5.2]].map(([a, b]) => oval(x + a, -16 + b, 1.7))).join("")} fill="#5B3C9E" stroke={INK} strokeWidth="0.8" />
        </Stand>
      ))}
      {/* barrel and pumpkins */}
      <Stand s={18}>
        <path d="M-12 1Q-16 -15 -12 -31H12Q16 -15 12 1Z" fill={WOOD.lit} stroke={INK} strokeWidth="2.4" /><path d="M5 0Q9 -15 5 -30H12Q15.6 -15 12 0Z" fill={WOOD.body} /><path d="M-6 0Q-8 -15 -6 -30M0 0V-30" stroke={WOOD.dark} strokeWidth="1.1" fill="none" /><path d="M-13.6 -7H13.6M-13.6 -23H13.6" stroke={INK} strokeWidth="4.4" /><path d="M-13 -7H13M-13 -23H13" stroke="#8D97AA" strokeWidth="2" />
        <path d="M-8 -31Q-6 -38 2 -37Q10 -38 9 -31Z" fill="#5B3C9E" stroke={INK} strokeWidth="1.6" /><path d={range(7).map((i) => oval(-6 + i * 2.2, -33 - (i % 2) * 2.4, 1.8)).join("")} fill="#7C5AC8" stroke={INK} strokeWidth="0.7" />
      </Stand>
      <Stand s={44} k={1.25}><Pumpkin /></Stand><Stand s={64} k={0.85}><Pumpkin /></Stand>
      {/* roll of straw, a kite tied to it */}
      <Stand s={104} lean={lean * 0.2}>
        <path d={`M4 -28Q${n1(14 + lean)} -40 ${n1(kite[0])} ${n1(kite[1])}`} fill="none" stroke={INK} strokeWidth="1.1" />
        <g transform={`translate(${n1(kite[0])} ${n1(kite[1])}) rotate(${n1(18 + 9 * Math.sin(t / 13))})`}><path d="M0 -17L11 -3L0 15L-11 -3Z" fill={COLORS.blue} stroke={INK} strokeWidth="2.1" /><path d="M0 -17L11 -3H0ZM0 15L-11 -3H0Z" fill={GOLD.body} /><path d="M0 -17V15M-11 -3H11" stroke={INK} strokeWidth="1.1" /><path d={`M0 15Q${n1(5 * Math.sin(t / 11))} 22 0 28T${n1(4 * Math.sin(t / 11 + 1))} 41`} fill="none" stroke={INK} strokeWidth="1.3" /><path d="M-4 20L4 24V20L-4 24ZM-4 31L4 35V31L-4 35Z" fill={COLORS.red} stroke={INK} strokeWidth="0.8" /></g>
        <circle cy="-15" r="16" fill="#E9B95A" stroke={INK} strokeWidth="2.6" /><path d="M0 -15a3 3 0 0 1 5 2a6 6 0 0 1 -11 2a9 9 0 0 1 17 -5a12 12 0 0 1 -23 4a13 13 0 0 1 13 -16" fill="none" stroke="#A8761F" strokeWidth="1.7" /><path d="M-11 -22Q-7 -28 0 -28.4" fill="none" stroke="#FFE9A8" strokeWidth="1.9" />
      </Stand>
      <Stand s={136}><path d="M-6 1V-6H-1V1ZM7 1V-4H11V1Z" fill="#F4EBDA" stroke={INK} strokeWidth="1.5" /><path d="M-12 -5Q-10 -15 -3.4 -15Q3 -15 5 -5ZM3 -3.6Q5 -10 9 -10Q13 -10 15 -3.6Z" fill={COLORS.red} stroke={INK} strokeWidth="1.8" /><path d={oval(-6, -9, 1.3) + oval(-1.6, -11, 1.4) + oval(1, -7.4, 1) + oval(9, -7, 1)} fill="#fff" /></Stand>
      <Stand s={162}><path d="M-15 1Q-13 -13 0 -13Q9 -13 13 -4L19 -1Q18 1 14 1Z" fill="#8A5A34" stroke={INK} strokeWidth="1.9" /><path d={range(16).map((i) => { const a = Math.PI * (0.32 + (i / 15) * 0.66); const r = 10 + (i % 2) * 2; return `M${n1(r * Math.cos(a))} ${n1(-r * 0.86 * Math.sin(a))}l${n1(5 * Math.cos(a) - 1)} ${n1(-4.6 * Math.sin(a))}`; }).join("")} stroke={INK} strokeWidth="1.5" /><path d="M8 -9Q13 -7 18.6 -1H6Q5 -6 8 -9Z" fill="#E6C79A" stroke={INK} strokeWidth="1.3" /><circle cx="18.6" cy="-1.4" r="1.7" fill={INK} /><circle cx="12" cy="-4.6" r="1" fill={INK} /></Stand>
    </>
  );
};
const Fir: React.FC<{ hasLights?: boolean; t: number }> = ({ hasLights, t }) => (
  <>
    <path d={box(-3, -9, 6, 10)} fill={WOOD.dark} stroke={INK} strokeWidth="1.9" />
    {[0, 1, 2, 3].map((i) => { const [w, y, h] = [24 - i * 5, -7 - i * 15, 23 - i * 1.5]; return <g key={i}><path d={`M0 ${n1(y - h)}L${n1(w)} ${n1(y)}Q${n1(w * 0.6)} ${n1(y + 3.4)} ${n1(w * 0.36)} ${n1(y - 1)}Q0 ${n1(y + 5)} ${n1(-w * 0.36)} ${n1(y - 1)}Q${n1(-w * 0.6)} ${n1(y + 3.4)} ${n1(-w)} ${n1(y)}Z`} fill={GREEN.dark} stroke={INK} strokeWidth="2.2" /><path d={`M0 ${n1(y - h)}L${n1(w * 0.72)} ${n1(y - h * 0.28)}Q${n1(w * 0.46)} ${n1(y - h * 0.2)} ${n1(w * 0.26)} ${n1(y - h * 0.42)}Q${n1(w * 0.02)} ${n1(y - h * 0.2)} ${n1(-w * 0.22)} ${n1(y - h * 0.4)}Q${n1(-w * 0.5)} ${n1(y - h * 0.16)} ${n1(-w * 0.72)} ${n1(y - h * 0.28)}Z`} fill={SNOW.body} stroke={INK} strokeWidth="1.3" /></g>; })}
    {hasLights && <><path d={range(9).map((i) => oval([-15, -5, 7, 16, -10, 2, 11, -4, 5][i], [-9, -6, -7, -10, -24, -21, -25, -38, -40][i], 2.2)).join("")} fill={GOLD.body} stroke={INK} strokeWidth="0.9" /><path d={range(9).map((i) => oval([-15, -5, 7, 16, -10, 2, 11, -4, 5][i], [-9, -6, -7, -10, -24, -21, -25, -38, -40][i], 4.4)).join("")} fill="#FFD25A" opacity={n2(0.3 + 0.16 * Math.sin(t / 12))} /><path d="M0 -84L2.5 -77.6L9 -77L4 -72.6L5.6 -66L0 -69.6L-5.6 -66L-4 -72.6L-9 -77L-2.5 -77.6Z" fill={GOLD.body} stroke={INK} strokeWidth="1.6" /></>}
  </>
);
const Winter: React.FC<{ t: number; lean: number }> = ({ t, lean }) => (
  <>
    <Stand s={-150} lean={lean * 0.5} k={0.9}><Fir t={t} /></Stand>
    <Stand s={-116} k={0.95}>
      <path d="M0 1V-46" stroke={INK} strokeWidth="5" /><path d="M0 1V-46" stroke="#4B566B" strokeWidth="2.2" /><circle cy="-54" r="21" fill="#FFD25A" opacity="0.34" /><path d="M-6 -47L-8 -61H8L6 -47Z" fill="#FFE694" stroke={INK} strokeWidth="1.9" /><path d="M-10 -61L0 -69L10 -61Z" fill="#4B566B" stroke={INK} strokeWidth="1.9" /><path d="M-10 -62Q-6 -71 0 -71.4Q7 -71 10 -62Q5 -64 0 -63Q-5 -61 -10 -62Z" fill={SNOW.body} stroke={INK} strokeWidth="1.4" /><path d="M0 -59V-48" stroke={INK} strokeWidth="1" />
    </Stand>
    <Stand s={-52} k={1.12}><Cottage t={t} isWinter /></Stand>
    <Stand s={26} lean={lean * 0.5} k={1.04}><Fir t={t} hasLights /></Stand>
    {/* bird table with a bullfinch */}
    <Stand s={70}>
      <path d="M0 1V-26M-8 1L0 -9L8 1" fill="none" stroke={INK} strokeWidth="4.6" /><path d="M0 1V-26M-8 1L0 -9L8 1" fill="none" stroke={WOOD.lit} strokeWidth="2" /><path d="M-15 -29H15V-25H-15ZM-11 -29V-43M11 -29V-43" fill={WOOD.lit} stroke={INK} strokeWidth="2" /><path d="M-19 -42L0 -56L19 -42Z" fill={WOOD.body} stroke={INK} strokeWidth="2" /><path d="M-20 -42Q-10 -57 0 -58.6Q11 -57 20 -42Q15 -38.6 11 -43Q6 -46 1 -42Q-4 -38 -9 -43Q-15 -46 -20 -42Z" fill={SNOW.body} stroke={INK} strokeWidth="1.8" />
      <g transform={`translate(-2 -33) rotate(${n1(24 * Math.max(0, Math.sin(t / 12)) ** 4)})`}><path d="M-7 3L-12 6" stroke={INK} strokeWidth="2.6" /><path d="M-7 2Q-5 -6 2 -6Q8 -5 6 1Q3 5 -3 4.4Z" fill={COLORS.red} stroke={INK} strokeWidth="1.5" /><path d="M-7 2Q-4 -4 0 -4Q-1 2 -7 2ZM1 -6Q7 -7.4 7 -2Q3 -2 1 -6Z" fill={INK} /><circle cx="4.4" cy="-3.6" r="0.7" fill="#fff" /></g>
    </Stand>
    {/* sledge on the ice */}
    <Stand s={116 + lean * 1.2}>
      <path d="M-22 -1H18Q26 -1 26 -9" fill="none" stroke={INK} strokeWidth="4.2" /><path d="M-22 -1H18Q26 -1 26 -9" fill="none" stroke="#C9D3E3" strokeWidth="1.7" /><path d="M-14 -2V-11M10 -2V-11" stroke={INK} strokeWidth="4.2" /><path d="M-14 -2V-11M10 -2V-11" stroke={WOOD.body} strokeWidth="1.8" /><path d="M-21 -15H20V-10H-21Z" fill={WOOD.lit} stroke={INK} strokeWidth="2" /><path d="M-21 -12.6H20" stroke={WOOD.dark} strokeWidth="1" />
      <path d="M-14 -29H5V-15H-14Z" fill={COLORS.blue} stroke={INK} strokeWidth="2" /><path d="M-6.6 -29V-15M-14 -22H5" stroke={GOLD.body} strokeWidth="2.8" /><path d="M-6 -29Q-14 -37 -12 -31ZM-6 -29Q2 -37 0 -31Z" fill={GOLD.body} stroke={INK} strokeWidth="1.4" /><path d="M20 -12Q30 -14 33 -5" fill="none" stroke={COLORS.red} strokeWidth="1.7" />
    </Stand>
    <Stand s={158} lean={lean * 0.5} k={0.74}><Fir t={t} /></Stand>
  </>
);
const RIGHT_ANGLE = Math.PI / 2;
const QUARTERS = [
  { Scene: Spring, name: "FRÜHLING", months: "MÄRZ · APRIL · MAI", top: "#7CC154", lit: "#B9E27F", band: "#F9B9CF" },
  { Scene: Summer, name: "SOMMER", months: "JUNI · JULI · AUGUST", top: "#F2D27C", lit: "#FFEDB8", band: "#FFD04F" },
  { Scene: Autumn, name: "HERBST", months: "SEPTEMBER · OKTOBER · NOVEMBER", top: "#B79A3C", lit: "#E3C763", band: "#F2934B" },
  { Scene: Winter, name: "WINTER", months: "DEZEMBER · JANUAR · FEBRUAR", top: "#FFFFFF", lit: "#D5E4F7", band: "#A9D0F5" },
];
/** Piece of a ring between two radii, `half` = half its angle. */
const ringPiece = (r0: number, r1: number, half: number) => { const [s, c] = [Math.sin(half), Math.cos(half)]; return `M${n1(-r1 * s)} ${n1(-r1 * c)}A${r1} ${r1} 0 0 1 ${n1(r1 * s)} ${n1(-r1 * c)}L${n1(r0 * s)} ${n1(-r0 * c)}A${r0} ${r0} 0 0 0 ${n1(-r0 * s)} ${n1(-r0 * c)}Z`; };
/** The round world: only the quarters that can be seen are drawn. */
const YearWorld: React.FC<{ world: World; t: number; id: string }> = ({ world: { x, y, k, tilt, from, to }, t, id }) => {
  const year = yearAt(t);
  const lean = leanAt(t);
  const calm = n2(calmAt(t));
  const quarters = QUARTERS.map((quarter, q) => ({ ...quarter, q, angle: ((((q - year) % 4) + 6) % 4) - 2 })).filter(({ angle }) => angle * RIGHT_ANGLE + tilt + RIGHT_ANGLE / 2 > from && angle * RIGHT_ANGLE + tilt - RIGHT_ANGLE / 2 < to);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)}) rotate(${n2(tilt * 57.3)})`}>
      <circle r={YEAR_R} fill="#94623A" stroke={INK} strokeWidth="3" /><circle r={YEAR_R - 22} fill="#754A2B" /><circle r={YEAR_R - 57} fill="#54331F" />
      {/* cut open like an onion: hot stone inside, glowing slowly */}
      <circle r="164" fill="#7A3420" stroke={INK} strokeWidth="2" /><circle r="146" fill="#C74E26" /><circle r={n1(122 + 2 * Math.sin(t / 24))} fill="#F08A2C" /><circle r={n1(86 + 3 * Math.sin(t / 24 + 1))} fill="#FFC94A" />
      {quarters.map(({ Scene, name, months, top, lit, band, q, angle }) => (
        <g key={q} transform={`rotate(${n2(angle * 90)})`}>
          {/* roots, stones and what else lies in the ground */}
          <path d={range(15).map((i) => { const [a, r] = [(i - 7) * 0.105 + 0.05 * pick(i + q * 20, "stone-a"), YEAR_R - 16 - 6 * pick(i + q * 20, "stone-r")]; return oval(r * Math.sin(a), -r * Math.cos(a), 2 + 3 * pick(i + q * 20, "stone-s"), 1.6 + 1.8 * pick(i + q * 20, "stone-t")); }).join("")} fill="#B98D62" stroke="#5B3820" strokeWidth="1.1" />
          <path d={range(7).map((i) => { const a = (i - 3) * 0.23 + 0.04; return `M${n1((YEAR_R - 8) * Math.sin(a))} ${n1(-(YEAR_R - 8) * Math.cos(a))}q-3 7 1 11t-2 8`; }).join("")} fill="none" stroke="#5B3820" strokeWidth="1.8" />
          <path d={ringPiece(YEAR_R - 56, YEAR_R - 27, Math.PI / 4)} fill={band} stroke={INK} strokeWidth="2" /><path d={ringPiece(YEAR_R - 77, YEAR_R - 59, Math.PI / 4)} fill="#FFF8E8" stroke={INK} strokeWidth="1.8" />
          <g opacity={calm}><text {...LETTERS} fontSize="25" letterSpacing="5" fill={INK}><textPath href={`#${id}name`} startOffset="50%">{name}</textPath></text><text {...LETTERS} fontSize="11.4" letterSpacing="1.1" fill={INK}><textPath href={`#${id}months`} startOffset="50%">{months}</textPath></text></g>
          <InPicture.Provider value={[from - tilt - angle * RIGHT_ANGLE, to - tilt - angle * RIGHT_ANGLE]}><Scene t={t} lean={lean} /></InPicture.Provider>
          {/* turf, sand, stubble or snow with an uneven lower edge */}
          <path d={`${ringPiece(YEAR_R - 7, YEAR_R, Math.PI / 4).split("L")[0]}L${range(37).map((i) => { const a = Math.PI / 4 - (i / 36) * (Math.PI / 2); const r = YEAR_R - (i % 2 ? 11 : 7) - 2 * pick(i + q * 40, "turf"); return `${n1(r * Math.sin(a))} ${n1(-r * Math.cos(a))}`; }).join("L")}Z`} fill={top} stroke={INK} strokeWidth="2.2" mask={q === 1 ? `url(#${id}lake)` : undefined} />
          <path d={range(24).filter((i) => q !== 1 || i < 11).map((i) => { const a = ((i + 0.5) / 24 - 0.5) * 1.52; return `M${n1((YEAR_R - 4) * Math.sin(a))} ${n1(-(YEAR_R - 4) * Math.cos(a))}L${n1((YEAR_R - 4) * Math.sin(a + 0.024))} ${n1(-(YEAR_R - 4) * Math.cos(a + 0.024))}`; }).join("")} stroke={lit} strokeWidth="2" />
        </g>
      ))}
    </g>
  );
};
/** The arch over the object: one old branch in two pots; blossom, cherries, red leaves, snow follow each other from right to left. */
/** The first `q` steps of a way, also a part of a step. */
const upTo = (way: Spot[], q: number): Spot[] => { const n = Math.min(way.length - 2, Math.floor(q)); const s = Math.min(1, q - n); return [...way.slice(0, n + 1), [mix(way[n][0], way[n + 1][0], s), mix(way[n][1], way[n + 1][1], s)]]; };
const YearArch: React.FC<{ t: number; top: number; wide: number }> = ({ t, top, wide }) => {
  const { way, twigs } = archOf(top, wide);
  const grown = EASE.inOut(ramp(t, 4, 64));
  const shoot = ({ s }: Twig) => soft(grown - Math.min(s, 1 - s) * 2, 0, 0.16); // a twig comes out where the branch has passed
  const parts: { twig: Twig; season: number; k: number }[] = twigs.filter(({ s }) => Math.min(s, 1 - s) * 2 < grown).flatMap((twig) => {
    const { season, age } = placeSeason(t, twig.s);
    const first = springAt(t - 14 - Math.min(twig.s, 1 - twig.s) * 90, 0.12);
    const born = season === 0 ? first : springAt(age - 8, 0.12);
    const old = season > 0 ? (1 - soft(age, 0, 22)) * (season === 1 ? first : 1) : 0; // it shrinks from the size it has reached
    return [{ twig, season: season % 4, k: born }, ...(old > 0.02 ? [{ twig, season: (season + 3) % 4, k: old }] : [])].filter(({ k }) => k > 0.02);
  });
  const of = (season: number, share = 1, rest = 0) => parts.filter((q) => q.season === season && q.twig.seed % share === rest);
  const tip = ({ x, y, out, long }: Twig, k: number, far = 1): Spot => [x + out[0] * long * k * far, y + out[1] * long * k * far];
  const spin = ([dx, dy]: Spot, a: number): Spot => [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
  const leaves = (list: typeof parts, size: number, wag = 0) => list.map(({ twig, k }) => [-0.62, 0.62].map((a, i) => leafShape(twig.x, twig.y, spin(twig.out, a + wag * Math.sin(t / 15 + twig.seed + i)), twig.long * size * k * (i ? 0.84 : 1))).join("")).join("");
  const veins = (list: typeof parts, size: number, wag = 0) => list.map(({ twig, k }) => [-0.62, 0.62].map((a, i) => { const [dx, dy] = spin(twig.out, a + wag * Math.sin(t / 15 + twig.seed + i)); const long = twig.long * size * k * (i ? 0.84 : 1) * 0.72; return `M${n1(twig.x + dx * long * 0.2)} ${n1(twig.y + dy * long * 0.2)}L${n1(twig.x + dx * long)} ${n1(twig.y + dy * long)}`; }).join("")).join("");
  // much snow stays where the branch lies flat, little where it is steep
  const snowOn = ({ x, y, seed }: Twig, k: number, grow: number, lift = 0) => { const size = k * mix(1, 0.42, ramp(y, top + 8, top + 105)); return oval(x - lift * 0.5, y - 3.4 - lift, (7.6 + (seed % 3)) * size + grow, 4.2 * size + grow); };
  const mounds = of(3).filter(({ twig }) => twig.s > 0.16 && twig.s < 0.84);
  const mound = (grow: number, lift = 0) => mounds.map(({ twig, k }) => snowOn(twig, k, grow, lift)).join("");
  const halves = [upTo(way, grown * 30), upTo([...way].reverse(), grown * 30)];
  const branch = halves.map(wire).join("");
  const nest = way[41];
  const inNest = (kind: number) => { const k = shareAt(t, 0.68, kind); return k > 0.02 && `translate(0 ${n1(-4 * (1 - k))}) scale(${n2(k)})`; };
  return (
    <>
      <path d={branch} fill="none" stroke={INK} strokeWidth="8" /><path d={branch} fill="none" stroke="#8A5A34" strokeWidth="5" /><path d={halves.map((half) => wire(half.map(([x, y]) => [x - 0.8, y - 1.1]))).join("")} fill="none" stroke="#C08A56" strokeWidth="1.5" strokeDasharray="9 4" />
      <path d={parts.map(({ twig, k }) => { const [x, y] = tip(twig, Math.max(k, twig.seed % 2 ? 0.8 : 0.5) * shoot(twig)); return `M${n1(twig.x)} ${n1(twig.y)}L${n1(x)} ${n1(y)}`; }).join("")} stroke="#6E4320" strokeWidth="1.7" />
      {/* spring */}
      <path d={leaves(of(0, 3, 0), 0.9)} fill="#A5D65F" stroke={INK} strokeWidth="1.2" />
      <path d={of(0).map(({ twig, k }) => blossom(...tip(twig, k, 0.75), 5.6 * k, twig.seed)).join("")} fill="#FBB7CE" stroke={INK} strokeWidth="1.5" /><path d={of(0).map(({ twig, k }) => blossom(...tip(twig, k, 0.75), 4.4 * k, twig.seed)).join("")} fill="#FFDCE7" /><path d={of(0).map(({ twig, k }) => oval(...tip(twig, k, 0.75), 1.5 * k)).join("")} fill="#D6457B" />
      {/* summer */}
      <path d={leaves(of(1), 1.36, 0.05)} fill={GREEN.body} stroke={INK} strokeWidth="1.4" /><path d={veins(of(1), 1.36, 0.05)} stroke={GREEN.lit} strokeWidth="1.2" />
      <path d={of(1, 3, 1).map(({ twig: { x, y }, k }) => `M${n1(x)} ${n1(y)}q-1 6 -3.6 ${n1(9 * k)}M${n1(x)} ${n1(y)}q2 6 4 ${n1(11 * k)}`).join("")} fill="none" stroke={GREEN.dark} strokeWidth="1.2" /><path d={of(1, 3, 1).map(({ twig: { x, y }, k }) => oval(x - 3.6, y + 11 * k, 3.5 * k) + oval(x + 4, y + 13 * k, 3.5 * k)).join("")} fill={COLORS.red} stroke={INK} strokeWidth="1.4" /><path d={of(1, 3, 1).map(({ twig: { x, y }, k }) => oval(x - 4.7, y + 9.8 * k, 0.9 * k) + oval(x + 2.9, y + 11.8 * k, 0.9 * k)).join("")} fill="#fff" />
      {/* autumn */}
      {["#E2482D", "#F5A52A", "#C96A1F"].map((tone, i) => <path key={tone} d={leaves(of(2, 3, i), 1.24, 0.12)} fill={tone} stroke={INK} strokeWidth="1.4" />)}
      <path d={veins(of(2), 1.24, 0.12)} stroke="#FFD98A" strokeWidth="1" />
      <path d={of(2, 5, 2).map(({ twig: { x, y }, k }) => [[0, 5], [-2.8, 7.6], [2.8, 7.6], [0, 9.8]].map(([a, b]) => oval(x + a, y + b * k, 2 * k)).join("")).join("")} fill="#B4231F" stroke={INK} strokeWidth="0.9" />
      {/* winter */}
      <path d={of(3, 2, 0).filter(({ twig: { s } }) => s > 0.14 && s < 0.86).map(({ twig: { x, y, long }, k }) => `M${n1(x - 2)} ${n1(y + 2.6)}L${n1(x)} ${n1(y + 3 + long * 1.1 * k)}L${n1(x + 2)} ${n1(y + 2.6)}Z`).join("")} fill="#CFE4FA" stroke={INK} strokeWidth="1.1" />
      <path d={mound(1.1)} fill={INK} /><path d={mound(0)} fill={SNOW.dark} /><path d={mound(-0.8, 1.1)} fill={SNOW.body} />
      <path d={of(3, 6, 3).map(({ twig, k }) => { const [x, y] = tip(twig, k, 1); return [oval(x - 2, y, 2 * k), oval(x + 2, y - 0.6, 2 * k), oval(x, y + 2.6, 2 * k)].join(""); }).join("")} fill={COLORS.red} stroke={INK} strokeWidth="1" />
      {/* a nest: eggs, a singing blackbird, a leaf, a cap of snow */}
      {grown > 0.72 && (
        <g transform={`translate(${n1(nest[0])} ${n1(nest[1] - 3)}) scale(${n2(springAt(t - 46, 0.12))})`}>
          {inNest(0) && <path transform={inNest(0) || ""} d={oval(-4.6, -7, 3.2, 4) + oval(4.6, -7, 3.2, 4) + oval(0, -8.4, 3.2, 4.2)} fill="#8FD3E8" stroke={INK} strokeWidth="1.3" />}
          {inNest(1) && <g transform={`${inNest(1)} translate(0 -9) rotate(${n1(5 * Math.sin(t / 15))})`}><path d="M-9 4L-18 1L-9 -1Q-6 -8 2 -8Q10 -8 9 0Q7 6 -2 6Z" fill="#2A2530" stroke={INK} strokeWidth="1.5" /><path d={`M8.6 -4.6L16 ${n1(-5.6 - 1.8 * Math.sin(t / 8) ** 2)}L9 -2ZM8.8 -2L15 ${n1(-0.8 + Math.sin(t / 8) ** 2)}L8 -0.6Z`} fill="#F5A52A" stroke={INK} strokeWidth="0.9" /><circle cx="4.8" cy="-4" r="1.7" fill="#F5A52A" /><circle cx="4.8" cy="-4" r="0.8" fill={INK} /></g>}
          {inNest(2) && <path transform={inNest(2) || ""} d={leafShape(-7, -3, [0.86, -0.5], 17)} fill="#F5A52A" stroke={INK} strokeWidth="1.4" />}
          {inNest(3) && <path transform={inNest(3) || ""} d="M-13 -4Q-10 -13 0 -13Q10 -13 13 -4Q6 -1 0 -3Q-7 -1 -13 -4Z" fill={SNOW.body} stroke={INK} strokeWidth="1.7" />}
          <path d="M-13 -5Q-11 7 0 7Q11 7 13 -5Q0 0 -13 -5Z" fill={WOOD.body} stroke={INK} strokeWidth="1.8" /><path d="M-11 -2Q0 5 11 -1M-9 2Q2 6 9 1M-15 -5L-5 1M15 -6L4 2" fill="none" stroke={WOOD.dark} strokeWidth="1.3" />
        </g>
      )}
      {[way[0], way[60]].map(([x, y], i) => {
        const winter = shareAt(t, i, 3);
        return (
          <g key={i} transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(springAt(t, 0.124))})`}>
            <ellipse cx="3" cy="20" rx="19" ry="3.4" fill={INK} opacity="0.2" /><path d="M-12 1L-9 20H9L12 1Z" fill="#D9703F" stroke={INK} strokeWidth="2.2" /><path d="M5 2L4 19H8L11 2Z" fill="#A84C24" /><path d={box(-14, -4.4, 28, 7)} fill="#E98A56" stroke={INK} strokeWidth="2.1" /><path d="M-9 8L-7.8 16" stroke="#FFC39B" strokeWidth="1.8" />
            {winter > 0.02 && <path opacity={n2(soft(winter, 0, 0.3))} d={`M-15 -3Q-13 ${n1(-3 - 8 * winter)} 0 ${n1(-3 - 8.6 * winter)}Q13 ${n1(-3 - 8 * winter)} 15 -3Q9 0 4 -2.4Q-2 1 -7 -2Q-12 0 -15 -3Z`} fill={SNOW.body} stroke={INK} strokeWidth="1.7" />}
          </g>
        );
      })}
    </>
  );
};
/** Swallows of the summer on their rounds between the arch and the object. */
const SummerBirds: React.FC<{ t: number; wide: number; middle: number }> = ({ t, wide, middle }) => (
  <>
    {[0, 1, 2].map((i) => {
      const a = t * (0.032 + 0.004 * i) + i * 2.2;
      const at = (q: number): Spot => [100 + (wide - 24 - i * 9) * Math.cos(q), middle + (34 + 7 * i) * Math.sin(q * 2 + i) * 0.8];
      const [[x, y], [u, v]] = [at(a), at(a + 0.02)];
      const flap = Math.sin(t * 0.4 + i * 2) * mix(0.2, 1, soft(Math.sin(t / 19 + i), -0.6, 0.9));
      return <g key={i} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1((Math.atan2(v - y, u - x) * 180) / Math.PI)}) scale(1.25)`}><path d={`M8 0Q4 -2.6 -1 -1.6Q-5 ${n1(-9 - 4 * flap)} -12 ${n1(-11 - 6 * flap)}Q-9 -5 -6 -0.8L-14 -3L-10 0L-14 3L-6 0.8Q-9 5 -12 ${n1(11 - 6 * flap)}Q-5 ${n1(9 - 4 * flap)} -1 1.6Q4 2.6 8 0Z`} fill="#223B78" stroke={INK} strokeWidth="1.1" /><path d="M7.4 0Q5 -1.6 3 -1.4V1.4Q5 1.6 7.4 0Z" fill={COLORS.red} /></g>;
    })}
  </>
);

/**
 * "Germany in every season": a round world turns by a quarter again and again, spring, summer, autumn, winter, each with its
 * own small land and its German name; the arch over the object changes with it, and so does what falls from the sky.
 */
export const SeasonsTurn: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const worlds = worldsOf(page);
  const come = soft(t, 0, 42);
  const wide = isShort ? Math.min(140, (board.right - board.left) / 2 - 38) : 150;
  const [, high] = page.toFloor([0, board.top]);
  const season = Math.max(0, Math.floor(yearAt(t) + 0.5));
  const now = [season - 1, season, season + 1].filter((n) => n >= 0);
  const field = { left: -(isShort ? floor.half : 230), right: isShort ? floor.half : 230, top: high + 4, bottom: isShort ? -118 : -floor.high };
  const [, wordsTop] = page.toFloor([0, board.textTop]);
  // nothing falls over the words: it gets smaller towards them
  const clear = ({ x, y }: Flake) => Math.min(1, Math.max(0, Math.max(Math.abs(x) - floor.words, wordsTop - y, y + floor.high) / 9));
  const flakes = (kind: 0 | 2 | 3) => now.filter((n) => n % 4 === kind).flatMap((n) => fallAt(kind, t, isSeen(t, n), isLite ? 12 : kind === 3 ? 60 : 24, field)).map((f) => ({ ...f, r: f.r * clear(f) * Math.min(1, (f.y - field.top) / 12) * Math.min(1, (field.bottom - f.y) / 8) })).filter(({ r }) => r > 0.08);
  const [petals, leaves, snow] = [flakes(0), flakes(2), flakes(3)];
  const drop = (f: Flake, long: number, width: number) => { const a = (f.turn * Math.PI) / 180; return leafShape(f.x, f.y, [Math.cos(a), Math.sin(a)], long * f.r, width * f.flip); };
  const star = ({ x, y, r, turn }: Flake) => range(3).map((i) => { const a = ((turn + i * 60) * Math.PI) / 180; const [c, s] = [Math.cos(a) * 4.4 * r, Math.sin(a) * 4.4 * r]; return `M${n1(x - c)} ${n1(y - s)}L${n1(x + c)} ${n1(y + s)}`; }).join("");
  const glow = (kind: number) => now.filter((n) => n % 4 === kind).reduce((sum, n) => sum + isSeen(t, n), 0);
  const summer = glow(1);
  return (
    <Full opacity={seen}>
      <defs>
        {["#FFB3CD", "#FFC94A", "#F79A4B", "#8DBDF2"].map((tone, i) => <radialGradient key={tone} id={`${id}air${i}`}><stop offset="0" stopColor={tone} stopOpacity="0.58" /><stop offset="0.62" stopColor={tone} stopOpacity="0.24" /><stop offset="1" stopColor={tone} stopOpacity="0" /></radialGradient>)}
        <path id={`${id}name`} d={`M${-YEAR_R + 50} 0A${YEAR_R - 50} ${YEAR_R - 50} 0 0 1 ${YEAR_R - 50} 0`} /><path id={`${id}months`} d={`M${-YEAR_R + 72} 0A${YEAR_R - 72} ${YEAR_R - 72} 0 0 1 ${YEAR_R - 72} 0`} />
        <mask id={`${id}lake`} maskUnits="userSpaceOnUse" x={-YEAR_R} y={-YEAR_R - 9} width={YEAR_R * 2} height={YEAR_R}><rect x={-YEAR_R} y={-YEAR_R - 9} width={YEAR_R + 6} height={YEAR_R} fill="#fff" /><path d={ringPiece(YEAR_R - 20, YEAR_R + 6, 0.075)} transform="rotate(43)" fill="#fff" /></mask>
      </defs>
      <g transform={placeOf(board)}>
        {[0, 1, 2, 3].map((i) => { const k = glow(i); return k > 0.01 && <ellipse key={i} cx="100" cy="92" rx={wide + 34} ry="136" fill={`url(#${id}air${i})`} opacity={n2(k)} />; })}
        {summer > 0.02 && <g opacity={n2(summer)}><SummerBirds t={t} wide={wide} middle={62} /></g>}
        <YearArch t={t} top={board.top + 20} wide={wide} />
      </g>
      <g transform={placeOf(floor)}>
        <path d={petals.map((f) => drop(f, 7.4, 0.42)).join("")} fill="#FBA6C3" stroke="#B94E77" strokeWidth="0.9" />
        {[0, 1, 2].map((i) => <path key={i} d={leaves.filter(({ tone }) => tone === i).map((f) => drop(f, 12, 0.4)).join("")} fill={["#E2482D", "#F5A52A", "#C96A1F"][i]} stroke={INK} strokeWidth="1.2" />)}
        <path d={snow.filter(({ tone }) => tone).map(({ x, y, r }) => oval(x, y, 2.3 * r)).join("")} fill="#FFFFFF" stroke="#6F97CC" strokeWidth="1.1" /><path d={snow.filter(({ tone }) => !tone).map(star).join("")} stroke="#5B8ACB" strokeWidth="1.3" />
        {worlds.map((world, i) => <g key={i} transform={`translate(0 ${n1((1 - come) * 190)})`}><YearWorld world={world} t={t} id={id} /></g>)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ CalendarPages */
const PAPER = { body: "#FFFDF6", dark: "#D9D2C1", back: "#E9F0FC" };
/** Small signs for the words, in a field of 24 x 20 round 0/0. */
const SIGNS: Record<string, React.ReactNode> = {
  Vertrag: <><path d="M-8 -10H5L9 -6V10H-8Z" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" /><path d="M-5 -5H3M-5 -2H6M-5 1H6" stroke="#8D97AA" strokeWidth="1.2" /><path d="M-5 6.4q2 -4 3 -0.6t3.4 -0.6" fill="none" stroke={COLORS.blue} strokeWidth="1.3" /><path d="M2 5L10 -4L12.6 -1.8L4.6 7L1.4 8Z" fill={GOLD.body} stroke={INK} strokeWidth="1.2" /></>,
  Wohnung: <><path d="M-9 10V-9H9V10Z" fill="#F2C879" stroke={INK} strokeWidth="1.5" /><path d="M-11 -9L0 -14L11 -9Z" fill="#C65A3E" stroke={INK} strokeWidth="1.4" /><path d="M-6 -6H-2V-2H-6ZM2 -6H6V-2H2ZM-6 1H-2V5H-6Z" fill="#A9D4F2" stroke={INK} strokeWidth="1" /><path d="M2 10V2H7V10Z" fill={COLORS.green} stroke={INK} strokeWidth="1.1" /></>,
  Gehalt: <><path d="M-12 -7H12V7H-12Z" fill="#8FD6A8" stroke={INK} strokeWidth="1.5" /><path d="M-9.4 -4.6H9.4V4.6H-9.4Z" fill="none" stroke="#2F7D5B" strokeWidth="0.9" /><circle r="5.6" cy="1" fill={GOLD.body} stroke={INK} strokeWidth="1.4" /><path d="M2.4 -1.4A3 3.2 0 1 0 2.4 3.4M-4 0.2H1M-4 2H1" fill="none" stroke={INK} strokeWidth="1.1" /></>,
  Termin: <><circle r="10" fill="#FFFFFF" stroke={INK} strokeWidth="1.8" /><path d="M0 -8V-6M8 0H6M0 8V6M-8 0H-6" stroke={INK} strokeWidth="1.2" /><path d="M0 -5.6V0L4 2.6" fill="none" stroke={COLORS.red} strokeWidth="1.9" /></>,
  Feierabend: <><path d="M-8 4A8 8 0 0 1 8 4Z" fill="#F2803A" stroke={INK} strokeWidth="1.5" /><path d="M0 -8V-11M-8 -5L-10.4 -7.4M8 -5L10.4 -7.4" stroke={GOLD.dark} strokeWidth="1.6" /><path d="M-13 4H13M-9 7.4H9M-5 10.6H5" stroke={COLORS.blue} strokeWidth="1.8" /></>,
  Brötchen: <><path d="M-12 3Q-12 -8 0 -8Q12 -8 12 3Q12 8 0 8Q-12 8 -12 3Z" fill="#E3A34E" stroke={INK} strokeWidth="1.7" /><path d="M-8 -1Q0 -5 8 -1Q0 1.4 -8 -1Z" fill="#FFE3AE" stroke="#A8661F" strokeWidth="1" /><path d="M-8 4.6Q0 6.6 8 4.6" fill="none" stroke="#B9772B" strokeWidth="1.2" /></>,
  Ruhe: <><path d="M4 -10A10 10 0 1 0 10 5A8.4 8.4 0 0 1 4 -10Z" fill={GOLD.body} stroke={INK} strokeWidth="1.6" /><path d="M5 -4H9.6L5 1H9.6" fill="none" stroke={COLORS.blue} strokeWidth="1.4" /></>,
};
/** One sheet, its upper edge in the middle at 0/0; `isBack` shows the English side. */
const Sheet: React.FC<{ day: Day; isBack?: boolean; isTorn?: boolean }> = ({ day: { day, article, noun, english }, isBack, isTorn }) => {
  const [w, h] = [SHEET_W / 2, SHEET_H];
  const tone = GENDER[article];
  const top = isTorn ? range(13).map((i) => `L${n1(-w + (i * SHEET_W) / 12)} ${i % 2 ? 1.1 : -0.7}`).join("").slice(1) : `${-w} 0L${w} 0`;
  const word = isBack ? english : noun;
  const size = Math.min(13, 92 / word.length);
  return (
    <>
      <path d={`M${top}V${h}H${-w}Z`} fill={isBack ? PAPER.back : PAPER.body} stroke={INK} strokeWidth="1.8" />
      <path d={`M${-w + 1} 3.4H${w - 1}V13.4H${-w + 1}Z`} fill={tone} /><text {...LETTERS} y="11.4" fontSize="8" letterSpacing="0.7" fill="#fff">{isBack ? "ENGLISH" : day}</text>
      <g transform="translate(0 27)">{SIGNS[noun]}</g>
      {!isBack && <text {...LETTERS} y="45" fontSize="7" fill={tone}>{article}</text>}
      <text {...LETTERS} y={isBack ? 51 : 55.4} fontSize={n1(size)} fill={INK}>{word}</text>
    </>
  );
};
const Peg: React.FC = () => <><path d="M-3.4 -7H3.4L2.6 7H0.6L0 1L-0.6 7H-2.6Z" fill={WOOD.lit} stroke={INK} strokeWidth="1.4" /><path d="M-3.6 -1H3.6" stroke="#8D97AA" strokeWidth="1.6" /></>;
/** A sheet that is torn off: it hangs by its right corner and the free corner rolls up. `rip` 0 = flat, 1 = comes off. */
const TornSheet: React.FC<{ day: Day; rip: number }> = ({ day, rip }) => (
  <g transform={`translate(${SHEET_W / 2} 0) rotate(${n2(-19 * rip)}) skewX(${n2(9 * rip)}) translate(${-SHEET_W / 2} ${n2(2.9 * rip)}) scale(1 ${n2(1 - 0.1 * rip)})`}>
    <Sheet day={day} isTorn />
    {rip > 0.03 && <path d={`M${-SHEET_W / 2} ${n1(SHEET_H - 26 * rip)}Q${n1(-SHEET_W / 2 + 13 * rip)} ${n1(SHEET_H - 19 * rip)} ${n1(-SHEET_W / 2 + 23 * rip)} ${SHEET_H}Q${n1(-SHEET_W / 2 + 7 * rip)} ${n1(SHEET_H - 5 * rip)} ${-SHEET_W / 2} ${n1(SHEET_H - 26 * rip)}Z`} fill={PAPER.dark} stroke={INK} strokeWidth="1.2" />}
  </g>
);
/** The calendar on its wooden stand: the block gets thinner, stubs of torn sheets stay under the clamp. */
const TearCalendar: React.FC<{ t: number }> = ({ t }) => {
  const gone = DAYS.slice(0, COUNT).filter((_, i) => t >= tornAt(i)).length;
  const rip = gone < COUNT ? ripOf(gone, t) : 0;
  const k = 1.75;
  const [w, h] = [(SHEET_W * k) / 2, SHEET_H * k];
  const left = COUNT + 3 - gone;
  return (
    <>
      <ellipse cx="8" cy="0" rx="66" ry="7" fill={INK} opacity="0.24" />
      <path d={`M-52 -4L-46 -${h + 26}H46L52 -4Z`} fill={WOOD.body} stroke={INK} strokeWidth="2.8" /><path d={`M34 -5L31 -${h + 25}H45L51 -5Z`} fill={WOOD.dark} opacity="0.6" />
      <path d={`M-44 -${h + 20}Q-46 -60 -49 -14M-40 -${h + 21}Q-30 -${h + 16} -20 -${h + 21}`} fill="none" stroke={WOOD.lit} strokeWidth="1.6" />
      <path d="M-58 -8H58V0H-58Z" fill={WOOD.lit} stroke={INK} strokeWidth="2.4" /><path d="M-54 -2.4H56" stroke={WOOD.dark} strokeWidth="1.6" />
      <g transform={`translate(0 ${-h - 13})`}>
        <path d={box(-w + 3, 3, SHEET_W * k, h)} fill={INK} opacity="0.25" />
        {/* the block: edges of the sheets that are still there */}
        <path d={range(left).map((i) => box(-w + (left - i) * 0.75, (left - i) * 0.9, SHEET_W * k, h)).join("")} fill={PAPER.body} stroke={INK} strokeWidth="0.9" />
        <g transform={`scale(${k})`}><Sheet day={DAYS[Math.min(COUNT, gone + (rip > 0 ? 1 : 0))]} /></g>
        {rip > 0 && <g transform={`scale(${k})`}><TornSheet day={DAYS[gone]} rip={rip} /></g>}
        {gone > 0 && <path d={`M${n1(-w)} -2${range(25).map((i) => `L${n1(-w + (i * w) / 12)} ${n1((i % 2 ? 3.4 : 1.2) + 2 * pick(i + gone, "stub"))}`).join("")}V-3Z`} fill={PAPER.dark} stroke={INK} strokeWidth="0.9" />}
        <path d={box(-w - 4, -9, SHEET_W * k + 8, 10)} fill="#8D97AA" stroke={INK} strokeWidth="2.2" /><path d={`M${n1(-w)} -6.4H${n1(w)}`} stroke="#E4EAF3" strokeWidth="1.8" /><path d={oval(-w + 5, -3.6, 2.7) + oval(w - 5, -3.6, 2.7)} fill={GOLD.body} stroke={INK} strokeWidth="1.2" />
      </g>
      {range(COUNT).map((i) => { const bits = crumbsAt(i, t); return bits.length > 0 && <path key={i} opacity={n2(crumbsSeen(i, t))} d={bits.map(({ x, y, turn }) => { const a = (turn * Math.PI) / 180; const [c, s] = [Math.cos(a) * 2, Math.sin(a) * 2]; const [bx, by] = [x, y - h - 10]; return poly([[bx + c, by + s], [bx - s, by + c], [bx - c, by - s * 0.4]]); }).join("")} fill={PAPER.body} stroke={INK} strokeWidth="0.9" />; })}
    </>
  );
};
/** Books and a mug that steams. */
const BookPile: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ellipse cx="4" cy="1" rx="46" ry="5" fill={INK} opacity="0.22" />
    {[{ w: 82, h: 15, y: 0, x: 0, tone: COLORS.blue, dark: "#1554C0", name: "WÖRTERBUCH" }, { w: 74, h: 13, y: -15, x: 3, tone: "#D9402F", dark: "#A32A1D", name: "DEUTSCH" }, { w: 66, h: 12, y: -28, x: -3, tone: "#2F9E63", dark: "#1F7347", name: "GRAMMATIK" }].map(({ w, h, y, x, tone, dark, name }) => (
      <g key={name} transform={`translate(${x} ${y})`}>
        <path d={`M${-w / 2} ${-h}H${w / 2}V0H${-w / 2}Q${-w / 2 - 5} ${-h / 2} ${-w / 2} ${-h}Z`} fill={tone} stroke={INK} strokeWidth="2.3" /><path d={`M${-w / 2 + 2} -2.6H${w / 2 - 1}`} stroke={dark} strokeWidth="2.6" /><path d={`M${-w / 2 + 6} ${-h + 1}V-1M${w / 2 - 6} ${-h + 1}V-1`} stroke={GOLD.body} strokeWidth="2" /><text {...LETTERS} y={n1(-h / 2 + 2.8)} fontSize="8.6" letterSpacing="1.3" fill="#fff">{name}</text>
      </g>
    ))}
    <path d="M10 -41V-34Q12 -30 14 -34V-41Z" fill={GOLD.body} stroke={INK} strokeWidth="1.2" />
    <g transform="translate(-10 -40)">
      <path d="M11 -18Q21 -18 20 -10Q19 -4 11 -5" fill="none" stroke={INK} strokeWidth="5.6" /><path d="M11 -18Q21 -18 20 -10Q19 -4 11 -5" fill="none" stroke="#FFD04F" strokeWidth="2.4" /><path d="M-13 -23H13L11 -1Q0 2 -11 -1Z" fill="#FFD04F" stroke={INK} strokeWidth="2.3" /><path d="M5 -22H12L10 -1.4Q8 0 4 0Z" fill="#D9A41E" /><ellipse cy="-23" rx="13" ry="3.6" fill="#6E4320" stroke={INK} strokeWidth="2" /><path d="M-9 -17L-8 -6" stroke="#FFF0B8" strokeWidth="2.2" />
      <path d={[0, 1].map((i) => { const x = -4 + i * 8; const b = 3.4 * Math.sin(t / 14 + i * 2); return `M${x} -29q${n1(-4 - b)} -5 0 -10t${n1(b * 0.6)} -10`; }).join("")} fill="none" stroke="#8D97AA" strokeWidth="1.9" opacity="0.75" />
    </g>
  </>
);
/** Wooden letter blocks, the four letters English does not have; they hop when a sheet is torn off. */
const LetterBlocks: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ellipse cx="3" cy="1" rx="30" ry="4" fill={INK} opacity="0.2" />
    {([["Ä", -17, 0, COLORS.red, -3], ["Ö", 1.5, 0, COLORS.blue, 0], ["ß", 20, 0, COLORS.green, 4], ["Ü", -6, -17.4, "#F2803A", 5]] as const).map(([letter, x, y, tone, lean], i) => {
      const hop = hopAt(t, i * 2);
      return (
        <g key={letter} transform={`translate(${x} ${n1(y - hop * (y ? 1.7 : 1))}) rotate(${n1(lean + hop * (i % 2 ? 2 : -2))})`}>
          <path d="M-8.4 -17L-4.6 -20.4H11.6V-4L8.4 0Z" fill={WOOD.body} stroke={INK} strokeWidth="1.8" /><path d={box(-8.4, -17, 16.8, 17)} fill="#F3D9B1" stroke={INK} strokeWidth="1.9" /><path d={box(-6.4, -15, 12.8, 13)} fill="none" stroke={tone} strokeWidth="1.3" /><text {...LETTERS} y="-3.6" fontSize="13" fill={tone}>{letter}</text>
        </g>
      );
    })}
  </>
);
/** A plant that gets one leaf more for every word. */
const WordPlant: React.FC<{ t: number }> = ({ t }) => {
  const grown = range(COUNT + 1).map((i) => (i === 0 ? 1 : springAt(t - hangsAt(i - 1) + 6, 0.124)));
  const high = 12 + grown.reduce((a, b) => a + b, 0) * 6.6;
  const sway = 2 * Math.sin(t / 23);
  const at = (s: number): Spot => [sway * s * s * 2 + 3 * Math.sin(s * 5), -28 - high * s];
  const leaves = grown.map((k, i) => ({ k, at: at(Math.min(1, (14 + i * 6.6) / high)), side: i % 2 ? 1 : -1 })).filter(({ k }) => k > 0.02);
  return (
    <>
      <ellipse cx="4" cy="1" rx="26" ry="4.4" fill={INK} opacity="0.22" />
      <path d={wire(range(11).map((i) => at(i / 10)))} fill="none" stroke={INK} strokeWidth="5" /><path d={wire(range(11).map((i) => at(i / 10)))} fill="none" stroke={GREEN.body} strokeWidth="2.4" />
      <path d={leaves.map(({ k, at: [x, y], side }) => leafShape(x, y, [side * 0.9, -0.44], 24 * k, 0.26)).join("")} fill="#5DB65A" stroke={INK} strokeWidth="1.7" /><path d={leaves.map(({ k, at: [x, y], side }) => `M${n1(x)} ${n1(y)}l${n1(side * 17 * k)} ${n1(-8.4 * k)}`).join("")} stroke="#B9E27F" strokeWidth="1.3" />
      <path d="M-17 -26L-13 0H13L17 -26Z" fill="#F4EEE0" stroke={INK} strokeWidth="2.4" /><path d="M7 -25L5 -1H12.4L16 -25Z" fill="#CDBFA4" /><path d="M-15.6 -17L-9 -11L-3 -17L3 -11L9 -17L15 -12" fill="none" stroke={COLORS.blue} strokeWidth="2" /><path d={box(-19, -31, 38, 6.6)} fill="#FFFDF6" stroke={INK} strokeWidth="2.2" />
    </>
  );
};
/** A notebook that lies on the desk; the pencil ticks every word that has arrived. */
const TickList: React.FC<{ t: number }> = ({ t }) => {
  const spot = (i: number): Spot => [-32 + (i % 3) * 25, i > 2 ? -8 : -19];
  const move = 18; // ticks the pencil takes to the next word, the rest of the time it draws or waits
  const last = range(COUNT).filter((i) => t >= hangsAt(i) - move).pop() ?? -1;
  const drawn = (i: number) => soft(t, hangsAt(i), hangsAt(i) + 18);
  const next = last < 0 ? 1 : soft(t, hangsAt(last) - move, hangsAt(last));
  const [fx, fy] = last > 0 ? spot(last - 1) : [50, -14];
  const [tx, ty] = last < 0 ? [50, -14] : spot(last);
  const q = last < 0 ? 1 : drawn(last);
  const [dx, dy] = q < 0.4 ? [mix(-4, -1, q / 0.4), mix(0, 3, q / 0.4)] : [mix(-1, 6, (q - 0.4) / 0.6), mix(3, -5, (q - 0.4) / 0.6)];
  const [px, py] = [mix(fx + 6, tx + dx, next), mix(fy - 5, ty + dy, next) - 7 * hump(next, 1)];
  return (
    <g transform="skewX(-16)">
      <path d="M-54 2H52V-29H-54Z" fill={INK} opacity="0.2" transform="translate(5 3)" /><path d="M-54 1H52V-30H-54Z" fill="#8D6BE8" stroke={INK} strokeWidth="2.3" /><path d="M-51 -2H50V-29H-51Z" fill={PAPER.body} stroke={INK} strokeWidth="1.4" /><path d="M-48 -24H48M-48 -13H48" stroke="#BFD2F0" strokeWidth="0.9" />
      <path d={range(9).map((i) => `M${-46 + i * 11.6} -27.4v-5`).join("")} stroke={INK} strokeWidth="2.6" />
      <path d={range(COUNT).map((i) => { const [x, y] = spot(i); return box(x - 5, y - 4.4, 10, 8); }).join("")} fill="#fff" stroke={INK} strokeWidth="1.3" />
      <path d={range(COUNT).filter((i) => t >= hangsAt(i)).map((i) => { const [x, y] = spot(i); const k = drawn(i); const [a, b] = [Math.min(1, k / 0.4), Math.max(0, (k - 0.4) / 0.6)]; return `M${n1(x - 4)} ${n1(y)}L${n1(x - 4 + 3 * a)} ${n1(y + 3 * a)}${b > 0 ? `L${n1(x - 1 + 7 * b)} ${n1(y + 3 - 8 * b)}` : ""}`; }).join("")} fill="none" stroke={COLORS.green} strokeWidth="2.8" />
      <path d={`M${n1(px + 5)} ${n1(py + 5)}l34 -13`} stroke={INK} strokeWidth="4" opacity="0.18" />
      <g transform={`translate(${n1(px)} ${n1(py)}) rotate(${n1(-46 + 3 * hump(q, 1))})`}><path d="M0 0L9 -3.6V3.6Z" fill="#F3D9B1" stroke={INK} strokeWidth="1.3" /><path d="M0 0L3.4 -1.4V1.4Z" fill={INK} /><path d="M9 -3.6H40V3.6H9Z" fill={GOLD.body} stroke={INK} strokeWidth="1.7" /><path d="M9 1H40" stroke={GOLD.dark} strokeWidth="2" /><path d="M40 -3.6H45V3.6H40Z" fill="#C9D3E3" stroke={INK} strokeWidth="1.4" /><path d="M45 -3.6H49Q51.6 0 49 3.6H45Z" fill="#F58FB4" stroke={INK} strokeWidth="1.5" /></g>
    </g>
  );
};

/**
 * "One German word a day": sheet after sheet of a tear-off calendar tears itself off, flies up beside the words and is pegged to
 * a cord round the object; the plant gets a leaf for each of them. At last only Sunday is left, and the sheets turn round: German, English.
 */
export const CalendarPages: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const come = soft(t, 0, 38);
  const cords = cordsOf(page);
  const [from, to] = [board.left - 10, board.right + 10];
  const ratio = board.k / floor.k; // a unit of the board in units of the floor
  // a wide picture: beside short words, or else below them, always in the right corner
  const scale = isShort ? Math.min(1.08, (floor.high - 30) / 142) : Math.min(1, Math.max((floor.edge - floor.words - 10) / 124, (floor.high - 32) / 142));
  const corner = floor.edge - 62 * scale;
  const calendar: Spot = isShort ? [-6, -30] : [corner, -26];
  const desk = isShort ? 50 : 40;
  const start: Spot = [calendar[0], calendar[1] - (SHEET_H * 1.75 + 13) * scale];
  const [, wordsTop] = page.toFloor([0, board.textTop]);
  const hooks = cords.hooks.map((hook, i) => { const y = cordY(hook.x, hook.row, cords.rows[hook.row], cords, from, to, t); return { ...hook, i, spot: page.toFloor([hook.x, y + 5]) }; });
  const beside = Math.max(floor.words + 13, isShort ? 0 : corner);
  const wayOf = (i: number, spot: Spot): Spot[] => {
    const side = isShort ? (Math.abs(spot[0]) < 20 ? 1 : Math.sign(spot[0])) : 1;
    const x = side * Math.min(floor.half - 7, beside);
    return isShort ? [start, [side * 104, start[1] - 28], [x, -floor.high - 6], [x, wordsTop - 14], spot] : [start, [x, wordsTop - 12], [mix(x, spot[0], 0.35), spot[1] + 34], spot];
  };
  const light = dayTime(t);
  const pull = soft(t, 4, 44);
  return (
    <Full opacity={seen}>
      <defs><clipPath id={`${id}desk`}><rect x={-floor.half - 8} y={-desk} width={floor.half * 2 + 16} height={desk - 10} /></clipPath></defs>
      <g transform={placeOf(board)}>
        {cords.rows.map((y, row) => { const d = wire(range(41).map((i): Spot => { const x = mix(from, mix(from, to, pull), i / 40); return [x, cordY(x, row, y, cords, from, to, t)]; })); return <g key={row}><path d={d} fill="none" stroke={INK} strokeWidth="3.2" /><path d={d} fill="none" stroke="#E9C98C" strokeWidth="1.5" strokeDasharray="3 1.4" /></g>; })}
      </g>
      <g transform={placeOf(floor)}>
        <g transform={`translate(0 ${n1((1 - come) * 190)})`}>
          <path d={box(-floor.half - 8, -desk, floor.half * 2 + 16, desk + 8)} fill="#DDA666" stroke={INK} strokeWidth="2.6" />
          <path d={range(isShort ? 9 : 18).map((i) => { const y = -desk + 5 + ((desk - 17) * (i % 9)) / 9; const x = mix(-floor.half, floor.half, pick(i, "grain")); return `M${n1(x)} ${n1(y)}q${n1(20 + 20 * pick(i, "grain-l"))} ${i % 2 ? 2 : -2} ${n1(60 + 50 * pick(i, "grain-l"))} 0`; }).join("")} fill="none" stroke="#B97F42" strokeWidth="1.3" />
          {light >= 0 && !isLite && <path clipPath={`url(#${id}desk)`} d={range(2).map((i) => { const x = mix(-floor.half - 60, floor.half - 40, light) + i * 46; return poly([[x, -desk], [x + 40, -desk], [x + 26, -8], [x - 22, -8]]); }).join("")} fill="#FFE9A8" opacity={n2(0.6 * Math.sin(Math.PI * light) ** 2)} />}
          <path d={box(-floor.half - 8, -10, floor.half * 2 + 16, 18)} fill="#B97F42" stroke={INK} strokeWidth="2.2" /><path d={`M${n1(-floor.half)} -7H${n1(floor.half)}`} stroke="#F0C48A" strokeWidth="1.7" />
          <g transform={isShort ? "translate(-126 -28)" : `translate(${n1(-floor.edge + 44)} -22) scale(0.9)`}><BookPile t={t} /></g>
          <g transform={isShort ? "translate(145 -38) scale(0.94)" : `translate(${n1(-floor.edge + 116)} -24) scale(0.74)`}><WordPlant t={t} /></g>
          <g transform={isShort ? "translate(86 -39)" : `translate(${n1(-floor.edge + 176)} -22) scale(0.95)`}><LetterBlocks t={t} /></g>
          <g transform={`translate(${n1(calendar[0])} ${n1(calendar[1])}) scale(${n2(scale)})`}><TearCalendar t={t} /></g>
          <g transform={isShort ? "translate(112 -5) scale(0.96)" : `translate(${n1(Math.min(0, corner - 130))} -4)`}><TickList t={t} /></g>
        </g>
        {hooks.filter(({ i }) => t >= tornAt(i)).map(({ i, spot }) => {
          const hangs = t >= hangsAt(i);
          const way = hangs ? undefined : flightAt(i, t, wayOf(i, spot));
          const half = hangs ? Math.cos(Math.PI * turnedAt(i, t)) : 1;
          const [x, y] = way ? [way.x, way.y] : spot;
          const byWords = way ? soft(y, wordsTop - 116, wordsTop - 66) * (1 - soft(y, -floor.high + 6, -floor.high + 50)) * (1 - soft(Math.abs(x), floor.words + 40, floor.words + 74)) * (1 - soft(way.small, 0.78, 0.99)) : 0; // 1 = beside the words; it opens before it hangs
          const k = way ? mix(1.75 * scale, cords.k * ratio, way.small) : cords.k * ratio;
          const flat = way ? mix(Math.sqrt(0.03 + 0.97 * way.flip ** 2), 0.24, byWords) : Math.sqrt(0.003 + 0.997 * half ** 2);
          const peg = soft(t, hangsAt(i) - 8, hangsAt(i) + 10);
          const rip = straightAt(i, t);
          return (
            <g key={i} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n2(way ? way.tilt * mix(1, 0.12, byWords) : swingOf(i, t))}) scale(${n2(k * flat)} ${n2(k)})`}>
              {rip > 0 ? <TornSheet day={DAYS[i]} rip={rip} /> : <Sheet day={DAYS[i]} isBack={hangs && half < 0} isTorn />}
              {peg > 0.02 && <g transform={`scale(${n2(1 / flat)} 1) translate(0 ${n1(-1 - 7 * (1 - peg))}) scale(${n2(peg)})`}><Peg /></g>}
            </g>
          );
        })}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ ClockworkBloom */
const BRASS = { body: "#E2AC45", lit: "#FFE7A3", dark: "#A8741F", deep: "#6B4712" };
const STEEL = { body: "#B9C4D6", lit: "#F3F6FB", dark: "#6D7A94" };
/** A round bar of steel with ink on both sides. */
const Bar: React.FC<{ d: string; wide?: number; tone?: string; lit?: string }> = ({ d, wide = 4, tone = STEEL.body, lit = STEEL.lit }) => <><path d={d} fill="none" stroke={INK} strokeWidth={wide + 3.4} strokeLinecap="butt" /><path d={d} fill="none" stroke={tone} strokeWidth={wide} strokeLinecap="butt" /><path d={d} fill="none" stroke={lit} strokeWidth={wide * 0.28} strokeLinecap="butt" /></>;
/** What stands on a rod, made of tin: `lift` opens the flower, spreads the wings, makes the bird bow. */
const TinTop: React.FC<{ unit: Unit; lift: number }> = ({ unit: { top, tone, dark, way }, lift }) => {
  if (top === "bird") return (
    <g transform={`scale(${way * (tone === "#1F6FEB" ? 1 : -1)} 1)`}>
      <path d="M-15 0Q0 -7 17 0Q0 5 -15 0Z" fill={GREEN.body} stroke={INK} strokeWidth="1.8" /><path d="M-2 -3V-9M4 -3V-9" stroke={INK} strokeWidth="2" />
      <g transform={`rotate(${n1(mix(20, -14, lift))} 1 -10)`}>
        <path d={`M-10 -14L-27 ${n1(-18 - 7 * lift)}L-23 -11Z`} fill={dark} stroke={INK} strokeWidth="1.8" /><path d="M-13 -13Q-9 -27 6 -26Q17 -27 17 -19Q17 -6 1 -6Q-9 -6 -13 -13Z" fill={tone} stroke={INK} strokeWidth="2.2" /><path d="M-9 -11Q0 -4 12 -11Q6 -7 0 -7Q-6 -7 -9 -11Z" fill="#fff" opacity="0.7" />
        <path d={`M-6 -17Q2 ${n1(-23 - 8 * lift)} 7 -16Q2 -9 -6 -17Z`} fill={dark} stroke={INK} strokeWidth="1.5" /><path d="M16 -21L24 -18L16 -16Z" fill={GOLD.body} stroke={INK} strokeWidth="1.4" /><circle cx="11.6" cy="-20.4" r="2.5" fill="#fff" stroke={INK} strokeWidth="1" /><circle cx="12.2" cy="-20.4" r="1.1" fill={INK} />
      </g>
    </g>
  );
  if (top === "butterfly") return (
    <>
      <path d="M0 0V-20" stroke={INK} strokeWidth="3.4" /><path d="M0 0V-20" stroke={BRASS.body} strokeWidth="1.4" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(0 -26) scale(${n2(side * mix(0.32, 1, lift))} 1) rotate(${n1(mix(-24, 4, lift))})`}>
          <path d="M1 -3Q10 -24 26 -21Q29 -8 14 0Q23 4 19 15Q9 19 1 4Z" fill={tone} stroke={INK} strokeWidth="2.1" /><path d="M5 -5Q12 -17 21 -17Q21 -9 10 -3ZM5 3Q13 4 15 11Q9 13 5 3Z" fill="#FFC9DC" /><circle cx="20" cy="-15" r="2.4" fill={GOLD.body} stroke={INK} strokeWidth="1" /><path d="M1 -1L24 -19M1 1L17 13" stroke={dark} strokeWidth="1" />
        </g>
      ))}
      <path d="M0 -36V-16M0 -35L-5 -43M0 -35L5 -43" stroke={INK} strokeWidth="1.5" /><path d="M0 -34V-17" stroke={INK} strokeWidth="6" /><path d="M0 -33V-18" stroke={GOLD.body} strokeWidth="2.6" />
    </>
  );
  const isTulip = top === "tulip";
  const petals = isTulip ? [-1, 1, -0.5, 0.5, 0] : [-1, 1, -0.72, 0.72, -0.44, 0.44, -0.16, 0.16];
  const open = mix(isTulip ? 9 : 14, isTulip ? 58 : 92, lift);
  const heart = soft(lift, 0.12, 0.62);
  const shapes = petals.map((q) => { const a = (q * open * Math.PI) / 180; return leafShape(0, -24, [Math.sin(a), -Math.cos(a)], isTulip ? 27 : 24, isTulip ? 0.3 : 0.2); });
  return (
    <>
      <path d="M0 0V-24" stroke={INK} strokeWidth="5" /><path d="M0 0V-24" stroke={GREEN.body} strokeWidth="2.4" />
      <path d={[-1, 1].map((side) => leafShape(0, -3, [side * mix(0.5, 0.9, lift), -mix(0.86, 0.44, lift)], 23, 0.2)).join("")} fill={GREEN.body} stroke={INK} strokeWidth="1.7" />
      {shapes.map((d, i) => <path key={i} d={d} fill={i % 4 < 2 ? dark : tone} stroke={INK} strokeWidth={n2(mix(0.9, 1.8, lift))} />)}
      {/* the heart grows out from behind the brass button, so it is never there all at once */}
      <path d={isTulip ? range(3).map((i) => `M0 -26L${n2((i - 1) * 6 * heart)} ${n1(-26 - 16 * lift * heart)}`).join("") : oval(0, -23 - 2 * heart, 2 + 5 * heart, 2 + 3.4 * heart)} fill="#8E5A2A" stroke={INK} strokeWidth="1.6" />
      <circle cy="-23" r="3.8" fill={BRASS.body} stroke={INK} strokeWidth="1.6" />
    </>
  );
};
let gearCache: string | undefined;
/** One wheel with its cam, the roller on it, the rod and what the rod carries. */
const CamUnit: React.FC<{ unit: Unit; turn: number; isTop: boolean }> = ({ unit, turn, isTop }) => {
  const angle = turn * unit.way + unit.phase;
  const { r, lift } = liftAt(unit.shape, angle);
  const gear = (gearCache ??= gearPath());
  if (isTop) return <g transform={`translate(${unit.x} ${n1(AXLE - r - 58)}) scale(1.18)`}><TinTop unit={unit} lift={lift} /></g>;
  const roller = AXLE - r - 4;
  return (
    <>
      <g transform={`translate(${unit.x} ${AXLE}) rotate(${n1(angle)})`}>
        <path d={gear} fill={BRASS.body} stroke={INK} strokeWidth="2" /><circle r={PITCH - 6.4} fill={BRASS.dark} stroke={BRASS.deep} strokeWidth="1.2" />
        <path d={range(5).map((i) => { const a = (i * Math.PI * 2) / 5; return `M0 0L${n1(23 * Math.cos(a))} ${n1(23 * Math.sin(a))}`; }).join("")} stroke={BRASS.body} strokeWidth="5.4" />
        <path d={camPath(unit.shape)} fill={unit.tone} stroke={INK} strokeWidth="2.2" /><path d={camPath(unit.shape)} fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.65" transform="scale(0.8)" /><circle cx="0" cy="-6.6" r="1.5" fill={INK} />
      </g>
      <circle cx={unit.x} cy={AXLE} r="4.4" fill={STEEL.body} stroke={INK} strokeWidth="1.8" /><path d={`M${n1(unit.x - 2.6)} ${AXLE}h5.2`} stroke={INK} strokeWidth="1.3" />
      <Bar d={`M${unit.x} ${n1(roller - 3)}V${n1(roller - 56)}`} wide={3.6} />
      <path d={`M${n1(unit.x - 4.8)} ${n1(roller - 7)}H${n1(unit.x + 4.8)}V${n1(roller + 1)}H${n1(unit.x - 4.8)}Z`} fill={STEEL.dark} stroke={INK} strokeWidth="1.5" /><circle cx={unit.x} cy={n1(roller)} r="4.2" fill={STEEL.lit} stroke={INK} strokeWidth="1.8" /><circle cx={unit.x} cy={n1(roller)} r="1.2" fill={INK} />
    </>
  );
};
const AXLE = -42;
const LID = -98;
/** The wooden box without a front: back wall, wheels, floor and lid with a small meadow of tin. */
const CamBox: React.FC<{ machine: Machine; turn: number }> = ({ machine: { units, half, rods }, turn }) => {
  const crank = units[0].x;
  const [first, last] = [units[0], units[units.length - 1]];
  return (
    <>
      <ellipse cx="4" cy="1" rx={half + 12} ry="6" fill={INK} opacity="0.24" />
      {units.map((unit) => <CamUnit key={unit.x} unit={unit} turn={turn} isTop />)}
      <path d={box(-half, LID, half * 2, -LID - 4)} fill="#5B3820" stroke={INK} strokeWidth="2.8" /><path d={range(Math.floor(half / 13)).map((i) => `M${n1(-half + 14 + i * 26)} ${LID + 10}V-8`).join("")} stroke="#744A2B" strokeWidth="1.6" />
      <path d={box(-half, LID + 6, half * 2, 6)} fill={INK} opacity="0.35" />
      {units.map((unit) => <CamUnit key={unit.x} unit={unit} turn={turn} isTop={false} />)}
      {/* followers that lie on the side of the outer cams and push the long rods */}
      {rods.map(({ side, x }) => {
        const unit = side < 0 ? first : last;
        const { r, lift } = liftAt(unit.shape, turn * unit.way + unit.phase - 90 * side);
        const [touch, pivot] = [unit.x + side * (r + 3.6), side * (half + 9)];
        return (
          <g key={side}>
            <Bar d={`M${n1(touch)} ${AXLE}H${n1(pivot + side * 4 * lift)}`} wide={3.2} /><circle cx={n1(touch)} cy={AXLE} r="4" fill={STEEL.lit} stroke={INK} strokeWidth="1.7" />
            <path d={box(Math.min(side * half, side * (half - 5)), AXLE - 7, 5, 14)} fill={BRASS.body} stroke={INK} strokeWidth="1.5" />
            <path d={`M${n1(pivot + side * 4 * lift)} ${AXLE}L${n1(pivot)} ${AXLE - 15}L${n1(x)} ${n1(AXLE - 15 - 9 * lift)}`} fill="none" stroke={INK} strokeWidth="8" /><path d={`M${n1(pivot + side * 4 * lift)} ${AXLE}L${n1(pivot)} ${AXLE - 15}L${n1(x)} ${n1(AXLE - 15 - 9 * lift)}`} fill="none" stroke={COLORS.red} strokeWidth="4.4" />
            <circle cx={n1(pivot)} cy={AXLE - 15} r="3.6" fill={BRASS.body} stroke={INK} strokeWidth="1.6" />
          </g>
        );
      })}
      {/* frame: posts, floor, lid */}
      <path d={box(-half - 4, LID, 9, -LID) + box(half - 5, LID, 9, -LID)} fill={WOOD.body} stroke={INK} strokeWidth="2.4" /><path d={`M${-half - 1} ${LID + 10}V-10M${half - 2} ${LID + 10}V-10`} stroke={WOOD.lit} strokeWidth="2" />
      <path d={box(-half - 9, -9, half * 2 + 18, 10)} fill={WOOD.lit} stroke={INK} strokeWidth="2.6" /><path d={`M${-half - 5} -2.4H${half + 6}`} stroke={WOOD.dark} strokeWidth="2" />
      <path d={box(-half - 9, LID - 7, half * 2 + 18, 9)} fill={WOOD.lit} stroke={INK} strokeWidth="2.6" /><path d={`M${-half - 5} ${LID - 1}H${half + 6}`} stroke={WOOD.dark} strokeWidth="1.8" />
      <path d={`M${-half - 6} ${LID - 7}${range(Math.floor((half * 2 + 12) / 8)).map((i) => `l3 ${-5 - 3 * (i % 3)}l2.4 ${5 + 3 * (i % 3)}h2.6`).join("")}Z`} fill={GREEN.body} stroke={INK} strokeWidth="1.5" />
      <path d={units.map((u) => box(u.x - 5, LID - 9.4, 10, 5)).join("")} fill={BRASS.body} stroke={INK} strokeWidth="1.6" />
      {/* the handle turns the first wheel by itself */}
      <g transform={`translate(${crank} ${AXLE}) rotate(${n1(turn * first.way + first.phase + 40)})`}><path d="M0 0H19" stroke={INK} strokeWidth="8" /><path d="M0 0H19" stroke={STEEL.body} strokeWidth="4.4" /><path d="M0 -1H19" stroke={STEEL.lit} strokeWidth="1.3" /><circle r="5" fill={STEEL.dark} stroke={INK} strokeWidth="1.8" /><circle cx="20" r="5.8" fill={COLORS.red} stroke={INK} strokeWidth="2" /><circle cx="18.4" cy="-1.6" r="1.7" fill="#FFB3A8" /></g>
    </>
  );
};
const ENAMEL = [{ body: "#2F74E8", dark: "#1A4FB4", lit: "#A9C9FF" }, { body: "#F2604A", dark: "#BE3524", lit: "#FFC2B5" }] as const;

/**
 * "Small moves, big results": wheels and cams in a wooden box lift tin flowers and birds; with every stroke the long rods
 * beside the words push a ratchet on by one tooth, and one more petal of enamel springs open behind the object.
 */
export const ClockworkBloom: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const turn = crankAt(t);
  const come = soft(t, 0, 40);
  const middle: Spot = [100, 96];
  const petals = petalsAround(Math.min(136, middle[1] - board.top - 3)).map((petal) => ({ petal, open: petalOpen(petal.order, t) })).filter(({ open }) => open > 0.02);
  const machines = machinesOf(page);
  const ratchet = ratchetAt(t);
  const full = soft(t, opensAt(PETALS), opensAt(PETALS) + 60);
  const hub = 71;
  const teeth = `M${range(80).map((i) => { const a = (Math.floor(i / 2) * 9 + (i % 2 ? 1.5 : 0)) * (Math.PI / 180); const r = i % 2 ? hub + 1 : hub + 7; return `${n1(r * Math.sin(a))} ${n1(-r * Math.cos(a))}`; }).join("L")}Z`;
  const sparks = isLite ? [] : petals.flatMap(({ petal }) => { const age = t - opensAt(petal.order) - 8; if (age < 0 || age > 50) return []; const a = (petal.a * Math.PI) / 180; return range(5).map((i): [number, number, number] => { const b = a + (i - 2) * 0.17; const r = petal.r - 2 + 24 * (1 - Math.exp(-age / 20)); const y = middle[1] - r * Math.cos(b); return [middle[0] + r * Math.sin(b), y, 2.6 * inOut(age, 50, 14, 28) * soft(y - board.top, 0, 9)]; }); }).filter(([, , r]) => r > 0.05);
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFC94A" stopOpacity="0.7" /><stop offset="0.6" stopColor="#FFD98A" stopOpacity="0.3" /><stop offset="1" stopColor="#FFE9BF" stopOpacity="0" /></radialGradient></defs>
      <g transform={placeOf(board)}>
        <ellipse cx={middle[0]} cy={middle[1]} rx="176" ry="140" fill={`url(#${id}glow)`} opacity={n2(come * mix(0.35, 1, full))} />
        {([0, 1] as const).map((ring) => {
          const list = petals.filter(({ petal }) => petal.ring === ring).map(({ petal, open }) => petalShape(petal, open, middle));
          const { body, dark, lit } = ENAMEL[ring];
          return (
            <g key={ring}>
              <path d={list.map((p) => p.body).join("")} fill={INK} opacity="0.2" transform="translate(3 5)" />
              {list.map((p, i) => <g key={i}><path d={p.body} fill={body} stroke={INK} strokeWidth="6" /><path d={p.body} fill={body} stroke={BRASS.body} strokeWidth="2.6" /><path d={p.half} fill={dark} /></g>)}
              <path d={list.map((p) => p.vein).join("")} fill="none" stroke={BRASS.body} strokeWidth="1.6" /><path d={list.map((p) => p.shine).join("")} fill="none" stroke={lit} strokeWidth="3" />
              <path d={list.map((p) => oval(p.rivet[0], p.rivet[1], 2.6)).join("")} fill={BRASS.lit} stroke={INK} strokeWidth="1.2" />
            </g>
          );
        })}
        <path d={sparks.map(([x, y, r]) => `M${n1(x)} ${n1(y - r * 2)}L${n1(x + r * 0.6)} ${n1(y)}L${n1(x)} ${n1(y + r * 2)}L${n1(x - r * 0.6)} ${n1(y)}Z`).join("")} fill={GOLD.body} stroke={GOLD.dark} strokeWidth="0.8" />
        <g transform={`translate(${middle[0]} ${middle[1]}) scale(${n2(come)}) rotate(${n1(ratchet)})`}>
          <path d={teeth} fill={BRASS.body} stroke={INK} strokeWidth="2.2" /><circle r={hub - 4} fill={BRASS.lit} stroke={BRASS.dark} strokeWidth="2" /><circle r={hub - 13} fill="#FFF6DC" stroke={INK} strokeWidth="1.8" />
          <path d={range(20).map((i) => { const a = (i * 18 * Math.PI) / 180; return oval((hub - 8.5) * Math.cos(a), (hub - 8.5) * Math.sin(a), 1.7); }).join("")} fill={BRASS.dark} />
        </g>
      </g>
      <g transform={placeOf(floor)}>
        {machines.map((machine) => machine.rods.map(({ side, x }) => {
          const { x: mx, y: my, k, units } = machine;
          const unit = side < 0 ? units[0] : units[units.length - 1];
          const { lift } = liftAt(unit.shape, turn * unit.way + unit.phase - 90 * side);
          const boardSide = isShort ? side : -side;
          const [px, foot] = [mx + x * k, my + (AXLE - 15 - 9 * lift) * k + (1 - come) * 190];
          const [ex, ey] = page.toFloor([100 + boardSide * (hub + 8), 142]);
          const [, high] = page.toFloor([0, 156]);
          const top = high - 9 * lift * k;
          const elbow: Spot = [px - boardSide * 13, high - 5];
          const grown = mix(foot, top, soft(t, 8, 50));
          return (
            <g key={`${mx}-${side}`}>
              <Bar d={`M${n1(px)} ${n1(foot)}V${n1(grown)}`} wide={4.4} />
              <path d={range(3).map((i) => mix(foot, high, (i + 0.7) / 3.3)).filter((y) => y > grown).map((y) => { const k = soft(y - grown, 0, 16); return box(px - 6 * k, y - 4 * k, 12 * k, 8 * k); }).join("")} fill={BRASS.body} stroke={INK} strokeWidth="1.6" />
              {t > 40 && <g opacity={n2(soft(t, 40, 58))}>
                <path d={`M${n1(px)} ${n1(top)}L${n1(elbow[0])} ${n1(elbow[1])}L${n1(elbow[0] + boardSide * 3 - boardSide * 5 * lift)} ${n1(elbow[1] - 14)}`} fill="none" stroke={INK} strokeWidth="8" /><path d={`M${n1(px)} ${n1(top)}L${n1(elbow[0])} ${n1(elbow[1])}L${n1(elbow[0] + boardSide * 3 - boardSide * 5 * lift)} ${n1(elbow[1] - 14)}`} fill="none" stroke={COLORS.red} strokeWidth="4.4" />
                <Bar d={`M${n1(elbow[0] + boardSide * 3 - boardSide * 5 * lift)} ${n1(elbow[1] - 14)}L${n1(ex - boardSide * 5 * lift)} ${n1(ey)}`} wide={3} /><circle cx={n1(elbow[0])} cy={n1(elbow[1])} r="3.8" fill={BRASS.body} stroke={INK} strokeWidth="1.6" />
              </g>}
            </g>
          );
        }))}
        {machines.map((machine) => <g key={machine.x} transform={`translate(${n1(machine.x)} ${n1(machine.y + (1 - come) * 190)}) scale(${n2(machine.k)})`}><CamBox machine={machine} turn={turn} /></g>)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ HourSand */
const SANDS = [
  [{ body: "#2F5FC4", dark: "#1F4391" }, { body: "#3FA7A0", dark: "#27756F" }, { body: "#F6C445", dark: "#C48E1B" }, { body: "#5DB65A", dark: "#357F3B" }],
  [{ body: "#7A55CF", dark: "#533696" }, { body: "#E8593F", dark: "#AE3621" }, { body: "#F28C38", dark: "#B95F16" }, { body: "#8CCB57", dark: "#5B9331" }],
] as const;
const GLASS = "#BFE0F2";
/** A globe of glass with the four colours in it, the first to run out lies below; a funnel opens in the sand. */
/** How far the tap of a globe is open: 0 ... 1. */
const flowAt = ({ late }: Nozzle, t: number) => soft(t, FLOWS + late - 10, FLOWS + late + 10) * (1 - soft(t, ENDS + late - 10, ENDS + late + 10));
/** Colour of the sand that runs at the moment; one colour goes over into the next. */
const sandAt = (which: 0 | 1, t: number) => {
  const [now, next] = [SANDS[which][colourAt(t)], SANDS[which][Math.min(EPOCHS - 1, colourAt(t) + 1)]];
  const blend = (part: "body" | "dark") => interpolateColors(nextAt(t), [0, 1], [now[part], next[part]]);
  return { body: blend("body"), dark: blend("dark") };
};
const SandGlobe: React.FC<{ at: Spot; r: number; nozzle: Nozzle; which: 0 | 1; t: number; id: string }> = ({ at: [x, y], r, nozzle, which, t, id }) => {
  const share = restAt(nozzle, t);
  const inner = r - 3.4;
  const level = levelOf(share);
  // the globe empties from its lowest colour upwards: what is left moves down
  const bands = SANDS[which].map((sand, i) => ({ sand, top: levelOf(Math.max(0, (i + 1) / EPOCHS - 1 + share)) }));
  const open = flowAt(nozzle, t);
  const dip = mix(1.6 * share, 7 * Math.min(1, share * 5), soft(t, FLOWS + nozzle.late, FLOWS + nozzle.late + 30));
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <clipPath id={`${id}globe${which}`}><circle r={inner} /></clipPath>
      <path d={`M-6 ${r - 2}L-3 ${r + 11}H3L6 ${r - 2}Z`} fill={BRASS.body} stroke={INK} strokeWidth="2" />
      <circle r={r} fill="#EEF7FC" stroke={INK} strokeWidth="2.4" />
      <g clipPath={`url(#${id}globe${which})`}>
        {[...bands].reverse().map(({ sand, top }, i) => top > -0.995 && <path key={i} d={`M${-r} ${r}V${n1(-top * inner)}Q${n1(-r * 0.3)} ${n1(-top * inner - 1)} 0 ${n1(-top * inner + (i === 0 ? dip * 1.7 : dip))}Q${n1(r * 0.3)} ${n1(-top * inner - 1)} ${r} ${n1(-top * inner)}V${r}Z`} fill={sand.body} stroke={sand.dark} strokeWidth="1.2" />)}
        <path d={range(26).map((i) => { const [px, py] = [inner * (2 * pick(i + which * 40, "globe-x") - 1), inner * (1 - 2 * pick(i + which * 40, "globe-y"))]; const k = soft(level * inner - 3 + py, 0, 7); return k > 0.05 ? oval(px, py, 0.8 * k) : ""; }).join("")} fill="#fff" opacity="0.7" />
        <path d={`M${n1(r * 0.5)} ${n1(-r)}Q${n1(r * 0.62)} ${n1(r * 0.4)} ${n1(-r * 0.4)} ${r}H${r}V${-r}Z`} fill={INK} opacity="0.1" />
      </g>
      <path d={`M${n1(-r * 0.72)} ${n1(r * 0.1)}A${n1(r * 0.73)} ${n1(r * 0.73)} 0 0 1 ${n1(-r * 0.14)} ${n1(-r * 0.71)}`} fill="none" stroke="#fff" strokeWidth="4" /><circle cx={n1(r * 0.2)} cy={n1(-r * 0.7)} r="1.8" fill="#fff" />
      <path d={`M${n1(-r - 1)} 3Q0 ${n1(r * 0.36 + 3)} ${n1(r + 1)} 3`} fill="none" stroke={INK} strokeWidth="6" /><path d={`M${n1(-r - 1)} 3Q0 ${n1(r * 0.36 + 3)} ${n1(r + 1)} 3`} fill="none" stroke={BRASS.body} strokeWidth="3" />
      <path d={box(-7, -r - 6, 14, 7)} fill={WOOD.body} stroke={INK} strokeWidth="1.9" /><path d={box(-4, -r - 9, 8, 4)} fill={WOOD.lit} stroke={INK} strokeWidth="1.6" />
      <circle cy={r + 5} r="4" fill={COLORS.red} stroke={INK} strokeWidth="1.6" /><path d={`M-3.7 ${r + 5}h7.4`} transform={`rotate(${n1(90 * open)} 0 ${r + 5})`} stroke="#fff" strokeWidth="1.8" />
    </g>
  );
};
/** A tree that is set into the sand. */
const TinyTree: React.FC<{ tone: string; dark: string; lit: string }> = ({ tone, dark, lit }) => <><path d="M-2.6 3L-1.6 -14H1.6L2.6 3Z" fill={WOOD.dark} stroke={INK} strokeWidth="1.8" /><Blob spots={[[-7, -19, 8], [7, -20, 8], [0, -29, 9]]} fill={tone} dark={dark} lit={lit} /></>;
/** The bowl: layers of sand as they fell, glass in front, a wooden foot with a plate. */
const Bowl: React.FC<{ bowl: SandBowl; t: number; id: string; isLite: boolean }> = ({ bowl: { nozzles }, t, id, isLite }) => {
  const shots = sandOf(nozzles);
  const [shot, ground] = [shotAt(shots, t), shots[0][0]]; // the bowl is empty in the first shot, so that is the glass itself
  const wide = (HALF * 2) / COLUMNS;
  const edge = (layer: Float32Array): Spot[] => range(COLUMNS / 2 + 1).map((i) => { const c = Math.min(COLUMNS - 1, i * 2); return [(c + 0.5) * wide - HALF, -layer[c]]; });
  const count = nozzles.length;
  const wall = [...range(19).map((i): Spot => { const y = DEEP - i * 6; return [-wallAt(y), -y]; }), ...range(19).map((i): Spot => { const y = i * 6; return [wallAt(y), -y]; })];
  const mouth = wallAt(DEEP);
  const things = range(4).map((i) => ({ i, x: [-14, 40, -60, 68][i] - (count === 1 ? 8 : 0), land: landedAt(i, t) }));
  const near = -DEEP - 26;
  return (
    <>
      <ellipse cx="6" cy="17" rx="112" ry="7" fill={INK} opacity="0.24" />
      <path d="M-84 3H84L96 17H-96Z" fill={WOOD.body} stroke={INK} strokeWidth="2.6" /><path d="M58 4H83L94 16H66Z" fill={WOOD.dark} opacity="0.6" /><path d="M-80 6.6H70" stroke={WOOD.lit} strokeWidth="1.8" />
      <clipPath id={`${id}wall`}><path d={poly(wall)} /></clipPath>
      <path d={wire(wall)} fill="#EAF5FB" />
      <ellipse cx="0" cy={-DEEP} rx={n1(mouth)} ry="9" fill="#DCEEF7" stroke={INK} strokeWidth="2.2" />
      {things.map(({ i, x, land }) => land && land.up >= 0 && (
        <g key={i} transform={`translate(${x} ${n1(-heightAt(shot, x) - land.up + 1.5)}) rotate(${n1([2, -3, -4, 5][i] * soft(land.age, -14, 26))}) scale(${[0.7, 0.92, 0.8, 0.7][i]})`} opacity={n2(land.seen)}>
          {i === 0 ? <Cottage t={t} /> : i === 3 ? <><path d="M0 4V-40" stroke={INK} strokeWidth="4.4" /><path d="M0 4V-40" stroke={WOOD.lit} strokeWidth="1.8" /><path d={`M1 -40Q12 ${n1(-44 + 2 * Math.sin(t / 11))} 26 ${n1(-39 + 3 * Math.sin(t / 11 + 1))}V${n1(-24 + 3 * Math.sin(t / 11 + 1))}Q12 ${n1(-28 + 2 * Math.sin(t / 11))} 1 -24Z`} fill={COLORS.red} stroke={INK} strokeWidth="2" /></> : <TinyTree tone={i === 1 ? "#5DB65A" : "#FBB7CE"} dark={i === 1 ? GREEN.dark : "#E487A9"} lit={i === 1 ? "#B9E27F" : "#FFE6EF"} />}
        </g>
      ))}
      <g clipPath={`url(#${id}wall)`}>
        {range(shot.length).reverse().map((l) => { const upper = edge(shot[l]); const thick = shot[l].reduce((most, h, c) => Math.max(most, h - (l ? shot[l - 1][c] : ground[c])), 0); if (thick < 0.02) return null; const { body, dark } = SANDS[count === 2 ? ((l % 2) as 0 | 1) : nozzles[0].late ? 1 : 0][Math.floor(l / count)]; return <path key={l} d={`${wire(upper)}L${HALF} 2L${-HALF} 2Z`} fill={body} stroke={dark} strokeWidth={n2(1.5 * soft(thick, 0, 5))} />; })}
        <path d={range(150).map((i) => { const x = HALF * (2 * pick(i, "speck-x") - 1); const y = 88 * pick(i, "speck-y"); const k = soft(heightAt(shot, x) - 2 - y, 0, 5); return k > 0.05 ? oval(x, -y, (0.75 + 0.4 * (i % 2)) * k) : ""; }).join("")} fill="#FFFFFF" opacity="0.55" />
        <path d={`${wire(wall.slice(19).map(([x, y]): Spot => [x - 16, y]))}L${HALF + 9} ${-DEEP}L${HALF + 9} 0Z`} fill={INK} opacity="0.13" />
        {things.map(({ i, x, land }) => land && land.age > -14 && land.age < 32 && <path key={i} d={range(8).map((n) => { const a = land.age + 14; const vx = (n - 3.5) * 0.24; return oval(x + vx * a + (n - 3.5) * 2, -heightAt(shot, x) - (0.6 + 0.3 * pick(n + i * 8, "puff")) * a + 0.017 * a * a, 1.5 * inOut(a, 46, 10, 20)); }).join("")} fill="#8CCB57" stroke={INK} strokeWidth="0.6" />)}
      </g>
      {/* the streams, with grains that jump where they land */}
      {nozzles.map((nozzle, n) => {
        const which = (nozzle.late ? 1 : 0) as 0 | 1;
        const x = spoutAt(nozzle, t);
        const { body, dark } = sandAt(which, t);
        const [starts, stops] = [FLOWS + nozzle.late, ENDS + nozzle.late];
        const reach = ramp(t, starts, starts + FALL_TIME);
        const full = soft(t, starts, starts + 24) * (1 - soft(t, stops - 24, stops + FALL_TIME)); // the stream gets thicker and thins out
        const thick = mix(0.25, 1, full);
        const bottom = -heightAt(shot, landsAt(nozzle, t));
        const lag = landsAt(nozzle, t);
        const top = mix(near + 5, bottom, ramp(t, stops, stops + FALL_TIME) ** 2);
        const foot = mix(near + 5, bottom, reach * reach);
        const grains = isLite ? [] : grainsAt(nozzle, t, near + 4, shot, n * 50);
        return t > starts && t < stops + 50 && (
          <g key={n}>
            <path opacity={n2(ramp(t, starts, starts + 4) * (1 - soft(t, stops, stops + FALL_TIME)))} d={`M${n1(x - 2.4 * thick)} ${n1(top)}Q${n1(mix(x, lag, 0.4) - 1.6 * thick)} ${n1(mix(top, foot, 0.5))} ${n1(mix(x, lag, reach) - 1.7 * thick)} ${n1(foot)}H${n1(mix(x, lag, reach) + 1.7 * thick)}Q${n1(mix(x, lag, 0.4) + 1.6 * thick)} ${n1(mix(top, foot, 0.5))} ${n1(x + 2.4 * thick)} ${n1(top)}Z`} fill={body} stroke={dark} strokeWidth="1.1" />
            <path d={grains.map(([gx, gy, r]) => oval(gx, gy, r)).join("")} fill={body} stroke={dark} strokeWidth="0.7" />
          </g>
        );
      })}
      {/* glass in front: edge, rim, light */}
      <path d={wire(wall)} fill="none" stroke={INK} strokeWidth="5.4" /><path d={wire(wall)} fill="none" stroke={GLASS} strokeWidth="2.2" />
      <path d={`M${n1(-mouth)} ${-DEEP}A${n1(mouth)} 9 0 0 0 ${n1(mouth)} ${-DEEP}`} fill="none" stroke={INK} strokeWidth="5" /><path d={`M${n1(-mouth)} ${-DEEP}A${n1(mouth)} 9 0 0 0 ${n1(mouth)} ${-DEEP}`} fill="none" stroke={GLASS} strokeWidth="2" />
      <path d={wire(range(9).map((i): Spot => { const y = 84 - i * 8; return [-wallAt(y) + 13, -y]; }))} fill="none" stroke="#fff" strokeWidth="6" opacity="0.75" /><path d={wire(range(4).map((i): Spot => { const y = 82 - i * 5; return [-wallAt(y) + 23, -y]; }))} fill="none" stroke="#fff" strokeWidth="3" opacity="0.75" />
      <path d="M-46 5.6H46V15H-46Z" fill={GOLD.body} stroke={INK} strokeWidth="1.7" /><text {...LETTERS} y="13.2" fontSize="8.4" letterSpacing="1" fill={INK}>STÜCK FÜR STÜCK</text>
    </>
  );
};

/**
 * "Little by little": sand in eight colours runs from two globes beside the object, down past the words, and swinging spouts
 * lay it into a bowl, layer on layer, until it is a landscape; then a house, trees and a flag are set on it.
 */
export const HourSand: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, isLite, seen } = useFx(fx);
  const page = usePage(zone);
  if (!isOn) return null;
  const { board, floor, isShort } = page;
  const come = soft(t, 0, 40);
  const bowls = bowlsOf(page);
  const r = isShort ? 34 : 40;
  const ratio = board.k / floor.k;
  const globes = bowls.flatMap((bowl, b) => bowl.nozzles.map((nozzle, n) => {
    const side = bowl.sides[n];
    const inBoard: Spot = [100 + side * (isShort ? Math.min(142, (board.right - board.left) / 2 - r - 3) : 176), isShort ? 74 : 66];
    const [gx, gy] = page.toFloor(inBoard);
    const foot: Spot = [gx, gy + (r + 11) * ratio];
    const near = bowl.y + (-DEEP - 26) * bowl.k;
    const spout: Spot = [bowl.x + spoutAt(nozzle, t) * bowl.k, near];
    const edge = side * (isShort ? floor.half - 9 : Math.min(floor.half - 14, Math.max(floor.words + 14, Math.abs(bowl.x) - 40)));
    // the hose: down from the globe, along the edge past the words, over the bowl to the spout
    const hose = `M${n1(foot[0])} ${n1(foot[1])}C${n1(foot[0])} ${n1(foot[1] + 24)} ${n1(edge)} ${n1(foot[1] + 14)} ${n1(edge)} ${n1(foot[1] + 50)}V${n1(near - 46)}C${n1(edge)} ${n1(near - 10)} ${n1(spout[0])} ${n1(near - 44)} ${n1(spout[0])} ${n1(near - 8)}`;
    return { key: `${b}${n}`, side, nozzle, inBoard, hose, spout, edge, k: bowl.k, which: (nozzle.late ? 1 : 0) as 0 | 1, brackets: [mix(foot[1] + 54, near - 50, 0.1), mix(foot[1] + 54, near - 50, 0.5), mix(foot[1] + 54, near - 50, 0.9)] };
  }));
  const beam = globes.map(({ inBoard: [x] }) => x);
  const [lineL, lineR] = [Math.min(...beam), Math.max(...beam)];
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFD27A" stopOpacity="0.6" /><stop offset="0.65" stopColor="#FFDFA6" stopOpacity="0.24" /><stop offset="1" stopColor="#FFE9C4" stopOpacity="0" /></radialGradient></defs>
      <g transform={placeOf(board)} opacity={n2(soft(t, 0, 20))}>
        <ellipse cx="100" cy="92" rx="170" ry="128" fill={`url(#${id}glow)`} />
        <g transform={`translate(0 ${n1((1 - come) * -40)})`}>
          <path d={`M${n1(lineL)} ${globes[0].inBoard[1] - 2}Q100 ${globes[0].inBoard[1] + 26} ${n1(lineR)} ${globes[0].inBoard[1] - 2}`} fill="none" stroke={INK} strokeWidth="8" /><path d={`M${n1(lineL)} ${globes[0].inBoard[1] - 2}Q100 ${globes[0].inBoard[1] + 26} ${n1(lineR)} ${globes[0].inBoard[1] - 2}`} fill="none" stroke={BRASS.body} strokeWidth="4.6" /><path d={`M${n1(lineL)} ${globes[0].inBoard[1] - 3}Q100 ${globes[0].inBoard[1] + 25} ${n1(lineR)} ${globes[0].inBoard[1] - 3}`} fill="none" stroke={BRASS.lit} strokeWidth="1.4" />
          {globes.map(({ key, inBoard, nozzle, which }) => <SandGlobe key={key} at={inBoard} r={r} nozzle={nozzle} which={which} t={t} id={id} />)}
        </g>
      </g>
      <g transform={placeOf(floor)}>
        {!isShort && <path d={box(-floor.half - 8, -14, floor.half * 2 + 16, 24)} fill={WOOD.lit} stroke={INK} strokeWidth="2.4" />}
        {isShort && <><path d={box(-floor.half - 8, -26, floor.half * 2 + 16, 36)} fill="#DDA666" stroke={INK} strokeWidth="2.4" /><path d={range(7).map((i) => `M${n1(mix(-floor.half, floor.half, pick(i, "board")))} ${-22 + i * 3}q30 ${i % 2 ? 2 : -2} 80 0`).join("")} fill="none" stroke="#B97F42" strokeWidth="1.2" /></>}
        {bowls.map((bowl, i) => <g key={i} transform={`translate(${n1(bowl.x)} ${n1(bowl.y + (1 - come) * 190)}) scale(${n2(bowl.k)})`}><Bowl bowl={bowl} t={t} id={`${id}${i}`} isLite={isLite} /></g>)}
        {globes.map(({ key, hose, spout: [sx, sy], nozzle, which, edge, brackets, k }) => {
          const { body, dark } = sandAt(which, t + 6);
          const flow = flowAt(nozzle, t + 10);
          return (
            <g key={key} opacity={n2(soft(t, 12, 38))}>
              <path d={hose} fill="none" stroke={INK} strokeWidth="9" /><path d={hose} fill="none" stroke="#EAF5FB" strokeWidth="5.8" />
              {flow > 0.01 && <g opacity={n2(flow)}><path d={hose} fill="none" stroke={body} strokeWidth="4" /><path d={hose} fill="none" stroke={dark} strokeWidth="2" strokeDasharray="2 5 1 4" strokeDashoffset={n1(-t * 1.5)} /></g>}
              <path d={hose} fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.8" transform="translate(-1.7 0)" />
              <path d={brackets.map((y) => box(edge - 7, y - 3.6, 14, 7.2)).join("")} fill={BRASS.body} stroke={INK} strokeWidth="1.6" />
              <g transform={`translate(${n1(sx)} ${n1(sy)}) scale(${n2(Math.max(0.8, k))})`}><path d="M-7 -11H7L3.6 5H-3.6Z" fill={BRASS.body} stroke={INK} strokeWidth="1.9" /><path d="M-4.4 -9L-2.4 3" stroke={BRASS.lit} strokeWidth="1.6" /><path d={box(-8.4, -14, 16.8, 5)} fill={BRASS.dark} stroke={INK} strokeWidth="1.7" /></g>
            </g>
          );
        })}
      </g>
    </Full>
  );
};

/** Effects of pack 22: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack22 = { scene: { calendarPages: CalendarPages, clockworkBloom: ClockworkBloom, hourSand: HourSand, seasonsTurn: SeasonsTurn, sundialShadow: SundialShadow }, object: {} } satisfies Pack;
