import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ellipse, n1, open, swing } from "./pack14Board";
import { hump, inOut, settle, soft, softStart } from "./packTiming";
import { type Land, landOf, SPARE } from "./pack20Board";
import { type Form, formAt, FORMS, formsInFront, HEART, HOLE, holeOf, homeAt, isInFront, isNoteInFront, LAST_HOME, LOFT_SCALE, NOTE, noteAt, noteInFront, PACE as FORMS_PACE, sheetOf, STARTLE, wireOf } from "./pack20Forms";
import { type Flying, flyingAt, lampAt, LANDED, objectAt, PACE as STAMPS_PACE, PAD, padAt, type Print, printOf, RIM, seatAt, STAMPS, swingOutAt, timesOf, turnAt } from "./pack20Stamps";
import { type Dot, dotsAt, FEATHERS, featherAt, henAt, leverAt, openAt, PACE as FAN_PACE, partyAt, sheetShake, SHOW, trainAt, walkAt } from "./pack20Folders";
import { BIG_BURST, bloomAt, cardAt, crawlAt, crawlingAt, dayAt, FLAP_READY, flapAt, glowAt, type Letter, lettersAt, lidAt, moonAt, outAt, rumbleAt, shakeAt, sunAt, swellAt, TRIP } from "./pack20Letters";
import { bigGrowthAt, bucketAt, butterflyAt, CLEAR, dropsAt, flowAt, frogAt, growthAt, leafOf, rainAt, ROWS, streamAt, tickedAt, wateredFor } from "./pack20Checks";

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
const arrive = (t: number, from: number, long = 18) => soft(t, from, from + long * 1.7);

