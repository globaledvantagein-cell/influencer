import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ellipse, n1, open, swing } from "./pack14Board";
import { type Land, landOf, SPARE } from "./pack20Board";
import { type Form, formAt, FORMS, formsInFront, HEART, HOLE, holeOf, homeAt, isInFront, LAST_HOME, LOFT_SCALE, NOTE, noteAt, sheetOf, STARTLE, wireOf } from "./pack20Forms";
import { type Flying, flyingAt, LANDED, objectAt, PAD, padAt, type Print, printOf, RIM, seatAt, STAMPS, swingOutAt, timesOf, turnAt } from "./pack20Stamps";
import { type Dot, dotsAt, FEATHERS, featherAt, henAt, leverAt, openAt, partyAt, sheetShake, SHOW, trainAt, walkAt } from "./pack20Folders";

/**
 * Paperwork with a life of its own. Every effect has two parts with one name and one clock: `scene` lies behind everything
 * and tells the story on a strip of land, `object` is what reaches the hero object. Laws and numbers are in the motion files.
 */
const cleanId = (id: string) => id.replace(/:/g, "");
const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
/** Moves the hero object itself: `x`, `y` in board units, `turn` in degrees round its foot. */
const MoveObject: React.FC<{ id: string; size: number; x?: number; y?: number; turn?: number; scale?: string }> = ({ id, size, x = 0, y = 0, turn = 0, scale = "1" }) => (
  <>
    <i id={id} style={{ display: "none" }} />
    <style>{`[data-scene-object]:has(~ #${id}) { translate: ${((x * size) / 200).toFixed(2)}px ${((y * size) / 200).toFixed(2)}px; rotate: ${turn.toFixed(2)}deg; scale: ${scale}; transform-origin: 50% 94%; }`}</style>
  </>
);
/** The sky of a strip of land: it fades in from the page at its upper edge, and is only a breath behind the object on 16:9. */
const Sky: React.FC<{ id: string; land: Land; colors: readonly string[]; opacity?: number }> = ({ id, land: { left, right, top, ground, isShort }, colors, opacity = 1 }) => (
  <>
    <defs><linearGradient id={`${id}sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={ground}>
      <stop offset="0" stopColor={colors[0]} stopOpacity="0" />
      {colors.map((c, i) => <stop key={i} offset={mix(isShort ? 0.15 : 0.5, 1, i / (colors.length - 1)).toFixed(3)} stopColor={c} />)}
    </linearGradient></defs>
    <path d={box(left - SPARE, top, right - left + 2 * SPARE, ground - top + 4)} fill={`url(#${id}sky)`} opacity={(opacity * (isShort ? 1 : 0.7)).toFixed(3)} />
  </>
);
/** The ground from the line things stand on down to the edge of the page; on 16:9 a band that fades out above the words. */
const Ground: React.FC<{ id: string; land: Land; color: string; edge: string; line?: string }> = ({ id, land: { left, right, ground, end, isShort }, color, edge, line = INK }) => (
  <>
    <defs><linearGradient id={`${id}soil`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} /><stop offset="0.45" stopColor={color} /><stop offset="1" stopColor={edge} stopOpacity={isShort ? 1 : 0} /></linearGradient></defs>
    <path d={box(left - SPARE, ground, right - left + 2 * SPARE, end - ground)} fill={`url(#${id}soil)`} />
    <path d={`M${n1(left - SPARE)} ${n1(ground)}H${n1(right + SPARE)}`} stroke={line} strokeWidth="2" />
  </>
);
/** A line of hills or roofs from edge to edge: the sum of a few waves, closed at the ground. */
const hills = ({ left, right, ground }: Land, high: number, wave: number, seed: string) => {
  const to = Math.ceil((right - left + 2 * SPARE) / 12);
  const at = (x: number) => ground - high * (0.62 + 0.26 * Math.sin((x / wave) * 6.28 + pick(1, seed) * 6) + 0.12 * Math.sin((x / wave) * 15.1 + pick(2, seed) * 6));
  return `M${n1(left - SPARE)} ${n1(ground + 2)}L${range(to + 1).map((i) => { const x = left - SPARE + i * 12; return `${n1(x)} ${n1(at(x))}`; }).join("L")}L${n1(right + SPARE)} ${n1(ground + 2)}Z`;
};
const Shadow: React.FC<{ x: number; y?: number; rx: number; ry?: number; opacity?: number }> = ({ x, y = 1, rx, ry = 4, opacity = 0.2 }) => <path d={ellipse(x, y, rx, ry)} fill={INK} opacity={opacity} />;
const arrive = (t: number, from: number, long = 18) => EASE.outBack(ramp(t, from, from + long));

/* ------------------------------------------------------------------ formsFly */
const PAPERS = [
  { face: "#FFFFFF", back: "#DDE4F1", head: "#1F6FEB" }, { face: "#FFE3E9", back: "#EFC0CC", head: "#D8425F" }, { face: "#E2F5E6", back: "#B9DDC2", head: "#1F9A55" },
  { face: "#E1EEFF", back: "#B7CDEE", head: "#234A9C" }, { face: "#FFF2CC", back: "#EBD594", head: "#E08A12" },
] as const;
const NOTE_PAPER = { face: "#FFE04A", back: "#E8B91F", head: "#C47F00" };
/** One sheet in the air: two wings with their folds, the print on the upper side, a dot for an eye. The far wing is drawn first. */
const FlyingForm: React.FC<{ form: Form; paper: { face: string; back: string; head: string }; k: number; isNote?: boolean }> = ({ form, paper, k, isNote }) => {
  const { at, faceOf } = sheetOf(form, k);
  const wings = ([-1, 1] as const).map((side) => ({ side, ...faceOf(side) })).sort((p, q) => p.near - q.near);
  const to = (list: readonly (readonly [number, number])[], side: number) => open(list.map(([u, v]) => at(u, v, side)));
  const line = k * form.big;
  return (
    <g opacity={form.seen < 1 ? form.seen.toFixed(2) : undefined}>
      {wings.map(({ side, isTop, light }) => (
        <g key={side}>
          <path d={`${to([[1, 0], [1, 0.5], [1, 1], [-1, 1], [-1, 0.5], [-1, 0]], side)}Z`} fill={interpolateColors(light, [0, 0.6, 1], [paper.back, isTop ? paper.face : paper.back, isTop ? paper.face : "#F4F6FB"])} stroke={INK} strokeWidth={n1(1.9 * line)} />
          {isTop && !isNote && <path d={to([[0.62, 0.12], [0.62, 0.5], [0.62, 0.9]], side)} stroke={paper.head} strokeWidth={n1(3.4 * line)} fill="none" strokeLinecap="butt" />}
          {isTop && <path d={[0.12, -0.24, -0.6].map((u, i) => to([[u, 0.14], [u, 0.5], [u, i === 2 ? 0.62 : 0.88]], side)).join("")} stroke={isNote ? paper.head : "#8C9AB8"} strokeWidth={n1(1.3 * line)} fill="none" />}
        </g>
      ))}
      <path d={open([at(0.92, 0.1, wings[1].side), at(0.94, 0.12, wings[1].side)])} stroke={INK} strokeWidth={n1(2.9 * line)} />
    </g>
  );
};
/** Middle of the pictures on the signs of the loft: who lives here. */
const ARCH = (x: number, y: number, w: number, h: number) => `M${n1(x - w)} ${n1(y + h)}V${n1(y - h + w)}A${n1(w)} ${n1(w)} 0 0 1 ${n1(x + w)} ${n1(y - h + w)}V${n1(y + h)}Z`;
const HEART_PATH = (x: number, y: number, r: number) => `M${n1(x)} ${n1(y + r)}C${n1(x - 2.1 * r)} ${n1(y - 0.3 * r)} ${n1(x - 0.9 * r)} ${n1(y - 1.5 * r)} ${n1(x)} ${n1(y - 0.45 * r)}C${n1(x + 0.9 * r)} ${n1(y - 1.5 * r)} ${n1(x + 2.1 * r)} ${n1(y - 0.3 * r)} ${n1(x)} ${n1(y + r)}Z`;
const LOFT = { half: 62, low: -42, high: -147 };
const ALL_HOLES = range(FORMS).map(holeOf);
/** The loft: pigeonholes as at a hotel desk, on two posts, with a roof and a paper plane as a weathercock. */
const Loft: React.FC<{ t: number; homes: { i: number; since: number }[]; note: number }> = ({ t, homes, note }) => {
  const { half, low, high } = LOFT;
  const rows = range(4).map((r) => HOLE.top + r * HOLE.dy + 9.5);
  const bump = homes.reduce((sum, h) => sum + swing(h.since, 0.5, 0.9, 0.12), 0) + swing(note, 1.6, 0.8, 0.09);
  const lit = homes.map(({ i, since }) => { const { x, y } = holeOf(i); const k = EASE.outBack(ramp(since, 0, 9)); return ARCH(x, y + 8 - 8 * k, 6.8 * k, 7.6 * k); }).join("");
  // who is at home looks out: a folded sheet with its heading
  const guests = PAPERS.map((paper, p) => ({ paper, d: homes.filter((h) => h.i % PAPERS.length === p).map(({ i, since }) => { const { x, y } = holeOf(i); const breathe = Math.sin(t * 0.08 + i) * 0.35; const up = 6.4 * EASE.outBack(ramp(since, 1, 10)) + breathe; const w = i % 2 ? 1 : -1; return { fill: `M${n1(x - 5)} ${n1(y + 7.6)}L${n1(x - 4.6)} ${n1(y + 6 - up)}L${n1(x + w)} ${n1(y + 3.4 - up)}L${n1(x + 4.6)} ${n1(y + 6 - up)}L${n1(x + 5)} ${n1(y + 7.6)}Z`, bar: `M${n1(x - 3.4)} ${n1(y + 8.6 - up)}L${n1(x + w)} ${n1(y + 6.4 - up)}L${n1(x + 3.4)} ${n1(y + 8.6 - up)}` }; }) }));
  return (
    <g transform={`rotate(${n1(bump)})`} stroke={INK} strokeWidth="2.2">
      <Shadow x={6} rx={52} ry={4.5} />
      {/* posts with their braces, a ladder for the small ones */}
      <path d="M-40 0V-46h9V0ZM31 0V-46h9V0Z" fill="#8A5A3B" /><path d="M-33 0V-44h2V0ZM38 0V-44h2V0Z" fill="#5F3A25" stroke="none" />
      <path d="M-30 -24L-14 -43M31 -24L14 -43" strokeWidth="6.5" /><path d="M-30 -24L-14 -43M31 -24L14 -43" stroke="#A9714A" strokeWidth="2.8" />
      <path d="M-10 0L-7 -43M8 0L5 -43" strokeWidth="4.4" /><path d="M-9.300 -9H7.400M-8.700 -18H6.900M-8 -27H6.300M-7.400 -36H5.800" strokeWidth="4" /><path d="M-10 0L-7 -43M8 0L5 -43M-9.300 -9H7.400M-8.700 -18H6.900M-8 -27H6.300M-7.400 -36H5.800" stroke="#E2B27E" strokeWidth="1.700" />
      {/* house: boards, shaded side, corner boards */}
      <path d={box(-half, high, 2 * half, low - high)} fill="#2F8C8F" />
      <path d={range(9).map((i) => `M${-half} ${n1(high + 6 + i * 11.6)}H${half}`).join("")} stroke="#23716F" strokeWidth="1.200" />
      <path d={box(half - 9, high, 9, low - high)} fill="#1C5F62" stroke="none" /><path d={`${box(-half, high, 5, low - high)}${box(half - 5, high, 5, low - high)}`} fill="#F6F1E4" strokeWidth="1.500" />
      {/* holes: white frames, the dark inside, then lamp light and guests */}
      <path d={ALL_HOLES.map(({ x, y }) => ARCH(x, y, 9, 9.4)).join("")} fill="#F6F1E4" strokeWidth="1.500" />
      <path d={ALL_HOLES.map(({ x, y }) => ARCH(x, y + 0.6, 6.8, 7.6)).join("")} fill="#1D2B4A" stroke="none" />
      {lit && <path d={lit} fill="#FFC94D" stroke="none" />}
      {guests.map(({ paper, d }) => d.length > 0 && <g key={paper.head}><path d={d.map((g) => g.fill).join("")} fill={paper.face} strokeWidth="1.300" /><path d={d.map((g) => g.bar).join("")} fill="none" stroke={paper.head} strokeWidth="1.700" /></g>)}
      <path d={ALL_HOLES.map(({ x, y }) => ARCH(x, y + 0.6, 6.8, 7.6)).join("")} fill="none" strokeWidth="1.300" />
      {/* a board to land on under every row, with its shadow */}
      <path d={rows.map((y) => box(-half + 5, y + 3, 2 * half - 14, 2.6)).join("")} fill="#1C5F62" stroke="none" /><path d={rows.map((y) => box(-half + 1, y, 2 * half - 2, 3)).join("")} fill="#E9C08D" strokeWidth="1.500" />
      {/* roof: gable with its heart, shingles, a gutter of snow-white trim */}
      <path d={`M${-half} ${high}L0 -186L${half} ${high}Z`} fill="#2F8C8F" /><path d={`M0 -186L${half} ${high}H${half - 26}Z`} fill="#1C5F62" stroke="none" opacity="0.55" />
      <path d={HEART_PATH(HEART.x, HEART.y, 8)} fill="#F6F1E4" strokeWidth="1.500" /><path d={HEART_PATH(HEART.x, HEART.y, 5.8)} fill={note >= 0 ? interpolateColors(ramp(note, 0, 12), [0, 1], ["#1D2B4A", "#FFC94D"]) : "#1D2B4A"} strokeWidth="1.200" />
      {note >= 0 && <g transform={`translate(0 ${n1(HEART.y + 4 - 4 * EASE.outBack(ramp(note, 3, 14)))})`}><path d="M-3.600 -2.400h7.200v6h-7.200Z" fill="#FFE04A" strokeWidth="1.200" /><path d="M-1.300 -.200v.2M1.300 -.2v.2" strokeWidth="1.500" /></g>}
      <path d={`M${-half - 13} ${high + 8}L0 -195L${half + 13} ${high + 8}L${half + 5} ${high + 13}L0 -183L${-half - 5} ${high + 13}Z`} fill="#C8483B" />
      <path d={`M1 -193L${half + 11} ${high + 8}L${half + 5} ${high + 11}L1 -185Z`} fill="#94302A" stroke="none" />
      <path d={range(6).flatMap((i) => [-1, 1].map((s) => `M${n1(s * (8 + i * 11.500))} ${n1(-189.500 + (i + 0.7) * 7.200)}l${n1(s * -2.500)} 7`)).join("")} strokeWidth="1.300" />
      {/* the weathercock is a paper plane that turns with the swarm */}
      <path d="M0 -195V-207" strokeWidth="3" /><g transform={`translate(0 -209) scale(${(Math.cos(0.5 + Math.sin(t * 0.03) * 0.8 + swing(t - STARTLE - 8, 2.4, 0.16, 0.08)) || 0.05).toFixed(3)} 1)`}><path d="M-13 -5L15 0L-13 5L-8 0Z" fill="#FFC53D" strokeWidth="1.700" /><path d="M-8 0H14" strokeWidth="1.200" /></g>
    </g>
  );
};
/** Two poles of the old telephone line, wires with their white knobs. */
const Wires: React.FC<{ land: Land; t: number }> = ({ land, t }) => {
  const { from, at } = wireOf(land);
  const { left, right, ground, size, isShort } = land;
  const points = range(41).map((i) => mix(from, right + SPARE, i / 40)); // on and on behind the loft
  const wires = range(3).map((row) => open([...(isShort ? [left - SPARE] : [from - 90]).map((x) => [x, at(from, row, t) + 7] as const), ...points.map((x) => [x, at(x, row, t)] as const)])).join("");
  const arm = (y: number) => `M${n1(from - 17)} ${n1(y)}H${n1(from + 17)}`;
  const heights = range(3).map((row) => at(from, row, t) + 4);
  return (
    <g>
      <Shadow x={from + 3} y={ground + 1} rx={16} ry={3.4} />
      <path d={`M${n1(from)} ${n1(ground)}V${n1(ground - 176 * size)}`} stroke={INK} strokeWidth="9.500" /><path d={`M${n1(from)} ${n1(ground)}V${n1(ground - 175 * size)}`} stroke="#8A5A3B" strokeWidth="5.200" /><path d={`M${n1(from + 1.600)} ${n1(ground)}V${n1(ground - 175 * size)}`} stroke="#5F3A25" strokeWidth="2" />
      <path d={heights.map(arm).join("")} stroke={INK} strokeWidth="6.500" /><path d={heights.map(arm).join("")} stroke="#A9714A" strokeWidth="2.800" />
      <path d={heights.map((y) => `M${n1(from - 14)} ${n1(y - 5)}v3M${n1(from + 14)} ${n1(y - 5)}v3`).join("")} stroke={INK} strokeWidth="6.500" /><path d={heights.map((y) => `M${n1(from - 14)} ${n1(y - 5)}v2.500M${n1(from + 14)} ${n1(y - 5)}v2.500`).join("")} stroke="#fff" strokeWidth="3.600" />
      <path d={wires} fill="none" stroke={INK} strokeWidth="1.700" />
    </g>
  );
};
/** A cat on the fence. It would love to have a paper bird: its head follows the swarm, its tail beats. */
const Cat: React.FC<{ t: number; look: number }> = ({ t, look }) => {
  const tail = range(9).map((i) => { const q = i / 8; return [8 + q * 7 + Math.sin(t * 0.1 - q * 2.4) * 8 * q, -3 + q * 24] as const; });
  const ear = swing((t % 70) - 20, 7, 1.1, 0.2);
  return (
    <g stroke={INK} strokeWidth="2">
      <path d={open(tail)} fill="none" strokeWidth="6.500" /><path d={open(tail)} fill="none" stroke="#E98B35" strokeWidth="3" /><path d={open(tail.slice(6))} fill="none" stroke="#fff" strokeWidth="3" />
      <path d="M-9 0Q-11 -18 0 -21Q12 -18 12 0Z" fill="#E98B35" /><path d="M5 -1Q12 -10 7 -18Q12 -14 11.500 -1Z" fill="#B75E1C" stroke="none" /><path d="M-6 0Q-7 -10 -1 -13Q3 -8 1 0Z" fill="#fff" stroke="none" /><path d="M5 -13l5 -1M6 -9l5.500 -.5" stroke="#B75E1C" strokeWidth="1.700" />
      <g transform={`translate(0 -24) rotate(${n1(look)})`}>
        <path d={`M-8 -4L-8.500 -14L-2 -8.500Z`} fill="#E98B35" /><path d="M8 -4L8.500 -14L2 -8.500Z" fill="#E98B35" transform={`rotate(${n1(ear)} 5 -7)`} />
        <ellipse cx="0" cy="-1" rx="9.500" ry="8.300" fill="#E98B35" /><path d="M-4.500 3Q0 -2 4.500 3Q3 6.500 0 6.500T-4.500 3Z" fill="#fff" stroke="none" />
        <path d="M-4 -3v1.600M4 -3v1.600" strokeWidth={(t % 96) > 91 ? 1 : 3} /><path d="M-1 1.500h2l-1 1ZM-5 3l-7 -1M-5 4.500l-6 1.500M5 3l7 -1M5 4.500l6 1.500" strokeWidth="1" /><path d="M-3 -9v3M0 -9.300v3.500M3 -9v3" stroke="#B75E1C" strokeWidth="1.500" />
      </g>
    </g>
  );
};
const fenceOf = ({ left, right, ground }: Land) => range(Math.ceil((right - left + 2 * SPARE) / 13)).map((i) => { const x = left - SPARE + i * 13; const h = 24 + pick(i, "fnc") * 2.500; return `M${n1(x)} ${n1(ground)}v${n1(-h)}l4 -4.500l4 4.500v${n1(h)}Z`; }).join("");
/** A far village under the evening sky: roofs and a church tower, and the windows in which light goes on. */
const VILLAGE = range(15).map((i) => ({ x: i * 25 + pick(i, "vlx") * 8, w: 9 + pick(i, "vlw") * 5, h: 9 + pick(i, "vlh") * 9, isTower: i === 5 }));
const Village: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g transform={`translate(${n1(x)} ${n1(y)})`}>
    <path d={VILLAGE.map((h) => (h.isTower ? `M${n1(h.x - 5)} 3V-26L${n1(h.x)} -44L${n1(h.x + 5)} -26V3Z` : `M${n1(h.x - h.w)} 3V${n1(-h.h)}L${n1(h.x)} ${n1(-h.h - h.w * 0.85)}L${n1(h.x + h.w)} ${n1(-h.h)}V3Z`)).join("")} fill="#8A5F86" />
    <path d={VILLAGE.map((h) => (h.isTower ? "" : `M${n1(h.x)} ${n1(-h.h - h.w * 0.85)}L${n1(h.x + h.w)} ${n1(-h.h)}h${n1(-h.w * 0.9)}Z`)).join("")} fill="#6E4872" />
    <path d={VILLAGE.flatMap((h, i) => range(2).map((q) => (t > 60 + pick(i * 2 + q, "vlt") * 190 ? box(h.x - 5 + q * 6, -h.h + 2.500, 3.200, 3.800) : ""))).join("")} fill="#FFD45E" />
  </g>
);
/** On the wires and at the loft the sheets have the size of the scene, up at the object they are nearer to us. */
const paperSize = ({ y }: { y: number }, { isShort, words, top, size }: Land) => (isShort ? mix(1.12, 0.86 * size, ramp(y, words.top, top + 30)) : 1.12);
/** Forms sit on the wires, fly round the object as a swarm and home into their holes; the last one is a sleepy small note. */
const FormsBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const land = landOf(zone, W, H);
  const { a, b, left, right, ground, size, isShort, top } = land;
  const forms = range(FORMS).map((i) => ({ i, ...formAt(land, i, t) }));
  const note = noteAt(land, t);
  const homes = forms.filter((f) => f.isHome).map(({ i }) => ({ i, since: t - homeAt(i) }));
  const inAir = forms.filter((f) => f.seen > 0).sort((p, q) => p.z - q.z);
  const dusk = ramp(t, 90, LAST_HOME + 30);
  const rise = (1 - arrive(t, 0, 20)) * 60;
  const wires = wireOf(land);
  const cat = { x: isShort ? mix(wires.from, b - 66 * size, 0.62) : a + 96, y: ground - 25 };
  const middle = inAir.length ? inAir.reduce((sum, f) => sum + f.x, 0) / inAir.length : b;
  const look = Math.max(-26, Math.min(26, (middle - cat.x) * 0.16)) * ramp(t, STARTLE, STARTLE + 16);
  const down = ramp(t, NOTE.home + 6, NOTE.home + 60);
  return (
    <Full opacity={seen * ramp(t, 0, 10)}>
      <g transform={land.place}>
        <Sky id={id} land={land} colors={[interpolateColors(dusk, [0, 1], ["#FFE3C2", "#8E86C9"]), interpolateColors(dusk, [0, 1], ["#FFC79A", "#C792BE"]), interpolateColors(dusk, [0, 1], ["#FF9E7D", "#F79A86"]), "#FFC27A"]} />
        <g opacity={ramp(dusk, 0.45, 1).toFixed(2)}><path d={range(isLite ? 12 : 26).map((i) => { const [x, y, r] = [mix(left, right, pick(i, "str")), mix(top + 24, ground - 90, pick(i, "sty")), 0.6 + pick(i, "sts") * 0.9]; return `M${n1(x - r)} ${n1(y)}L${n1(x)} ${n1(y - r)}L${n1(x + r)} ${n1(y)}L${n1(x)} ${n1(y + r)}Z`; }).join("")} fill="#FFF6D8" /></g>
        <g transform={`translate(0 ${n1(rise * 0.4)})`}>
          {/* the sun goes down behind the hills */}
          <path d={ellipse(isShort ? 78 : a + 120, ground - 62 + dusk * 52, 21)} fill="#FFE7A8" /><path d={ellipse(isShort ? 78 : a + 120, ground - 62 + dusk * 52, 16)} fill="#FFF6D6" />
          <path d={hills(land, 66, 300, "h1")} fill={interpolateColors(dusk, [0, 1], ["#E39A92", "#9A6E9E"])} />
          <Village x={left - 8} y={ground - 34} t={t} />{!isShort && <Village x={right - 330} y={ground - 32} t={t + 30} />}
          <path d={hills(land, 42, 210, "h2")} fill={interpolateColors(dusk, [0, 1], ["#7FA36B", "#4F6F6E"])} />
        </g>
        <g transform={`translate(0 ${n1(rise)})`}>
          <path d={fenceOf(land)} fill="#F6F1E4" stroke={INK} strokeWidth="1.500" /><path d={`M${n1(left - SPARE)} ${n1(ground - 18)}H${n1(right + SPARE)}M${n1(left - SPARE)} ${n1(ground - 7)}H${n1(right + SPARE)}`} stroke={INK} strokeWidth="1.300" opacity="0.5" />
          <Ground id={id} land={land} color={interpolateColors(dusk, [0, 1], ["#7DB356", "#5B8A57"])} edge="#4F7F45" />
          <path d={range(isShort ? 26 : 60).map((i) => { const x = mix(left - SPARE, right + SPARE, (i + pick(i, "grx")) / (isShort ? 26 : 60)); const y = ground + 2 + pick(i, "gry") * (isShort ? 20 : 7); return `M${n1(x - 3)} ${n1(y - 5)}Q${n1(x - 1)} ${n1(y - 2)} ${n1(x)} ${n1(y)}Q${n1(x)} ${n1(y - 5)} ${n1(x + 1)} ${n1(y - 7)}M${n1(x)} ${n1(y)}Q${n1(x + 2)} ${n1(y - 3)} ${n1(x + 4)} ${n1(y - 5)}`; }).join("")} fill="none" stroke="#3B6B38" strokeWidth="1.500" />
          <g transform={`translate(${n1(cat.x)} ${n1(cat.y)}) scale(${size.toFixed(3)})`}><Cat t={t} look={look} /></g>
          <Wires land={land} t={t} />
          <g transform={`translate(${n1(b)} ${n1(ground)}) scale(${(size * LOFT_SCALE).toFixed(3)})`}><Loft t={t} homes={homes} note={t - NOTE.home} /></g>
        </g>
        {inAir.filter((f) => !isInFront(f.i, t, f.z)).map((f) => <FlyingForm key={f.i} form={f} paper={PAPERS[f.i % PAPERS.length]} k={paperSize(f, land)} />)}
        {note.seen > 0 && <FlyingForm form={note} paper={NOTE_PAPER} k={size} isNote />}
        {/* it sleeps: small letters rise; at the end the whole loft does */}
        {(note.isAsleep || down > 0) && <g fill={INK} fontFamily={FONT.display} fontWeight="700" fontStyle="italic">{range(3).map((i) => { const age = (t + i * 16) % 48; const from = note.isAsleep ? note : { x: b + 20, y: ground - 172 * size * LOFT_SCALE }; return <text key={i} x={n1(from.x + 6 + Math.sin(age * 0.16 + i) * 3 + age * 0.12)} y={n1(from.y - 8 - age * 0.55)} fontSize={n1(6 + age * 0.13)} opacity={(ramp(age, 0, 8) * (1 - ramp(age, 34, 48)) * (note.isAsleep ? ramp(t, 24, 34) : down)).toFixed(2)}>z</text>; })}</g>}
      </g>
    </Full>
  );
};
/** The object leans after the swarm and is brushed by its wind; on the near side the forms pass in front of it. */
const FormsFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const pass = ramp(t, STARTLE + 24, STARTLE + 44) * (1 - ramp(t, LAST_HOME - 60, LAST_HOME - 20));
  return (
    <>
      <MoveObject id={id} size={size} x={Math.sin(t * 0.115) * 2.4 * pass} turn={Math.sin(t * 0.115 + 0.6) * 2.6 * pass + swing(t - NOTE.home, 2, 0.6, 0.1)} />
      <OnObject size={size} opacity={seen}>{formsInFront(t).sort((p, q) => p.z - q.z).map((f) => <FlyingForm key={f.i} form={f} paper={PAPERS[f.i % PAPERS.length]} k={1.12} />)}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ stampStorm */
const WOOD = { light: "#F0C48C", mid: "#D99C5B", dark: "#A3673A" };
/** A rubber stamp from the side: rubber, block with a paper strip of its colour, brass ring, turned handle. Its rubber stands on 0 0. */
const SideStamp: React.FC<{ color: string }> = ({ color }) => (
  <g stroke={INK} strokeWidth="1.700">
    <path d="M-10.500 -3.500h21v3.500h-21Z" fill={color} /><path d="M-12 -12.500h24v9h-24Z" fill={WOOD.light} /><path d="M7 -12h4.500v8h-4.500Z" fill={WOOD.dark} stroke="none" opacity="0.6" /><path d="M-9 -10.200h14v4.600h-14Z" fill="#fff" strokeWidth="0.900" /><path d="M-7 -7.900h10" stroke={color} strokeWidth="2" />
    <path d="M-3.800 -12.500C-7 -17 -3.500 -20 -3.600 -23C-8.500 -26 -8 -35.500 0 -35.500S8.500 -26 3.600 -23C3.500 -20 7 -17 3.800 -12.500Z" fill={color} /><path d="M1 -13C5 -18 1.500 -21 2 -23.500Q6.500 -27 4.500 -32Q9 -26 3.600 -22.500C3.500 -20 7 -17 3.800 -13Z" fill={INK} stroke="none" opacity="0.28" />
    <path d="M-4.300 -31.500Q-5.500 -29 -4 -26.500M-3 -17.500Q-4 -16 -3.500 -14.500" fill="none" stroke="#fff" strokeWidth="1.700" opacity="0.85" /><path d="M-4.500 -14.200h9v2h-9Z" fill="#F2C14B" strokeWidth="1" />
  </g>
);
/** The same stamp seen from above, on its way to the wall; its block has the shape of what it prints. */
const TopStamp: React.FC<{ print: Print; lift: number }> = ({ print: { w, h, color, isRound }, lift }) => {
  const plate = isRound ? ellipse(0, 0, w + 2, h + 2) : box(-w - 2, -h - 2, 2 * w + 4, 2 * h + 4);
  return (
    <>
      <path d={plate} fill={INK} opacity={(0.26 - lift * 0.14).toFixed(3)} transform={`translate(${n1(2 + lift * 9)} ${n1(3 + lift * 14)})`} />
      <g stroke={INK} strokeWidth="2">
        <path d={plate} fill={WOOD.light} /><path d={range(5).map((i) => { const y = (i - 2) * h * 0.42; const reach = isRound ? Math.sqrt(Math.max(0, 1 - (y / h) ** 2)) * w : w; return `M${n1(-reach * 0.92)} ${n1(y)}q${n1(reach * 0.9)} ${i % 2 ? 2 : -2} ${n1(reach * 1.84)} 0`; }).join("")} fill="none" stroke={WOOD.mid} strokeWidth="1.300" />
        <circle r="12" cx="1.500" cy="2.500" fill={INK} stroke="none" opacity="0.25" /><circle r="10.500" fill={color} /><circle r="6.800" fill="none" stroke="#fff" strokeWidth="1.200" opacity="0.45" /><path d="M-6.500 -3.500A7.500 7.500 0 0 1 -1 -7.500" fill="none" stroke="#fff" strokeWidth="2.400" opacity="0.9" />
      </g>
    </>
  );
};
/** What a stamp leaves on the page: two frames, the word, the small line, and places the ink did not reach. */
const Imprint: React.FC<{ id: string; i: number; age: number }> = ({ id, i, age }) => {
  const { x, y, w, h, turn, color, text, small, isRound } = printOf(i);
  const wide = Math.min(isRound ? h * 0.62 : small ? h * 1.05 : h * 1.35, (w * (isRound ? 1.55 : 1.7)) / (text.length * 0.49));
  const wet = 1 - ramp(age, 0, 40);
  const bare = range(16).map((q) => { const [px, py] = [mix(-w, w, pick(q, `${text}x`)), mix(-h, h, pick(q, `${text}y`))]; return ellipse(px, py, 0.5 + pick(q, `${text}r`) * 1.7, 0.4 + pick(q, `${text}s`) * 1.100); }).join("");
  const drops = age < 26 ? range(9).map((q) => { const a = (q / 9) * 6.28 + pick(q, `${text}a`); const far = 1 - Math.exp(-age / 5); const r = (0.7 + pick(q, `${text}d`) * 1.8) * (1 - age / 30); return ellipse(Math.cos(a) * (w + 3 + far * 13), Math.sin(a) * (h + 3 + far * 12) + 0.03 * age * age, r); }).join("") : "";
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} opacity={(0.84 + 0.16 * wet).toFixed(2)}>
      {isRound ? <><circle r={h} fill={color} fillOpacity="0.08" stroke={color} strokeWidth="2.700" /><circle r={h * 0.84} fill="none" stroke={color} strokeWidth="1.100" /></> : <><path d={box(-w, -h, 2 * w, 2 * h)} fill={color} fillOpacity="0.08" stroke={color} strokeWidth="2.700" /><path d={box(-w + 3, -h + 3, 2 * w - 6, 2 * h - 6)} fill="none" stroke={color} strokeWidth="1" /></>}
      {isRound && text !== "OK" && <><path id={`${id}arc${i}`} d={`M${n1(-h * 0.62)} ${n1(h * 0.2)}A${n1(h * 0.65)} ${n1(h * 0.65)} 0 0 1 ${n1(h * 0.62)} ${n1(h * 0.2)}`} fill="none" /><path d={`M${n1(-h * 0.8)} ${n1(-h * 0.24)}H${n1(h * 0.8)}M${n1(-h * 0.8)} ${n1(h * 0.3)}H${n1(h * 0.8)}`} stroke={color} strokeWidth="1.300" /><path d={range(7).map((q) => { const a = Math.PI * (1.2 + q * 0.1); return `M${n1(Math.cos(a) * h * 0.7)} ${n1(Math.sin(a) * h * 0.7)}l${n1(Math.cos(a) * -4)} ${n1(Math.sin(a) * -4)}`; }).join("")} stroke={color} strokeWidth="1.500" /></>}
      <text y={n1(isRound ? wide * 0.36 : small ? wide * 0.12 : wide * 0.36)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={n1(text === "OK" ? h * 1.15 : isRound ? wide * 1.05 : wide)} letterSpacing="0.500" fill={color}>{text}</text>
      {small && <text y={n1(isRound ? h * 0.72 : h * 0.68)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={n1(isRound ? h * 0.4 : h * 0.5)} fill={color}>{small}</text>}
      <path d={bare} fill="#F6EFF0" opacity="0.8" />
      {drops && <path d={drops} fill={color} />}
      {age < 12 && <path d={range(12).map((q) => { const a = (q / 12) * 6.28; const [c, s] = [Math.cos(a), Math.sin(a)]; const [p, k] = [EASE.out(age / 12), 1 - age / 12]; return `M${n1(c * (w + 5 + p * 7))} ${n1(s * (h + 5 + p * 7))}l${n1(c * 7 * k)} ${n1(s * 7 * k)}`; }).join("")} stroke={INK} strokeWidth="2" />}
    </g>
  );
};
/** The ring the object itself prints at the end; words run round it. */
const ArrivalRing: React.FC<{ id: string; age: number }> = ({ id, age }) => {
  const color = "#17894A";
  const bare = range(46).map((q) => { const [a, r] = [pick(q, "rgx") * 6.28, mix(76, 103, pick(q, "rgy"))]; return ellipse(100 + Math.cos(a) * r, 97 + Math.sin(a) * r, 0.6 + pick(q, "rgr") * 2.200, 0.5 + pick(q, "rgs") * 1.300); }).join("");
  const words = "ANGEKOMMEN  ★  ARRIVED  ★  ANGEKOMMEN  ★  ARRIVED  ★ ";
  return (
    <g opacity={(ramp(age, 0, 2) * mix(0.82, 1, 1 - ramp(age, 0, 40))).toFixed(2)}>
      <circle cx="100" cy="97" r="102" fill={color} fillOpacity="0.1" stroke={color} strokeWidth="4.500" /><circle cx="100" cy="97" r="97" fill="none" stroke={color} strokeWidth="1.400" /><circle cx="100" cy="97" r="78" fill="none" stroke={color} strokeWidth="2.200" />
      <path id={`${id}ring`} d="M100 180A83 83 0 1 1 100.100 180" fill="none" /><text fontFamily={FONT.display} fontWeight="700" fontSize="14.500" fill={color} textLength="516" lengthAdjust="spacing"><textPath href={`#${id}ring`}>{words}</textPath></text>
      <path d={range(24).map((i) => { const a = (i / 24) * 6.28; return `M${n1(100 + Math.cos(a) * 73)} ${n1(97 + Math.sin(a) * 73)}l${n1(Math.cos(a) * -(i % 2 ? 6 : 12))} ${n1(Math.sin(a) * -(i % 2 ? 6 : 12))}`; }).join("")} stroke={color} strokeWidth="2.200" />
      <path d={bare} fill="#F6EFF0" opacity="0.75" />
    </g>
  );
};
/** The ride. Everything that turns is worked out from the angle, so cloth, mirrors and stripes really go round the mast. */
const PANELS = 16;
const Carousel: React.FC<{ t: number; count: number; isLite: boolean }> = ({ t, count, isLite }) => {
  const turn = turnAt(t);
  const { r, y, tilt } = RIM;
  const seats = range(STAMPS).map((i) => ({ i, ...seatAt(i, t), isOn: t < timesOf(i).go }));
  const at = (a: number, radius: number, base: number) => `${n1(Math.cos(a) * radius)} ${n1(base + Math.sin(a) * radius * tilt)}`;
  // the half of the roof that faces us, cut at its outline
  const panels = range(PANELS).flatMap((i) => [0, 1].map((round) => { const from = ((turn + (i / PANELS) * 6.2832) % 6.2832) - round * 6.2832; return { i, from: Math.max(0, from), to: Math.min(Math.PI, from + 6.2832 / PANELS) }; })).filter((p) => p.to - p.from > 0.02);
  const roof = (isRed: boolean) => panels.filter((p) => (p.i % 2 === 0) === isRed).map((p) => `M0 ${y - 34}Q${n1(Math.cos(p.from) * r * 0.45)} ${y - 17} ${at(p.from, r + 6, y - 3)}A${r + 6} ${n1((r + 6) * tilt)} 0 0 1 ${at(p.to, r + 6, y - 3)}Q${n1(Math.cos(p.to) * r * 0.45)} ${y - 17} 0 ${y - 34}Z`).join("");
  const skirt = (isRed: boolean) => panels.filter((p) => (p.i % 2 === 0) === isRed).map((p) => { const m = (p.from + p.to) / 2; return `M${at(p.from, r + 6, y - 3)}A${r + 6} ${n1((r + 6) * tilt)} 0 0 1 ${at(p.to, r + 6, y - 3)}L${at(p.to, r + 6, y + 6)}Q${at(m, r + 6, y + 14)} ${at(p.from, r + 6, y + 6)}Z`; }).join("");
  const chains = (isNear: boolean) => seats.filter((s) => s.deep > 0 === isNear).map(({ rim, x, y: sy, isOn, lean }) => { const [c, s] = [Math.cos((lean * Math.PI) / 180), Math.sin((lean * Math.PI) / 180)]; const [w, h] = isOn ? [4, -2] : [2.500, 0]; return `M${n1(rim.x - 2)} ${n1(rim.y)}L${n1(x - w * c - h * s)} ${n1(sy - w * s + h * c)}M${n1(rim.x + 2)} ${n1(rim.y)}L${n1(x + w * c - h * s)} ${n1(sy + w * s + h * c)}`; }).join("");
  const riders = (isNear: boolean) => seats.filter((s) => s.isOn && s.deep > 0 === isNear).sort((p, q) => p.deep - q.deep).map(({ i, x, y: sy, lean, deep }) => <g key={i} transform={`translate(${n1(x)} ${n1(sy)}) rotate(${n1(lean)}) scale(${(0.86 + deep * 0.07).toFixed(3)}) translate(0 35)`}><SideStamp color={printOf(i).color} /></g>);
  const bulbs = range(PANELS).map((i) => ({ i, a: (turn + (i / PANELS) * 6.2832) % 6.2832 })).filter(({ a }) => Math.sin(a) > -0.05);
  const isLit = (i: number) => i % 8 < count;
  const stripes = range(13).map((i) => { const h = -20 - ((i * 11 + turn * 14) % 132); return `M-11 ${n1(h)}L11 ${n1(h - 9)}V${n1(h - 14)}L-11 ${n1(h - 5)}Z`; }).join("");
  const mirrors = range(6).map((i) => { const a = turn + (i / 6) * 6.2832; return Math.sin(a) > 0.1 ? `M${n1(Math.cos(a) * 15)} -88l${n1(6 * Math.sin(a))} 9l${n1(-6 * Math.sin(a))} 9l${n1(-6 * Math.sin(a))} -9Z` : ""; }).join("");
  return (
    <g stroke={INK} strokeWidth="2.200">
      <Shadow x={4} y={2} rx={72} ry={7} opacity={0.3} />
      {/* two steps, the boards of the edge painted in turns, name on the front */}
      <path d="M-66 -9V-1A66 10 0 0 0 66 -1V-9Z" fill="#B42C3A" /><path d={ellipse(0, -9, 66, 10)} fill="#F6E3BC" /><path d="M-46 -19V-10A46 7 0 0 0 46 -10V-19Z" fill="#2B5FC4" /><path d={ellipse(0, -19, 46, 7)} fill="#8FB4F2" />
      <path id="pack20ride" d="M-58 1.500Q0 15 58 1.500" fill="none" stroke="none" /><text textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="8.600" letterSpacing="0.900" fill="#FFE9A8" stroke="none"><textPath href="#pack20ride" startOffset="50%">STEMPELKARUSSELL</textPath></text>
      {riders(false)}
      <path d={chains(false)} stroke="#5B678A" strokeWidth="1" />
      {/* mast */}
      <path d="M-11 -18V-150H11V-18Z" fill="#FFF3D6" /><path d={stripes} fill="#E0483F" stroke="none" /><path d="M5 -18V-150H11V-18Z" fill={INK} stroke="none" opacity="0.16" /><path d="M-11 -18V-150M11 -18V-150" />
      <path d="M-17 -64H17V-96H-17Z" fill="#2B5FC4" /><path d={mirrors} fill="#DFF3FF" strokeWidth="1.200" /><path d="M-19 -61.500H19M-19 -98H19" stroke="#F2C14B" strokeWidth="3.500" /><path d="M-19 -59.500H19M-19 -63.500H19M-19 -96H19M-19 -100H19" strokeWidth="1" />
      {/* roof: the dark inside, then the cloth */}
      <path d={ellipse(0, y - 3, r + 6, (r + 6) * tilt)} fill="#5A1F33" /><path d={ellipse(0, y - 2, r, r * tilt)} fill="none" stroke="#F2C14B" strokeWidth="1.500" />
      <path d={chains(true)} stroke={INK} strokeWidth="1.200" />
      <path d={skirt(true)} fill="#C93A3A" strokeWidth="1.500" /><path d={skirt(false)} fill="#FFF3D6" strokeWidth="1.500" />
      <path d={roof(true)} fill="#E0483F" strokeWidth="1.500" /><path d={roof(false)} fill="#FFF8E6" strokeWidth="1.500" /><path d={`M0 ${y - 34}Q${r * 0.45} ${y - 17} ${r + 6} ${y - 3}Q20 ${y + 7} 12 ${y + 6}Q14 ${y - 17} 0 ${y - 34}Z`} fill={INK} stroke="none" opacity="0.13" />
      {/* a lamp goes on for every print */}
      {!isLite && <path d={bulbs.filter(({ i }) => isLit(i)).map(({ a }) => ellipse(Math.cos(a) * (r + 6), y - 3 + Math.sin(a) * (r + 6) * tilt, 5.500)).join("")} fill="#FFD95A" stroke="none" opacity="0.4" />}
      <path d={bulbs.filter(({ i }) => !isLit(i)).map(({ a }) => ellipse(Math.cos(a) * (r + 6), y - 3 + Math.sin(a) * (r + 6) * tilt, 2.600)).join("")} fill="#8B93B5" strokeWidth="1.200" /><path d={bulbs.filter(({ i }) => isLit(i)).map(({ a }) => ellipse(Math.cos(a) * (r + 6), y - 3 + Math.sin(a) * (r + 6) * tilt, 2.800)).join("")} fill="#FFF2A8" strokeWidth="1.200" />
      <path d={`M0 ${y - 34}V${y - 45}`} strokeWidth="2.600" /><path d={ellipse(0, y - 35, 4.500)} fill="#F2C14B" /><path d={`M0 ${y - 45}q8 ${n1(-2 + Math.sin(t * 0.5) * 2)} 9 1t9 ${n1(Math.sin(t * 0.5 - 1) * 2)}l-3 4l3 4q-5 ${n1(-1 + Math.sin(t * 0.5 - 1) * 2)} -9 0t-9 1Z`} fill="#FFC53D" strokeWidth="1.500" />
      {riders(true)}
    </g>
  );
};
/** The ink pad as a trampoline: tin on coil springs, felt that gives way, lid with its label. */
const InkPad: React.FC<{ t: number }> = ({ t }) => {
  const press = padAt(t);
  const dip = Math.max(0, press);
  const last = range(STAMPS).filter((i) => t > timesOf(i).pad).sort((p, q) => timesOf(q).pad - timesOf(p).pad)[0];
  const age = last === undefined ? 99 : t - timesOf(last).pad;
  const { half, y } = PAD;
  const lid = swing(t - (last === undefined ? 1e6 : timesOf(last).pad), 3, 0.7, 0.1);
  const [felt, ink] = ["#4B53C6", "#2D3290"];
  const spring = (x: number) => `M${x - 6} 0${range(5).map((i) => `L${x + (i % 2 ? -6 : 6)} ${n1(-((i + 0.5) / 5) * (12 - press * 0.55))}`).join("")}L${x - 6} ${n1(-12 + press * 0.55)}`;
  const down = press * 0.55;
  return (
    <g stroke={INK} strokeWidth="2.200">
      <Shadow x={4} y={1} rx={68} ry={6} opacity={0.3} />
      <path d={spring(-42) + spring(42)} fill="none" strokeWidth="5" /><path d={spring(-42) + spring(42)} fill="none" stroke="#C9D3E6" strokeWidth="2" />
      <g transform={`translate(0 ${n1(down)})`}>
        {/* open lid behind, it rattles on its hinge */}
        <g transform={`translate(0 -40) scale(1 ${(1 + lid * 0.012).toFixed(4)}) rotate(${n1(lid * 0.25)})`}>
          <path d="M-50 3L-54 -34Q-54 -50 -36 -50H36Q54 -50 54 -34L50 3Z" fill="#C8383B" /><path d="M-44 -1L-47.500 -32Q-47.500 -44 -34 -44H34Q47.500 -44 47.500 -32L44 -1Z" fill="#E9584E" strokeWidth="1.300" /><path d="M-41.500 -4L-44 -31Q-44 -40.500 -33 -40.500H33Q44 -40.500 44 -31L41.500 -4Z" fill="none" stroke="#FFD98A" strokeWidth="1.600" />
          <path d="M-39 -9q-1 -9 6 -9M39 -9q1 -9 -6 -9M-41 -28q0 -9 9 -9M41 -28q0 -9 -9 -9" fill="none" stroke="#FFD98A" strokeWidth="1.800" /><path d={ellipse(0, -22, 36, 12.500)} fill="#FFF3D6" strokeWidth="1.700" /><path d={ellipse(0, -22, 33, 10)} fill="none" stroke="#C8383B" strokeWidth="0.900" />
          <text y="-18.700" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="9.600" letterSpacing="0.300" fill={INK} stroke="none">STEMPELKISSEN</text><path d="M-50 -30Q-50 -46 -36 -46.500H-20" fill="none" stroke="#fff" strokeWidth="2.200" opacity="0.7" /><path d="M-40 1h8v5h-8ZM32 1h8v5h-8Z" fill="#F2C14B" strokeWidth="1.300" />
        </g>
        {/* tin and felt; the felt is a dish while somebody stands on it */}
        <path d="M-60 -29L-50 -41H50L60 -29V-13Q60 -10 57 -10H-57Q-60 -10 -60 -13Z" fill="#F07A68" /><path d="M-60 -29H60V-13Q60 -10 57 -10H-57Q-60 -10 -60 -13Z" fill="#C8383B" /><path d="M-55 -25H40" stroke="#FF9A88" strokeWidth="2" /><path d="M-54 -15H54" stroke="#FFD98A" strokeWidth="1.500" /><path d="M-8 -30h16v9q0 3 -3 3h-10q-3 0 -3 -3Z" fill="#F2C14B" strokeWidth="1.500" /><path d="M20 -29H60V-13Q60 -10 57 -10H28Z" fill={INK} stroke="none" opacity="0.12" />
        <path d={`M-53 -30.500L-45.500 -39H45.500L53 -30.500Z`} fill={felt} strokeWidth="1.500" /><path d={`M${-half} ${y - 1}Q${-half * 0.5} ${n1(y - 1 + dip * 0.4)} 0 ${n1(y + dip * 0.55)}T${half} ${y - 1}Q24 ${n1(y - 6)} 0 ${n1(y - 5.500)}T${-half} ${y - 1}Z`} fill={ink} stroke="none" opacity={(0.25 + Math.min(0.6, dip * 0.09)).toFixed(2)} />
        <path d={range(14).map((i) => `M${n1(-40 + (i % 7) * 13 + (i > 6 ? 4 : 0))} ${i > 6 ? -36.500 : -33.200}h1.500`).join("")} stroke="#7F87EE" strokeWidth="1.500" />
      </g>
      {/* ink that splashes up, and falls back */}
      {age < 24 && last !== undefined && <path d={range(11).map((q) => { const a = mix(-1, 1, q / 10); const x = a * 46 * (1 - Math.exp(-age / 9)) + (pick(q, `pd${last}`) - 0.5) * 10; const v = 5.200 + pick(q, `pv${last}`) * 3.200 - Math.abs(a) * 2; const h = v * age - 0.6 * age * age; return h > -2 ? ellipse(x, -33 - h, 1.300 + pick(q, `pr${last}`) * 1.700) : ""; }).join("")} fill={felt} strokeWidth="1.100" />}
    </g>
  );
};
/** Fairground in the back: a wheel that turns, tents, strings of lamps that swing in the wind of the ride. */
const Fairground: React.FC<{ land: Land; t: number; storm: number }> = ({ land: { left, right, ground, isShort, size }, t, storm }) => {
  const wheel = isShort ? { x: 100, y: ground - 78 * size, r: 44 } : { x: 330, y: ground - 84, r: 48 };
  const turn = t * 0.012;
  const cabins = range(10).map((i) => { const a = turn + (i / 10) * 6.2832; return [wheel.x + Math.cos(a) * wheel.r, wheel.y + Math.sin(a) * wheel.r] as const; });
  const tents = range(Math.ceil((right - left) / 58) + 1).map((i) => ({ i, x: left - 10 + i * 58 + pick(i, "tnx") * 14, w: 19 + pick(i, "tnw") * 8, h: 21 + pick(i, "tnh") * 9 }));
  return (
    <>
      <g opacity="0.92">
        <path d={`M${n1(wheel.x)} ${n1(wheel.y)}L${n1(wheel.x - 25)} ${n1(ground)}M${n1(wheel.x)} ${n1(wheel.y)}L${n1(wheel.x + 25)} ${n1(ground)}`} stroke="#3E3F80" strokeWidth="4.500" />
        <path d={ellipse(wheel.x, wheel.y, wheel.r) + ellipse(wheel.x, wheel.y, wheel.r - 5)} fill="none" stroke="#7C78C4" strokeWidth="1.700" /><path d={cabins.map(([x, y]) => `M${n1(wheel.x)} ${n1(wheel.y)}L${n1(x)} ${n1(y)}`).join("")} stroke="#7C78C4" strokeWidth="1.100" />
        {["#F08A5D", "#6FC3D8", "#F2C14B"].map((c, k) => <path key={c} d={cabins.filter((_, i) => i % 3 === k).map(([x, y]) => `M${n1(x - 5)} ${n1(y + 2)}h10v4q0 4 -5 4t-5 -4ZM${n1(x - 5.500)} ${n1(y + 1)}q5.500 -6 11 0Z`).join("")} fill={c} />)}
        <path d={range(20).map((i) => { const a = turn + (i / 20) * 6.2832; return ellipse(wheel.x + Math.cos(a) * wheel.r, wheel.y + Math.sin(a) * wheel.r, 1.300); }).join("") + ellipse(wheel.x, wheel.y, 4)} fill="#FFE9A8" />
      </g>
      {["#4A4A96", "#6A4E9C"].map((c, k) => <path key={c} d={tents.filter((q) => q.i % 2 === k).map(({ x, w, h }) => `M${n1(x - w * 0.86)} ${n1(ground)}V${n1(ground - h * 0.62)}L${n1(x - w)} ${n1(ground - h * 0.68)}Q${n1(x - w * 0.2)} ${n1(ground - h)} ${n1(x)} ${n1(ground - h * 1.6)}Q${n1(x + w * 0.2)} ${n1(ground - h)} ${n1(x + w)} ${n1(ground - h * 0.68)}L${n1(x + w * 0.86)} ${n1(ground - h * 0.62)}V${n1(ground)}Z`).join("")} fill={c} />)}
      <path d={tents.map(({ x, w, h }) => `M${n1(x - w * 0.3)} ${n1(ground)}Q${n1(x)} ${n1(ground - h * 0.75)} ${n1(x + w * 0.3)} ${n1(ground)}Z`).join("")} fill="#FFC768" /><path d={tents.map(({ x, h }) => `M${n1(x)} ${n1(ground - h * 1.6)}v-6l${n1(7 + Math.sin(t * 0.4 + x) * 1.200)} ${n1(2.500 - storm * 1.500)}l-7 2.500`).join("")} fill="#F08A5D" stroke="#3E3F80" strokeWidth="0.800" />
    </>
  );
};
/** Rubber stamps ride a chairoplane, let go, get ink on the pad and print a wreath round the object; the last print is its own. */
const StampBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const land = landOf(zone, W, H);
  const { a, b, left, right, ground, size, isShort, top } = land;
  const all = range(STAMPS);
  const flying = all.map((i) => flyingAt(land, i, t)).filter((f): f is Flying => f !== null).sort((p, q) => p.near - q.near || p.y - q.y);
  const count = all.filter((i) => t >= timesOf(i).hit).length;
  const storm = ramp(swingOutAt(t), 0.1, 0.9);
  const rise = (1 - arrive(t, 0, 20)) * 70;
  const thud = swing(t - LANDED, 2.200, 0.9, 0.14);
  // a string of lamps from the ride to the lid
  const string = { from: [a + 52 * size, ground - 150 * size], to: [b + (isShort ? 92 : 80) * size, ground - 158 * size] } as const;
  const hang = (q: number) => [mix(string.from[0], string.to[0], q), mix(string.from[1], string.to[1], q) + 4 * q * (1 - q) * (14 + Math.sin(t * 0.13) * 2 + thud * 2)] as const;
  // tickets in the wind of the ride
  const scraps = storm > 0.05 && !isLite ? range(16).map((i) => { const age = (t * (1 + pick(i, "scv") * 0.5) + i * 23) % 90; const angle = age * 0.16 + i * 2.4; const r = 52 + age * 0.42; const [x, y] = [a + Math.cos(angle) * r * size, ground - (20 + age * 1.150) * size + Math.sin(angle) * r * 0.2]; const s = Math.sin(age * 0.35 + i); return y > top + 10 && x > left - 10 ? `M${n1(x - 3)} ${n1(y - 2 * s)}l6 ${n1(s)}l${n1(-1.500 * s)} ${n1(4 * s)}l-6 ${n1(-s)}Z` : ""; }).join("") : "";
  const night = isShort ? ["#A9A3E0", "#6C66BC", "#5458A8", "#7F62AE", "#D9869B"] : ["#E4E0F6", "#D5D0F0", "#C9B8E0", "#EBC3CC"];
  return (
    <Full opacity={seen * ramp(t, 0, 10)}>
      <g transform={land.place}>
        <Sky id={id} land={land} colors={night} />
        {isShort && <path d={range(isLite ? 14 : 30).map((i) => { const [x, y, r] = [mix(left, right, pick(i, "sst")), mix(top + 22, ground - 70, pick(i, "ssy")), 0.6 + pick(i, "ssr") * 1.100]; return `M${n1(x - r)} ${n1(y)}L${n1(x)} ${n1(y - r)}L${n1(x + r)} ${n1(y)}L${n1(x)} ${n1(y + r)}Z`; }).join("")} fill="#FFF3C9" />}
        <g transform={`translate(0 ${n1(rise * 0.5)})`}><Fairground land={land} t={t} storm={storm} /></g>
        {all.map((i) => t >= timesOf(i).hit && <Imprint key={i} id={id} i={i} age={t - timesOf(i).hit} />)}
        {t >= LANDED && <ArrivalRing id={id} age={t - LANDED} />}
        <g transform={`translate(0 ${n1(rise + thud)})`}>
          <Ground id={id} land={land} color={isShort ? "#4E7A58" : "#7FA873"} edge="#33573F" />
          <path d={range(isShort ? 22 : 44).map((i) => { const n = isShort ? 22 : 44; const x = mix(left, right, (i + pick(i, "tkx")) / n); const y = ground + 4 + pick(i, "tky") * (isShort ? 18 : 6); return `M${n1(x)} ${n1(y)}l5 ${n1(pick(i, "tka") * 2 - 1)}l-.6 2.600l-5 ${n1(1 - pick(i, "tka") * 2)}Z`; }).join("")} fill="#F6E3BC" opacity="0.8" />
          <path d={open(range(15).map((i) => hang(i / 14)))} fill="none" stroke={INK} strokeWidth="1.400" />
          {["#FF7A6B", "#FFD95A", "#7BE0C3"].map((c, k) => <path key={c} d={range(13).filter((i) => i % 3 === k).map((i) => { const [x, y] = hang((i + 1) / 14); return ellipse(x, y + 4, 2.600, 3.200); }).join("")} fill={c} stroke={INK} strokeWidth="1.100" />)}
          <g transform={`translate(${n1(a)} ${n1(ground)}) scale(${size.toFixed(3)})`}><Carousel t={t} count={count} isLite={isLite} /></g>
          <g transform={`translate(${n1(b)} ${n1(ground)}) scale(${size.toFixed(3)})`}><InkPad t={t} /></g>
          {scraps && <path d={scraps} fill="#FFF8E6" stroke={INK} strokeWidth="0.900" opacity={storm.toFixed(2)} />}
        </g>
        {flying.map((f) => {
          const print = printOf(f.i);
          return (
            <g key={f.i} transform={`translate(${n1(f.x)} ${n1(f.y)}) rotate(${n1(f.turn)}) scale(${(f.big * (1 + f.squash * 0.6)).toFixed(3)} ${(f.big * (1 - f.squash)).toFixed(3)})`}>
              {f.face === "top" ? <g transform={`scale(1 ${f.flat.toFixed(3)})`}><TopStamp print={print} lift={f.lift} /></g> : <g transform={`translate(0 ${n1(f.lift * 17 * f.flat)}) scale(1 ${f.flat.toFixed(3)})`}><SideStamp color={print.color} /></g>}
            </g>
          );
        })}
      </g>
    </Full>
  );
};
/** The object ducks, jumps and lands: dust and drops of green ink fly out at its foot. */
const StampFront: React.FC<ObjectFx> = ({ size, duration, room = 52, ...fx }) => {
  const id = cleanId(useId());
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { y, squash, stretch } = objectAt(t, room);
  const age = t - LANDED;
  // every print near it gives it a small push
  const push = range(STAMPS).reduce((sum, i) => sum + swing(t - timesOf(i).hit, printOf(i).x < 100 ? 1.300 : -1.300, 0.8, 0.14), 0);
  const drops = age > 0 && age < 34 ? range(22).map((i) => { const side = i % 2 ? 1 : -1; const [vx, vy] = [side * mix(1.200, 4.600, pick(i, "ajx")), mix(1.500, 5.600, pick(i, "ajy"))]; const h = vy * age - 0.21 * age * age; return h > -7 ? ellipse(100 + side * 34 + (vx * (1 - Math.exp(-age * 0.05))) / 0.05, 188 - h, mix(1, 3, pick(i, "ajr"))) : ""; }).join("") : "";
  const puff = age > 0 && age < 26 ? range(10).map((i) => { const side = i % 2 ? 1 : -1; const q = 1 - Math.exp(-age / 7); return ellipse(100 + side * (30 + (24 + pick(i, "pfx") * 40) * q), 189 - pick(i, "pfy") * 9 * q, (3 + pick(i, "pfr") * 5) * Math.min(1, age / 5)); }).join("") : "";
  return (
    <>
      <MoveObject id={id} size={size} y={y} turn={push} scale={`${(1 + squash * 0.7 - stretch).toFixed(4)} ${(1 - squash + stretch).toFixed(4)}`} />
      <OnObject size={size} opacity={seen}>
        {puff && <path d={puff} fill="#F4EFF7" stroke="#A79DB5" strokeWidth="1.300" opacity={(1 - age / 26).toFixed(2)} />}{drops && <path d={drops} fill="#17894A" stroke={INK} strokeWidth="0.900" />}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ folderFan */
const FOLDERS = [
  { face: "#2F74E0", back: "#1C4FA8", barb: "#7FB2FF" }, { face: "#1FA08F", back: "#12695F", barb: "#7CE0CE" }, { face: "#7B55CF", back: "#4F3394", barb: "#C0A5FF" }, { face: "#35A354", back: "#1F6E38", barb: "#93E0A2" },
] as const;
const TABS = ["DRIVING", "FIRST AID", "ENGLISH", "INTERNSHIP", "TEAMWORK", "B.SC.", "CV", "DEUTSCH B1", "M.A.", "PYTHON", "REFERENCE", "TRAINING", "HOBBIES"];
const DOT_COLORS = ["#F2B632", "#E5533D", "#2F74E0", "#35A354"];
/** How long feather `i` may be: the fan is an ellipse that fits the page. */
const reachOf = (angle: number, wide: number, high: number) => 1 / Math.hypot(Math.sin(angle) / wide, Math.max(0.12, Math.cos(angle)) / high);
/** One feather, root at 0 0, pointing up: a folder with a sheet in it, its tab, barbs, and an eye made of rings and paper. */
const Feather: React.FC<{ i: number; long: number; wide: number; shake: number; isLite: boolean }> = ({ i, long, wide, shake, isLite }) => {
  const c = FOLDERS[i % FOLDERS.length];
  const [w, y] = [wide / 2, -long];
  const low = y + Math.min(long * 0.62, wide * 2.1);
  const eye = y + wide * 0.72;
  const r = wide * 0.27;
  const tab = i % 2 ? -w + 2 : -w * 0.05;
  const body = (dy: number, k = 1) => `M-3 0L${n1(-w * k)} ${n1(low)}V${n1(y + 5 + dy)}Q${n1(-w * k)} ${n1(y + dy)} ${n1(-w * k + 5)} ${n1(y + dy)}H${n1(w * k - 5)}Q${n1(w * k)} ${n1(y + dy)} ${n1(w * k)} ${n1(y + 5 + dy)}V${n1(low)}L3 0Z`;
  return (
    <>
      <path d={`${body(0)}M${n1(tab)} ${n1(y + 1)}l3 -11h${n1(w - 5)}l3 11Z`} fill={c.back} stroke={INK} strokeWidth="2.200" />
      <text x={n1(tab + w / 2 + 0.500)} y={n1(y - 1.800)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="7.400" textLength={TABS[i].length > 5 ? n1(w - 1.500) : undefined} lengthAdjust="spacingAndGlyphs" fill="#fff">{TABS[i]}</text>
      <g transform={`translate(${n1(shake * 1.300)} ${n1(-2 + shake * 0.8)}) rotate(${n1(shake * 1.100)})`}><path d={`M${n1(-w + 4)} ${n1(y + 26)}V${n1(y + 3)}H${n1(w - 4)}V${n1(y + 26)}Z`} fill="#FFFDF6" stroke={INK} strokeWidth="1.300" /><path d={`M${n1(-w + 8)} ${n1(y + 7)}h${n1(w * 1.1)}`} stroke={c.face} strokeWidth="2" /></g>
      <path d={body(10, 0.97)} fill={c.face} stroke={INK} strokeWidth="1.700" />
      {!isLite && <path d={range(7).map((q) => { const py = mix(low + 6, -26, q / 6); const pw = mix(w * 0.8, 5, (py - low) / (0 - low)); return `M${n1(-pw)} ${n1(py - 7)}L0 ${n1(py)}L${n1(pw)} ${n1(py - 7)}`; }).join("")} fill="none" stroke={c.barb} strokeWidth="1.400" opacity="0.75" />}
      <path d={`M0 -8V${n1(eye + r)}`} stroke="#F2C14B" strokeWidth="2.200" />
      <path d={ellipse(0, eye, r * 1.28, r * 1.42)} fill="#F2B632" stroke={INK} strokeWidth="1.400" /><path d={ellipse(0, eye, r, r * 1.1)} fill="#27C3C0" /><path d={HEART_PATH(0, eye + r * 0.12, r * 0.62)} fill="#172A6E" /><path d={ellipse(-r * 0.5, eye - r * 0.6, r * 0.2)} fill="#fff" />
    </>
  );
};
const degrees = (a: number) => n1((a * 180) / Math.PI);
const dotPaths = (dots: Dot[]) => DOT_COLORS.map((color, tone) => ({ color, d: dots.filter((d) => d.tone === tone).map(({ x, y, r, turn }) => ellipse(x, y, r, Math.max(0.5, Math.abs(Math.cos(turn)) * r))).join("") }));
const Dots: React.FC<{ dots: Dot[] }> = ({ dots }) => <>{dotPaths(dots).map(({ color, d }) => d && <path key={color} d={d} fill={color} stroke={INK} strokeWidth="0.800" />)}</>;
/** The bird: a ring binder for a body (marbled back, label, hole for a finger), neck of blue scales, a pencil for a beak, pins for a crown. */
const Peacock: React.FC<{ t: number; walk: ReturnType<typeof walkAt>; isLite: boolean }> = ({ t, walk, isLite }) => {
  const { legs, nod, bob } = walk;
  const train = trainAt(t);
  const open = openAt(t);
  const feathers = range(FEATHERS).map((i) => { const own = featherAt(i, t); return { i, turn: train + own, long: mix(104, reachOf(own, 88, 118), ramp(open, 0.05, 0.6)) }; });
  const proud = ramp(t, SHOW.lift, SHOW.open);
  const strut = Math.sin(t * 0.12) * 2 * ramp(open, 0.5, 1);
  const [hx, hy] = [31 + nod + proud * -3, -93 - proud * 5];
  const neck = `M13 -46C22 -58 14 -70 ${n1(hx - 11)} ${n1(hy + 12)}Q${n1(hx - 6)} ${n1(hy + 2)} ${n1(hx)} ${n1(hy)}`;
  const bird = `translate(0 ${n1(-bob)})`;
  return (
    <g stroke={INK} strokeWidth="2">
      <Shadow x={0} rx={34} ry={4} opacity={0.24} />
      {/* train: sorted as a real one, the middle feathers lie on top */}
      <g transform={`${bird} translate(-6 -44)`}>
        {[...feathers].sort((p, q) => Math.abs(q.i - 6) - Math.abs(p.i - 6) || p.i - q.i).map(({ i, turn, long }) => {
          const c = FOLDERS[i % FOLDERS.length];
          const y = -long;
          return (
            <g key={i} transform={`rotate(${degrees(turn)})`}>
              <path d={`M-2 0L-11 ${n1(y + 46)}V${n1(y + 3)}q0 -3 3 -3h2l2 -5h9l2 5q2 0 2 3V${n1(y + 46)}L2 0Z`} fill={c.face} strokeWidth="1.500" /><path d={`M3 -6L10 ${n1(y + 46)}V${n1(y + 6)}H6V${n1(y + 46)}Z`} fill={c.back} stroke="none" opacity="0.6" />
              {!isLite && <path d={range(5).map((q) => { const py = mix(y + 42, -18, q / 4); const pw = mix(8, 2.500, q / 4); return `M${n1(-pw)} ${n1(py - 4)}L0 ${n1(py)}L${n1(pw)} ${n1(py - 4)}`; }).join("")} fill="none" stroke={c.barb} strokeWidth="1.100" />}
              <path d={ellipse(0, y + 17, 7.200, 8.400)} fill="#F2B632" strokeWidth="1.100" /><path d={ellipse(0, y + 17.500, 5, 6)} fill="#27C3C0" stroke="none" /><path d={HEART_PATH(0, y + 18.500, 3.200)} fill="#172A6E" stroke="none" />
            </g>
          );
        })}
      </g>
      {/* legs are bent paper clips */}
      {legs.map((l, i) => { const d = `M${i ? 6 : -4} -20L${n1((i ? 6 : -4) * 0.4 + l.x * 0.5 - 4)} ${n1(-10 - l.up * 0.6)}L${n1(l.x)} ${n1(-l.up - 1)}M${n1(l.x - 4)} ${n1(-l.up - 1)}h11M${n1(l.x)} ${n1(-l.up - 1)}l6 -3.500`; return <g key={i} fill="none"><path d={d} strokeWidth="4.400" /><path d={d} stroke={i ? "#D5DEEC" : "#9FAECB"} strokeWidth="1.900" /></g>; })}
      <g transform={`${bird} rotate(${n1(strut)} 0 -18)`}>
        <g transform="rotate(-14 0 -36)">
          <path d="M-17 -60H13L19 -55V-13L13 -16H-17Z" fill="#23304F" /><path d="M-17 -60H13V-16H-17Z" fill="#5C6B8C" />
          <path d="M-15 -52q5 -5 9 0t8 -3q5 2 9 0M-15 -44q6 5 10 0t9 2l7 -2M-15 -24q5 -4 9 1t9 -2q4 -2 8 1M-15 -19q8 4 12 0t14 1" fill="none" stroke="#2C3A5C" strokeWidth="2.200" /><path d="M-14 -56q8 4 14 0t11 1M-14 -48q7 -3 12 1t13 -2M-14 -21.500q7 3 12 -1t13 1" fill="none" stroke="#C9D3E6" strokeWidth="1.300" />
          <path d="M-11 -50H7V-32H-11Z" fill="#FFFDF6" strokeWidth="1.300" /><text x="-2" y="-42.500" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="7.500" fill={INK} stroke="none">PFAU</text><path d="M-8 -39H4M-8 -35.500H1" stroke="#8C9AB8" strokeWidth="1.200" />
          <circle cx="-2" cy="-25" r="5" fill="#C9D3E6" /><circle cx="-2" cy="-25" r="3" fill="#131C33" strokeWidth="1" /><path d="M-17 -18.500H13M-17 -57.500H13" stroke="#C9D3E6" strokeWidth="1.700" />
        </g>
        <path d={neck} fill="none" strokeWidth="17" /><path d={neck} fill="none" stroke="#2A62D8" strokeWidth="13" /><path d={neck} fill="none" stroke="#5E93FF" strokeWidth="4" transform="translate(-3 -1)" /><path d={neck} fill="none" stroke="#17409E" strokeWidth="2.600" strokeDasharray="1.500 5" transform="translate(3 1)" />
        <g transform={`translate(${n1(hx)} ${n1(hy)}) rotate(${n1(-nod * 1.200 - proud * 6 + Math.sin(t * 0.07) * 3 * ramp(open, 0.6, 1))})`}>
          <path d="M-3 -6L-9 -20M0 -7L-3.500 -23M3 -7L2.500 -24M6 -6L8.500 -22" strokeWidth="1.500" />{[[-9, -20], [-3.500, -23], [2.500, -24], [8.500, -22]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="3" fill={DOT_COLORS[k]} strokeWidth="1.300" />)}
          <path d="M8 -4L21 0.500L8 4.500Z" fill="#F2C98F" strokeWidth="1.600" /><path d="M16.500 -1.200L21 0.500L16.500 2.200Z" fill={INK} strokeWidth="1" /><ellipse cx="1" cy="0" rx="10" ry="8.600" fill="#2A62D8" /><path d="M-4 -3.500Q2 -7.500 8 -3.500M-3 4Q3 6.500 8 3" fill="none" stroke="#fff" strokeWidth="2.600" /><circle cx="3.500" cy="0" r="2.500" fill={INK} stroke="none" /><circle cx="4.200" cy="-0.900" r="0.900" fill="#fff" stroke="none" />
        </g>
      </g>
    </g>
  );
};
/** The hen: a small brown card box. First the dots on the ground are more interesting than he is. */
const Hen: React.FC<{ t: number }> = ({ t }) => {
  const { peck, look, open, hop } = henAt(t);
  const [hx, hy] = [mix(-21, -20, peck), mix(mix(-40, -46, look), -5, peck)];
  const neck = `M-8 -27Q-20 -30 ${n1(hx)} ${n1(hy)}`;
  const face = mix(1, -1, peck);
  const heart = ramp(t, SHOW.answer + 6, SHOW.answer + 20);
  return (
    <g stroke={INK} strokeWidth="1.900" transform={`translate(0 ${n1(-hop)})`}>
      <Shadow x={0} y={1 + hop} rx={22} ry={3} opacity={0.24} />
      {range(7).map((i) => <g key={i} transform={`translate(5 -22) rotate(${n1(mix(100, (i - 3) * 27, open))})`}><path d="M-2 0L-7 -30V-40H7V-30L2 0Z" fill={i % 2 ? "#E8C28C" : "#C98F55"} strokeWidth="1.400" /><path d={ellipse(0, -33, 3.200)} fill="#F6E3BC" strokeWidth="1" /><path d={HEART_PATH(0, -32.700, 1.700)} fill="#E5533D" stroke="none" /></g>)}
      <path d="M-4 -11L-6 0M4 -11L4 0M-10 0h8M0 0h8" strokeWidth="2" />
      <path d="M-14 -30H12L16 -26V-10H-14Z" fill="#7A4B28" /><path d="M-14 -30H12V-10H-14Z" fill="#B47A47" /><path d="M-10 -26H8V-18H-10Z" fill="#FFF3D6" strokeWidth="1.200" /><path d="M-7 -22H4" stroke="#8C6A48" strokeWidth="1.300" /><path d="M-4 -14.500h6" strokeWidth="2.200" />
      <path d={neck} fill="none" strokeWidth="9.500" /><path d={neck} fill="none" stroke="#B47A47" strokeWidth="6" />
      <g transform={`translate(${n1(hx)} ${n1(hy)}) rotate(${n1(peck * -52 + look * 6 - Math.sin(ramp(t, SHOW.look + 14, SHOW.look + 30) * 3.14) * 14)})`}><path d="M-1 -5L-3 -12M2 -5L3 -12" strokeWidth="1.300" /><circle cx="-3" cy="-12" r="2" fill="#F2B632" strokeWidth="1" /><circle cx="3" cy="-12" r="2" fill="#E5533D" strokeWidth="1" /><path d="M-5 -2.500L-13 0.500L-5 3Z" fill="#F2C98F" strokeWidth="1.300" /><ellipse cx="0" cy="0" rx="7" ry="6.200" fill="#C98F55" /><circle cx="-2" cy="-0.700" r={n1(1.500 + look * 0.5 * Math.max(0, face))} fill={INK} stroke="none" /></g>
      {heart > 0 && <g transform={`translate(${n1(-16 + Math.sin(t * 0.12) * 2)} ${n1(-66 - heart * 8 + Math.sin(t * 0.1) * 1.500)}) scale(${EASE.outBack(heart).toFixed(3)}) rotate(-8)`}><path d="M-11 -11H11V7L7 11H-11Z" fill="#FFE04A" strokeWidth="1.700" /><path d="M11 7H7V11Z" fill="#D9A915" strokeWidth="1.300" /><path d={HEART_PATH(0, 1, 6)} fill="#E5533D" strokeWidth="1.300" /></g>}
    </g>
  );
};
/** The fountain: a stone bowl, and in it a hole punch that throws up its dots with every stroke. */
const PunchFountain: React.FC<{ t: number; high: number; isLite: boolean }> = ({ t, high, isLite }) => {
  const press = leverAt(t);
  const lever = -20 + press * 15;
  const heap = range(34).map((i) => ({ x: mix(-42, 42, pick(i, "hpx")), y: -21.500 - pick(i, "hpy") * 5 * (1 - Math.abs(pick(i, "hpx") * 2 - 1)), r: 2, turn: pick(i, "hpt") * 1.200, tone: i % 4 }));
  return (
    <g stroke={INK} strokeWidth="2">
      <Shadow x={4} rx={58} ry={5} opacity={0.24} />
      <path d="M-22 0L-13 -14H13L22 0Z" fill="#D8D3C8" /><path d="M4 0L6 -14H13L22 0Z" fill="#A8A294" stroke="none" opacity="0.7" />
      {/* the punch stands behind the rim of the bowl */}
      <path d="M-30 -20H30V-27H-30Z" fill="#33415F" /><path d="M-24 -27H26V-32H-24Z" fill="#C9D3E6" /><path d="M-16 -32v-14h5v14M11 -32v-14h5v14" fill="#9FAECB" /><path d={`M-20 ${n1(-44 + press * 3)}h40v6h-40Z`} fill="#33415F" />
      <g transform={`translate(22 -45) rotate(${n1(-lever * -0.5)})`}><path d="M5 5L-44 -9Q-52 -11 -52 -5T-44 2L5 8Z" fill="#E5533D" /><path d="M-46 -6L-6 4" stroke="#FFB4A2" strokeWidth="2.200" /><circle r="4.500" cx="1" cy="4" fill="#C9D3E6" strokeWidth="1.500" /></g>
      <Dots dots={dotsAt(t, isLite ? 7 : 13, high).map((d) => ({ ...d, y: d.y - 50 }))} />
      <Dots dots={heap} />
      <path d="M-54 -23Q-48 -10 -20 -9H20Q48 -10 54 -23Z" fill="#EDE8DC" /><path d="M20 -9Q48 -10 54 -23H40Q34 -14 8 -9Z" fill="#B9B3A4" stroke="none" opacity="0.75" /><path d="M-57 -26H57V-20H-57Z" fill="#FBF8F0" /><path d={range(7).map((i) => `M${-30 + i * 10} -18q-1 5 2 8`).join("")} fill="none" stroke="#B9B3A4" strokeWidth="1.500" />
    </g>
  );
};
/** The palace is a filing cabinet: every window a drawer with its label and handle. Clouds, hedges cut to cones and balls. */
const Palace: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => {
  const cols = range(11).map((i) => -80 + i * 16);
  const isMiddle = (i: number) => i > 3 && i < 7;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`} stroke="#8E7B5A" strokeWidth="1.200">
      <path d="M-92 0V-46H92V0Z" fill="#F7DE9C" /><path d="M-96 -46L-84 -68H84L96 -46Z" fill="#C9796A" /><path d="M-32 0V-62H32V0Z" fill="#FBE8B4" /><path d="M-36 -62L0 -80L36 -62Z" fill="#FBE8B4" /><path d={ellipse(0, -68, 5)} fill="#fff" /><path d="M0 -71v3l2 1.500" strokeWidth="1" />
      <path d={range(6).map((i) => box(-74 + i * 26 + (i > 2 ? 14 : 0), -63, 6, 8)).join("")} fill="#FBE8B4" />
      <path d={cols.flatMap((c, i) => [-39, -19].map((r) => box(c - 5.500, r - (isMiddle(i) ? 6 : 0), 11, 15))).join("")} fill="#FFFDF6" />
      <path d={cols.flatMap((c, i) => [-39, -19].map((r) => { const q = r - (isMiddle(i) ? 6 : 0); return `M${c - 3} ${q + 4}h6M${c - 2} ${q + 9.500}q2 3 4 0`; })).join("")} fill="none" stroke="#A48A5C" strokeWidth="1.500" />
      <path d="M-6 0V-11Q0 -17 6 -11V0Z" fill="#A5683E" />
    </g>
  );
};
/** A ring binder of a peacock spreads folders for feathers, below and big behind the object; the hen is slow to be impressed. */
const FolderBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const land = landOf(zone, W, H);
  const { a, b, left, right, ground, size, isShort, top, room } = land;
  const rise = (1 - arrive(t, 0, 20)) * 60;
  const stand = isShort ? a + 4 : a + 26;
  const walk = walkAt(t, isShort ? left - 26 : left - 40, stand);
  const hen = { x: isShort ? mix(a, b, 0.6) : a + 118, y: ground + (isShort ? 9 : 4) };
  const LATE = 8;
  const feathers = range(FEATHERS).map((i) => { const angle = featherAt(i, t, LATE); return { i, angle, long: reachOf(angle, isShort ? 158 : 172, Math.min(222, 182 + room)) }; });
  const up = arrive(t, SHOW.open - 14, 24);
  return (
    <Full opacity={seen * ramp(t, 0, 10)}>
      <g transform={land.place}>
        <Sky id={id} land={land} colors={["#CDE9F7", "#B9E0F5", "#DDF1F2", "#FFF3D6"]} />
        <path d={range(isShort ? 3 : 6).map((i) => { const x = left + ((i * 137 + t * 0.12 + 40) % (right - left + 60)) - 30; const y = top + 40 + pick(i, "cly") * 22; const s = 0.8 + pick(i, "cls") * 0.5; return `M${n1(x - 20 * s)} ${n1(y)}a${n1(7 * s)} ${n1(7 * s)} 0 0 1 ${n1(4 * s)} ${n1(-12 * s)}a${n1(10 * s)} ${n1(10 * s)} 0 0 1 ${n1(19 * s)} ${n1(-4 * s)}a${n1(8 * s)} ${n1(8 * s)} 0 0 1 ${n1(13 * s)} ${n1(8 * s)}a${n1(5 * s)} ${n1(5 * s)} 0 0 1 0 ${n1(8 * s)}Z`; }).join("")} fill="#fff" stroke="#8FB6CC" strokeWidth="1.300" />
        <g transform={`translate(0 ${n1(rise * 0.5)})`}>
          <path d={hills(land, 40, 260, "pk")} fill="#9CCB9A" />
          <Palace x={isShort ? 108 : -196} y={ground - 16 * size} k={size * (isShort ? 1.200 : 1)} />{!isShort && <Palace x={404} y={ground - 14} k={0.9} />}
          <path d={range(Math.ceil((right - left + 40) / 27)).map((i) => { const x = left - 6 + i * 27; return i % 2 ? `M${n1(x - 9)} ${n1(ground)}L${n1(x)} ${n1(ground - 36)}L${n1(x + 9)} ${n1(ground)}Z` : `M${n1(x - 1.500)} ${n1(ground)}v-12a9 9 0 1 1 3 0v12Z`; }).join("")} fill="#4E9A57" stroke="#2F6B3C" strokeWidth="1.300" />
          <path d={box(left - SPARE, ground - 9, right - left + 2 * SPARE, 10)} fill="#5FAE62" stroke="#2F6B3C" strokeWidth="1.300" />
        </g>
        {/* the big fan behind the object */}
        {up > 0 && <g transform={`translate(100 ${n1(192 + (1 - up) * 40)}) scale(${up.toFixed(3)})`}>{feathers.map(({ i, angle, long }) => <g key={i} transform={`rotate(${degrees(angle)})`}><Feather i={i} long={long} wide={42} shake={sheetShake(i, t, LATE)} isLite={isLite} /></g>)}</g>}
        <g transform={`translate(0 ${n1(rise)})`}>
          <Ground id={id} land={land} color="#EBD9B4" edge="#D3BC8C" />
          <path d={range(isShort ? 34 : 70).map((i) => { const x = mix(left, right, (i + pick(i, "gvx")) / (isShort ? 34 : 70)); const y = ground + 3 + pick(i, "gvy") * (isShort ? 20 : 7); return `M${n1(x)} ${n1(y)}h${n1(1.500 + pick(i, "gvw") * 3)}`; }).join("")} stroke="#B79A66" strokeWidth="1.500" />
          <g transform={`translate(${n1(b + (isShort ? 8 : -10))} ${n1(ground - 1)}) scale(${(size * 0.98).toFixed(3)})`}><PunchFountain t={t} high={10.500} isLite={isLite} /></g>
          <g transform={`translate(${n1(walk.x)} ${n1(ground + (isShort ? 7 : 4))}) scale(${size.toFixed(3)})`}><Peacock t={t} walk={walk} isLite={isLite} /></g>
          <Dots dots={range(16).map((i) => ({ x: hen.x - 20 + (pick(i, "crx") - 0.5) * 74, y: hen.y + 1 + pick(i, "cry") * (isShort ? 9 : 3), r: 1.900, turn: 1, tone: i % 4 }))} />
          <g transform={`translate(${n1(hen.x)} ${n1(hen.y)}) scale(${size.toFixed(3)})`}><Hen t={t} /></g>
        </g>
      </g>
    </Full>
  );
};
/** The object is lifted by the wind of the opening fan and stands proud; paper dots come down on it. */
const FolderFront: React.FC<ObjectFx> = ({ size, duration, room = 52, ...fx }) => {
  const id = cleanId(useId());
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const age = t - SHOW.open - 14;
  const y = -Math.max(0, swing(age, 13, 0.16, 0.24));
  const breathe = Math.sin(t * 0.09) * 0.008 * ramp(age, 20, 50);
  return (
    <>
      <MoveObject id={id} size={size} y={y} turn={swing(age, 2, 0.35, 0.12)} scale={`${(1 - breathe).toFixed(4)} ${(1 + breathe * 1.5).toFixed(4)}`} />
      <OnObject size={size} opacity={seen}><Dots dots={partyAt(age, isLite ? 24 : 56, room)} /></OnObject>
    </>
  );
};

/** Effects of pack 20: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack20 = {
  scene: { formsFly: FormsBack, stampStorm: StampBack, folderFan: FolderBack },
  object: { formsFly: [FormsFront, 6], stampStorm: [StampFront, 6], folderFan: [FolderFront, 6] },
} satisfies Pack;