/* ------------------------------------------------------------------ formsFly */
const PAPERS = [
  { face: "#FFFFFF", back: "#E6EBF5", head: "#1F6FEB" }, { face: "#FFE3E9", back: "#F6D3DC", head: "#D8425F" }, { face: "#E2F5E6", back: "#CFEAD5", head: "#1F9A55" },
  { face: "#E1EEFF", back: "#CDDDF5", head: "#234A9C" }, { face: "#FFF2CC", back: "#F3E2AE", head: "#E08A12" },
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
          <path d={`${to([[1, 0], [1, 0.5], [1, 1], [-1, 1], [-1, 0.5], [-1, 0]], side)}Z`} fill={interpolateColors(light, [0, 0.6, 1], [paper.back, isTop ? paper.face : paper.back, isTop ? paper.face : "#F4F6FB"])} stroke={INK} strokeWidth={n1(1.25 * line)} />
          {isTop && !isNote && <path d={to([[0.62, 0.12], [0.62, 0.5], [0.62, 0.9]], side)} stroke={paper.head} strokeWidth={n1(2.3 * line)} fill="none" strokeLinecap="butt" />}
          {isTop && <path d={[0.12, -0.24, -0.6].map((u, i) => to([[u, 0.14], [u, 0.5], [u, i === 2 ? 0.62 : 0.88]], side)).join("")} stroke={isNote ? paper.head : "#B7C1D6"} strokeWidth={n1(1.1 * line)} fill="none" />}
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
  const bump = homes.reduce((sum, h) => sum + swing(h.since, 0.5, 0.24, 0.25), 0) + swing(note, 1.4, 0.24, 0.25);
  const lit = homes.map(({ i, since }) => { const { x, y } = holeOf(i); const k = soft(since, 0, 20); return ARCH(x, y + 8 - 8 * k, 6.8 * k, 7.6 * k); }).join("");
  // who is at home looks out: a folded sheet with its heading
  const guests = PAPERS.map((paper, p) => ({ paper, d: homes.filter((h) => h.i % PAPERS.length === p).map(({ i, since }) => { const { x, y } = holeOf(i); const breathe = Math.sin(t * 0.08 + i) * 0.35; const k = soft(since, 3, 26); const on = (h: number) => n1(y + 7.6 - (h + breathe) * k); const w = i % 2 ? 1 : -1; return { fill: `M${n1(x - 5)} ${n1(y + 7.6)}L${n1(x - 4.6)} ${on(8)}L${n1(x + w)} ${on(10.6)}L${n1(x + 4.6)} ${on(8)}L${n1(x + 5)} ${n1(y + 7.6)}Z`, bar: `M${n1(x - 3.4)} ${on(5.4)}L${n1(x + w)} ${on(7.6)}L${n1(x + 3.4)} ${on(5.4)}` }; }) }));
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
      <path d={HEART_PATH(HEART.x, HEART.y, 8)} fill="#F6F1E4" strokeWidth="1.500" /><path d={HEART_PATH(HEART.x, HEART.y, 5.8)} fill={note >= 0 ? interpolateColors(soft(note, 0, 26), [0, 1], ["#1D2B4A", "#FFC94D"]) : "#1D2B4A"} strokeWidth="1.200" />
      {note >= 0 && <g opacity={soft(note, 2, 16).toFixed(2)} transform={`translate(0 ${n1(HEART.y + 4 - 4 * soft(note, 3, 28))})`}><path d="M-3.600 -2.400h7.200v6h-7.200Z" fill="#FFE04A" strokeWidth="1.200" /><path d="M-1.300 -.200v.2M1.300 -.2v.2" strokeWidth="1.500" /></g>}
      <path d={`M${-half - 13} ${high + 8}L0 -195L${half + 13} ${high + 8}L${half + 5} ${high + 13}L0 -183L${-half - 5} ${high + 13}Z`} fill="#C8483B" />
      <path d={`M1 -193L${half + 11} ${high + 8}L${half + 5} ${high + 11}L1 -185Z`} fill="#94302A" stroke="none" />
      <path d={range(6).flatMap((i) => [-1, 1].map((s) => `M${n1(s * (8 + i * 11.500))} ${n1(-189.500 + (i + 0.7) * 7.200)}l${n1(s * -2.500)} 7`)).join("")} strokeWidth="1.300" />
      {/* the weathercock is a paper plane that turns with the swarm */}
      <path d="M0 -195V-207" strokeWidth="3" /><g transform={`translate(0 -209) scale(${(Math.cos(0.5 + Math.sin(t * 0.03) * 0.8 + swing(t - STARTLE - 8, 2, 0.13, 0.14)) || 0.05).toFixed(3)} 1)`}><path d="M-13 -5L15 0L-13 5L-8 0Z" fill="#FFC53D" strokeWidth="1.700" /><path d="M-8 0H14" strokeWidth="1.200" /></g>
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
  const ear = 7 * hump((t % 84) - 20, 18);
  return (
    <g stroke={INK} strokeWidth="2">
      <path d={open(tail)} fill="none" strokeWidth="6.500" /><path d={open(tail)} fill="none" stroke="#E98B35" strokeWidth="3" /><path d={open(tail.slice(6))} fill="none" stroke="#fff" strokeWidth="3" />
      <path d="M-9 0Q-11 -18 0 -21Q12 -18 12 0Z" fill="#E98B35" /><path d="M5 -1Q12 -10 7 -18Q12 -14 11.500 -1Z" fill="#B75E1C" stroke="none" /><path d="M-6 0Q-7 -10 -1 -13Q3 -8 1 0Z" fill="#fff" stroke="none" /><path d="M5 -13l5 -1M6 -9l5.500 -.5" stroke="#B75E1C" strokeWidth="1.700" />
      <g transform={`translate(0 -24) rotate(${n1(look)})`}>
        <path d={`M-8 -4L-8.500 -14L-2 -8.500Z`} fill="#E98B35" /><path d="M8 -4L8.500 -14L2 -8.500Z" fill="#E98B35" transform={`rotate(${n1(ear)} 5 -7)`} />
        <ellipse cx="0" cy="-1" rx="9.500" ry="8.300" fill="#E98B35" /><path d="M-4.500 3Q0 -2 4.500 3Q3 6.500 0 6.500T-4.500 3Z" fill="#fff" stroke="none" />
        <path d="M-4 -3v1.600M4 -3v1.600" strokeWidth={n1(3 - 2.1 * hump((t % 96) - 82, 13))} /><path d="M-1 1.500h2l-1 1ZM-5 3l-7 -1M-5 4.500l-6 1.500M5 3l7 -1M5 4.500l6 1.500" strokeWidth="1" /><path d="M-3 -9v3M0 -9.300v3.500M3 -9v3" stroke="#B75E1C" strokeWidth="1.500" />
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
    <path d={VILLAGE.flatMap((h, i) => range(2).map((q) => { const from = 60 + pick(i * 2 + q, "vlt") * 190; const k = soft(t, from, from + 16); return k > 0 ? box(h.x - 3.400 + q * 6 - 1.600 * k, -h.h + 4.400 - 1.900 * k, 3.200 * k, 3.800 * k) : ""; })).join("")} fill="#FFD45E" />
  </g>
);
/** On the wires and at the loft the sheets have the size of the scene, up at the object they are nearer to us. */
const paperSize = ({ y }: { y: number }, { isShort, words, top, size }: Land) => (isShort ? mix(0.96, 0.86 * size, ramp(y, words.top, top + 30)) : 0.96);
/** Forms sit on the wires, fly round the object as a swarm and home into their holes; the last one is a sleepy small note. */
const FormsBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * FORMS_PACE;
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
  const look = Math.max(-26, Math.min(26, (middle - cat.x) * 0.16)) * soft(t, STARTLE, STARTLE + 34);
  const down = soft(t, NOTE.home + 6, NOTE.home + 60);
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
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
        {note.seen > 0 && !isNoteInFront(t, note.z) && <FlyingForm form={note} paper={NOTE_PAPER} k={paperSize(note, land)} isNote />}
        {/* it sleeps: small letters rise; at the end the whole loft does */}
        {(note.asleep > 0 || down > 0) && <g fill={INK} fontFamily={FONT.display} fontWeight="700" fontStyle="italic">{range(3).map((i) => { const age = (t + i * 16) % 48; const from = note.asleep > 0 ? note : { x: b + 20, y: ground - 172 * size * LOFT_SCALE }; return <text key={i} x={n1(from.x + 6 + Math.sin(age * 0.16 + i) * 3 + age * 0.12)} y={n1(from.y - 8 - age * 0.55)} fontSize={n1(6 + age * 0.13)} opacity={(inOut(age, 48, 12, 18) * (note.asleep > 0 ? note.asleep : down)).toFixed(2)}>z</text>; })}</g>}
      </g>
    </Full>
  );
};
/** The object leans after the swarm and is brushed by its wind; on the near side the forms pass in front of it. */
const FormsFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * FORMS_PACE;
  const note = noteInFront(t);
  const pass = soft(t, STARTLE + 20, STARTLE + 60) * (1 - soft(t, LAST_HOME - 60, LAST_HOME - 10));
  return (
    <>
      <MoveObject id={id} size={size} x={Math.sin(t * 0.09) * 2.4 * pass} turn={Math.sin(t * 0.09 + 0.6) * 2.4 * pass + settle(t - NOTE.home, 1.4, 44)} />
      <OnObject size={size} opacity={seen}>{formsInFront(t).sort((p, q) => p.z - q.z).map((f) => <FlyingForm key={f.i} form={f} paper={PAPERS[f.i % PAPERS.length]} k={0.96} />)}{note && <FlyingForm form={note} paper={NOTE_PAPER} k={0.96} isNote />}</OnObject>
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
  const drops = age < 42 ? range(9).map((q) => { const a = (q / 9) * 6.28 + pick(q, `${text}a`); const far = 1 - Math.exp(-age / 9); const r = (0.7 + pick(q, `${text}d`) * 1.8) * (1 - ramp(age, 4, 42)); return ellipse(Math.cos(a) * (w - 1 + far * 17), Math.sin(a) * (h - 1 + far * 16) + 0.011 * age * age, r); }).join("") : "";
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} opacity={(0.84 + 0.16 * wet).toFixed(2)}>
      {isRound ? <><circle r={h} fill={color} fillOpacity="0.08" stroke={color} strokeWidth="2.700" /><circle r={h * 0.84} fill="none" stroke={color} strokeWidth="1.100" /></> : <><path d={box(-w, -h, 2 * w, 2 * h)} fill={color} fillOpacity="0.08" stroke={color} strokeWidth="2.700" /><path d={box(-w + 3, -h + 3, 2 * w - 6, 2 * h - 6)} fill="none" stroke={color} strokeWidth="1" /></>}
      {isRound && text !== "OK" && <><path id={`${id}arc${i}`} d={`M${n1(-h * 0.62)} ${n1(h * 0.2)}A${n1(h * 0.65)} ${n1(h * 0.65)} 0 0 1 ${n1(h * 0.62)} ${n1(h * 0.2)}`} fill="none" /><path d={`M${n1(-h * 0.8)} ${n1(-h * 0.24)}H${n1(h * 0.8)}M${n1(-h * 0.8)} ${n1(h * 0.3)}H${n1(h * 0.8)}`} stroke={color} strokeWidth="1.300" /><path d={range(7).map((q) => { const a = Math.PI * (1.2 + q * 0.1); return `M${n1(Math.cos(a) * h * 0.7)} ${n1(Math.sin(a) * h * 0.7)}l${n1(Math.cos(a) * -4)} ${n1(Math.sin(a) * -4)}`; }).join("")} stroke={color} strokeWidth="1.500" /></>}
      <text y={n1(isRound ? wide * 0.36 : small ? wide * 0.12 : wide * 0.36)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={n1(text === "OK" ? h * 1.15 : isRound ? wide * 1.05 : wide)} letterSpacing="0.500" fill={color}>{text}</text>
      {small && <text y={n1(isRound ? h * 0.72 : h * 0.68)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={n1(isRound ? h * 0.4 : h * 0.5)} fill={color}>{small}</text>}
      <path d={bare} fill="#F6EFF0" opacity="0.8" />
      {drops && <path d={drops} fill={color} />}
      {age < 24 && <path d={range(12).map((q) => { const a = (q / 12) * 6.28; const [c, s] = [Math.cos(a), Math.sin(a)]; const [p, k] = [soft(Math.sqrt(age / 24), 0, 1), hump(Math.sqrt(age / 24), 1)]; return `M${n1(c * (w + 5 + p * 7))} ${n1(s * (h + 5 + p * 7))}l${n1(c * 7 * k)} ${n1(s * 7 * k)}`; }).join("")} stroke={INK} strokeWidth="2" />}
    </g>
  );
};
/** The ring the object itself prints at the end; words run round it. */
const ArrivalRing: React.FC<{ id: string; age: number }> = ({ id, age }) => {
  const color = "#17894A";
  const bare = range(46).map((q) => { const [a, r] = [pick(q, "rgx") * 6.28, mix(76, 103, pick(q, "rgy"))]; return ellipse(100 + Math.cos(a) * r, 97 + Math.sin(a) * r, 0.6 + pick(q, "rgr") * 2.200, 0.5 + pick(q, "rgs") * 1.300); }).join("");
  const words = "ANGEKOMMEN  ★  ARRIVED  ★  ANGEKOMMEN  ★  ARRIVED  ★ ";
  return (
    <g opacity={(soft(age, 0, 16) * mix(0.82, 1, 1 - ramp(age, 0, 40))).toFixed(2)}>
      <circle cx="100" cy="97" r="102" fill={color} fillOpacity="0.1" stroke={color} strokeWidth="4.500" /><circle cx="100" cy="97" r="97" fill="none" stroke={color} strokeWidth="1.400" /><circle cx="100" cy="97" r="78" fill="none" stroke={color} strokeWidth="2.200" />
      <path id={`${id}ring`} d="M100 180A83 83 0 1 1 100.100 180" fill="none" /><text fontFamily={FONT.display} fontWeight="700" fontSize="14.500" fill={color} textLength="516" lengthAdjust="spacing"><textPath href={`#${id}ring`}>{words}</textPath></text>
      <path d={range(24).map((i) => { const a = (i / 24) * 6.28; return `M${n1(100 + Math.cos(a) * 73)} ${n1(97 + Math.sin(a) * 73)}l${n1(Math.cos(a) * -(i % 2 ? 6 : 12))} ${n1(Math.sin(a) * -(i % 2 ? 6 : 12))}`; }).join("")} stroke={color} strokeWidth="2.200" />
      <path d={bare} fill="#F6EFF0" opacity="0.75" />
    </g>
  );
};
/** The ride. Everything that turns is worked out from the angle, so cloth, mirrors and stripes really go round the mast. */
const PANELS = 16;
const Carousel: React.FC<{ id: string; t: number; isLite: boolean }> = ({ id, t, isLite }) => {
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
  const glows = range(8).map((n) => lampAt(n, t));
  const lamps = (r1: number) => bulbs.filter(({ i }) => glows[i % 8] > 0.01).map(({ i, a }) => ellipse(Math.cos(a) * (r + 6), y - 3 + Math.sin(a) * (r + 6) * tilt, r1 * glows[i % 8])).join("");
  // the stripes climb without an end: each is cut off at the foot and at the top of the pole
  const cut = (y: number) => n1(Math.max(-150, Math.min(-18, y)));
  const stripes = range(15).map((i) => { const h = -((i * 11) + (((turn * 14) % 11) + 11) % 11); return `M-11 ${cut(h)}L11 ${cut(h - 9)}V${cut(h - 14)}L-11 ${cut(h - 5)}Z`; }).join("");
  const mirrors = range(6).map((i) => { const a = turn + (i / 6) * 6.2832; return Math.sin(a) > 0.1 ? `M${n1(Math.cos(a) * 15)} -88l${n1(6 * Math.sin(a))} 9l${n1(-6 * Math.sin(a))} 9l${n1(-6 * Math.sin(a))} -9Z` : ""; }).join("");
  return (
    <g stroke={INK} strokeWidth="2.200">
      <Shadow x={4} y={2} rx={72} ry={7} opacity={0.3} />
      {/* two steps, the boards of the edge painted in turns, name on the front */}
      <path d="M-66 -9V-1A66 10 0 0 0 66 -1V-9Z" fill="#B42C3A" /><path d={ellipse(0, -9, 66, 10)} fill="#F6E3BC" /><path d="M-46 -19V-10A46 7 0 0 0 46 -10V-19Z" fill="#2B5FC4" /><path d={ellipse(0, -19, 46, 7)} fill="#8FB4F2" />
      <path id={`${id}ride`} d="M-58 1.500Q0 15 58 1.500" fill="none" stroke="none" /><text textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="8.600" letterSpacing="0.900" fill="#FFE9A8" stroke="none"><textPath href={`#${id}ride`} startOffset="50%">STEMPELKARUSSELL</textPath></text>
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
      {!isLite && <path d={lamps(5.500)} fill="#FFD95A" stroke="none" opacity="0.4" />}
      <path d={bulbs.filter(({ i }) => glows[i % 8] < 1).map(({ a }) => ellipse(Math.cos(a) * (r + 6), y - 3 + Math.sin(a) * (r + 6) * tilt, 2.600)).join("")} fill="#8B93B5" strokeWidth="1.200" /><path d={lamps(2.800)} fill="#FFF2A8" strokeWidth="1.200" />
      <path d={`M0 ${y - 34}V${y - 45}`} strokeWidth="2.600" /><path d={ellipse(0, y - 35, 4.500)} fill="#F2C14B" /><path d={`M0 ${y - 45}q8 ${n1(-2 + Math.sin(t * 0.22) * 2)} 9 1t9 ${n1(Math.sin(t * 0.22 - 1) * 2)}l-3 4l3 4q-5 ${n1(-1 + Math.sin(t * 0.22 - 1) * 2)} -9 0t-9 1Z`} fill="#FFC53D" strokeWidth="1.500" />
      {riders(true)}
    </g>
  );
};
/** The ink pad as a trampoline: tin on coil springs, felt that gives way, lid with its label. */
const InkPad: React.FC<{ t: number }> = ({ t }) => {
  const press = padAt(t);
  const dip = Math.max(0, press);
  const ages = range(STAMPS).map((i) => t - timesOf(i).pad);
  const SPLASH = 40; // ticks until the last drop is back in the felt
  const { half, y } = PAD;
  const lid = ages.reduce((sum, age) => sum + swing(age, 1.6, 0.24, 0.3), 0);
  const [felt, ink] = ["#4B53C6", "#2D3290"];
  const spring = (x: number) => `M${x - 6} 0${range(5).map((i) => `L${x + (i % 2 ? -6 : 6)} ${n1(-((i + 0.5) / 5) * (12 - press * 0.55))}`).join("")}L${x - 6} ${n1(-12 + press * 0.55)}`;
  const down = press * 0.55;
  return (
    <g stroke={INK} strokeWidth="2.200">
      <Shadow x={4} y={1} rx={68} ry={6} opacity={0.3} />
      <path d={spring(-42) + spring(42)} fill="none" strokeWidth="5" /><path d={spring(-42) + spring(42)} fill="none" stroke="#C9D3E6" strokeWidth="2" />
      <g transform={`translate(0 ${n1(down)})`}>
        {/* open lid behind, it nods on its hinge */}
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
      {ages.map((age, i) => age > 0 && age < SPLASH && <path key={i} d={range(11).map((q) => { const a = mix(-1, 1, q / 10); const slow = age * 0.58; const x = a * 46 * (1 - Math.exp(-slow / 9)) + (pick(q, `pd${i}`) - 0.5) * 10; const v = 5.200 + pick(q, `pv${i}`) * 3.200 - Math.abs(a) * 2; const h = v * slow - 0.6 * slow * slow; return h > -4 ? ellipse(x, -33 - h, (1.300 + pick(q, `pr${i}`) * 1.700) * soft(age, 0, 7) * ramp(h, -4, 4)) : ""; }).join("")} fill={felt} strokeWidth="1.100" />)}
    </g>
  );
};
/** Fairground in the back: a wheel that turns, tents, strings of lamps that swing in the wind of the ride. */
const Fairground: React.FC<{ land: Land; t: number; storm: number }> = ({ land: { left, right, ground, isShort, size }, t, storm }) => {
  const wheel = isShort ? { x: 100, y: ground - 78 * size, r: 44 } : { x: 330, y: ground - 84, r: 48 };
  const turn = t * 0.012;
  const wind = (x: number) => Math.sin(t * 0.18 + x) * 1.200;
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
      <path d={tents.map(({ x, w, h }) => `M${n1(x - w * 0.3)} ${n1(ground)}Q${n1(x)} ${n1(ground - h * 0.75)} ${n1(x + w * 0.3)} ${n1(ground)}Z`).join("")} fill="#FFC768" /><path d={tents.map(({ x, h }) => `M${n1(x)} ${n1(ground - h * 1.6)}v-6l${n1(7 + wind(x))} ${n1(2.500 - storm * 1.500)}l-7 2.500`).join("")} fill="#F08A5D" stroke="#3E3F80" strokeWidth="0.800" />
    </>
  );
};
/** Rubber stamps ride a chairoplane, let go, get ink on the pad and print a wreath round the object; the last print is its own. */
const StampBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * STAMPS_PACE;
  const land = landOf(zone, W, H);
  const { a, b, left, right, ground, size, isShort, top } = land;
  const all = range(STAMPS);
  const flying = all.map((i) => flyingAt(land, i, t)).filter((f): f is Flying => f !== null).sort((p, q) => p.near - q.near || p.y - q.y);
  const stampOf = (f: Flying) => (
    <g key={f.i} transform={`translate(${n1(f.x)} ${n1(f.y)}) rotate(${n1(f.turn)}) scale(${(f.big * (1 + f.squash * 0.6)).toFixed(3)} ${(f.big * (1 - f.squash)).toFixed(3)})`}>
      {f.face === "top" ? <g transform={`scale(1 ${f.flat.toFixed(3)})`}><TopStamp print={printOf(f.i)} lift={f.lift} /></g> : <g transform={`translate(0 ${n1(f.lift * 17 * f.flat)}) scale(1 ${f.flat.toFixed(3)})`}><SideStamp color={printOf(f.i).color} /></g>}
    </g>
  );
  const storm = ramp(swingOutAt(t), 0.1, 0.9);
  const rise = (1 - arrive(t, 0, 20)) * 70;
  const thud = swing(t - LANDED, 1.200, 0.24, 0.25);
  // a string of lamps from the ride to the edge of the page, away from the prints
  const string = { from: [a + (isShort ? 52 : -52) * size, ground - 150 * size], to: [isShort ? right + SPARE : left - SPARE, ground - 160 * size] } as const;
  const hang = (q: number) => [mix(string.from[0], string.to[0], q), mix(string.from[1], string.to[1], q) + 4 * q * (1 - q) * (14 + Math.sin(t * 0.13) * 2 + thud * 2)] as const;
  const bulbs = Math.round(Math.abs(string.to[0] - string.from[0]) / 17);
  // tickets in the wind of the ride
  const scraps = storm > 0.05 && !isLite ? range(16).map((i) => { const age = (t * (0.55 + pick(i, "scv") * 0.3) + i * 23) % 90; const angle = age * 0.16 + i * 2.4; const r = 52 + age * 0.42; const [x, y] = [a + Math.cos(angle) * r * size, ground - (20 + age * 1.150) * size + Math.sin(angle) * r * 0.2]; const k = inOut(age, 90, 14, 20) * ramp(y, top + 8, top + 30); const s = Math.sin(age * 0.35 + i) * k; return k > 0 && x > left - 10 ? `M${n1(x - 3 * k)} ${n1(y - 2 * s)}l${n1(6 * k)} ${n1(s)}l${n1(-1.500 * s)} ${n1(4 * s)}l${n1(-6 * k)} ${n1(-s)}Z` : ""; }).join("") : "";
  const night = isShort ? ["#A9A3E0", "#6C66BC", "#5458A8", "#7F62AE", "#D9869B"] : ["#E4E0F6", "#D5D0F0", "#C9B8E0", "#EBC3CC"];
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
      <g transform={land.place}>
        <Sky id={id} land={land} colors={night} />
        {isShort && <path d={range(isLite ? 14 : 30).map((i) => { const [x, y, r] = [mix(left, right, pick(i, "sst")), mix(top + 22, ground - 70, pick(i, "ssy")), 0.6 + pick(i, "ssr") * 1.100]; return `M${n1(x - r)} ${n1(y)}L${n1(x)} ${n1(y - r)}L${n1(x + r)} ${n1(y)}L${n1(x)} ${n1(y + r)}Z`; }).join("")} fill="#FFF3C9" />}
        <g transform={`translate(0 ${n1(rise * 0.5)})`}><Fairground land={land} t={t} storm={storm} /></g>
        {all.map((i) => t >= timesOf(i).hit && <Imprint key={i} id={id} i={i} age={t - timesOf(i).hit} />)}
        {t >= LANDED && <ArrivalRing id={id} age={t - LANDED} />}
        {/* just let go they are still behind the ride */}
        {flying.filter((f) => f.isFar).map(stampOf)}
        <g transform={`translate(0 ${n1(rise + thud)})`}>
          <Ground id={id} land={land} color={isShort ? "#4E7A58" : "#7FA873"} edge="#33573F" />
          <path d={range(isShort ? 22 : 44).map((i) => { const n = isShort ? 22 : 44; const x = mix(left, right, (i + pick(i, "tkx")) / n); const y = ground + 4 + pick(i, "tky") * (isShort ? 18 : 6); return `M${n1(x)} ${n1(y)}l5 ${n1(pick(i, "tka") * 2 - 1)}l-.6 2.600l-5 ${n1(1 - pick(i, "tka") * 2)}Z`; }).join("")} fill="#F6E3BC" opacity="0.8" />
          <path d={open(range(25).map((i) => hang(i / 24)))} fill="none" stroke={INK} strokeWidth="1.400" />
          {["#FF7A6B", "#FFD95A", "#7BE0C3"].map((c, k) => <path key={c} d={range(bulbs).filter((i) => i % 3 === k).map((i) => { const [x, y] = hang((i + 1) / (bulbs + 1)); return ellipse(x, y + 4, 2.600, 3.200); }).join("")} fill={c} stroke={INK} strokeWidth="1.100" />)}
          <g transform={`translate(${n1(a)} ${n1(ground)}) scale(${size.toFixed(3)})`}><Carousel id={id} t={t} isLite={isLite} /></g>
          <g transform={`translate(${n1(b)} ${n1(ground)}) scale(${size.toFixed(3)})`}><InkPad t={t} /></g>
          {scraps && <path d={scraps} fill="#FFF8E6" stroke={INK} strokeWidth="0.900" opacity={storm.toFixed(2)} />}
        </g>
        {flying.filter((f) => !f.isFar).map(stampOf)}
      </g>
    </Full>
  );
};
/** The object ducks, jumps and lands: dust and drops of green ink fly out at its foot. */
const StampFront: React.FC<ObjectFx> = ({ size, duration, room = 52, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * STAMPS_PACE;
  const { y, squash, stretch } = objectAt(t, room);
  const age = t - LANDED;
  // every print near it gives it a small push
  const push = range(STAMPS).reduce((sum, i) => sum + settle(t - timesOf(i).hit, printOf(i).x < 100 ? 0.900 : -0.900, 44), 0);
  const slow = age * 0.62;
  const drops = age > 0 && slow < 34 ? range(22).map((i) => { const side = i % 2 ? 1 : -1; const [vx, vy] = [side * mix(1.200, 4.600, pick(i, "ajx")), mix(1.500, 5.600, pick(i, "ajy"))]; const h = vy * slow - 0.21 * slow * slow; return h > -7 ? ellipse(100 + side * 34 + (vx * (1 - Math.exp(-slow * 0.05))) / 0.05, 188 - h, mix(1, 3, pick(i, "ajr")) * soft(age, 0, 7) * ramp(h, -7, 3)) : ""; }).join("") : "";
  const puff = age > 0 && age < 46 ? range(10).map((i) => { const side = i % 2 ? 1 : -1; const q = 1 - Math.exp(-age / 13); return ellipse(100 + side * (30 + (24 + pick(i, "pfx") * 40) * q), 189 - pick(i, "pfy") * 9 * q, (3 + pick(i, "pfr") * 5) * soft(age, 0, 12)); }).join("") : "";
  return (
    <>
      <MoveObject id={id} size={size} y={y} turn={push} scale={`${(1 + squash * 0.7 - stretch).toFixed(4)} ${(1 - squash + stretch).toFixed(4)}`} />
      <OnObject size={size} opacity={seen}>
        {puff && <path d={puff} fill="#F4EFF7" stroke="#A79DB5" strokeWidth="1.300" opacity={(1 - soft(age, 6, 46)).toFixed(2)} />}{drops && <path d={drops} fill="#17894A" stroke={INK} strokeWidth="0.900" />}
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
      <path d={ellipse(0, eye, r * 1.28, r * 1.42)} fill="#F2B632" stroke={INK} strokeWidth="1.400" /><path d={ellipse(0, eye, r, r * 1.1)} fill="#27C3C0" /><path d={HEART_PATH(0, eye + r * 0.12, r * 0.62)} fill="#172A6E" />
    </>
  );
};
const degrees = (a: number) => n1((a * 180) / Math.PI);
const dotPaths = (dots: Dot[]) => DOT_COLORS.map((color, tone) => ({ color, d: dots.filter((d) => d.tone === tone).map(({ x, y, r, turn }) => ellipse(x, y, r, Math.hypot(0.25, Math.cos(turn)) * r)).join("") }));
const Dots: React.FC<{ dots: Dot[] }> = ({ dots }) => <>{dotPaths(dots).map(({ color, d }) => d && <path key={color} d={d} fill={color} stroke={INK} strokeWidth="0.800" />)}</>;
/** The bird: a ring binder for a body (marbled back, label, hole for a finger), neck of blue scales, a pencil for a beak, pins for a crown. */
const Peacock: React.FC<{ t: number; walk: ReturnType<typeof walkAt>; isLite: boolean }> = ({ t, walk, isLite }) => {
  const { legs, nod, bob } = walk;
  const train = trainAt(t);
  const open = openAt(t);
  const feathers = range(FEATHERS).map((i) => { const own = featherAt(i, t); return { i, turn: train + own, long: mix(104, reachOf(own, 88, 118), ramp(open, 0.05, 0.6)) }; });
  const proud = soft(t, SHOW.lift, SHOW.open + 10);
  const strut = Math.sin(t * 0.1) * 2 * soft(open, 0.5, 1);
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
              <path d={`M-2 0L-11 ${n1(y + 46)}V${n1(y + 3)}q0 -3 3 -3h2l2 -5h9l2 5q2 0 2 3V${n1(y + 46)}L2 0Z`} fill={c.face} strokeWidth="1.500" />
              {!isLite && <path d={range(5).map((q) => { const py = mix(y + 42, -18, q / 4); const pw = mix(8, 2.500, q / 4); return `M${n1(-pw)} ${n1(py - 4)}L0 ${n1(py)}L${n1(pw)} ${n1(py - 4)}`; }).join("")} fill="none" stroke={c.barb} strokeWidth="1.100" />}
              <path d={ellipse(0, y + 17, 7.200, 8.400)} fill="#F2B632" strokeWidth="1.100" /><path d={ellipse(0, y + 17.500, 3.400, 4.200)} fill="#172A6E" stroke="#27C3C0" strokeWidth="2.400" />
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
  const heart = soft(t, SHOW.answer + 6, SHOW.answer + 34);
  return (
    <g stroke={INK} strokeWidth="1.900" transform={`translate(0 ${n1(-hop)})`}>
      <Shadow x={0} y={1 + hop} rx={22} ry={3} opacity={0.24} />
      {range(7).map((i) => <g key={i} transform={`translate(5 -22) rotate(${n1(mix(100, (i - 3) * 27, open))})`}><path d="M-2 0L-7 -30V-40H7V-30L2 0Z" fill={i % 2 ? "#E8C28C" : "#C98F55"} strokeWidth="1.400" /><path d={ellipse(0, -33, 3.200)} fill="#F6E3BC" strokeWidth="1" /><path d={HEART_PATH(0, -32.700, 1.700)} fill="#E5533D" stroke="none" /></g>)}
      <path d="M-4 -11L-6 0M4 -11L4 0M-10 0h8M0 0h8" strokeWidth="2" />
      <path d="M-14 -30H12L16 -26V-10H-14Z" fill="#7A4B28" /><path d="M-14 -30H12V-10H-14Z" fill="#B47A47" /><path d="M-10 -26H8V-18H-10Z" fill="#FFF3D6" strokeWidth="1.200" /><path d="M-7 -22H4" stroke="#8C6A48" strokeWidth="1.300" /><path d="M-4 -14.500h6" strokeWidth="2.200" />
      <path d={neck} fill="none" strokeWidth="9.500" /><path d={neck} fill="none" stroke="#B47A47" strokeWidth="6" />
      <g transform={`translate(${n1(hx)} ${n1(hy)}) rotate(${n1(peck * -52 + look * 6 - 13 * hump(t - SHOW.look - 14, 30))})`}><path d="M-1 -5L-3 -12M2 -5L3 -12" strokeWidth="1.300" /><circle cx="-3" cy="-12" r="2" fill="#F2B632" strokeWidth="1" /><circle cx="3" cy="-12" r="2" fill="#E5533D" strokeWidth="1" /><path d="M-5 -2.500L-13 0.500L-5 3Z" fill="#F2C98F" strokeWidth="1.300" /><ellipse cx="0" cy="0" rx="7" ry="6.200" fill="#C98F55" /><circle cx="-2" cy="-0.700" r={n1(1.500 + look * 0.5 * Math.max(0, face))} fill={INK} stroke="none" /></g>
      {heart > 0 && <g transform={`translate(${n1(-16 + Math.sin(t * 0.12) * 2)} ${n1(-66 - heart * 8 + Math.sin(t * 0.1) * 1.500)}) scale(${heart.toFixed(3)}) rotate(-8)`}><path d="M-11 -11H11V7L7 11H-11Z" fill="#FFE04A" strokeWidth="1.700" /><path d="M11 7H7V11Z" fill="#D9A915" strokeWidth="1.300" /><path d={HEART_PATH(0, 1, 6)} fill="#E5533D" strokeWidth="1.300" /></g>}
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
      <g transform={`translate(22 -45) rotate(${n1(lever * 0.5)})`}><path d="M5 5L-44 -9Q-52 -11 -52 -5T-44 2L5 8Z" fill="#E5533D" /><path d="M-46 -6L-6 4" stroke="#FFB4A2" strokeWidth="2.200" /><circle r="4.500" cx="1" cy="4" fill="#C9D3E6" strokeWidth="1.500" /></g>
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
      <path d={cols.flatMap((c, i) => [-39, -19].map((r) => { const q = r - (isMiddle(i) ? 6 : 0); return `M${c - 3} ${q + 4}h6M${c - 2.500} ${q + 9.500}h5`; })).join("")} fill="none" stroke="#A48A5C" strokeWidth="1.500" />
      <path d="M-6 0V-11Q0 -17 6 -11V0Z" fill="#A5683E" />
    </g>
  );
};
/** A ring binder of a peacock spreads folders for feathers, below and big behind the object; the hen is slow to be impressed. */
const FolderBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * FAN_PACE;
  const land = landOf(zone, W, H);
  const { a, b, left, right, ground, size, isShort, top, room } = land;
  const rise = (1 - arrive(t, 0, 20)) * 60;
  const stand = isShort ? a + 4 : a - 22;
  const walk = walkAt(t, isShort ? left - 26 : left - 40, stand);
  const hen = { x: isShort ? mix(a, b, 0.6) : a + 86, y: ground + (isShort ? 9 : 4) };
  const LATE = 8;
  const feathers = range(FEATHERS).map((i) => { const angle = featherAt(i, t, LATE) * 0.89; return { i, angle, long: reachOf(angle, isShort ? 158 : 172, Math.min(214, 172 + room)) }; });
  const up = soft(t, SHOW.open - 14, SHOW.open + 28);
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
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
        {up > 0 && <g transform={`translate(100 ${n1((isShort ? 188 : ground - 21) + (1 - up) * 40)}) scale(${up.toFixed(3)})`}>{feathers.map(({ i, angle, long }) => <g key={i} transform={`rotate(${degrees(angle)})`}><Feather i={i} long={long} wide={42} shake={sheetShake(i, t, LATE)} isLite={isLite} /></g>)}</g>}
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
  const { t: now, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * FAN_PACE;
  const age = t - SHOW.open - 14;
  const y = -10 * hump(age, 40);
  const breathe = Math.sin(t * 0.09) * 0.008 * soft(age, 20, 60);
  return (
    <>
      <MoveObject id={id} size={size} y={y} turn={settle(age, 1.4, 46)} scale={`${(1 - breathe).toFixed(4)} ${(1 + breathe * 1.5).toFixed(4)}`} />
      <OnObject size={size} opacity={seen}><Dots dots={partyAt(age, isLite ? 24 : 56, room)} /></OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ envelopeBurst */
const COVERS = ["#FFFDF6", "#BFD8FF", "#FFC9D2", "#FFE28A", "#C3EBCB"];
/** Envelopes in the air: cover, folds of the back, a heart for a seal. */
const Letters: React.FC<{ letters: Letter[] }> = ({ letters }) => (
  <>
    {letters.map(({ i, x, y, turn, flip, big }) => (
      <g key={i} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${big.toFixed(3)} ${(big * flip).toFixed(3)})`} stroke={INK} strokeWidth="2">
        <path d="M-13 -9H13V9H-13Z" fill={COVERS[i % COVERS.length]} />
        <path d={i % 3 ? "M-13 9L-3 0M13 9L3 0M-13 -9L0 3L13 -9" : "M-9 1h11M-9 5h7M5 -6h5v5h-5Z"} fill="none" strokeWidth="1.500" />{i % 3 > 0 && <path d={HEART_PATH(0, 2, 3)} fill="#E5533D" strokeWidth="1.100" />}
      </g>
    ))}
  </>
);
const SNAIL = 1.18;
/** How far the shell and the letter on it lean: they follow the body late. */
const shellLeanAt = (t: number) => Math.sin(t * 0.21 - 1) * 1.800 * mix(0.15, 1, crawlingAt(t)) + settle(t - TRIP.burst, 5, 44);
/** The snail, foot at 0 0, looking to the right. Waves run under its foot; shell, letter and lamp follow the body late. */
const Snail: React.FC<{ t: number; night: number; hasLetter: boolean; turn: number }> = ({ t, night, hasLetter, turn }) => {
  const phase = t * 0.42;
  const move = mix(0.15, 1, crawlingAt(t));
  const out = outAt(t);
  const long = 1 + 0.035 * Math.sin(phase * 0.5) * move;
  const foot = range(13).map((i) => { const x = mix(28, -34, i / 12); return [x, -Math.max(0, Math.sin(x * 0.42 - phase)) * 1.700 * move] as const; });
  const late = shellLeanAt(t);
  const isUpset = soft(t, TRIP.burst, TRIP.burst + 14);
  const look = (k: number) => Math.sin(t * 0.09 + k * 1.7) * 2.200 - 3 * isUpset;
  const horn = (x: number, k: number) => ({ from: [x, -27] as const, to: [x + 5 + look(k), -43 + Math.sin(t * 0.13 + k) * 1.500] as const });
  const horns = [horn(26, 0), horn(32, 1)];
  const lamp = { x: 24 + Math.sin(phase * 0.5 - 1.500) * 2 * move };
  return (
    <g stroke={INK} strokeWidth="2" transform={`scale(${long.toFixed(4)} ${(1 / long).toFixed(4)})`}>
      <g transform={`translate(8 -5) scale(${mix(0.12, 1, out).toFixed(3)} ${mix(0.35, 1, out).toFixed(3)}) translate(-8 5)`}>
        <path d={horns.map(({ from, to }) => `M${n1(from[0])} ${from[1]}Q${n1(from[0] + 1)} ${n1((from[1] + to[1]) / 2)} ${n1(to[0])} ${n1(to[1])}`).join("")} fill="none" strokeWidth="5" /><path d={horns.map(({ from, to }) => `M${n1(from[0])} ${from[1]}Q${n1(from[0] + 1)} ${n1((from[1] + to[1]) / 2)} ${n1(to[0])} ${n1(to[1])}`).join("")} fill="none" stroke="#E9B98C" strokeWidth="2.200" />
        <path d="M36 -17q5 0 7 2.500" fill="none" strokeWidth="4.500" /><path d="M36 -17q5 0 7 2.500" fill="none" stroke="#E9B98C" strokeWidth="1.800" />
        <path d={`M${foot.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Q-26 -5 -14 -8H6Q15 -10 18 -20Q21 -31 30 -30Q39 -28 37.500 -18Q35 -6 28 -1Z`} fill="#F4CDA2" /><path d={`M${foot.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Q-20 -3 0 -4T28 -1Z`} fill="#D99C6B" stroke="none" />
        <path d="M24 -25Q26 -28 30 -28" fill="none" stroke="#fff" strokeWidth="2.200" /><path d="M31 -15q3 1.500 5 -1" fill="none" strokeWidth="1.600" /><path d="M10 -9l3 -3M14 -13l3 -2M3 -9l2 -2" stroke="#C58656" strokeWidth="1.400" />
        {horns.map(({ to }, k) => <g key={k}><circle cx={n1(to[0])} cy={n1(to[1])} r="4.200" fill="#fff" strokeWidth="1.600" /><circle cx={n1(to[0] + 1.300)} cy={n1(to[1] + 0.300 - 1.300 * soft(t, TRIP.burst + 34, TRIP.burst + 60))} r={n1(1.900 - 1.400 * hump(((t + k) % 88) - 74, 13))} fill={INK} stroke="none" /></g>)}
      </g>
      <g transform={`rotate(${n1(late)} -6 -6)`}>
        <path d="M-24 -10A19.500 19.500 0 1 1 13 -13Q12 -6 4 -5H-15Q-22 -5 -24 -10Z" fill="#C9743C" /><path d="M8 -34A19.500 19.500 0 0 1 13 -13Q12 -6 4 -5H-15Q8 -10 8 -34Z" fill="#94492A" stroke="none" opacity="0.7" />
        <path d="M13 -13Q6 -6 -6 -7T-19 -22T-4 -35T8 -23T-4 -13T-12 -22T-4 -28T1 -22" fill="none" strokeWidth="2.200" /><path d="M-19 -30Q-14 -38 -5 -39" fill="none" stroke="#FFD2A0" strokeWidth="3" /><path d="M-21 -13l5 -2M-23 -21l5 0M-19 -31l4 3M-10 -39l2 4M3 -39l-2 4M11 -31l-4 3" stroke="#FFE0B0" strokeWidth="1.500" />
        {/* lamp on a bent twig; it always hangs straight down */}
        <path d={`M2 -38Q8 -62 ${n1(lamp.x)} -56`} fill="none" strokeWidth="1.700" />
        <g transform={`translate(${n1(lamp.x)} -56) rotate(${n1(-turn - late + Math.sin(t * 0.12) * 5)})`}>
          {night > 0.02 && <><circle cy="11" r="22" fill="#FFD95A" stroke="none" opacity={(0.2 * night).toFixed(3)} /><circle cy="11" r="12" fill="#FFE68A" stroke="none" opacity={(0.4 * night).toFixed(3)} /></>}
          <path d="M0 0V6" strokeWidth="1.500" /><path d="M-3.500 6h7l1.500 9h-10Z" fill={interpolateColors(night, [0, 1], ["#DDE8F5", "#FFE46B"])} strokeWidth="1.500" /><path d="M-5 6h10M-5.500 15.500h11" strokeWidth="2.400" />
        </g>
        {hasLetter && <g transform="translate(-7 -49) rotate(-7)"><path d="M-17 -11H17V11H-17Z" fill="#FFFDF6" /><path d="M-17 11L-4 0M17 11L4 0M-17 -11L0 4L17 -11" fill="none" strokeWidth="1.500" /><path d={HEART_PATH(0, 2, 4)} fill="#E5533D" strokeWidth="1.300" /><path d="M-9 -11Q-10 0 -9 11M9 -11Q10 0 9 11" stroke="#B4423A" strokeWidth="1.500" fill="none" /></g>}
      </g>
    </g>
  );
};
/** The letter box: post, tin body, lid with a hinge at the back; a spider moves in over night. */
const LetterBox: React.FC<{ t: number; isBack?: boolean; day: number }> = ({ t, isBack, day }) => {
  const open = lidAt(t);
  const a = open * 1.75;
  const [edge, half] = [-101 + 13 * Math.cos(a) - 27 * Math.sin(a), 34 - 3 * Math.sin(a)];
  const shut = edge > -101; // seen from in front its upper side is gone when its edge is as high as its hinge
  const rumble = rumbleAt(t);
  const lidPath = `M-28 -101H28L${n1(half)} ${n1(edge)}H${n1(-half)}Z`;
  const swell = 1 + 0.07 * soft(t, TRIP.gulp, TRIP.burst + 4) * (1 - soft(t, TRIP.burst + 2, TRIP.burst + 26));
  const body = `translate(${n1(rumble)} 0) rotate(${n1(rumble * 0.7)} 0 -44) translate(0 -44) scale(${swell.toFixed(3)} ${(2 - swell).toFixed(3)}) translate(0 44)`;
  if (isBack) return (
    <g transform={body} stroke={INK} strokeWidth="2.200">
      {!shut && <><path d={lidPath} fill="#1D4FA6" /><path d={`M-23 -103H23L${n1(half - 6)} ${n1(edge + 4)}H${n1(6 - half)}Z`} fill="#12366F" strokeWidth="1.200" /></>}
      <path d="M-28 -101H28L33 -88H-33Z" fill="#0F2550" />
    </g>
  );
  const web = ramp(t, 62, 118) * (1 - soft(t, TRIP.slot - 22, TRIP.slot + 4));
  const threads = 5;
  return (
    <>
      <Shadow x={2} rx={26} ry={4} opacity={0.26} />
      <g stroke={INK} strokeWidth="2.200">
        <path d="M-27 0V-46H-15V0Z" fill="#9A6A44" /><path d="M-19 0V-46H-15V0Z" fill="#6A4229" stroke="none" /><path d="M-24 -6V-20M-23 -26V-40" stroke="#C99365" strokeWidth="1.500" /><path d="M-15 -30L4 -45" strokeWidth="6" /><path d="M-15 -30L4 -45" stroke="#9A6A44" strokeWidth="2.200" />
        <g transform={body}>
          <path d="M-30 -89H30V-48Q30 -44 26 -44H-26Q-30 -44 -30 -48Z" fill="#2F74E0" /><path d="M20 -88H30V-48Q30 -44 26 -44H14Q20 -60 20 -88Z" fill="#1C4FA8" stroke="none" /><path d="M-25 -80V-52" stroke="#9CC4FF" strokeWidth="3" />
          <path d="M-17 -80H17V-71H-17Z" fill="#0F2550" strokeWidth="1.600" /><path d="M-19 -82H19V-76H-19Z" fill="#C9D8F2" strokeWidth="1.600" />
          <path d="M-15 -66H13V-54H-15Z" fill="#FFFDF6" strokeWidth="1.500" /><text x="-1" y="-56.800" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="9" fill={INK} stroke="none">BRIEFE</text><circle cx="21" cy="-56" r="2.600" fill="#F2C14B" strokeWidth="1.200" />
          {shut && <><path d={lidPath} fill="#5B95F5" /><path d={`M${n1(-half)} ${n1(edge)}H${n1(half)}V${n1(edge + 4)}H${n1(-half)}Z`} fill="#1C4FA8" strokeWidth="1.700" /><path d={`M-22 ${n1((-101 + edge) / 2)}H4`} stroke="#CFE2FF" strokeWidth="2.200" /></>}
          {web > 0 && <g fill="none" stroke={interpolateColors(day, [0, 1], ["#DDE6FF", "#F4F7FF"])} strokeWidth="1.100">
            <path d={range(threads).map((i) => { const k = ramp(web, i / 9, i / 9 + 0.3); const q = (Math.PI / 2) * (i / (threads - 1)); return `M30 -86l${n1(Math.cos(q) * 30 * k)} ${n1(Math.sin(q) * 34 * k)}`; }).join("")} />
            <path d={range(5).map((ring) => { const k = ramp(web, 0.5 + ring * 0.08, 0.6 + ring * 0.08); if (k <= 0) return ""; const r = 0.25 + ring * 0.17; return range(threads - 1).filter((i) => i < k * (threads - 1)).map((i) => { const [p, q] = [i, i + 1].map((v) => (Math.PI / 2) * (v / (threads - 1))); const m = (p + q) / 2; return `M${n1(30 + Math.cos(p) * 30 * r)} ${n1(-86 + Math.sin(p) * 34 * r)}Q${n1(30 + Math.cos(m) * 26 * r)} ${n1(-86 + Math.sin(m) * 29 * r)} ${n1(30 + Math.cos(q) * 30 * r)} ${n1(-86 + Math.sin(q) * 34 * r)}`; }).join(""); }).join("")} />
          </g>}
          {web > 0.25 && <g opacity={soft(web, 0.25, 0.5).toFixed(2)} transform={`translate(${n1(44 + Math.sin(t * 0.08) * 2)} ${n1(-66 + Math.sin(t * 0.05) * 5)})`}><path d="M-5 -3l-4 -3M-5 0h-5M-4 3l-4 3M5 -3l4 -3M5 0h5M4 3l4 3" strokeWidth="1.300" /><circle r="5" fill="#5A3B5E" strokeWidth="1.500" /><path d="M-1.800 -1v.2M1.800 -1v.2" stroke="#fff" strokeWidth="2.200" /></g>}
        </g>
      </g>
    </>
  );
};
/** The card that jumps out: a spring of two folded paper strips, and the word everybody waits for. */
const YesCard: React.FC<{ t: number }> = ({ t }) => {
  const { high, side } = cardAt(t);
  if (high <= 0) return null;
  const long = high * 43;
  const steps = 7;
  return (
    <g transform={`translate(0 ${n1(-60 - 32 * soft(high, 0, 0.3))}) rotate(${n1(side * 0.6)})`} stroke={INK} strokeWidth="1.700">
      {range(steps).map((i) => { const y = -(i / steps) * long; const d = long / steps; const w = i % 2 ? -1 : 1; return <path key={i} d={`M${-7 * w} ${n1(y)}L${7 * w} ${n1(y - d * 0.4)}V${n1(y - d * 1.4)}L${-7 * w} ${n1(y - d)}Z`} fill={i % 2 ? "#F2B632" : "#E5533D"} strokeWidth="1.300" />; })}
      <g transform={`translate(0 ${n1(-long - 13)}) rotate(${n1(side)})`}><path d="M-25 -14H25V15H-25Z" fill="#CFC6B2" transform="translate(2 2)" /><path d="M-25 -15H25V14H-25Z" fill="#FFFDF6" /><path d="M-21.500 -11.500H21.500V10.500H-21.500Z" fill="none" stroke="#35A354" strokeWidth="1.700" /><text x="-5" y="8" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="22" fill="#1F8A45" stroke="none">JA!</text><path d={HEART_PATH(14, 0, 5)} fill="#E5533D" strokeWidth="1.300" /></g>
    </g>
  );
};
/** Tulips and daisies that shut at night; `bloom` = how far they are open. */
const Flowers: React.FC<{ land: Land; bloom: number; t: number }> = ({ land: { left, right, ground, isShort, size }, bloom, t }) => {
  const all = range(isShort ? 9 : 20).map((i) => { const x = mix(left + 6, right - 6, (i + 0.2 + pick(i, "flx") * 0.6) / (isShort ? 9 : 20)); const y = ground + (isShort ? 12 + pick(i, "fly") * 10 : 5); const h = (15 + pick(i, "flh") * 9) * size; return { i, x, y, h, lean: Math.sin(t * 0.05 + i) * 1.500 }; });
  const petals = all.map(({ x, y, h, lean, i }) => { const [cx, cy, r] = [x + lean, y - h, 6 * size]; const w = mix(0.4, 1, bloom); return i % 2 ? `M${n1(cx)} ${n1(cy + r)}C${n1(cx - r * 1.3 * w)} ${n1(cy + r * 0.6)} ${n1(cx - r * 1.2 * w)} ${n1(cy - r * 0.6)} ${n1(cx - r * w)} ${n1(cy - r)}L${n1(cx - r * 0.35 * w)} ${n1(cy - r * 0.4)}L${n1(cx)} ${n1(cy - r * 1.1)}L${n1(cx + r * 0.35 * w)} ${n1(cy - r * 0.4)}L${n1(cx + r * w)} ${n1(cy - r)}C${n1(cx + r * 1.2 * w)} ${n1(cy - r * 0.6)} ${n1(cx + r * 1.3 * w)} ${n1(cy + r * 0.6)} ${n1(cx)} ${n1(cy + r)}Z` : range(8).map((q) => { const a = mix(-1.57, (q / 8) * 6.283, w); return `M${n1(cx)} ${n1(cy)}L${n1(cx + Math.cos(a - 0.3) * r)} ${n1(cy + Math.sin(a - 0.3) * r)}Q${n1(cx + Math.cos(a) * r * 1.4)} ${n1(cy + Math.sin(a) * r * 1.4)} ${n1(cx + Math.cos(a + 0.3) * r)} ${n1(cy + Math.sin(a + 0.3) * r)}Z`; }).join(""); });
  return (
    <>
      <path d={all.map(({ x, y, h, lean }) => `M${n1(x)} ${n1(y)}Q${n1(x)} ${n1(y - h * 0.5)} ${n1(x + lean)} ${n1(y - h)}`).join("")} fill="none" stroke={INK} strokeWidth="3.600" /><path d={all.map(({ x, y, h, lean }) => `M${n1(x)} ${n1(y)}Q${n1(x)} ${n1(y - h * 0.5)} ${n1(x + lean)} ${n1(y - h)}`).join("")} fill="none" stroke="#5FAE4E" strokeWidth="1.600" />
      <path d={all.map(({ x, y, h }) => `M${n1(x)} ${n1(y - 2)}Q${n1(x - 8)} ${n1(y - h * 0.3)} ${n1(x - 6)} ${n1(y - h * 0.55)}Q${n1(x - 1)} ${n1(y - h * 0.4)} ${n1(x)} ${n1(y - 2)}Z`).join("")} fill="#5FAE4E" stroke={INK} strokeWidth="1.300" />
      {["#FFFFFF", "#E5533D", "#FFFFFF", "#F2B632"].map((c, k) => <path key={k} d={petals.filter((_, i) => i % 4 === k).join("")} fill={c} stroke={INK} strokeWidth="1.400" />)}
      <path d={all.filter(({ i }) => i % 2 === 0).map(({ x, y, h, lean }) => ellipse(x + lean, y - h, 2.300 * bloom * size)).join("")} fill="#F2B632" />
    </>
  );
};
/** The big envelope behind the object, seen from its back: lining, letters, pocket, flap and its seal. */
const PACK = { left: -46, right: 246, top: 48, low: 196, tip: 142 };
const BigEnvelope: React.FC<{ t: number; room: number }> = ({ t, room }) => {
  const { left: l, right: r, top, low, tip } = PACK;
  const come = arrive(t, 4, 20);
  const open = flapAt(t);
  const a = open * Math.PI * 0.97; // turn of the flap round the upper edge
  const point = top + (tip - top) * Math.cos(a) * (Math.cos(a) < 0 ? Math.min(1, (top + room - 8) / (tip - top)) : 1);
  const isUp = Math.cos(a) < 0;
  const swell = swellAt(t);
  const shake = shakeAt(t);
  const bulge = 7 * swell;
  const body = `M${l} ${top}Q100 ${n1(top - bulge * 0.4)} ${r} ${top}Q${n1(r + bulge)} ${n1((top + low) / 2)} ${r} ${low}Q100 ${n1(low + bulge * 0.5)} ${l} ${low}Q${n1(l - bulge)} ${n1((top + low) / 2)} ${l} ${top}Z`;
  const flap = `M${l} ${top}L${n1(92)} ${n1(point)}Q100 ${n1(point + (isUp ? -5 : 5))} 108 ${n1(point)}L${r} ${top}Z`;
  const age = t - BIG_BURST;
  const off = softStart(age, 8);
  const seal = age > 0 ? { x: 100 + off * 2.200, y: top + (tip - top) * Math.cos(FLAP_READY * Math.PI * 0.97) - 8 - 4.600 * off + 0.130 * off * off, turn: off * 6 } : { x: 100, y: point - 8, turn: 0 };
  const inner = `M${l + 7} ${top}L100 ${n1(mix(top, point, 0.88))}L${r - 7} ${top}Z`;
  const pattern = range(24).map((i) => { const x = l + 14 + i * 11.500; const reach = (1 - Math.abs(x - 100) / (r - 100)) * (top - point) * 0.84; return reach > 3 ? `M${n1(x)} ${top}L${n1(x + (100 - x) * 0.12)} ${n1(top - reach)}` : ""; }).join("");
  // letters that cannot wait look out at the corners before it is time
  const peek = swell * (0.7 + 0.3 * Math.min(1, (shake / 2) ** 2));
  return (
    <g transform={`translate(${n1(shake)} 0) rotate(${n1(shake * 0.55)} 100 190) translate(100 190) scale(${come.toFixed(3)}) translate(-100 -190)`} stroke={INK} strokeWidth="2.600">
      <path d={body} fill={INK} stroke="none" opacity="0.14" transform="translate(5 7)" />
      <path d={body} fill="#3E6FC2" />
      {isUp && <><path d={flap} fill="#E7B870" /><path d={inner} fill="#3E6FC2" strokeWidth="1.300" /><path d={pattern} stroke="#9DBDF2" strokeWidth="2.200" strokeDasharray="4 3" /></>}
      {peek > 0 && [[-22, 0.55, 0], [28, -0.25, 1], [172, 0.3, 3], [218, -0.5, 4]].map(([x, lean, c], i) => { const out = soft(peek, i * 0.12, i * 0.12 + 0.6); return <path key={i} d="M-19 0V-26H19V0Z" transform={`translate(${x} ${n1(top + 30 - 27 * out)}) rotate(${n1((lean * 26 + shake * 2) * out)})`} fill={COVERS[c]} strokeWidth="2" opacity={soft(peek, 0, 0.3).toFixed(3)} />; })}
      {/* pocket: side flaps, then the lower one; every fold has its shade */}
      <path d={`M${l} ${top}L${n1(88)} ${n1(128)}Q100 ${n1(136 + bulge * 0.4)} 112 128L${r} ${top}Q${n1(r + bulge)} ${n1((top + low) / 2)} ${r} ${low}Q100 ${n1(low + bulge * 0.5)} ${l} ${low}Q${n1(l - bulge)} ${n1((top + low) / 2)} ${l} ${top}Z`} fill="#F3CE8E" />
      <path d={`M${l} ${low}L${n1(86)} ${n1(116 - bulge)}Q100 ${n1(106 - bulge)} 114 ${n1(116 - bulge)}L${r} ${low}Q100 ${n1(low + bulge * 0.5)} ${l} ${low}Z`} fill="#F8DCA6" /><path d={`M${l + 8} ${low - 3}L88 ${n1(121 - bulge)}`} stroke="#fff" strokeWidth="2.600" opacity="0.8" /><path d={`M${l + 5} ${low - 5}H${r - 5}`} stroke="#D9A860" strokeWidth="3" />
      {!isUp && <><path d={flap} fill="#D9A860" stroke="none" transform="translate(0 6)" opacity="0.7" /><path d={flap} fill="#F3CE8E" /><path d={`M${l + 12} ${top + 3}L94 ${n1(point - 7)}`} stroke="#fff" strokeWidth="2.200" opacity="0.7" /></>}
      {age < 62 && <g transform={`translate(${n1(seal.x)} ${n1(seal.y)}) rotate(${n1(seal.turn)})`} opacity={(1 - soft(age, 34, 62)).toFixed(2)}><circle r="15" fill="#E5533D" strokeWidth="2.200" /><path d={HEART_PATH(0, 1, 7.500)} fill="#FFE9DC" strokeWidth="1.500" /><path d="M-10.500 -5A11.500 11.500 0 0 1 -4 -11" fill="none" stroke="#FFB4A2" strokeWidth="2.400" /></g>}
    </g>
  );
};
/** A snail carries one letter through a day and a night to the box, and the good news bursts out, below and round the object. */
const LetterBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const land = landOf(zone, W, H);
  const { a, b, left, right, ground, size, isShort, top, room } = land;
  const day = dayAt(t);
  const night = 1 - day;
  const glow = glowAt(t);
  const rise = (1 - arrive(t, 0, 20)) * 60;
  const tone = (light: string, dark: string) => interpolateColors(night, [0, 1], [light, dark]);
  const boxAt = isShort ? b + 22 : b + 14;
  const post = boxAt - 28 * size;
  const crawl = crawlAt(t);
  const from = isShort ? left + 12 : 196;
  const floor = ground + (isShort ? 6 : 4);
  const corner = ramp(crawl, 1, 1.4);
  const snail = { x: crawl < 1 ? mix(from, post - 30 * size, crawl) : mix(post - 30 * size, post - 1.500, EASE.inOut(corner)), y: crawl < 1 ? floor : floor - (30 * EASE.inOut(corner) + 33 * EASE.inOut(ramp(crawl, 1.2, 2))) * size, turn: -90 * EASE.inOut(corner) };
  const hand = soft(t, TRIP.slot - 3, TRIP.gulp - 1);
  // it leaves the shell exactly where it was tied on: middle of the letter on the snail, turned with the shell and the snail
  const lean = shellLeanAt(t);
  const [tc, ts] = [Math.cos((lean * Math.PI) / 180), Math.sin((lean * Math.PI) / 180)];
  const [ox, oy] = [-6 - tc + 43 * ts, -6 - ts - 43 * tc];
  const [sc, ss] = [Math.cos((snail.turn * Math.PI) / 180), Math.sin((snail.turn * Math.PI) / 180)];
  const tied = { x: snail.x + (ox * sc - oy * ss) * size * SNAIL, y: snail.y + (ox * ss + oy * sc) * size * SNAIL };
  const letter = { x: mix(tied.x, boxAt, hand), y: mix(tied.y, floor - 92 * size, hand) - Math.sin(hand * Math.PI) * 30 * size, turn: mix(snail.turn + lean - 7, -8, hand), k: size * mix(SNAIL, 1, hand) };
  const onItsWay = hand > 0 && hand < 1 && (
    <g transform={`translate(${n1(letter.x)} ${n1(letter.y)}) rotate(${n1(letter.turn)}) scale(${letter.k.toFixed(3)})`} stroke={INK} strokeWidth="2"><path d="M-17 -11H17V11H-17Z" fill="#FFFDF6" /><path d="M-17 11L-4 0M17 11L4 0M-17 -11L0 4L17 -11" fill="none" strokeWidth="1.500" /><path d={HEART_PATH(0, 2, 4)} fill="#E5533D" strokeWidth="1.300" /><path d="M-9 -11Q-10 0 -9 11M9 -11Q10 0 9 11" stroke="#B4423A" strokeWidth="1.500" fill="none" opacity={(1 - soft(hand, 0, 0.4)).toFixed(3)} /></g>
  );
  const [sun, moon] = [sunAt(t), moonAt(t)];
  const arc = (q: number, high: number) => [mix(left + 10, right - 10, q), ground - 34 - Math.sin(Math.max(0, Math.min(1, q)) * Math.PI) * high + 14 * soft(Math.max(-q, q - 1), 0, 0.035)] as const;
  const [sx, sy] = arc(sun, isShort ? 104 : 96);
  const [mx, my] = arc(moon, isShort ? 110 : 100);
  const news = lettersAt("nws", t - TRIP.burst, isLite ? 10 : 18, { x: boxAt, y: ground - 92 * size, wide: 1.450, far: [50, 170], floor: [ground + 4, ground + (isShort ? 19 : 9)], low: isShort ? 0.72 : 0.8, big: [0.75 * size, 1.050 * size] }).filter((q) => q.x > left - 12);
  const upThere = lettersAt("upt", t - BIG_BURST, isLite ? 9 : 16, { x: 100, y: 74, wide: 1.350, far: [90, 175], floor: [186, 203], low: (74 + room - 14) / 113, big: [0.95, 1.450] });
  const milestones = [3, 2, 1].map((n, i) => ({ n, x: mix(from + 40, post - 22, (i + 0.35) / 3) }));
  const trail = `M${n1(from - 60)} ${n1(floor + 1)}H${n1(Math.min(snail.x - 20 * size * (1 - corner), post))}${corner > 0.5 ? `M${n1(post - 1)} ${n1(floor)}V${n1(Math.min(floor, snail.y + 24 * size))}` : ""}`;
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
      <g transform={land.place}>
        <Sky id={id} land={land} colors={[tone("#D3ECFA", isShort ? "#7B82C4" : "#C9CCEC"), tone("#BFE3F8", isShort ? "#3C4590" : "#B4B9E2"), interpolateColors(glow, [0, 1], [tone("#DDF1F6", isShort ? "#434C99" : "#BEC2E6"), "#F7A9A0"]), interpolateColors(glow, [0, 1], [tone("#FFF3D6", isShort ? "#5C62AC" : "#CDCEEA"), "#FFC77E"])]} />
        <path d={range(isLite ? 12 : 28).map((i) => { const [x, y] = [mix(left, right, pick(i, "lsx")), mix(top + 26, ground - 70, pick(i, "lsy"))]; const r = 0.7 + pick(i, "lsr") * 1.100; return `M${n1(x - r)} ${n1(y)}L${n1(x)} ${n1(y - r)}L${n1(x + r)} ${n1(y)}L${n1(x)} ${n1(y + r)}Z`; }).join("")} fill="#FFF6D0" opacity={(night ** 2).toFixed(2)} />
        <circle cx={n1(sx)} cy={n1(sy)} r="23" fill="#FFE28A" opacity="0.5" /><circle cx={n1(sx)} cy={n1(sy)} r="16" fill="#FFD04A" stroke={INK} strokeWidth="1.500" />
        {moon > -0.16 && moon < 1.16 && <g transform={`translate(${n1(mx)} ${n1(my)})`}><circle r="22" fill="#FFF6D0" opacity="0.16" /><path d="M5 -14A14.500 14.500 0 1 0 13 7A11.500 11.500 0 0 1 5 -14Z" fill="#FFF3C4" stroke={INK} strokeWidth="1.500" /></g>}
        <g transform={`translate(0 ${n1(rise * 0.5)})`}>
          <path d={hills(land, 62, 330, "lh1")} fill={tone("#A9D6B0", "#3B4C7E")} /><path d={hills(land, 38, 190, "lh2")} fill={tone("#7DBB72", "#2F4468")} />
          {/* a cottage on the hill: its lamp is on as long as it is dark */}
          <g transform={`translate(${n1(isShort ? 48 : a - 30)} ${n1(ground - 14)}) scale(${isShort ? 1 : 2})`} stroke={INK} strokeWidth="1.300"><path d="M9 -24v-13h5v10" fill="#C9796A" /><path d="M-15 0V-16H15V0Z" fill={tone("#FFF6E2", "#9C97BE")} /><path d="M-19 -15L0 -31L19 -15Z" fill={tone("#D3604F", "#7A4664")} /><path d="M-10 -11h7v7h-7ZM4 -11h7v7h-7Z" fill={tone("#A9CBEA", "#FFD95A")} /></g>
          <path d={range(Math.ceil((right - left) / 46)).map((i) => { const x = left + 14 + i * 46 + pick(i, "bsx") * 20; const s = 0.7 + pick(i, "bss") * 0.6; return `M${n1(x - 15 * s)} ${n1(ground)}a${n1(8 * s)} ${n1(8 * s)} 0 0 1 ${n1(6 * s)} ${n1(-11 * s)}a${n1(9 * s)} ${n1(9 * s)} 0 0 1 ${n1(17 * s)} ${n1(-1 * s)}a${n1(8 * s)} ${n1(8 * s)} 0 0 1 ${n1(7 * s)} ${n1(12 * s)}Z`; }).join("")} fill={tone("#4E9A57", "#22405A")} />
        </g>
        <BigEnvelope t={t} room={room} />
        <Letters letters={upThere} />
        <g transform={`translate(0 ${n1(rise)})`}>
          <Ground id={id} land={land} color={tone("#86C25F", "#34567A")} edge={tone("#5E9E4A", "#24406A")} />
          <path d={trail} fill="none" stroke={tone("#F4FFF0", "#BFD2F7")} strokeWidth="4" opacity="0.75" /><path d={trail} fill="none" stroke="#fff" strokeWidth="1.500" strokeDasharray="7 5 2 9" />
          {milestones.map(({ n, x }) => <g key={n} transform={`translate(${n1(x)} ${n1(ground + 1)}) scale(${size.toFixed(3)})`} stroke={INK} strokeWidth="1.700"><path d="M-2 1V-27H2V1Z" fill="#9A6A44" /><path d="M-15 -24H9L17 -17L9 -10H-15L-11 -17Z" fill={tone("#FFD04A", "#B9A46C")} /><path d="M-10 -21.500H8" stroke="#fff" strokeWidth="1.300" opacity="0.6" /><text x="0" y="-13.300" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="10" fill={INK} stroke="none">{n} cm</text></g>)}
          <g transform={`translate(${n1(boxAt)} ${n1(floor)}) scale(${size.toFixed(3)})`}><LetterBox t={t} day={day} isBack /><YesCard t={t} /></g>
          {hand >= 0.5 && onItsWay}
          <g transform={`translate(${n1(boxAt)} ${n1(floor)}) scale(${size.toFixed(3)})`}><LetterBox t={t} day={day} /></g>
          <Letters letters={news} />
          <g transform={`translate(${n1(snail.x)} ${n1(snail.y)}) rotate(${n1(snail.turn)}) scale(${(size * SNAIL).toFixed(3)})`}><Snail t={t} night={night} hasLetter={hand <= 0} turn={snail.turn} /></g>
          {hand < 0.5 && onItsWay}
          <Flowers land={land} bloom={bloomAt(t)} t={t} />
          {/* fireflies: each breathes its light slowly */}
          {night > 0.2 && <path d={range(9).map((i) => { const x = mix(left + 20, right - 20, pick(i, "ffx")) + Math.sin(t * 0.04 + i * 2) * 12; const y = ground - 14 - pick(i, "ffy") * 52 + Math.sin(t * 0.06 + i) * 6; return ellipse(x, y, 2.300 * (0.15 + 0.85 * Math.sin(t * 0.045 + i * 1.3) ** 2) * ramp(night, 0.2, 0.9)); }).join("")} fill="#F4FF9A" stroke="#7E9A2E" strokeWidth="0.700" />}
        </g>
      </g>
    </Full>
  );
};
/** The burst throws the object up; a few letters come down in front of it. */
const LetterFront: React.FC<ObjectFx> = ({ size, duration, room = 52, ...fx }) => {
  const id = cleanId(useId());
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const age = t - BIG_BURST;
  const hop = Math.min(18, room * 0.4) * hump(age - 2, 44);
  return (
    <>
      <MoveObject id={id} size={size} x={shakeAt(t) * 0.5} y={-hop} turn={shakeAt(t) * 0.5} />
      <OnObject size={size} opacity={seen}><Letters letters={lettersAt("frt", age, isLite ? 3 : 6, { x: 100, y: 70, wide: 1.150, far: [90, 160], floor: [194, 206], low: (70 + room - 14) / 113, big: [1, 1.350] })} /></OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ checklistRain */
const WATER = { deep: "#3F8FD8", light: "#A9D8F7" };
const LINES = [
  { text: "A HOME", icon: "M-7 0V-8L0 -14L7 -8V0Z M-2 0v-5h4v5" },
  { text: "A JOB", icon: "M-8 0V-10H8V0Z M-3 -10v-3.500h6v3.500 M-8 -5H8" },
  { text: "GERMAN", icon: "M-8 -3V-13H8V-3H0L-5 1V-3Z M-4 -9.500H4 M-4 -6.500H1" },
  { text: "FRIENDS", icon: HEART_PATH(0, -6, 6.500) },
];
const GREEN = { face: "#4DB355", shade: "#2C8440", rib: "#C9F0B4" };
/** One leaf with its shaded half, rib and veins. */
const Leaf: React.FC<{ leaf: ReturnType<typeof leafOf>; line: number; isFine?: boolean }> = ({ leaf, line, isFine }) => (
  <>
    <path d={leaf.outline} fill={GREEN.face} stroke={INK} strokeWidth={line} /><path d={leaf.shade} fill={GREEN.shade} opacity="0.75" />
    {isFine && <path d={leaf.veins} fill="none" stroke={GREEN.rib} strokeWidth={line * 0.6} opacity="0.7" />}<path d={leaf.rib} fill="none" stroke={GREEN.rib} strokeWidth={line * 0.75} />
  </>
);
/** The list: a stand of four open boxes, each the square of one line. Its foot is 0 0, the boxes stand 40 apart. */
const ROW = { high: 40, top: -172, box: 34 };
const rowY = (row: number) => ROW.top + 36 + row * ROW.high; // lower edge of box `row`
const CheckStand: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="2.200">
    <Shadow x={62} rx={92} ry={4.500} opacity={0.24} />
    <path d="M-2 0V-176H5V0ZM138 0V-176H145V0Z" fill="#B5804F" /><path d="M2 0V-176H5V0ZM142 0V-176H145V0Z" fill="#7F5332" stroke="none" />
    <path d="M-8 -180H151V-173H-8Z" fill="#D7A36C" /><path d="M-4 -178H140" stroke="#F4D3A6" strokeWidth="1.600" />
    {LINES.map(({ text, icon }, row) => {
      const y = rowY(row);
      const age = wateredFor(row, t);
      const grown = growthAt(age);
      const wet = soft(age, 0, 20);
      const done = soft(t, tickedAt(row) - 6, tickedAt(row) + 18);
      const nod = swing(t - tickedAt(row), 0.07, 0.2, 0.25) + Math.sin(t * 0.07 + row) * 0.015;
      const left = leafOf(20, y - 9, -2.35 + nod, 17, 4.200, ramp(grown, 0, 0.6), -0.5);
      const right = leafOf(20, y - 9, -0.95 + nod, 42, 5.600, ramp(grown, 0.22, 1), 0.35);
      return (
        <g key={row}>
          <path d={box(-6, y, 155, 5)} fill="#D7A36C" strokeWidth="1.800" /><path d={box(-4, y + 5.500, 150, 2.500)} fill={INK} stroke="none" opacity="0.16" />
          {/* the square: thick white frame, its inside, earth that gets dark with water */}
          <path d={box(6, y - ROW.box, ROW.box, ROW.box)} fill="#fff" strokeWidth="2.600" /><path d={box(10, y - ROW.box + 4, ROW.box - 8, ROW.box - 8)} fill={interpolateColors(done, [0, 1], ["#DCE6F2", "#E4F8DF"])} strokeWidth="1.600" /><path d={`M10 ${y - ROW.box + 4}h${ROW.box - 8}v3.500h${8.500 - ROW.box}V${y - 4}h-3Z`} fill={INK} stroke="none" opacity="0.14" />
          <path d={`M10 ${y - 4}V${y - 10}Q15 ${y - 13} 20 ${y - 11.500}T36 ${y - 10.500}V${y - 4}Z`} fill={interpolateColors(wet, [0, 1], ["#B98A62", "#6B4327"])} strokeWidth="1.500" /><path d={`M14 ${y - 7.500}h1.500M22 ${y - 6.500}h1.500M29 ${y - 8}h1.500M25 ${y - 9.500}h1M18 ${y - 9.500}h1`} stroke="#E8C9A6" strokeWidth="1.500" />
          {/* the line of the list, painted on a slate; a finished one lights up */}
          <path d={box(48, y - 30, 88, 25)} fill={interpolateColors(done, [0, 1], ["#33415F", "#1F7A46"])} strokeWidth="2" /><path d={`M50.500 ${y - 28}H133.500`} stroke="#fff" strokeWidth="1.300" opacity="0.35" /><path d={icon} transform={`translate(62 ${y - 11}) scale(.9)`} fill="none" stroke="#fff" strokeWidth="1.900" />
          <text x="75" y={y - 11.500} fontFamily={FONT.display} fontWeight="700" fontSize="17" letterSpacing="0.400" fill="#fff" stroke="none">{text}</text>
          {grown > 0.001 && <><Leaf leaf={left} line={1.900 * soft(grown, 0, 0.16)} /><Leaf leaf={right} line={1.900 * soft(grown, 0.2, 0.36)} isFine /></>}
          {done > 0 && done < 1 && <path d={range(8).map((i) => { const a = (i / 8) * 6.283 + 0.4; const r = 20 + done * 12; return `M${n1(26 + Math.cos(a) * r)} ${n1(y - 20 + Math.sin(a) * r)}l${n1(Math.cos(a) * 7 * hump(done, 1))} ${n1(Math.sin(a) * 7 * hump(done, 1))}`; }).join("")} stroke={GREEN.shade} strokeWidth="2.400" />}
        </g>
      );
    })}
  </g>
);
/** Pipe, tipping bucket and rain chain, in the units of the stand: the chain hangs at x = -16, the bucket turns at -58 / -178. */
const CHAIN_X = -17;
const Waterworks: React.FC<{ t: number; pipeX: number }> = ({ t, pipeX }) => {
  const { turn, level, pour } = bucketAt(t);
  const flow = flowAt(t);
  const cups = range(ROWS).map((i) => ({ i, y: rowY(i) - 25, shake: swing(t - (tickedAt(i) - 26), 3.500, 0.2, 0.25) + Math.sin(t * 0.06 + i) * 1.500 }));
  const [px, py] = [-52, -166];
  const run = (t * 0.7) % 6;
  return (
    <g stroke={INK} strokeWidth="2">
      {/* mouth of the pipe and its water */}
      {flow > 0.02 && <><path d={`M${pipeX + 9} -190Q${px - 9} -191 ${px - 8} ${-168 - level * 6}`} fill="none" stroke={INK} strokeWidth={n1(6.500 * flow + soft(flow, 0, 0.2))} /><path d={`M${pipeX + 9} -190Q${px - 9} -191 ${px - 8} ${-168 - level * 6}`} fill="none" stroke={WATER.deep} strokeWidth={n1(4.500 * flow)} /><path d={`M${pipeX + 9} -191Q${px - 9} -192 ${px - 8} -172`} fill="none" stroke="#fff" strokeWidth="1.300" strokeDasharray="4 5" strokeDashoffset={n1(-run * 1.500)} /></>}
      {/* gallows of the bucket */}
      <path d={`M${px} -176V0`} strokeWidth="6.500" /><path d={`M${px} -176V-1`} stroke="#8C9AB8" strokeWidth="2.600" /><path d={`M${px - 13} 0h26`} strokeWidth="5" />
      {/* water out of the bucket into the first cup */}
      {pour > 0.02 && <><path d={`M${px + 18} -158Q${CHAIN_X - 2} -160 ${CHAIN_X} ${n1(cups[0].y)}`} fill="none" strokeWidth={n1(9 * pour + 2 * soft(pour, 0, 0.2))} /><path d={`M${px + 18} -158Q${CHAIN_X - 2} -160 ${CHAIN_X} ${n1(cups[0].y)}`} fill="none" stroke={WATER.deep} strokeWidth={n1(9 * pour)} /><path d={`M${px + 19} -160Q${CHAIN_X} -161 ${CHAIN_X + 1} ${n1(cups[0].y)}`} fill="none" stroke={WATER.light} strokeWidth={n1(3 * pour)} strokeDasharray="7 4" strokeDashoffset={n1(-t * 1.8)} /></>}
      <g transform={`translate(${px} ${py}) rotate(${n1(turn)})`}>
        <path d="M-19 -15H19L13 13H-13Z" fill="#8FA2C4" /><path d={`M${n1(-13 - level * 5)} ${n1(12 - level * 24)}H${n1(13 + level * 5)}L13 12H-13Z`} fill={WATER.deep} strokeWidth="1.300" />{level > 0.05 && <path d={`M${n1(-12 - level * 5)} ${n1(12 - level * 24)}q6 ${n1(-2 * Math.sin(t * 0.26))} 12 0t12 0`} fill="none" stroke={WATER.light} strokeWidth="2" />}
        <path d="M-19 -15H19L18 -9L13 13H-13L-18 -9Z" fill="none" /><path d="M-20.500 -15H20.500" strokeWidth="5" /><path d="M-19.500 -15H19.500" stroke="#DCE5F4" strokeWidth="2" /><path d="M-10 -9L-7.500 8" stroke="#fff" strokeWidth="2.200" opacity="0.7" /><path d="M8 13L11 -9" strokeWidth="1.200" opacity="0.5" /><circle r="4" fill="#F2B632" strokeWidth="1.700" />
      </g>
      {/* the rain chain */}
      <path d={`M${CHAIN_X} -177V-6`} strokeWidth="1.600" strokeDasharray="4 3" /><path d={`M${CHAIN_X - 4} -177H-4`} strokeWidth="5" /><path d={`M${CHAIN_X - 4} -177H-4`} stroke="#8C9AB8" strokeWidth="1.700" />
      {cups.map(({ i, y }) => { const s = i > 0 ? streamAt(i, t) : null; if (!s) return null; const [p, q] = [mix(cups[i - 1].y + 10, y, s.tail), mix(cups[i - 1].y + 10, y, s.head)]; return <g key={i} fill="none"><path d={`M${CHAIN_X} ${n1(p)}V${n1(q)}`} strokeWidth="6.500" /><path d={`M${CHAIN_X} ${n1(p)}V${n1(q)}`} stroke={WATER.deep} strokeWidth="4" /><path d={`M${CHAIN_X + 0.800} ${n1(p)}V${n1(q)}`} stroke={WATER.light} strokeWidth="1.400" strokeDasharray="5 4" strokeDashoffset={n1(-t * 1.8)} /></g>; })}
      {cups.map(({ i, y, shake }) => {
        const age = wateredFor(i, t) + 5;
        const full = soft(age, 0, 13) * (1 - 0.6 * soft(age, 14, 60));
        const jet = hump(age - 2, 28);
        return (
          <g key={i} transform={`rotate(${n1(shake)} ${CHAIN_X} ${n1(y - 14)})`}>
            {/* its spout lets the water into the box */}
            {jet > 0.02 && <><path d={`M${CHAIN_X + 9} ${n1(y + 3)}Q12 ${n1(y + 1)} 16 ${n1(y + 14)}`} fill="none" strokeWidth={n1(4.500 * jet + 1.500 * soft(jet, 0, 0.3))} /><path d={`M${CHAIN_X + 9} ${n1(y + 3)}Q12 ${n1(y + 1)} 16 ${n1(y + 14)}`} fill="none" stroke={WATER.deep} strokeWidth={n1(4 * jet)} /></>}
            <path d={`M${CHAIN_X + 5} ${n1(y + 3)}l9 -2.500v4l-9 3Z`} fill="#D08A4E" strokeWidth="1.500" /><path d={`M${CHAIN_X - 10} ${n1(y - 5)}H${CHAIN_X + 10}Q${CHAIN_X + 9} ${n1(y + 9)} ${CHAIN_X} ${n1(y + 10)}Q${CHAIN_X - 9} ${n1(y + 9)} ${CHAIN_X - 10} ${n1(y - 5)}Z`} fill="#D08A4E" /><path d={`M${CHAIN_X + 4} ${n1(y - 4)}H${CHAIN_X + 9}Q${CHAIN_X + 8} ${n1(y + 8)} ${CHAIN_X} ${n1(y + 9.500)}Q${CHAIN_X + 5} ${n1(y + 4)} ${CHAIN_X + 4} ${n1(y - 4)}Z`} fill="#8A4F27" stroke="none" opacity="0.7" /><path d={`M${CHAIN_X - 6} ${n1(y - 1)}q0.500 4 3 6`} stroke="#FFD9B0" strokeWidth="1.800" fill="none" /><path d={ellipse(CHAIN_X, y - 5, 10, 2.600)} fill={interpolateColors(full, [0, 0.35], ["#6E3F20", WATER.light])} strokeWidth="1.600" />
          </g>
        );
      })}
    </g>
  );
};
/** Rain barrel with a frog: it calls for every tick, and goes for a swim when the sun is out. */
const Barrel: React.FC<{ t: number }> = ({ t }) => {
  const frog = frogAt(t);
  const { splash } = frog;
  const blink = hump((t % 74) - 58, 14);
  const eyes = soft(splash, 24, 50);
  const wave = Math.sin(t * 0.2) * 0.5 * rainAt(t) + swing(splash, 2.400, 0.24, 0.12);
  return (
    <g stroke={INK} strokeWidth="2.200">
      <Shadow x={4} rx={40} ry={5} opacity={0.24} />
      <path d="M-28 -66Q-37 -34 -28 -1Q0 5 28 -1Q37 -34 28 -66Z" fill="#B5713F" /><path d="M12 1.500Q20 -34 14 -66H28Q37 -34 28 -1Z" fill="#7C4626" stroke="none" opacity="0.75" /><path d="M-18 -66Q-25 -34 -18 1M-6 -66Q-9 -34 -6 2.500M7 -66Q10 -34 7 2.500M19 -66Q26 -34 19 1" fill="none" stroke="#7C4626" strokeWidth="1.500" />
      <path d="M-32.500 -50Q0 -43 32.500 -50M-31.500 -14Q0 -7 31.500 -14" fill="none" strokeWidth="6.500" /><path d="M-32 -50Q0 -43 32 -50M-31 -14Q0 -7 31 -14" fill="none" stroke="#9FAECB" strokeWidth="2.800" />
      <path d={ellipse(0, -66, 28.500, 7.500)} fill="#8A4F27" /><path d={ellipse(0, -65 - wave * 0.4, 25, 5.600)} fill={WATER.deep} strokeWidth="1.300" /><path d={`M-17 ${n1(-66 + wave * 0.5)}q6 -2 12 0M2 ${n1(-63.500 - wave * 0.5)}q6 -2 13 0`} fill="none" stroke={WATER.light} strokeWidth="1.700" />
      {splash >= 0 && splash < 44 && <path d={ellipse(-13, -65.500, 1 + splash * 0.38, 0.4 + splash * 0.09)} fill="none" stroke="#fff" strokeWidth="1.500" opacity={(soft(splash, 0, 6) * (1 - soft(splash, 10, 44))).toFixed(2)} />}
      {splash >= 0 && splash < 42 && <path d={range(13).map((i) => { const a = (i / 12) * 2 - 1; const slow = splash * 0.6; const h = (3.800 + pick(i, "bar") * 2.600) * slow - 0.32 * slow * slow; return h > -4 ? ellipse(-13 + a * 1.700 * slow + a * 5, -67 - h, (1.500 + pick(i, "bas") * 1.800) * soft(splash, 0, 6) * ramp(h, -4, 3)) : ""; }).join("")} fill={WATER.light} strokeWidth="1.200" />}
      {eyes > 0 && <g opacity={soft(eyes, 0, 0.5).toFixed(3)} transform={`translate(-13 ${n1(-64 - eyes * 5)})`}><path d="M-9 4Q-10 -3 -5 -3Q0 -5 5 -3Q10 -3 9 4Z" fill="#7CC24E" strokeWidth="1.700" /><circle cx="-5" cy="-4" r="3.600" fill="#fff" strokeWidth="1.500" /><circle cx="5" cy="-4" r="3.600" fill="#fff" strokeWidth="1.500" /><path d="M-5 -4.500v.6M5 -4.500v.6" strokeWidth="3" /></g>}
      {/* its seat is a board over half of the barrel */}
      <path d="M2 -70H36V-65H2Z" fill="#E2B27E" strokeWidth="1.800" />
      {!frog.isIn && <g opacity={frog.seen.toFixed(2)} transform={`translate(${n1(18 + frog.x)} ${n1(-70 + frog.y)}) rotate(${n1(frog.turn)} 0 -8) scale(${(1 + frog.squash).toFixed(3)} ${(1 - frog.squash).toFixed(3)})`}>
        <path d="M-12 0Q-20 -1 -17 -8Q-12 -13 -6 -9ZM12 0Q20 -1 17 -8Q12 -13 6 -9Z" fill="#5BA136" strokeWidth="1.800" /><path d="M-12 -4Q-13 -20 0 -20T12 -4Q11 0 0 0T-12 -4Z" fill="#7CC24E" strokeWidth="2" /><path d="M-6 -1Q-7 -9 0 -9.500T6 -1Z" fill="#E8F5B8" stroke="none" />
        {frog.sac > 0.05 && <path d={ellipse(0, -6 + frog.sac, 8.500 * frog.sac, 6.500 * frog.sac)} fill="#F6FBD0" strokeWidth="1.700" />}
        <path d="M-8 -12Q0 -8.500 8 -12" fill="none" strokeWidth="1.700" /><circle cx="-6.500" cy="-20" r="4.600" fill="#7CC24E" strokeWidth="1.700" /><circle cx="6.500" cy="-20" r="4.600" fill="#7CC24E" strokeWidth="1.700" /><path d={[-1, 1].map((side) => `M${n1(side * 6.500 - 2 * blink)} -20.500l${n1(4 * blink)} ${n1(0.800 - 0.800 * blink)}`).join("")} strokeWidth={n1(4 - 2.500 * blink)} /><path d="M-9 0h-4M-7 0l-1 2M9 0h4M7 0l1 2" strokeWidth="2" />
      </g>}
      {frog.calls !== undefined && <text x={n1(34 + frog.calls * 0.35)} y={n1(-90 - frog.calls * 0.5)} fontFamily={FONT.display} fontWeight="700" fontStyle="italic" fontSize="14" fill="#2C8440" stroke="#fff" strokeWidth="3" paintOrder="stroke" opacity={inOut(frog.calls, 34, 10, 14).toFixed(2)}>quak!</text>}
    </g>
  );
};
const cloudPath = (x: number, y: number, s: number) => `M${n1(x - 46 * s)} ${n1(y)}a${n1(15 * s)} ${n1(15 * s)} 0 0 1 ${n1(8 * s)} ${n1(-27 * s)}a${n1(23 * s)} ${n1(23 * s)} 0 0 1 ${n1(40 * s)} ${n1(-11 * s)}a${n1(18 * s)} ${n1(18 * s)} 0 0 1 ${n1(31 * s)} ${n1(13 * s)}a${n1(13 * s)} ${n1(13 * s)} 0 0 1 ${n1(9 * s)} ${n1(25 * s)}Z`;
/** Rain runs through pipe, bucket and cups into the boxes of a list; every line grows its own tick, and one big one behind the object. */
const CheckBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const land = landOf(zone, W, H);
  const { a, left, right, ground, size, isShort, top, lane, room } = land;
  const sun = EASE.inOut(ramp(t, CLEAR - 14, CLEAR + 40));
  const rise = (1 - arrive(t, 0, 20)) * 60;
  const tone = (wet: string, dry: string) => interpolateColors(sun, [0, 1], [wet, dry]);
  const stand = { x: isShort ? 40 : 356, y: ground + (isShort ? 4 : 3) };
  const pipe = isShort ? lane[0] : stand.x - 96;
  const barrel = { x: isShort ? right - 34 : a - 20, y: ground + (isShort ? 9 : 4) };
  const low = dropsAt("rnl", t, isLite ? 20 : isShort ? 60 : 110, { left: left - 6, right: right + 10, top: isShort ? top + 14 : -20, floorAt: (i) => ground + 3 + pick(i, "rnf") * (isShort ? 17 : 8) });
  const eaves = 200; // the gutter under the object, on a Short
  const high = isShort ? dropsAt("rnh", t, isLite ? 18 : 52, { left: left + 2, right: right + 8, top: 12, floorAt: () => eaves }) : null;
  const clouds = [{ x: 14, y: 12, s: 1.250 }, { x: 196, y: 6, s: 1.150 }, { x: 106, y: 0, s: 1.050 }, { x: -58, y: 2, s: 0.8 }, { x: 262, y: 14, s: 0.850 }].map((c, i) => ({ ...c, y: Math.max(c.y, 38 * c.s + 7 - Math.min(40, room)), x: c.x + Math.sin(t * 0.02 + i * 2) * 4 + (c.x < 100 ? -1 : 1) * (right - 20) * EASE.in(ramp(t, CLEAR - 26 + i * 3, CLEAR + 44 + i * 3)) - (1 - soft(t, 0, 40)) * (c.x < 100 ? 180 : -180) }));
  const grown = bigGrowthAt(t);
  const sway = Math.sin(t * 0.045) * 0.012 + swing(t - CLEAR, 0.02, 0.14, 0.2);
  const short = leafOf(86, 196, -2.420 + sway, 138, 21, ramp(grown, 0, 0.5), -0.55);
  const long = leafOf(86, 196, -0.900 + sway, isShort ? Math.min(274, 236 + room) : 252, 27, ramp(grown, 0.2, 1), 0.42);
  const pearls = grown > 0.5 ? [short.at(0.4), short.at(0.72), long.at(0.45), long.at(0.68), long.at(0.86)].map(([x, y], i) => ({ x: x + (i % 2 ? 5 : -6), y: y + 3, r: (2 + pick(i, "prl") * 1.600) * ramp(grown, 0.5 + i * 0.08, 0.62 + i * 0.08) })) : [];
  const bow = soft(t, CLEAR + 4, CLEAR + 70);
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
      <g transform={land.place}>
        <Sky id={id} land={land} colors={[tone("#C3D0DE", "#CFEBFA"), tone("#A9BACD", "#B5E0F7"), tone("#B9C6D4", "#DDF2F4"), tone("#CBD3DC", "#FFF1CF")]} />
        {bow > 0 && ["#E5533D", "#F29B38", "#F7D54A", "#58B665", "#4A8FE0", "#8059C9"].map((c, i) => { const r = 136 - i * 5.800; const [cx, cy] = [isShort ? 118 : a + 20, ground - 34]; const end = Math.PI * (1 - bow); return <path key={c} d={`M${n1(cx - r)} ${n1(cy)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(cx + Math.cos(end) * r)} ${n1(cy - Math.sin(end) * r)}`} fill="none" stroke={c} strokeWidth="6.200" strokeLinecap="butt" opacity="0.62" />; })}
        <g transform={`translate(0 ${n1(rise * 0.5)})`}>
          {/* roofs of the yard and its brick wall with ivy */}
          <path d={range(Math.ceil((right - left + 60) / 44)).map((i) => { const x = left - 30 + i * 44; const h = 74 + pick(i, "yrd") * 22; return `M${n1(x)} ${n1(ground)}V${n1(ground - h)}L${n1(x + 11)} ${n1(ground - h - 17)}H${n1(x + 33)}L${n1(x + 44)} ${n1(ground - h)}V${n1(ground)}Z`; }).join("")} fill={tone("#8C9BB3", "#C9A9A6")} />
          <path d={range(Math.ceil((right - left + 60) / 44)).flatMap((i) => { const x = left - 30 + i * 44; const h = 74 + pick(i, "yrd") * 22; return [6, 18, 30].map((q) => box(x + q, ground - h + 8, 7, 9)); }).join("")} fill={tone("#FFD988", "#EAF4FA")} />
          <path d={box(left - SPARE, ground - 56, right - left + 2 * SPARE, 57)} fill={tone("#A8655A", "#CE7C64")} /><path d={range(7).map((r) => `M${n1(left - SPARE)} ${n1(ground - 48 + r * 8)}H${n1(right + SPARE)}`).join("") + range(7).flatMap((r) => range(Math.ceil((right - left + 60) / 20)).map((i) => `M${n1(left - 30 + i * 20 + (r % 2) * 10)} ${n1(ground - 56 + r * 8)}v8`)).join("")} stroke={tone("#8A4F48", "#B0614E")} strokeWidth="1.100" /><path d={box(left - SPARE, ground - 61, right - left + 2 * SPARE, 6)} fill={tone("#B9B4B4", "#E4DCCB")} stroke={INK} strokeWidth="1.500" />
        </g>
        {/* clouds stand over the object while it rains */}
        <path d={clouds.map((c) => cloudPath(c.x + 3, c.y + 4, c.s)).join("")} fill="#7F90AB" /><path d={clouds.map((c) => cloudPath(c.x, c.y, c.s)).join("")} fill="#C5CFDF" stroke={INK} strokeWidth="2" /><path d={clouds.map((c) => `M${n1(c.x - 30 * c.s)} ${n1(c.y - 30 * c.s)}q${n1(8 * c.s)} ${n1(-9 * c.s)} ${n1(17 * c.s)} ${n1(-5 * c.s)}M${n1(c.x + 13 * c.s)} ${n1(c.y - 33 * c.s)}q${n1(10 * c.s)} ${n1(-2 * c.s)} ${n1(13 * c.s)} ${n1(7 * c.s)}`).join("")} fill="none" stroke="#F4F8FD" strokeWidth="3.500" />
        {high && <><path d={high.streaks[0]} stroke="#6FA9DC" strokeWidth="1.500" fill="none" /><path d={high.streaks[1]} stroke="#3F83CC" strokeWidth="2.300" fill="none" /></>}
        {/* the big tick */}
        {grown > 0.001 && <><Leaf leaf={short} line={2.600 * soft(grown, 0, 0.1)} isFine /><Leaf leaf={long} line={2.600 * soft(grown, 0.2, 0.3)} isFine /></>}
        {pearls.length > 0 && <><path d={pearls.map(({ x, y, r }) => ellipse(x, y, r * 1.500, r * 1.700)).join("")} fill={WATER.light} stroke={INK} strokeWidth="1.300" /><path d={pearls.map(({ x, y, r }) => ellipse(x - r * 0.5, y - r * 0.6, r * 0.35)).join("")} fill="#fff" /></>}
        {isShort && <g stroke={INK} strokeWidth="2">
          {/* gutter under the object and the pipe beside the words */}
          <path d={`M${n1(left - SPARE)} ${eaves}H${n1(right + SPARE)}V${eaves + 4}Q${n1(right + SPARE)} ${eaves + 9} ${n1(right + 20)} ${eaves + 9}H${n1(left - 20)}Q${n1(left - SPARE)} ${eaves + 9} ${n1(left - SPARE)} ${eaves + 4}Z`} fill="#9DB0CC" /><path d={`M${n1(left - SPARE)} ${eaves + 2.500}H${n1(right + SPARE)}`} stroke="#E8EFF9" strokeWidth="1.700" /><path d={range(7).map((i) => `M${n1(left + 26 + i * 52)} ${eaves}v9`).join("")} strokeWidth="1.300" />
          <path d={`M${n1(pipe)} ${eaves + 9}V${n1(top + 8)}`} strokeWidth="13" strokeLinecap="butt" /><path d={`M${n1(pipe)} ${eaves + 9}V${n1(top + 8)}`} stroke="#9DB0CC" strokeWidth="9" strokeLinecap="butt" /><path d={`M${n1(pipe - 2.500)} ${eaves + 10}V${n1(top + 8)}`} stroke="#E8EFF9" strokeWidth="1.700" /><path d={`M${n1(pipe - 8)} ${eaves + 26}h16M${n1(pipe - 8)} ${n1(top - 12)}h16`} strokeWidth="4.500" /><path d={`M${n1(pipe - 7)} ${eaves + 26}h14M${n1(pipe - 7)} ${n1(top - 12)}h14`} stroke="#5F7396" strokeWidth="1.700" />
          {high && <>{high.rings.map((d, k) => d && <path key={k} d={d} fill="none" stroke="#3F83CC" strokeWidth="1.200" opacity={[1, 0.62, 0.26][k]} />)}<path d={high.splashes} fill="none" stroke="#3F83CC" strokeWidth="1.900" /></>}
        </g>}
        <g transform={`translate(0 ${n1(rise)})`}>
          <Ground id={id} land={land} color={tone("#A79482", "#D8B48C")} edge={tone("#857464", "#BE9468")} />
          <path d={range(isShort ? 3 : 1).map((i) => `M${n1(left - SPARE)} ${n1(ground + 7 + i * 7)}H${n1(right + SPARE)}`).join("")} stroke={tone("#6F6054", "#A57B52")} strokeWidth="1.300" />
          {/* puddles that keep the sky */}
          <path d={[0.12, 0.47, 0.8].map((q, i) => ellipse(mix(left, right, q), ground + (isShort ? 15 : 8), (22 + i * 5) * ramp(t, 30, 120), (isShort ? 3.600 : 2.200) * ramp(t, 30, 120))).join("")} fill={tone("#9FB9D3", "#BFE6F8")} stroke={INK} strokeWidth="1.200" />
          <g transform={`translate(${n1(stand.x)} ${n1(stand.y)}) scale(${size.toFixed(3)})`}>
            {/* the end of the pipe: from above on 16:9, from the gutter on a Short */}
            {(() => { const x = (pipe - stand.x) / size; const from = isShort ? (top + 6 - stand.y) / size : -330; const d = `M${n1(x)} ${n1(from)}V-196Q${n1(x)} -190 ${n1(x + 9)} -190`; return <g fill="none" strokeLinecap="butt"><path d={d} stroke={INK} strokeWidth="13.500" /><path d={d} stroke="#9DB0CC" strokeWidth="9.500" /><path d={`M${n1(x - 2.500)} ${n1(from)}V-197`} stroke="#E8EFF9" strokeWidth="1.700" /><path d={`M${n1(x + 9)} -197v14`} stroke={INK} strokeWidth="3" /></g>; })()}
            <CheckStand t={t} />
            <Waterworks t={t} pipeX={(pipe - stand.x) / size} />
          </g>
          <g transform={`translate(${n1(barrel.x)} ${n1(barrel.y)}) scale(${size.toFixed(3)})`}><Barrel t={t} /></g>
          <path d={low.streaks[0]} stroke="#6FA9DC" strokeWidth="1.500" fill="none" /><path d={low.streaks[1]} stroke="#3F83CC" strokeWidth="2.200" fill="none" />{low.rings.map((d, k) => d && <path key={k} d={d} fill="none" stroke="#F1F8FF" strokeWidth="1.300" opacity={[1, 0.62, 0.26][k]} />)}<path d={low.splashes} fill="none" stroke="#3F83CC" strokeWidth="1.900" />
        </g>
      </g>
    </Full>
  );
};
/** The object is lifted a little by the plant with every line that is done; a butterfly comes when the rain is over. */
const CheckFront: React.FC<ObjectFx> = ({ size, duration, room = 52, ...fx }) => {
  const id = cleanId(useId());
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const hop = range(ROWS).reduce((sum, row) => sum + 4.500 * hump(t - tickedAt(row), 30), 0);
  const cold = Math.sin(t * 0.11) * 0.6 * rainAt(t); // it sways a little in the wind
  const fly = butterflyAt(t, { x: 214, y: 30 - Math.min(24, room * 0.4) });
  const wing = "M0 0C-5 -16 -20 -19 -19 -8C-18 -2 -8 1 0 0C-9 0 -16 6 -12 11C-7 16 -1 8 0 0Z";
  return (
    <>
      <MoveObject id={id} size={size} x={cold} y={-hop} turn={hop * 0.25} />
      <OnObject size={size} opacity={seen}>
        {fly && <g opacity={fly.seen.toFixed(2)} transform={`translate(${n1(fly.x)} ${n1(fly.y)}) rotate(${n1(fly.turn)})`} stroke={INK} strokeWidth="1.900">
          {[1, -1].map((side) => <g key={side} transform={`scale(${(side * fly.open).toFixed(3)} 1)`}><path d={wing} fill={side > 0 ? "#F29B38" : "#FFC24A"} /><path d="M-13 -10a2.500 2.500 0 1 0 .1 0M-9 7a1.700 1.700 0 1 0 .1 0" fill="#fff" strokeWidth="1.200" /></g>)}
          <path d="M0 -6V8" strokeWidth="3.500" /><path d="M0 -7Q-2 -12 -5 -13M0 -7Q2 -12 5 -13" fill="none" strokeWidth="1.300" />
        </g>}
      </OnObject>
    </>
  );
};

/** Effects of pack 20: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack20 = {
  scene: { formsFly: FormsBack, stampStorm: StampBack, folderFan: FolderBack, envelopeBurst: LetterBack, checklistRain: CheckBack },
  object: { formsFly: [FormsFront, 6], stampStorm: [StampFront, 6], folderFan: [FolderFront, 6], envelopeBurst: [LetterFront, 6], checklistRain: [CheckFront, 6] },
} satisfies Pack;
