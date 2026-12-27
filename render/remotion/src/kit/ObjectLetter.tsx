import React from "react";
import { type Draw, INK, PAPER, back, ease, reach } from "./objectStyle";
import { filmAt, AT_STAMP, BAY, BELT, type Camera, DRUM, type Flight, GATE, HIGH, HOME, JET, LETTER, LONG, MARK_FROM, MARK_STEP, PAW, PITCH, READER, TURN, type V3, VAN, beltSpeed, boxFlap, boxLetter, camera, clamp01, doorFlap, doorHit, doorLetter, drumAt, gateAt, heapAt, inPocket, leanAt, marksAt, mod, part, plane, pocketWay, pullAt, stoppedAt, vanAt, wayAt } from "./letterMotion";
import { swell } from "./motion";
import { during, tint } from "./softSteps";
import { Own } from "./ownIds";

/**
 * The way of one light blue letter, on free-standing stages that hand over to each other: a gust pushes it into a yellow
 * post box, a van takes the bag, a machine stamps, reads and marks it (slow motion, a magnifier shows where it is
 * touched), a switch throws it into pocket 87, a truck drives through the night, it is sorted again in the order of the
 * houses and falls through a brass slot onto a door mat, where a cat has been waiting for it.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rand = (i: number) => mod(Math.sin(i * 127.1 + 3.7) * 43758.5453, 1);
const poly = (cam: Camera, pts: V3[]) => `M${pts.map((p) => cam(p).map(f2).join(" ")).join(" L")} Z`;
const open = (cam: Camera, pts: V3[]) => `M${pts.map((p) => cam(p).map(f2).join(" ")).join(" L")}`;
const POST = "#FFC72C";
const POST_D = "#E3A50D";
const POST_L = "#FFE07A";
const SKYBLUE = "#A9D6F8";
const SKYBLUE_D = "#7DB7E6";
const STEEL = "#C3CBD6";
const STEEL_D = "#8C97A8";
const DARK = "#2B303B";
const ORANGE = "#FF7A1A";

/* ------------------------------------------------------------------ the letter, 220 x 110 (millimetres) */
/** Handwriting nobody can read. */
const scribble = (seed: number, x: number, y: number, length: number) => { let d = `M${x} ${y}`; let at = x; let i = seed; while (at < x + length) { const w = 4 + rand(i) * 4; const h = 2.5 + rand(i + 50) * 5; d += ` q${f2(w * 0.3)} ${f2(-h)} ${f2(w * 0.5)} ${f2(-h * 0.2)} t${f2(w * 0.5)} ${f2(h * 0.2)}`; at += w; i++; } return d; };
const ADDRESS = [scribble(1, 104, 47, 52), scribble(20, 104, 57, 64), scribble(43, 104, 67, 40), scribble(60, 118, 76.4, 50)];
const SENDER = [scribble(80, 12, 15, 34), scribble(95, 12, 22, 26)];
const WAVES = range(6).map((i) => { const y = 9 + i * 5.6; return `M176.5 ${y} q4 -3 8 0 M187.4 ${y + 0.4} q4 3 8 0 t8 0 t8 0`; }).join(" ");
const BARS = range(28).map((i) => { const x = 220 - (MARK_FROM + i * MARK_STEP) / 0.8; const r = Math.floor(rand(i + 7) * 4); return { x, y: r & 1 ? 89 : 94, h: (r & 1 ? 5 : 0) + 5 + (r & 2 ? 5 : 0) }; });

type LetterLook = { w?: number; print?: number; marks?: number; dent?: number; shine?: number; fold?: number };
/** Our letter. `print` = width of the postmark seen from the right edge, `marks` = bars sprayed, `dent` = bent corner. */
const Letter = ({ w = 1.6, print = 0, marks = 0, dent = 0, shine = 0 }: LetterLook) => {
  const c = dent * 6;
  const body = `M0 0 H220 V${f2(110 - c * 1.5)} L${f2(220 - c * 0.75)} ${f2(110 - c * 0.7)} L${f2(220 - c * 0.9)} 110 H0 Z`;
  return (
    <g>
      <path d={body} fill={SKYBLUE} {...line} strokeWidth={w / 0.8} /><path d={`M2 104 H${f2(216 - c)} V108 H2 Z`} fill={SKYBLUE_D} stroke="none" /><path d="M4 4 H180" stroke="#D3EBFD" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M1.5 60 L51 108.5 H27 L1.5 83.5 Z" fill="#E2262D" stroke="none" />{c > 0 && <path d={`M${f2(220 - c * 2)} 108 L218 ${f2(110 - c * 2.3)}`} stroke={SKYBLUE_D} strokeWidth="1.6" strokeLinecap="round" />}
      <g fill="none" stroke="#1F3A78" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ADDRESS.map((p) => <path key={p} d={p} />)}<g strokeWidth="1.2" opacity="0.75">{SENDER.map((p) => <path key={p} d={p} />)}</g></g>
      {/* stamp with a sunflower */}
      <g><rect x="184" y="7" width="29" height="35" fill={PAPER} stroke={INK} strokeWidth={Math.max(1, w * 0.5)} strokeDasharray={w > 4 ? undefined : "2.2 1.1"} /><rect x="187" y="10" width="23" height="29" fill="#3F9FE0" stroke="none" /><path d="M187 32 q11 -5 23 0 v7 h-23 Z" fill="#3E9A54" stroke="none" /><path d="M198.5 24 V37 M198.5 33 q5 -5 8 -2" stroke="#1E6B35" strokeWidth="1.8" fill="none" /><g transform="translate(198.5 21)">{range(10).map((i) => <ellipse key={i} cx="0" cy="-6.6" rx="2.1" ry="3.4" fill="#FFCB2E" stroke="none" transform={`rotate(${i * 36})`} />)}<circle r="4.4" fill="#7A4420" stroke="none" /></g></g>
      {print > 0 && <Own.g clipPath={`url(#letter-print-${Math.min(80, Math.round(print))})`} fill="none" stroke={shine > 0.02 ? `rgb(${Math.round(24 + 40 * shine)} ${Math.round(28 + 60 * shine)} ${Math.round(60 + 120 * shine)})` : "#181C3C"} strokeWidth="1.5" strokeLinecap="round"><circle cx="160.5" cy="24" r="14.4" /><circle cx="160.5" cy="24" r="9.6" strokeWidth="1" /><path d="M150.5 20 h20 M150.5 28.4 h20" strokeWidth="0.9" /><text x="160.5" y="26.8" textAnchor="middle" fontSize="7" fontWeight="800" fontFamily="Arial, sans-serif" fill="#181C3C" stroke="none">14.5.</text><path d={WAVES} /></Own.g>}
      {marks > 0 && <path d={BARS.slice(0, marks).map((b) => `M${f2(b.x)} ${b.y} v${b.h}`).join(" ")} stroke={ORANGE} strokeWidth="1.5" strokeLinecap="butt" />}
    </g>
  );
};
const PAPERS = ["#FFFFFF", "#F6F0E1", "#EDF1F6", "#FBF8F1"];
/** Any other letter: white, cream or pale grey. */
const Other = ({ n, w = 1.6, print = 0, marks = 0 }: { n: number; w?: number; print?: number; marks?: number }) => {
  const k = mod(n, 4);
  return (
    <g>
      <path d="M0 0 H220 V110 H0 Z" fill={PAPERS[k]} {...line} strokeWidth={w / 0.8} /><path d="M2 104.5 H218 V108 H2 Z" fill="#D3D9E3" stroke="none" />
      {k === 1 ? <path d="M96 40 H182 V80 H96 Z" fill="#E4EAF3" stroke="#AEB8C8" strokeWidth="1.4" /> : null}<path d={k === 1 ? "M102 49 H150 M102 58 H164 M102 67 H140" : "M106 47 H156 M106 57 H172 M106 67 H144 M106 76 H160"} stroke="#5C6675" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="186" y="8" width="26" height="32" fill={["#D7585E", "#5F9E6E", "#7C79C6", "#D9A13B"][k]} stroke={INK} strokeWidth={Math.max(0.9, w * 0.5)} /><path d="M192 32 l7 -12 l7 12 Z" fill="#FFFFFF" opacity="0.7" stroke="none" />
      {print > 0 && <Own.g clipPath={`url(#letter-print-${Math.min(80, Math.round(print))})`} fill="none" stroke="#181C3C" strokeWidth="1.5" strokeLinecap="round"><circle cx="160.5" cy="24" r="14.4" /><circle cx="160.5" cy="24" r="9.6" strokeWidth="1" /><path d="M153 24 h15" strokeWidth="2" /><path d={WAVES} /></Own.g>}
      {marks > 0 && <path d={BARS.slice(0, marks).map((b, i) => `M${f2(b.x)} ${(i * n) % 3 ? 94 : 89} v${(i * n) % 3 ? 7 : 12}`).join(" ")} stroke={ORANGE} strokeWidth="1.5" />}
    </g>
  );
};
/** Axes of a letter in space: along the writing, and from its upper to its lower edge. */
const axes = ({ pitch, roll, turn = 0 }: { pitch: number; roll: number; turn?: number }): [V3, V3] => {
  const u: V3 = [Math.cos(pitch) * Math.cos(turn), Math.sin(pitch), -Math.cos(pitch) * Math.sin(turn)];
  const flat: V3 = [-Math.sin(turn), 0, -Math.cos(turn)];
  const down: V3 = [-Math.sin(pitch) * Math.cos(turn), Math.cos(pitch), Math.sin(pitch) * Math.sin(turn)];
  return [u, [0, 1, 2].map((i) => Math.cos(roll) * flat[i] + Math.sin(roll) * down[i]) as V3];
};
const MM = 0.15;
const inSpace = (cam: Camera, p: Flight & { turn?: number }) => { const [u, v] = axes(p); return plane(cam, [0, 1, 2].map((i) => p.at[i] - (u[i] * LONG) / 2 - (v[i] * HIGH) / 2) as V3, u, v, MM); };
const SLICES = 11;
/** A letter that follows a bent way: eleven flat strips. `at(mm)` = place of its lower or upper left corner line. */
const Bent = ({ cam, at, v, k, children }: { cam: Camera; at: (mm: number) => V3; v: V3; k: number; children: React.ReactNode }) => <g>{range(SLICES).map((i) => { const m = (220 / SLICES) * i; const [p, q] = [at(m), at(m + 220 / SLICES)]; const u = [0, 1, 2].map((j) => (q[j] - p[j]) / (220 / SLICES) / k) as V3; const o = [0, 1, 2].map((j) => p[j] - u[j] * m * k) as V3; return <g key={i} transform={plane(cam, o, u, v, k)}><Own.g clipPath={`url(#letter-strip-${i})`}>{children}</Own.g></g>; })}</g>;

/* ------------------------------------------------------------------ post box */
const BOX = camera(-24, 14);
const [BW, BD, BH] = [64, 80, 95]; // front to back, along the front, height
const side = plane(BOX, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
const front = plane(BOX, [0, 0, BD], [0, 0, -1], [0, 1, 0]);
const HEAPED: Flight[] = [[14, -7, 60, 0.2, 60], [44, -9, 58, -0.25, 50], [30, -9, 46, 0.1, 40], [48, -8, 34, -0.5, 66], [16, -8, 32, 0.35, 58], [34, -7, 24, -0.1, 48], [46, -8, 16, 0.18, 62], [18, -6, 12, -0.12, 56]].map(([x, y, z, pitch, roll]) => ({ at: [x, y, z] as V3, pitch, roll: (roll * Math.PI) / 180, bend: 0 }));
const PostBox = ({ t, w, gone, doors }: { t: number; w: number; gone: number; doors: number }) => {
  const letter = boxLetter(t);
  const sunk = heapAt(t);
  const flap = boxFlap(t);
  const light = clamp01(flap / 50);
  const shut = 1 - part(flap, 0, 44); // how much of the slot the flap covers, seen from outside
  const cut = (-letter.at[0] / Math.cos(letter.pitch) + LONG / 2) / MM; // millimetres of the letter still outside
  const m = inSpace(BOX, letter);
  const flapAt = (a: number, z0: number, z1: number) => { const [s, c] = [Math.sin((a * Math.PI) / 180) * 11, Math.cos((a * Math.PI) / 180) * 11]; return poly(BOX, [[0, -87, z0], [0, -87, z1], [s, -87 + c, z1], [s, -87 + c, z0]]); };
  return (
    <g>
      <defs><Own.clipPath id="letter-hole"><path d="M5 -82 q0 -7 7 -7 H53 q7 0 7 7 V-10 q0 7 -7 7 H12 q-7 0 -7 -7 Z" transform={side} /></Own.clipPath><Own.clipPath id="letter-outside"><rect x="-5" y="-5" width={f2(Math.max(0, cut + 5))} height="125" /></Own.clipPath><Own.clipPath id="letter-inside"><rect x={f2(cut)} y="-5" width="700" height="125" /></Own.clipPath></defs>
      {/* stone foot, side wall */}
      <path d={poly(BOX, [[4, 0, 4], [60, 0, 4], [60, 11, 4], [4, 11, 4]])} fill="#B9B3A8" {...line} strokeWidth={2.2 * w} /><path d={poly(BOX, [[4, 0, 4], [4, 0, 76], [4, 11, 76], [4, 11, 4]])} fill="#97917F" {...line} strokeWidth={2.2 * w} />
      <g transform={side}><path d={`M0 0 V${-BH} H${BW} V0 Z`} fill={POST} {...line} strokeWidth={2.6 * w} /></g>
      {/* look inside: far wall, back wall, floor, frame with the bag, light from the slot */}
      <Own.g clipPath="url(#letter-hole)">
        <path d={poly(BOX, [[0, 0, BD], [BW, 0, BD], [BW, -BH, BD], [0, -BH, BD]])} fill="#6B5A33" stroke="none" /><path d={poly(BOX, [[BW, 0, 0], [BW, 0, BD], [BW, -BH, BD], [BW, -BH, 0]])} fill="#86713C" {...line} strokeWidth={1.4 * w} /><path d={poly(BOX, [[0, 0, 0], [BW, 0, 0], [BW, 0, BD], [0, 0, BD]])} fill="#4C4027" {...line} strokeWidth={1.4 * w} />
        {gone < 1 && <g opacity={f2(1 - gone)}>
          <path d={poly(BOX, [[5, -46, 72], [59, -46, 72], [56, -2, 68], [8, -2, 68]])} fill="#59606E" {...line} strokeWidth={1.4 * w} /><path d={poly(BOX, [[59, -46, 72], [59, -46, 6], [56, -2, 8], [56, -2, 68]])} fill="#6E7685" {...line} strokeWidth={1.4 * w} />
          <path d={poly(BOX, [[2, -86, 36], [2, -86, 6], [56, -14, 2], [58, -14, 66]])} fill="#FFF1B8" opacity={f2(0.42 * light)} stroke="none" />
          {HEAPED.map((p, i) => { const slides = i === 4 ? 4 : i === 5 ? 5 : 0; const q = { ...p, at: [p.at[0] + slides * sunk * (i === 4 ? -0.8 : 1), p.at[1] + sunk * (slides ? 1.8 : 1), p.at[2]] as V3, pitch: p.pitch + slides * 0.02 * sunk }; const node = <g key={i} transform={inSpace(BOX, q)}><Other n={i + 1} w={8 * w} /></g>; return node; })}
          <g transform={m}><Own.g clipPath="url(#letter-inside)"><Letter w={9 * w} dent={sunk} /></Own.g></g><path d={flapAt(flap, 6, 36)} fill={POST_D} {...line} strokeWidth={1.4 * w} />
          <path d={`${open(BOX, [[4, -46, 6], [60, -46, 6]])}`} stroke={INK} strokeWidth={3.4 * w} strokeLinecap="round" /><path d={open(BOX, [[4, -46, 6], [60, -46, 6]])} stroke={STEEL} strokeWidth={1.5 * w} />
          <g transform={plane(BOX, [0, 0, 6], [1, 0, 0], [0, 1, 0])}><path d="M5 -45 L8 -2 H56 L59 -45 L55 -44 L53 -13 q-5 3 -10 0 t-11 0 t-11 0 t-9.6 0 L10 -44 Z" fill="#7F8898" {...line} strokeWidth={1.6 * w} /><path d="M14 -8 H50" stroke="#A5AEBC" strokeWidth={1.4 * w} strokeLinecap="round" /></g>
        </g>}
        <path d={poly(BOX, [[0, 0, 0], [BW, 0, 0], [BW, -BH, 0], [0, -BH, 0]])} fill="#1A1D33" opacity={f2(0.2 * (1 - light))} stroke="none" />
      </Own.g>
      <g transform={side}><path d="M5 -82 q0 -7 7 -7 H53 q7 0 7 7 V-10 q0 7 -7 7 H12 q-7 0 -7 -7 Z" fill="none" {...line} strokeWidth={2.2 * w} /><path d="M2.5 -3 V-92 M7.4 -11 V-81" stroke={POST_L} strokeWidth={1.3 * w} strokeLinecap="round" fill="none" /></g>
      {/* front with two slots, plate and doors */}
      <g transform={front}>
        <path d={`M0 0 V${-BH} H${BD} V0 Z`} fill={POST_D} {...line} strokeWidth={2.6 * w} />
        {doors > 0.02 ? <path d="M3 -46 H77 V-3 H3 Z" fill={tint("#59606E", "#3B3322", gone)} {...line} strokeWidth={2 * w} /> : <><path d="M3 -46 H77 V-3 H3 Z M40 -46 V-3" fill="none" {...line} strokeWidth={1.6 * w} /><path d="M6 -42 H36 M44 -42 H73" stroke={POST_L} strokeWidth={1.2 * w} strokeLinecap="round" /><circle cx="35" cy="-26" r="2.4" fill="#8B6A12" {...line} strokeWidth={1.2 * w} /><circle cx="45" cy="-26" r="2.4" fill="#8B6A12" {...line} strokeWidth={1.2 * w} /></>}
        <path d="M27 -71 H55 V-50 H27 Z" fill="#1D2028" {...line} strokeWidth={1.4 * w} /><path d="M30 -68 H52 V-63 H30 Z M30 -61 H40 V-53 H30 Z M42 -61 H52 V-53 H42 Z" fill={PAPER} stroke="none" /><circle cx="48.8" cy="-57" r="1.9" fill="#E2262D" stroke="none" />
        <path d="M5 -84 H37 V-76 H5 Z M43 -84 H75 V-76 H43 Z" fill="#201B12" {...line} strokeWidth={1.4 * w} />
      </g>
      {doors > 0.02 && [[0, 1], [BD, -1]].map(([z, s]) => { const a = doors * 1.9; return <path key={z} d={poly(BOX, [[0, -46, z + s * 3], [-Math.sin(a) * 36, -46, z + s * (3 + Math.cos(a) * 36)], [-Math.sin(a) * 36, -3, z + s * (3 + Math.cos(a) * 36)], [0, -3, z + s * 3]])} fill={POST} {...line} strokeWidth={1.8 * w} />; })}
      {cut > 0 && gone < 1 && <g transform={m}><Own.g clipPath="url(#letter-outside)"><Letter w={9 * w} /></Own.g></g>}
      <path d={flapAt(0, 44, 74)} fill={POST} {...line} strokeWidth={1.6 * w} />{shut > 0.02 && <path d={poly(BOX, [[0, -87, 6], [0, -87, 36], [0, -87 + 11 * shut, 36], [0, -87 + 11 * shut, 6]])} fill={POST} {...line} strokeWidth={1.6 * w} />}
      {/* small roof with dew */}
      <path d={poly(BOX, [[-6, -BH, -3], [-6, -BH, 83], [-6, -BH + 5, 83], [-6, -BH + 5, -3]])} fill={POST_D} {...line} strokeWidth={2.2 * w} /><path d={poly(BOX, [[-6, -BH, -3], [68, -BH, -3], [68, -BH + 5, -3], [-6, -BH + 5, -3]])} fill={POST} {...line} strokeWidth={2.2 * w} /><path d={poly(BOX, [[-6, -BH, -3], [68, -BH, -3], [68, -BH, 83], [-6, -BH, 83]])} fill={POST_L} {...line} strokeWidth={2.2 * w} />
      {[[4, 10], [16, 30], [30, 12], [44, 40], [56, 18], [24, 60], [48, 66], [8, 48]].map(([x, z], i) => { const [a, b] = BOX([x, -BH, z]); return <ellipse key={i} cx={f2(a)} cy={f2(b)} rx={1.5 - (i % 3) * 0.3} ry={0.8 - (i % 3) * 0.15} fill="#FFFFFF" opacity="0.85" stroke="none" />; })}
    </g>
  );
};

/* ------------------------------------------------------------------ street corner */
const Leaves = ({ x, y, r, seed, sway }: { x: number; y: number; r: number; seed: number; sway: number }) => { const spots = range(9).map((i) => { const a = i * 2.4 + seed; const q = Math.sqrt((i + 0.5) / 9) * r; return { cx: f2(x + Math.cos(a) * q + sway * (1 + rand(i + seed))), cy: f2(y + Math.sin(a) * q * 0.7), r: r * (0.4 + rand(i * 3 + seed) * 0.16) }; }); return <g>{spots.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={f2(c.r)} fill={INK} {...line} strokeWidth="4.4" />)}{spots.map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r={f2(c.r)} fill={["#4FA65A", "#66B968", "#3E9150"][i % 3]} stroke="none" />)}</g>; };
/** Tree, hedge and a patch of paving, round the foot of the post box at (0, 0). */
const Corner = ({ t }: { t: number }) => {
  const gust = part(t, 6, 14) - part(t, 24, 44);
  const sway = Math.sin(t / 9) * 0.6 + gust * (3 + Math.sin(t * 0.22));
  return (
    <g>
      <path d="M-49 0 Q-52 -12 -28 -14 Q14 -20 60 -14 Q78 -10 74 4 Q72 13 40 15 Q0 20 -36 14 Q-50 10 -49 0 Z" fill="#CDBFAE" {...line} strokeWidth="2.6" /><path d="M-40 4 l5 4 l9 -3 l8 5 l9 -4 l9 4 l9 -4 l9 4 l9 -4 l9 4 l9 -5 l10 2 M-30 -6 l6 5 M-22 9 v5 M-4 9 v7 M14 9 v7 M32 9 v6 M50 8 v5" stroke="#A6968A" strokeWidth="1.3" fill="none" />
      <path d="M-46 -8 Q-41 -50 -44 -90 L-34 -90 Q-37 -44 -31 -9 Z" fill="#7B5433" {...line} strokeWidth="2.4" /><Leaves x={-32} y={-92} r={19} seed={5} sway={sway} />
      <path d={`M52 -8 q-3 -11 5 -13 q3 -9 ${f2(10 + sway * 0.4)} -5 q9 0 8 8 q4 6 -2 11 Z`} fill="#3E8A4B" {...line} strokeWidth="2.2" /><path d={range(7).map((i) => { const x = [-50, -45, -27, 66, 71, 76, 60][i]; return `M${x} 2 q${f2(1 + sway * 0.6)} -4 ${f2(2 + sway * 1.2)} -${f2(6 + rand(i) * 4)}`; }).join(" ")} stroke="#3E8A4B" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
};
/** Leaves and lines of the gust, in front of everything. */
const Gust = ({ t }: { t: number }) => <g>{range(8).map((i) => { const q = (t - 3 - i * 1.6) / 26; if (q <= 0 || q >= 1) return null; const x = 14 + q * 172; const y = 52 + i * 12 - Math.sin(q * 5 + i) * 13 + q * q * 26; return <g key={i} opacity={f2(Math.min(1, Math.sin(q * Math.PI) * 3))} transform={`translate(${f2(x)} ${f2(y)}) rotate(${f3(t * 6 + i * 50)}) scale(1.2 ${f4(0.8 + 0.3 * Math.sin(t * 0.15 + i))})`}><path d="M-4 0 Q0 -3.4 5 0 Q0 3.4 -4 0 Z" fill={i % 2 ? "#6DBB6B" : "#E0A33A"} {...line} strokeWidth="1.1" /></g>; })}{range(3).map((i) => { const q = (t - 7 - i * 3) / 15; if (q <= 0 || q >= 1) return null; return <path key={`w${i}`} d={`M${f2(8 + q * 110)} ${66 + i * 20} q18 -6 36 0 t30 -1`} stroke="#9FC6E4" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity={f2(Math.sin(q * Math.PI))} />; })}</g>;

const Van = ({ t }: { t: number }) => {
  const x = vanAt(t);
  const door = part(t, 77, 83) - part(t, 94, 99);
  const loaded = t >= 94;
  const wheel = (cx: number) => <g transform={`translate(${cx} 0)`}><circle r="8" fill={DARK} {...line} strokeWidth="2" /><circle r="4.2" fill={STEEL} stroke={INK} strokeWidth="1" /><path d="M-3.6 0 H3.6 M0 -3.6 V3.6" stroke={INK} strokeWidth="1.2" transform={`rotate(${f3((x / 8) * 57.3)})`} /></g>;
  return (
    <g transform={`translate(${f2(x)} 150) scale(1.2)`} opacity={f2(part(x, -112, -16) * (1 - part(x, 30, 92)))}>
      <ellipse cx="50" cy="8" rx="52" ry="3" fill={INK} opacity="0.22" stroke="none" />
      <g transform={`rotate(${f3(leanAt(t))} 50 0)`}>
        <path d="M2 2 V-38 Q2 -42 6 -42 H70 Q75 -42 78 -38 L87 -23 L97 -18 Q100 -16 100 -12 V2 Z" fill={POST} {...line} strokeWidth="2.6" /><path d="M5 -38.6 H70" stroke={POST_L} strokeWidth="2" strokeLinecap="round" /><path d="M3 -4 H99 V2 H3 Z" fill="#4A5160" stroke="none" />
        <path d="M74 -36 L84 -21 H68 V-36 Z" fill="#33506B" {...line} strokeWidth="1.8" /><path d="M71 -33 l6 9" stroke="#8FB6D2" strokeWidth="1.8" strokeLinecap="round" /><path d="M65 -39 V0 M87 -14 h-3" {...line} strokeWidth="1.4" /><path d="M95 -14 h4.4 v4 h-3.4 Z" fill="#FFF4C4" {...line} strokeWidth="1.2" /><path d="M2.4 -18 h3 v8 h-3 Z" fill="#E2262D" stroke={INK} strokeWidth="1" />
        {/* side door: open, shelves with grey trays */}
        <path d="M34 -37 H62 V-3 H34 Z" fill="#3A3F4B" {...line} strokeWidth="1.8" /><g stroke={INK} strokeWidth="1"><path d="M36 -27 H60 M36 -16 H60" stroke={STEEL} strokeWidth="1.6" />{[[37, -34], [49, -34], [37, -23]].map(([a, b], i) => <g key={i}><path d={`M${a + 1} ${b} h8 v3 h-8 Z`} fill={PAPER} /><path d={`M${a} ${b + 2} h10 l-1 5 h-8 Z`} fill={STEEL_D} /></g>)}{loaded && <g transform="translate(54 -5)"><BagIcon /></g>}</g>
        <path d={`M${f2(34 - 28 * door)} -37 h28 v34 h-28 Z`} fill={POST} {...line} strokeWidth="1.8" /><path d={`M${f2(58 - 28 * door)} -20 v6`} {...line} strokeWidth="2" />
      </g>
      {wheel(20)}{wheel(81)}
    </g>
  );
};
/** The grey bag on its frame, 12 wide; the blue letter looks out. */
const BagIcon = () => <g><path d="M-5 -9 h10 l-1 9 h-8 Z" fill="#7F8898" {...line} strokeWidth="1.3" /><path d="M-4 -9 l-0.6 -3 h5 v3 Z" fill={PAPER} {...line} strokeWidth="0.9" /><path d="M-0.6 -9 l1.4 -5 l5 1.6 l-1.2 3.4 Z" fill={SKYBLUE} {...line} strokeWidth="1" /><path d="M3.2 -12.6 l1.9 0.6 l-0.5 1.7 l-1.9 -0.6 Z" fill="#FFCB2E" stroke="none" /><path d="M-6 -9 H6" {...line} strokeWidth="1.7" /></g>;
/** A piece of road for the van, with a pavement for the box. */
const Road = ({ dash }: { dash: number }) => <g><path d="M16 149 Q100 141 184 149 Q197 160 189 176 Q100 189 11 176 Q3 160 16 149 Z" fill="#6C7382" {...line} strokeWidth="2.8" /><path d="M9 171 Q100 182 191 171 Q190 178 184 180 Q100 192 16 180 Q9 178 9 171 Z" fill="#CDBFAE" {...line} strokeWidth="2" /><path d="M24 164 Q100 159 178 163" fill="none" stroke="#E3E7EE" strokeWidth="2.2" strokeDasharray="13 11" strokeDashoffset={f2(dash)} strokeLinecap="round" /></g>;
const Plate = ({ t }: { t: number }) => {
  const k = back(t, 78, 88) * (1 - part(t, 101, 111));
  if (k <= 0) return null;
  const out = part(t, 87, 93);
  const into = part(t, 90, 97);
  const dot = part(t, 90, 98);
  return (
    <g transform={`translate(150 50) scale(${f4(k * 1.2)})`}>
      <path d="M-4 30 L0.6 66" stroke={INK} strokeWidth="2.2" strokeDasharray="3 3" /><circle r="32" fill="#1D2028" {...line} strokeWidth="4" /><circle r="29.4" fill="none" stroke="#FFD85A" strokeWidth="1.6" />
      <g fontFamily="Arial, sans-serif" fontWeight="800" textAnchor="middle" stroke="none"><rect x="-19.5" y="-20" width="39" height="9" rx="1" fill={PAPER} /><text y="-13.4" fontSize="4.8" fill={INK} textLength="34" lengthAdjust="spacingAndGlyphs">Nächste Leerung</text>
        <rect x="-13" y="-8" width="26" height="16" rx="1.4" fill="#0C0E13" stroke="#565D6B" strokeWidth="1" /><Own.g clipPath="url(#letter-plate)"><g transform={`translate(0 ${f2(-18 * out)})`}><rect x="-11" y="-6.4" width="22" height="12.8" fill={PAPER} /><text y="4.6" fontSize="13" fill={INK}>17</text></g><g transform={`translate(0 ${f2(18 * (1 - into))})`}><rect x="-11" y="-6.4" width="22" height="12.8" fill={PAPER} /><text y="4.6" fontSize="13" fill={INK}>9</text></g></Own.g><text x="20.4" y="2" fontSize="5.4" fill={PAPER}>Uhr</text>
        <rect x="-21" y="11" width="42" height="10" rx="1" fill={PAPER} /><text x="-8" y="18.2" fontSize="6" fill={INK}>9</text><text x="7" y="18.2" fontSize="6" fill={INK}>17</text><path d="M0 12 V20" stroke="#9AA3B2" strokeWidth="0.8" /><circle cx={f2(mix(15.6, -15, dot))} cy={f2(16 - 6 * Math.sin(dot * Math.PI) * 0.4)} r="2.1" fill="#E2262D" /></g>
      <path d="M-24 -8 Q-20 -20 -9 -25" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.55" />
    </g>
  );
};


const NORMAL: V3 = [Math.sin(TURN), 0, Math.cos(TURN)];
const gateX = (n: number) => GATE + (n - 87) * BAY;
/** A place in pocket n: s along it, off = away from us, y up and down. */
const inBay = (n: number, s: number, off: number, y: number): V3 => { const { at } = pocketWay(52.4 + s, gateX(n)); return [at[0] + NORMAL[0] * off, y, at[2] + NORMAL[2] * off]; };
const LINE_TILT = 7;
const POCKET_TILT = 47;
const LINE_FROM = -232; // left and right end of the machine, in world units
const LINE_TO = 440;
/**
 * The machine in world units (0.8 = 1 mm). stage "line": stamp roller, reader, sprayer, seen from the front; stage
 * "pockets": belt, switches and three pockets, seen from above, as two layers so that our letter runs between them.
 * `bold` makes the lines bolder where the picture is small.
 */
const Machine = ({ t, stage, bold }: { t: number; stage: "line" | "back" | "front"; bold: number }) => {
  const way = wayAt(t);
  const stopped = stoppedAt();
  const tilt = stage === "line" ? LINE_TILT : POCKET_TILT;
  const cam = camera(0, tilt);
  const q = inPocket(t);
  const push = part(t, stopped + 2, stopped + 12); // the pocket is full: a slide pushes the pile into a tray
  const [x0, x1] = stage === "line" ? [LINE_FROM, LINE_TO] : [GATE - 180, GATE + 300];
  const blur = clamp01((beltSpeed(t) - 14) / 30);
  const drum = (drumAt(way) * Math.PI) / 180;
  const onLine = range(9).map((i) => i - 4).filter((k) => k !== 0).map((k) => ({ k, front: way + k * PITCH })).filter((l) => l.front > x0 - 20 && l.front - LETTER < x1 + 20);
  const flat = (front: number) => plane(cam, [front - LETTER, -88, 0], [1, 0, 0], [0, 1, 0], 0.8);
  const printOf = (front: number) => Math.max(0, front / 0.8);
  const scan = clamp01((way - READER) / LETTER);
  const known = way > READER + 93;
  const box = (a: V3, b: V3, front: string, top: string, w = 1.6) => <g><path d={poly(cam, [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]]])} fill={top} {...line} strokeWidth={w * bold} /><path d={poly(cam, [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]]])} fill={front} {...line} strokeWidth={w * bold} /></g>;
  /** A standing roller: its foot and head are circles. */
  const roller = (x: number, z: number, r: number, top: number, foot: number, fill: string, turn: number, w = 1.6) => { const [[a, b], [, c]] = [cam([x, top, z]), cam([x, foot, z])]; const ry = r * Math.sin((tilt * Math.PI) / 180); const lines = [0, 1, 2].map((i) => mod(turn + (i * Math.PI * 2) / 3, Math.PI * 2)).filter((g) => Math.cos(g) < -0.1); return <g><path d={`M${f2(a - r)} ${f2(b)} V${f2(c)} A${f2(r)} ${f2(ry)} 0 0 0 ${f2(a + r)} ${f2(c)} V${f2(b)} Z`} fill={fill} {...line} strokeWidth={w * bold} />{lines.map((g, i) => <path key={i} d={`M${f2(a + Math.sin(g) * r)} ${f2(b - Math.cos(g) * -ry + ry * 0)} V${f2(c - Math.cos(g) * ry)}`} stroke={PAPER} strokeWidth={1 * bold} opacity="0.4" />)}<ellipse cx={f2(a)} cy={f2(b)} rx={f2(r)} ry={f2(ry)} fill={STEEL} {...line} strokeWidth={w * bold} /><path d={`M${f2(a)} ${f2(b)} l${f2(Math.sin(turn) * r * 0.8)} ${f2(-Math.cos(turn) * ry * 0.8)}`} stroke={INK} strokeWidth={1.4 * bold} /></g>; };
  /** Stamp roller: two rims, a shaft and between them the curved plate with the postmark. */
  const Stamp = () => {
    const [top, foot] = [-87, -50];
    const at = (g: number, y: number, r = DRUM): V3 => [Math.sin(g) * r, y, -DRUM + Math.cos(g) * r];
    const ry = DRUM * Math.sin((tilt * Math.PI) / 180);
    const strip = range(12).map((i) => { const [a, b] = [drum - (i * 5) / DRUM, drum - ((i + 1) * 5) / DRUM]; return { i, a, b, isNear: Math.cos((a + b) / 2) < 0 }; });
    const piece = (s: (typeof strip)[number]) => { const p = (y: number) => `M${cam(at(s.a, y)).map(f2).join(" ")} L${cam(at(s.b, y)).map(f2).join(" ")}`; return <g key={s.i}><path d={poly(cam, [at(s.a, top + 4), at(s.b, top + 4), at(s.b, foot - 2), at(s.a, foot - 2)])} fill={s.isNear ? "#C98B3C" : "#8F5F28"} stroke={s.isNear ? "#9A6525" : "#6E4619"} strokeWidth={0.8 * bold} />{s.isNear && <path d={(s.i < 7 ? range(6).map((r) => p(top + 8 + r * 4.6)) : [p(top + 9 + Math.abs(s.i - 9) * 4), p(foot - 7 - Math.abs(s.i - 9) * 4), ...(s.i === 9 ? [p(top + 18)] : [])]).join(" ")} stroke="#1D2A6E" strokeWidth={1.8 * bold} />}</g>; };
    const rim = (y: number, isTop: boolean) => { const [a, b] = cam([0, y, -DRUM]); return <g><path d={`M${f2(a - DRUM)} ${f2(b)} v3.4 A${DRUM} ${f2(ry)} 0 0 0 ${f2(a + DRUM)} ${f2(b + 3.4)} v-3.4`} fill="#6C7789" {...line} strokeWidth={1.8 * bold} /><ellipse cx={f2(a)} cy={f2(b)} rx={DRUM} ry={f2(ry)} fill={isTop ? STEEL : "#7C8796"} {...line} strokeWidth={1.8 * bold} />{isTop && range(4).map((i) => <circle key={i} cx={f2(a + Math.sin(drum + i * 1.571) * DRUM * 0.72)} cy={f2(b + Math.cos(drum + i * 1.571) * -ry * 0.72)} r="2.4" fill={i ? DARK : "#E2262D"} stroke="none" />)}</g>; };
    const [sx, sy] = cam([0, foot, -DRUM]);
    const [, hy] = cam([0, top, -DRUM]);
    return (
      <g>
        {rim(foot, false)}{strip.filter((s) => !s.isNear).map(piece)}<path d={`M${f2(sx - 5)} ${f2(hy)} V${f2(sy)} H${f2(sx + 5)} V${f2(hy)} Z`} fill={STEEL_D} {...line} strokeWidth={1.6 * bold} />{strip.filter((s) => s.isNear).map(piece)}
        <path d={`M${f2(sx - 4)} ${f2(sy + ry)} V${f2(sy + 50)} h8 V${f2(sy + ry)} Z`} fill={STEEL_D} {...line} strokeWidth={1.6 * bold} />{rim(top - 3.4, true)}
        {roller(-29, -DRUM - 25, 9.6, top + 2, foot, "#27306B", -drum * 2.98)}{box([-26, -122, -44], [26, -94, -10], "#8FA0B4", "#B9C6D6", 2)}
        <g transform={plane(cam, [-26, -122, -44], [1, 0, 0], [0, 1, 0])}><path d="M5 6 H30 M5 11 H22" stroke="#5B6C80" strokeWidth={2.2 * bold} strokeLinecap="round" /><circle cx="43" cy="9" r="3.4" fill="#36C46F" stroke={INK} strokeWidth={1 * bold} /><path d="M36 20 h12" stroke="#5B6C80" strokeWidth={3 * bold} /></g>
      </g>
    );
  };
  const Reader = () => (
    <g>
      <path d={poly(cam, [[READER, -104, -34], [READER, -88, 0], [READER, -2, 0]])} fill="#FFF3B0" opacity="0.5" stroke="none" /><path d={open(cam, [[READER, -88, -0.5], [READER, -1, -0.5]])} stroke="#FFF9D8" strokeWidth={2.4 * bold} opacity="0.9" />
      {box([READER - 42, -160, -52], [READER + 42, -106, -18], "#5C6A7E", "#8FA0B4", 2.2)}<path d={poly(cam, [[READER - 7, -106, -46], [READER + 7, -106, -46], [READER + 4, -99, -40], [READER - 4, -99, -40]])} fill={DARK} {...line} strokeWidth={1.6 * bold} />
      <g transform={plane(cam, [READER - 42, -160, -52], [1, 0, 0], [0, 1, 0])}>
        <rect x="5" y="6" width="50" height="34" rx="2.4" fill="#0E2A22" stroke={INK} strokeWidth={1.8 * bold} /><g transform="translate(8 11.4) scale(0.2)"><path d="M0 0 H220 V110 H0 Z" fill="none" stroke="#1F5A45" strokeWidth={5 * bold} /><Own.g clipPath="url(#letter-scan)"><path d="M0 0 H220 V110 H0 Z" fill="#1B5C44" stroke="none" /><rect x="184" y="7" width="29" height="35" fill="#52D69A" stroke="none" /><g fill="none" stroke="#8CFFC9" strokeWidth={4.4 * bold} strokeLinecap="round">{ADDRESS.map((p) => <path key={p} d={p} />)}</g><circle cx="160" cy="24" r="14" fill="none" stroke="#52D69A" strokeWidth={4 * bold} /></Own.g>{scan > 0 && scan < 1 && <path d={`M${f2(220 * (1 - scan))} -8 V118`} stroke="#FFF3B0" strokeWidth={6 * bold} />}{known && <path d="M96 34 H182 V84 H96 Z" fill="none" stroke="#FFB52E" strokeWidth={6 * bold} />}</g>
        <rect x="59" y="6" width="21" height="22" rx="2.4" fill="#141A26" stroke={INK} strokeWidth={1.8 * bold} /><text x="69.5" y="21.6" textAnchor="middle" fontSize="13.5" fontWeight="800" fontFamily="Arial, sans-serif" fill="#FFB52E" stroke="none">{known ? "87" : "··"}</text><circle cx="69.5" cy="35" r="3.2" fill={known ? "#36C46F" : "#35506A"} stroke={INK} strokeWidth={1 * bold} /><path d="M8 46 H76" stroke="#46536A" strokeWidth={2.4 * bold} strokeLinecap="round" />
      </g>
    </g>
  );
  const Sprayer = () => {
    const done = marksAt(way);
    const phase = mod((way - JET - MARK_FROM) / MARK_STEP, 1);
    const isOn = way > JET + MARK_FROM - MARK_STEP && done < 28;
    const next = BARS[Math.min(27, done)];
    return (
      <g>
        {isOn && next && range(4).map((i) => { const y = -88 + (next.y + (i / 3) * next.h) * 0.8; const k = clamp01(phase * 1.15); const [a, b] = cam([JET - 8.5 + 8.5 * k, y, -10 + 9.6 * k]); return <ellipse key={i} cx={f2(a)} cy={f2(b)} rx="0.95" ry="0.7" fill={ORANGE} stroke="#B94E05" strokeWidth={0.25 * bold} />; })}
        {box([JET - 26, -22, -26], [JET - 9, 6, -8], "#46536A", "#7587A0", 1.4)}<path d={poly(cam, [[JET - 9, -19, -14], [JET - 6.6, -17.6, -11], [JET - 6.6, -2, -11], [JET - 9, 0, -14]])} fill={STEEL} {...line} strokeWidth={0.9 * bold} />
        <g transform={plane(cam, [JET - 26, -22, -26], [1, 0, 0], [0, 1, 0])}><rect x="2.4" y="3" width="12" height="9.4" rx="1" fill="#141A26" stroke={INK} strokeWidth={0.8 * bold} /><text x="8.4" y="10.4" textAnchor="middle" fontSize="7.4" fontWeight="800" fontFamily="Arial, sans-serif" fill="#FFB52E" stroke="none">87</text><path d="M3.4 17 h10" stroke={ORANGE} strokeWidth={2.6 * bold} strokeLinecap="round" /><circle cx="4.4" cy="23" r="1.4" fill={isOn ? "#36C46F" : "#59627A"} stroke="none" /></g>
        <path d={`M${cam([JET - 20, 6, -20]).map(f2).join(" ")} q-2 16 -22 18 t-30 14`} fill="none" stroke={INK} strokeWidth={5 * bold} /><path d={`M${cam([JET - 20, 6, -20]).map(f2).join(" ")} q-2 16 -22 18 t-30 14`} fill="none" stroke={ORANGE} strokeWidth={2.6 * bold} />
      </g>
    );
  };
  /** One pocket: guide, floor, wall, spring plate, letters, number and the tray before it. */
  const Bay = ({ n }: { n: number }) => {
    const isOurs = n === 87;
    const count = isOurs ? 11 : 4 + mod(n * 5, 7);
    const nudge = isOurs ? 0.4 * (1 - Math.exp(-Math.max(0, t - stopped) * 0.4)) * 4 : 0;
    const shift = isOurs ? 212 * push : 0;
    const drop = isOurs ? 62 * part(t, stopped + 6, stopped + 12) : 0;
    const wall = (off: number, s0: number, s1: number, y0: number, y1: number): V3[] => [inBay(n, s0, off, y0), inBay(n, s1, off, y0), inBay(n, s1, off, y1), inBay(n, s0, off, y1)];
    const across: V3 = NORMAL;
    const upright = isOurs ? 1 - 0.96 * part(t, stopped, stopped + 3) : 1; // the end plate folds down before the pile comes
    const blue = (
      <Bent cam={cam} k={0.8} v={[0, 1, 0]} at={(mm) => { const p = pocketWay(q - LETTER + mm * 0.8).at; const d = shift / 1; return [p[0] + Math.cos(TURN) * d, -88 + drop, p[2] - Math.sin(TURN) * d]; }}><Letter print={80} marks={marksAt(way)} dent={1} w={2 * bold} /></Bent>
    );
    return (
      <g>
        <path d={poly(cam, [inBay(n, -6, -10, 0), inBay(n, 192, -10, 0), inBay(n, 192, 44, 0), inBay(n, -6, 44, 0)])} fill="#4A5266" {...line} strokeWidth={2 * bold} />
        <path d={poly(cam, wall(44, -14, 192, 0, -72))} fill="#262A34" {...line} strokeWidth={2.4 * bold} /><path d={open(cam, [inBay(n, -10, 43, -69), inBay(n, 188, 43, -69)])} stroke="#525A6B" strokeWidth={2.4 * bold} strokeLinecap="round" />
        {!isOurs || push < 0.98 ? <g opacity={isOurs ? f2(1 - part(push, 0.4, 0.98)) : undefined}><path d={poly(cam, wall(6 + count * 2.6 + nudge, 26, 150, -4, -58))} fill={STEEL_D} {...line} strokeWidth={1.6 * bold} /></g> : null}
        {(() => { const pile = range(count).map((i) => count - i).map((i) => { const off = i * 2.4 + nudge; const s0 = 4 + rand(i + n * 3) * 5 + shift; return <path key={i} d={poly(cam, [inBay(n, s0, off, drop), inBay(n, s0 + LETTER, off, drop), inBay(n, s0 + LETTER, off, drop - 86 + rand(i + n) * 12), inBay(n, s0, off, drop - 86 + rand(i + n) * 12)])} fill={PAPERS[mod(i + n, 4)]} {...line} strokeWidth={1.3 * bold} />; });
          const top = !isOurs && <g transform={plane(cam, inBay(n, 5, 0.6, -86), [Math.cos(TURN), 0, -Math.sin(TURN)], [0, 1, 0], 0.8)}><Other n={n} w={1.8 * bold} print={80} marks={28} /></g>;
          const [ty, th] = [66, 40];
          return <>
            {(push <= 0 || !isOurs) && pile}{top}{isOurs && push <= 0 && q >= 0 && blue}
            {/* slide that pushes the full pile */}
            <path d={poly(cam, [inBay(n, 0 + (isOurs ? 190 * push * (t < stopped + 13 ? 1 : 0.4) : 0), -8, -2), inBay(n, 0 + (isOurs ? 190 * push * (t < stopped + 13 ? 1 : 0.4) : 0), 40, -2), inBay(n, 0 + (isOurs ? 190 * push * (t < stopped + 13 ? 1 : 0.4) : 0), 40, -30), inBay(n, 0 + (isOurs ? 190 * push * (t < stopped + 13 ? 1 : 0.4) : 0), -8, -30)])} fill={ORANGE} {...line} strokeWidth={1.6 * bold} opacity={isOurs && push > 0 ? 1 : 0} />
            {/* tray on the roller track: back, letters, front */}
            <path d={poly(cam, [inBay(n, 206, 42, ty), inBay(n, 402, 42, ty), inBay(n, 402, -12, ty), inBay(n, 206, -12, ty)])} fill="#59657A" {...line} strokeWidth={1.8 * bold} /><path d={poly(cam, wall(42, 206, 402, ty, ty - th))} fill="#76839A" {...line} strokeWidth={1.8 * bold} /><path d={poly(cam, [inBay(n, 206, 42, ty), inBay(n, 206, -12, ty), inBay(n, 206, -12, ty - th), inBay(n, 206, 42, ty - th)])} fill="#67748A" {...line} strokeWidth={1.8 * bold} />
            {isOurs && push > 0 && pile}{isOurs && push > 0 && blue}
            <path d={poly(cam, wall(-12, 206, 402, ty, ty - th))} fill="#A9B4C3" {...line} strokeWidth={2.2 * bold} /><path d={open(cam, [inBay(n, 216, -12, ty - th + 7), inBay(n, 392, -12, ty - th + 7)])} stroke="#D7DEE8" strokeWidth={2.4 * bold} strokeLinecap="round" /><path d={open(cam, [inBay(n, 280, -12, ty - 16), inBay(n, 328, -12, ty - 16)])} stroke="#6E7B90" strokeWidth={6 * bold} strokeLinecap="round" />
            <path d={poly(cam, [inBay(n, 402, 42, ty), inBay(n, 402, -12, ty), inBay(n, 402, -12, ty - th), inBay(n, 402, 42, ty - th)])} fill="#C6CFDA" {...line} strokeWidth={2.2 * bold} />
          </>; })()}
        {/* end of the pocket with its number */}
        {upright > 0.1 && <g transform={plane(cam, inBay(n, 192, -12, -34 * upright), across, [0, upright, 0])}><path d="M0 0 H56 V34 H0 Z" fill="#14171E" {...line} strokeWidth={2.4 * bold} /><text x="26" y="26.5" textAnchor="middle" fontSize="27" fontWeight="800" fontFamily="Arial, sans-serif" fill={PAPER} stroke="none">{n}</text><circle cx="49" cy="8" r="4" fill={isOurs && t > stopped ? ORANGE : "#36C46F"} stroke={INK} strokeWidth={1 * bold} /></g>}
      </g>
    );
  };
  if (stage === "front") return <g>{[88, 87, 86].map((n) => <Bay key={n} n={n} />)}</g>;
  const isLine = stage === "line";
  const belt = (y0: number, y1: number, z: number) => poly(cam, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
  const joint = mod(way + 300 - x0, 90 * BELT) + x0;
  const seenAt = (front: number) => (isLine ? 1 : clamp01((front - LETTER - x0 + 14) / 40) * clamp01((x1 + 10 - front) / 40));
  /** Hood at an end of the machine: the letters come out of it and go into it. */
  const hood = (from: number, to: number) => <g><path d={poly(cam, [[from, -108, -44], [to, -108, -44], [to, -108, 44], [from, -108, 44]])} fill="#EDF0F4" {...line} strokeWidth={2 * bold} /><path d={poly(cam, [[from, -108, -44], [to, -108, -44], [to, 0, -44], [from, 0, -44]])} fill="#B9C6D6" {...line} strokeWidth={2 * bold} /><path d={open(cam, [[from + 12, -92, -44], [to - 12, -92, -44]])} stroke="#EDF0F4" strokeWidth={2.4 * bold} strokeLinecap="round" /><path d={open(cam, [[from + 14, -30, -44], [to - 14, -30, -44]]) + open(cam, [[from + 14, -20, -44], [to - 14, -20, -44]])} stroke="#7F8CA0" strokeWidth={1.6 * bold} strokeLinecap="round" /></g>;
  return (
    <g>
      {isLine ? (
        <g>
          {/* feet, body with rounded ends, back plate, deck */}
          {[x0 + 26, -60, 130, 290, x1 - 26].map((x) => <path key={x} d={poly(cam, [[x - 7, 62, -60], [x + 7, 62, -60], [x + 11, 92, -60], [x - 11, 92, -60]])} fill={DARK} {...line} strokeWidth={1.6 * bold} />)}
          <path d={poly(cam, [[x0 + 30, -98, 40], [x1 - 30, -98, 40], [x1 - 30, 0, 40], [x0 + 30, 0, 40]])} fill="#DCE3EC" {...line} strokeWidth={1.8 * bold} /><path d={poly(cam, [[x0, 0, -70], [x1, 0, -70], [x1, 0, 44], [x0, 0, 44]])} fill="#D3DAE3" {...line} strokeWidth={1.8 * bold} />
          <g transform={plane(cam, [x0, 0, -70], [1, 0, 0], [0, 1, 0])}><path d={`M0 0 H${x1 - x0} V44 q0 24 -24 24 H24 q-24 0 -24 -24 Z`} fill="#7F8CA0" {...line} strokeWidth={2 * bold} /><path d={`M16 10 H${x1 - x0 - 16}`} stroke="#AAB6C6" strokeWidth={2.4 * bold} strokeLinecap="round" /><path d="M28 24 h110 v28 h-110 Z M160 24 h110 v28 h-110 Z M424 24 h110 v28 h-110 Z" fill="#6C7990" stroke={INK} strokeWidth={1.2 * bold} strokeLinejoin="round" />{range(7).map((i) => <path key={i} d={`M${300 + i * 15} 28 v20`} stroke="#4A5566" strokeWidth={2.4 * bold} strokeLinecap="round" />)}</g>
        </g>
      ) : <g>{range(3).map((i) => <path key={i} d={poly(cam, [[x0 + 30 + i * 200, -2, 4], [x0 + 44 + i * 200, -2, 4], [x0 + 44 + i * 200, 66, 4], [x0 + 30 + i * 200, 66, 4]])} fill={STEEL_D} {...line} strokeWidth={1.6 * bold} />)}<path d={poly(cam, [[x0 - 8, 0, -14], [x1 + 8, 0, -14], [x1 + 8, 0, 26], [x0 - 8, 0, 26]])} fill="#D3DAE3" {...line} strokeWidth={2 * bold} /><path d={poly(cam, [[x0 - 8, 0, -14], [x1 + 8, 0, -14], [x1 + 8, 12, -14], [x0 - 8, 12, -14]])} fill="#7F8CA0" {...line} strokeWidth={2 * bold} />
        {/* board with the number that was read */}
        <path d={open(cam, [[GATE + 26, 0, 20], [GATE + 26, -130, 20]])} {...line} strokeWidth={5 * bold} /><g transform={`translate(${cam([GATE + 26, -166, 20]).map(f2).join(" ")})`}><rect x="-46" y="-30" width="92" height="56" rx="9" fill="#141A26" {...line} strokeWidth={2.4 * bold} /><path d="M-32 -4 h18 m-7 -8 l8 8 l-8 8" fill="none" stroke="#FFB52E" strokeWidth={2.2 * bold} strokeLinecap="round" strokeLinejoin="round" /><text x="17" y="12" textAnchor="middle" fontSize="38" fontWeight="800" fontFamily="Arial, sans-serif" fill="#FFB52E" stroke="none">87</text></g></g>}
      {/* rear belt, standing rollers that hold it, switches */}
      <path d={belt(-28, -17, 5)} fill="#3A404D" {...line} strokeWidth={1.6 * bold} />
      {isLine && roller(0, 11, 10, -92, -40, "#5B6577", -way / 10)}
      {!isLine && [x0, x1].map((x) => <g key={x}>{roller(x, 2, 9, -34, -10, "#5B6577", way / 9)}</g>)}
      {!isLine && [86, 87, 88].map((n) => { const g = gateX(n) - 12; const a = (n === 87 ? gateAt(t) : 0) * 0.72; const tip: [number, number] = [g + 26 * Math.cos(a), 8 - 26 * Math.sin(a)]; return <path key={n} d={poly(cam, [[g, -62, 8], [tip[0], -62, tip[1]], [tip[0], -4, tip[1]], [g, -4, 8]])} fill={ORANGE} {...line} strokeWidth={1.6 * bold} />; })}
      {/* letters on the belt; at true speed they are only a grey shimmer and one blue flash */}
      <Own.g clipPath={isLine ? "url(#letter-line)" : undefined}>
        {isLine && blur > 0 && <g opacity={f2(Math.min(1, blur * 1.6))}><path d={belt(-88, 0, 0)} fill="#EEF1F5" {...line} strokeWidth={1.4 * bold} />{range(4).map((i) => { const x = mod(t * 31 + i * 190, 760) - 330; return <path key={i} d={`M${f2(x)} ${f2(-80 + i * 19)} h150`} stroke="#DDE3EB" strokeWidth="9" strokeLinecap="round" />; })}{t > 121 && t < 131 && <path d={`M${f2(mix(-420, 420, (t - 121) / 10))} -84 h170 v80 h-170 Z`} fill="#8CC8F4" stroke="none" />}</g>}
        <g opacity={f2(1 - blur)}>{onLine.map((l) => { const k = seenAt(l.front); return k > 0 ? <g key={l.k} transform={flat(l.front)} opacity={f2(k)}><Other n={l.k + 5} w={1.8 * bold} print={printOf(l.front)} marks={marksAt(l.front)} /></g> : null; })}
          {isLine && t < 238 && <g transform={flat(way)}><Letter w={1.9 * bold} print={printOf(way)} marks={marksAt(way)} dent={1} shine={1 - part(t, AT_STAMP + 8, AT_STAMP + 20)} /></g>}</g>
      </Own.g>
      {isLine && way > READER && way < READER + LETTER && <path d={open(cam, [[READER, -87, -0.4], [READER, -1, -0.4]])} stroke="#FFFDE8" strokeWidth={1.6 * bold} />}
      {isLine && <g>
        {/* front belt with its joint, devices, hoods, sign */}
        <path d={belt(-26, -20, -2)} fill={DARK} {...line} strokeWidth={1.3 * bold} /><path d={open(cam, [[x0, -24.6, -2], [x1, -24.6, -2]])} stroke="#59627A" strokeWidth={0.9 * bold} />{blur < 0.1 && <path d={open(cam, [[joint, -26, -2], [joint + 3, -20, -2]])} stroke="#A9B4C3" strokeWidth={1.2 * bold} />}
        {[-110, 92, 232, 330].map((x) => <g key={x}>{roller(x, -9, 7, -32, -20, "#5B6577", way / 7, 1.4)}</g>)}
        <Stamp /><Reader /><Sprayer />{hood(x0, x0 + 62)}{hood(x1 - 48, x1)}
        <g transform={plane(cam, [x0, -172, -44], [1, 0, 0], [0, 1, 0])}><path d="M22 40 V66 M130 40 L58 66" {...line} strokeWidth={3 * bold} /><rect x="2" y="0" width="160" height="46" rx="8" fill="#141A26" {...line} strokeWidth={2.2 * bold} /><text x="82" y="33" textAnchor="middle" fontSize="29" fontWeight="800" fontFamily="Arial, sans-serif" fill="#FFB52E" stroke="none" textLength="138" lengthAdjust="spacingAndGlyphs">40 000 / h</text></g>
      </g>}
    </g>
  );
};

/* ------------------------------------------------------------------ night drive */
const Cloud = ({ x, y, k }: { x: number; y: number; k: number }) => <path transform={`translate(${f2(x)} ${f2(y)}) scale(${k})`} d="M-14 6 q-5 -7 4 -8 q3 -9 11 -4 q9 -3 9 5 q8 0 5 7 Z" fill={PAPER} {...line} strokeWidth={f2(2.2 / k)} opacity={f2(clamp01((x - 8) / 24) * clamp01((192 - x) / 24))} />;
const Truck = ({ t }: { t: number }) => {
  const x = 22 - 66 * (1 - ease(t, 309, 321)) + 0.55 * Math.max(0, t - 338) ** 2;
  const seenTruck = part(t, 308, 318) * (1 - part(t, 340, 351));
  const run = (t - 304) * 3.1;
  const wheel = (cx: number) => <g key={cx} transform={`translate(${cx} 0)`}><circle r="6.4" fill={DARK} {...line} strokeWidth="1.6" /><circle r="2.8" fill={STEEL} stroke="none" /><path d="M0 -2.6 V2.6" stroke={INK} strokeWidth="1.1" transform={`rotate(${f3((run / 6.4) * 57.3)})`} /></g>;
  // moon and sun on one arc: the night passes
  const orbit = (k: number): [number, number] => [100 - 82 * Math.cos(k * Math.PI), 74 - 48 * Math.sin(k * Math.PI)];
  const [mx, my] = orbit(0.5 + 0.5 * ((t - 311) / 21));
  const [sx, sy] = orbit(0.5 * part(t, 318, 344));
  const moon = ease(t, 312, 318) * (1 - part(t, 324, 331));
  const sun = part(t, 318, 324) * (1 - part(t, 344, 350));
  return (
    <g>
      <g opacity={f2(Math.min(part(t, 309, 319), 1 - part(t, 340, 351)))}>
        <Road dash={run} /><path d="M18 74 A82 48 0 0 1 182 74" fill="none" stroke="#9FB0C8" strokeWidth="1.6" strokeDasharray="1 6" strokeLinecap="round" />
        {[[40, 30, 3.4], [76, 48, 2.4], [122, 48, 3], [176, 60, 2.2], [112, 14, 2.6]].map(([a, c, r], i) => <path key={i} d={`M${a} ${c - r} L${a + r * 0.3} ${f2(c - r * 0.3)} L${a + r} ${c} L${a + r * 0.3} ${f2(c + r * 0.3)} L${a} ${c + r} L${a - r * 0.3} ${f2(c + r * 0.3)} L${a - r} ${c} L${a - r * 0.3} ${f2(c - r * 0.3)} Z`} fill="#FFD466" {...line} strokeWidth="1.1" opacity={f2(moon)} />)}
        <g transform={`translate(${f2(mx)} ${f2(my)})`} opacity={f2(moon)}><path d="M3.6 -12 A12 12 0 1 0 12 3.6 A10 10 0 0 1 3.6 -12 Z" fill="#FFF3D0" {...line} strokeWidth="2.2" /></g>
        <g transform={`translate(${f2(sx)} ${f2(sy)})`} opacity={f2(sun)}><path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2 + t * 0.02; return `M${f2(Math.cos(a) * 15)} ${f2(Math.sin(a) * 15)} L${f2(Math.cos(a) * 19)} ${f2(Math.sin(a) * 19)}`; }).join(" ")} {...line} strokeWidth="2.4" /><circle r="11" fill="#FFCF40" {...line} strokeWidth="2.6" /></g>
        {[[0, 58, 0.9], [96, 34, 0.7]].map(([from, y, k]) => { const q = ((run + from) % 178) / 178; return <g key={from} opacity={f2(during(q, 0, 1, 0.14))}><Cloud x={186 - q * 178} y={y} k={k} /></g>; })}
        {[0, 1].map((i) => { const px = 188 - mod(run * 1.6 + i * 92, 184); return <path key={i} d={`M${f2(px)} 151 v-15 h4 v14.6 Z M${f2(px)} 143 h4`} fill={PAPER} {...line} strokeWidth="1.6" opacity={f2(clamp01((px - 6) / 20) * clamp01((188 - px) / 20))} />; })}
      </g>
      {/* truck, cut open: racks with trays, the blue letter */}
      <g transform={`translate(${f2(x)} 158) scale(1.6)`} opacity={f2(seenTruck)}>
        <path d="M97 -8 L103 -9.6 M97 -5.4 L103.4 -5 M96.6 -2.8 L102.6 -0.6" stroke="#FFC53D" strokeWidth="1.5" strokeLinecap="round" opacity={f2(moon)} />
        <path d="M0 0 V-46 H70 V0 Z" fill={POST} {...line} strokeWidth="1.9" /><path d="M3 -43 H67" stroke={POST_L} strokeWidth="1.6" strokeLinecap="round" /><path d="M10 -39 H60 q4 0 4 4 V-10 q0 4 -4 4 H10 q-4 0 -4 -4 V-35 q0 -4 4 -4 Z" fill="#33394A" {...line} strokeWidth="1.6" /><path d="M7 -7 H63 M7 -22 H63" stroke={STEEL} strokeWidth="1.6" />
        {[[9, -22], [36, -22], [9, -7], [36, -7]].map(([a, c], i) => <g key={i} transform={`translate(${f2(a + Math.sin(t * 0.2 + i) * 0.25)} ${c})`}>{range(6).map((k) => (i === 1 && k === 3 ? null : <path key={k} d={`M${2 + k * 1.1} -3 V${f2(-9 - rand(k + i * 7))} h15 v8 Z`} fill={PAPERS[(k + i) % 4]} stroke={INK} strokeWidth="0.6" />))}{i === 1 && <g transform="translate(4 -14) scale(0.086)"><Letter w={9} print={80} marks={28} dent={1} /></g>}<path d="M0 -7 H25 L24 0 H1 Z" fill="#A9B4C3" {...line} strokeWidth="1.2" /><path d="M9 -3.6 h7" stroke="#6E7B90" strokeWidth="1.6" strokeLinecap="round" /></g>)}
        <path d="M70 0 V-34 H84 Q88 -34 90 -30 L96 -16 Q98 -14 98 -10 V0 Z" fill={POST} {...line} strokeWidth="1.9" /><path d="M77 -30 H84 L89 -18 H77 Z" fill="#33506B" {...line} strokeWidth="1.4" /><path d="M94 -10 h4.4 v4.4 h-4 Z" fill="#FFF4C4" {...line} strokeWidth="1" /><path d="M0 -4 H98 V1 H0 Z" fill="#4A5160" {...line} strokeWidth="1.2" /><path d="M-1 -12 h3 v7 h-3 Z" fill="#E2262D" stroke={INK} strokeWidth="0.8" />
        {[14, 28, 85].map(wheel)}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ house door, outside: also used small in the row of houses */
const DOOR = { w: 90, h: 160 };
const Slot = ({ hole }: { hole: string }) => <g><path d="M23 -78 H67 V-58 H23 Z" fill="#DDAE48" {...line} strokeWidth="1.8" /><path d="M26 -75.6 H64" stroke="#FBE3A0" strokeWidth="1.4" strokeLinecap="round" /><path d="M28 -70.6 H62 V-64.4 H28 Z" fill={hole} {...line} strokeWidth="1.3" /></g>;
/** 90 wide, 160 high, origin at its lower left corner. */
const DoorFace = ({ color, dark, w, hole, knob }: { color: string; dark: string; w: number; hole: string; knob: number }) => <g><path d={`M0 0 V-${DOOR.h} H${DOOR.w} V0 Z`} fill={color} {...line} strokeWidth={w} /><path d="M12 -12 H78 V-48 H12 Z" fill={dark} {...line} strokeWidth={w * 0.6} /><path d="M16 -92 V-126 Q16 -148 45 -148 Q74 -148 74 -126 V-92 Z" fill="#CFE6F5" {...line} strokeWidth={w * 0.8} /><path d="M45 -147 V-92 M17 -118 H73" stroke={INK} strokeWidth={w * 0.5} /><path d="M24 -124 L34 -138 M52 -104 L62 -114" stroke={PAPER} strokeWidth={w * 0.9} strokeLinecap="round" /><Slot hole={hole} /><circle cx={knob} cy="-82" r="4.6" fill="#DDAE48" {...line} strokeWidth={w * 0.5} /></g>;

/* ------------------------------------------------------------------ second sorting: in the order of the houses */
const HOUSES = [{ no: 8, door: "#D9534A", dark: "#B63D36", wall: "#F3DDB0" }, { no: 10, door: "#F0B429", dark: "#CC9214", wall: "#CFE0D2" }, { no: 12, door: "#3B78C2", dark: "#2C5E9C", wall: "#F1E3C4" }, { no: 14, door: "#2F8059", dark: "#28704D", wall: "#E9C6B2" }, { no: 16, door: "#8A5BB0", dark: "#6E458F", wall: "#F6EFD9" }];
const DROPS = [{ house: 4, at: 353 }, { house: 1, at: 356 }, { house: 2, at: 359 }, { house: 0, at: 362 }, { house: 3, at: 364 }];
const FALL = 9; // from the belt down into the pocket
const houseX = (i: number) => 24 + i * 38;
const ROW = 0.95; // size of the row of houses
const inRow = (x: number, y: number): [number, number] => [100 + (x - 100) * ROW, 101 + (y - 100) * ROW];
const HAND = 373; // the letter leaves the pocket and goes to its door
const Tour = ({ t }: { t: number }) => {
  const move = t * 1.9;
  const come = back(t, 346, 356);
  const away = part(t, 374, 383);
  return (
    <g transform={`translate(${f2(100 - 100 * ROW)} ${f2(101 - 100 * ROW)}) scale(${ROW})`} opacity={f2(1 - away)}>
      <path d="M8 184 H192 Q198 188 191 193 Q100 199 9 193 Q2 188 8 184 Z" fill="#CDBFAE" {...line} strokeWidth="2.4" opacity={f2(ease(t, 345, 350))} />
      {HOUSES.map((h, i) => { const up = back(t, 346 + i * 1.5, 355 + i * 1.5); return up > 0 ? <g key={h.no} transform={`translate(${houseX(i)} 184) scale(1 ${f4(up)})`}><path d="M-19 0 V-58 H19 V0 Z" fill={h.wall} {...line} strokeWidth="2.2" /><path d="M-20 -58 L-15 -72 H15 L20 -58 Z" fill={i % 2 ? "#8E4334" : "#B4503C"} {...line} strokeWidth="2.2" /><g transform="translate(-10 0) scale(0.2222)"><DoorFace color={h.door} dark={h.dark} w={8} hole="#201B12" knob={80} /></g><path d="M-8 -51 h16 v11 h-16 Z" fill="#1F4E9C" stroke={INK} strokeWidth="1.3" /><text y="-42.4" textAnchor="middle" fontSize="8.6" fontWeight="800" fontFamily="Arial, sans-serif" fill={PAPER} stroke="none">{h.no}</text></g> : null; })}
      <path d={`M${houseX(0)} 189 H${houseX(4)}`} stroke="#E2262D" strokeWidth="2" strokeDasharray="3 3.4" strokeDashoffset={f2(-t * 0.5)} strokeLinecap="round" opacity={f2(ease(t, 352, 358))} />
      {/* belt with letters on edge, a chute and a pocket for every house */}
      <g transform={`translate(0 ${f2(-70 * (1 - come))})`} opacity={f2(clamp01(come * 1.5))}>
        {HOUSES.map((h, i) => <g key={i} transform={`translate(${houseX(i)} 0)`}><path d="M-16 62 H16 V98 H-16 Z" fill="#59657A" {...line} strokeWidth="2.2" /></g>)}
        <path d="M12 10 H188 q6 0 6 7 v5 q0 7 -6 7 H12 q-6 0 -6 -7 v-5 q0 -7 6 -7 Z" fill="#C8D0DB" {...line} strokeWidth="2.4" /><path d="M14 16 H186" stroke="#EEF2F6" strokeWidth="2.4" strokeLinecap="round" />
        {range(5).map((i) => { const x = mod(i * 44 + move, 220) - 24; return i === 3 && t < 366 ? null : <g key={i} transform={`translate(${f2(x)} 31) scale(0.124)`} opacity={f2((i === 3 ? part(t, 366, 377) : 1) * clamp01((x - 2) / 14) * clamp01((168 - x) / 14))}><Other n={i} w={9} /></g>; })}
        {DROPS.map((q) => { const isBlue = q.house === 3; if (isBlue && t >= HAND) return null; const x = houseX(q.house) - 13.6; const dt = t - q.at; const from = x - 6 * Math.log(1 + Math.exp((-dt * 4.6) / 6)); if (from < 2) return null; const fall = part(dt, 0, FALL); const y = 31 + 39 * fall; const tilt = Math.sin(fall * Math.PI) ** 2 * 9; return <g key={q.house} opacity={f2(clamp01((from - 2) / 14))} transform={`translate(${f2(from)} ${f2(y)}) rotate(${f3(tilt)} 13 7) scale(0.124)`}>{isBlue ? <Letter w={9} print={80} marks={28} dent={1} /> : <Other n={q.house} w={9} print={80} marks={28} />}</g>; })}
        <path d="M10 44 H190 a3.5 3.5 0 0 1 0 7 H10 a3.5 3.5 0 0 1 0 -7 Z" fill={DARK} {...line} strokeWidth="2.2" />{range(8).map((i) => <g key={i} transform={`translate(${i * 25 + 12} 47.5) rotate(${f3(move * 14)})`}><circle r="2.4" fill={STEEL_D} stroke="none" /><path d="M0 -2 V2" stroke={INK} strokeWidth="0.8" /></g>)}
        {HOUSES.map((h, i) => { const fallen = DROPS.find((q) => q.house === i)!; const flap = part(t, fallen.at - 3, fallen.at) - part(t, fallen.at + 7, fallen.at + 11); return <g key={i} transform={`translate(${houseX(i)} 0)`}><path d={`M-17 44 l-3 0 l5 ${f2(4 + 10 * flap)}`} fill="none" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M-16 82 H16 V98 H-16 Z" fill="#A9B4C3" {...line} strokeWidth="2.2" /><path d="M-10 84.4 H10 V96 H-10 Z" fill={h.door} stroke={INK} strokeWidth="1.2" /><text y="94" textAnchor="middle" fontSize="9.4" fontWeight="800" fontFamily="Arial, sans-serif" fill={i === 1 ? INK : PAPER} stroke="none">{h.no}</text><path d="M0 100.6 V108 M-3 105.4 L0 108.8 L3 105.4" {...line} strokeWidth="1.8" fill="none" /></g>; })}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ the door turns round: cart outside, mat and cat inside */
const Cat = ({ t, paw, target }: { t: number; paw: number; target: [number, number] }) => {
  const look = part(t, 412, 424);
  const tail = Math.sin(t * 0.13) * 5;
  const blink = 1 - 0.85 * swell(mod(t - 402, 47) / 11);
  const shoulder: [number, number] = [-3, -21];
  const rest: [number, number] = [-7, 0];
  const hand: [number, number] = [mix(rest[0], target[0], paw), mix(rest[1], target[1], paw) - Math.sin(paw * Math.PI) * 9];
  const elbow: [number, number] = [mix(shoulder[0], hand[0], 0.5) - 1, mix(shoulder[1], hand[1], 0.5) - paw * 3];
  const leg = `M${shoulder.join(" ")} Q${elbow.map(f2).join(" ")} ${hand.map(f2).join(" ")}`;
  const tailPath = `M26 -3 Q46 0 ${f2(45 + tail * 0.4)} -16 Q${f2(44 + tail)} -26 ${f2(37 + tail)} -27`;
  return (
    <g>
      <ellipse cx="10" cy="1" rx="26" ry="4.4" fill={INK} opacity="0.2" stroke="none" />
      <path d={tailPath} fill="none" {...line} strokeWidth="9.6" /><path d={tailPath} fill="none" stroke="#E8923A" strokeWidth="6" strokeLinecap="round" />
      <path d="M-7 0 Q-6 -14 -8 -26 Q-9 -40 4 -42 Q17 -40 23 -26 Q32 -14 30 -4 Q30 0 25 0 Z" fill="#E8923A" {...line} strokeWidth="2.2" /><path d="M20 -31 l-8 3 M25 -22 l-9 2 M29 -13 l-9 0" stroke="#B9651A" strokeWidth="2.6" strokeLinecap="round" /><path d="M-6 -30 Q-5 -18 -2 -12 Q4 -22 1 -34 Z" fill="#FFF8EA" stroke="none" /><path d="M12 0 Q8 -12 20 -13" fill="none" {...line} strokeWidth="1.6" />
      <path d="M2 -20 V-1" {...line} strokeWidth="9" /><path d="M2 -20 V-1" stroke="#D9812C" strokeWidth="5.8" strokeLinecap="round" /><path d="M-2.6 0 h9 q0 -5 -4.5 -5 q-4.5 0 -4.5 5 Z" fill="#FFF8EA" {...line} strokeWidth="1.5" />
      <g transform={`translate(-2 -46) rotate(${f3(-15 * look)})`}>
        <path d="M-12 -7 L-13 -19 L-4 -12.4 H4 L12.6 -19 L12 -7 Q15 1 8 7 Q0 11.6 -8 7 Q-15 1 -12 -7 Z" fill="#E8923A" {...line} strokeWidth="2.2" /><path d="M-10.8 -10 L-11.2 -15 L-7.4 -12 Z M10.4 -10 L10.8 -15 L7 -12 Z" fill="#F6B9A6" stroke="none" /><path d="M-2.6 -11.6 v4 M0 -12 v5 M2.6 -11.6 v4" stroke="#B9651A" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M-7 3 Q-4 9.4 -1 9 Q5 9.4 7 3.4 Q3 -0.6 -0.6 2 Q-4 -0.6 -7 3 Z" fill="#FFF8EA" stroke="none" /><ellipse cx="-6" cy="-2" rx="2.2" ry={f2(2.9 * blink)} fill={INK} /><ellipse cx="4.6" cy="-2" rx="2.2" ry={f2(2.9 * blink)} fill={INK} />{blink === 1 && <path d="M-6.6 -3.2 h0.1 M4 -3.2 h0.1" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" />}
        <path d="M-2.2 1.8 h3 l-1.5 1.8 Z" fill="#D9536A" stroke={INK} strokeWidth="0.7" /><path d="M-0.7 3.6 q-1.6 2.4 -3.4 1 M-0.7 3.6 q1.6 2.4 3.4 1 M-8 3 l-9 -1.4 M-8 5 l-8.6 1.4 M7 3 l9 -1.4 M7 5 l8.6 1.4" fill="none" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
      </g>
      <path d={leg} fill="none" {...line} strokeWidth="9.4" /><path d={leg} fill="none" stroke="#E8923A" strokeWidth="6.2" strokeLinecap="round" /><ellipse cx={f2(hand[0] - 1)} cy={f2(hand[1] - 1.6)} rx="5.4" ry="4" fill="#FFF8EA" {...line} strokeWidth="1.7" /><path d={`M${f2(hand[0] - 4)} ${f2(hand[1] - 2.2)} v2 M${f2(hand[0] - 1.4)} ${f2(hand[1] - 2)} v2.2`} stroke={INK} strokeWidth="1" strokeLinecap="round" />
    </g>
  );
};
const FINAL = 0.84;
const LOOK = { x: 149, y: 52, r: 39, size: 2.05 };
const HomeDoor = ({ t }: { t: number }) => {
  const grow = part(t, HAND, 386);
  const turn = part(t, 380, 397);
  const cam = camera(mix(-90, 42, turn), mix(0, 22, grow));
  const size = mix((ROW * 20) / DOOR.w, FINAL, grow);
  const foot = inRow(houseX(3), 184);
  const mid = cam([-3, 0, DOOR.w / 2]);
  const at = [mix(foot[0], 70, grow) - mid[0] * size, mix(foot[1], 155, grow) - mid[1] * size];
  const side = Math.sin((mix(-90, 42, turn) * Math.PI) / 180);
  const isInside = side > 0;
  const seen = part(side, 0, 0.5); // the mat comes softly once the door is seen from inside
  const p = doorLetter(t);
  const pulled = pullAt(t);
  const letter = { ...p, at: [p.at[0] + pulled, p.at[1], p.at[2] - pulled * 0.25] as V3, turn: p.turn - pulled * 0.02 };
  const flap = (doorFlap(t) * Math.PI) / 180;
  const lying = part(t, doorHit() + 1, doorHit() + 11);
  const [u, v] = axes(letter);
  const corner = [0, 1, 2].map((i) => letter.at[i] - (u[i] * LONG) / 2 - (v[i] * HIGH) / 2) as V3;
  // the bend of the hanging letter grows from its middle to its free end
  const bent = (mm: number): V3 => { const s = mm * MM; const free = Math.max(0, s - LONG / 2); const a = letter.bend * (free / (LONG / 2)); return [corner[0] + u[0] * s - free * (1 - Math.cos(a)), corner[1] + u[1] * s + free * Math.sin(a) * 0.7, corner[2] + u[2] * s]; };
  const rail = 8 * (part(t, HOME - 2, 401) - part(t, 409, 414));
  const ground = ease(t, 378, 392);
  const edge = range(40).map((i): V3 => { const a = (i / 40) * Math.PI * 2; const r = ground * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5)); return [34 + Math.cos(a) * 98 * r, 0, 45 + Math.sin(a) * 78 * r]; });
  const tile = (i: number, k: number): V3[] => [[i * 24, 0, k * 24], [i * 24 + 24, 0, k * 24], [i * 24 + 24, 0, k * 24 + 24], [i * 24, 0, k * 24 + 24]];
  const paw = part(t, PAW.reach, PAW.pull - 1);
  const catAt = cam([100, 0, 30]);
  const grab = cam([letter.at[0] + LONG * 0.5, 0, letter.at[2] - 10]);
  const frame = (x: number) => { const f = plane(cam, [x, 0, 0], [0, 0, 1], [0, 1, 0]); return <path transform={f} d={`M-9 0 V-${DOOR.h + 9} H${DOOR.w + 9} V0 H${DOOR.w} V-${DOOR.h} H0 V0 Z`} fill="#FFF4DC" {...line} strokeWidth="2.4" />; };
  const block = (a: V3, c: V3, fills: [string, string, string]) => <g><path d={poly(cam, [[a[0], a[1], a[2]], [c[0], a[1], a[2]], [c[0], a[1], c[2]], [a[0], a[1], c[2]]])} fill={fills[0]} {...line} strokeWidth="2" /><path d={poly(cam, isInside ? [[c[0], a[1], a[2]], [c[0], a[1], c[2]], [c[0], c[1], c[2]], [c[0], c[1], a[2]]] : [[a[0], a[1], a[2]], [a[0], a[1], c[2]], [a[0], c[1], c[2]], [a[0], c[1], a[2]]])} fill={fills[1]} {...line} strokeWidth="2" /><path d={poly(cam, [[a[0], a[1], a[2]], [c[0], a[1], a[2]], [c[0], c[1], a[2]], [a[0], c[1], a[2]]])} fill={fills[2]} {...line} strokeWidth="2" /></g>;
  /** Outside: a yellow delivery cart pushes the letter with a rubber-tipped rail. */
  const Cart = <g opacity={f2(ease(t, 384, 390))}>{[[-46, 26], [-22, 26]].map(([x, z]) => { const [a, c] = cam([x, -4, z]); return <circle key={x} cx={f2(a)} cy={f2(c)} r="5" fill={DARK} {...line} strokeWidth="1.8" />; })}{block([-52, -56, 26], [-16, -7, 64], [POST_L, POST_D, POST])}{block([-46, -74, 38], [-10 + rail * 0.4, -62, 52], [STEEL, STEEL_D, "#A9B4C3"])}</g>;
  const Whole = <Bent cam={cam} at={bent} v={v} k={MM}><Letter w={7} print={80} marks={28} dent={1} /></Bent>;
  // from the pocket to the slot: the lying drawing turns into the letter in space
  const carry = part(t, HAND, 387);
  const start = (() => { const [x, y] = inRow(houseX(3) - 13.6, 70); const k = 0.124 * ROW; return [k, 0, 0, k, x, y]; })();
  const goal = (() => { const [o, a, c] = [cam(corner), cam(u), cam(v)]; return [a[0] * MM * size, a[1] * MM * size, c[0] * MM * size, c[1] * MM * size, at[0] + o[0] * size, at[1] + o[1] * size]; })();
  const Stage = (
    <g>
        {/* a round piece of floor: stone outside, tiles inside */}
        {ground > 0.02 && <g><path d={poly(cam, edge)} transform="translate(0 6)" fill="#A9886A" {...line} strokeWidth="2.6" /><path d={poly(cam, edge)} fill="#EBDDC4" {...line} strokeWidth="2.6" /><Own.g clipPath="url(#letter-floor)"><path d={range(6).flatMap((i) => range(9).filter((k) => (i + k) % 2).map((k) => poly(cam, tile(i, k - 3)))).join(" ")} fill="#D3AE90" stroke="none" /><path d={poly(cam, [[-90, 0, -60], [-4, 0, -60], [-4, 0, 150], [-90, 0, 150]])} fill="#BDB6AA" stroke="none" /><path d={[0, 1, 2, 3].map((i) => open(cam, [[-24 - i * 20, 0, -60], [-24 - i * 20, 0, 150]])).join(" ")} stroke="#99917F" strokeWidth="1.2" /></Own.g><path d={poly(cam, edge)} fill="none" {...line} strokeWidth="2.6" /></g>}
        {isInside && <>{Cart}{t < doorHit() && t >= 387 && t < 412 && Whole}</>}
        {/* door in its frame */}
        {!isInside && frame(1)}<path d={poly(cam, [[-9, -DOOR.h - 9, -9], [1, -DOOR.h - 9, -9], [1, -DOOR.h - 9, DOOR.w + 9], [-9, -DOOR.h - 9, DOOR.w + 9]])} fill="#FFFDF4" {...line} strokeWidth="2.4" />
        <g transform={isInside ? plane(cam, [0, 0, 0], [0, 0, 1], [0, 1, 0]) : plane(cam, [-8, 0, DOOR.w], [0, 0, -1], [0, 1, 0])}><DoorFace color="#2F8059" dark="#28704D" w={2.4} hole={isInside && flap > 0.1 ? "#FFF6CF" : "#201B12"} knob={isInside ? 10 : 80} /></g>
        {frame(isInside ? 1 : -9)}<path d={poly(cam, [[-9, -DOOR.h - 9, -9], [1, -DOOR.h - 9, -9], [1, 0, -9], [-9, 0, -9]])} fill="#E5D3AE" {...line} strokeWidth="2.4" />
        {!isInside && <>{Cart}{t >= 387 && Whole}</>}
        {isInside && <g>
          {/* daylight under the door, coconut mat */}
          <g opacity={f2(seen)}>
          <path d={poly(cam, [[1, 0, 2], [1, 0, 88], [8, 0, 91], [8, 0, -1]])} fill="#FFF6CF" stroke="none" />
          <path d={poly(cam, [[11, 0, 2], [76, 0, 2], [76, 0, 88], [11, 0, 88]])} fill="#A9763F" {...line} strokeWidth="2.2" /><path d={poly(cam, [[15, 0, 6], [72, 0, 6], [72, 0, 84], [15, 0, 84]])} fill="#BF8A4D" stroke="#7D5226" strokeWidth="1.2" />
          <path d={range(90).map((i) => { const x = 17 + rand(i) * 52; const z = 8 + rand(i + 200) * 74; const pressed = Math.abs(x - letter.at[0]) < 17 && Math.abs(z - letter.at[2]) < 11 ? lying : 0; return open(cam, [[x, 0, z], [x + 0.8 + 2.2 * pressed, 2.4 * pressed - 2.6, z + (rand(i + 77) - 0.5) * 2.4]]); }).join(" ")} stroke="#8A5C2B" strokeWidth="1" strokeLinecap="round" />
          </g>
          {t >= 402 && <path d={poly(cam, [0, 1, 2, 3].map((i) => { const [a, c] = [i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0]; return [Math.max(2, corner[0] + u[0] * LONG * a + v[0] * HIGH * c + 1.6), 0, corner[2] + u[2] * LONG * a + v[2] * HIGH * c - 1.4] as V3; }))} fill="#3A2412" opacity={f2(0.34 * clamp01((letter.at[1] + 66) / 40))} stroke="none" />}
          <Own.g clipPath={t < 412 ? "url(#letter-room)" : undefined}>{Whole}</Own.g>
          <path d={poly(cam, [[1, -73, 27], [1, -73, 63], [1 + Math.sin(flap) * 11, -73 + Math.cos(flap) * 11, 63], [1 + Math.sin(flap) * 11, -73 + Math.cos(flap) * 11, 27]])} fill="#F2CD74" {...line} strokeWidth="1.8" />
          <g transform={`translate(${f2(catAt[0])} ${f2(catAt[1])})`} opacity={f2(ease(t, 389, 396))}><Cat t={t} paw={paw} target={[grab[0] - catAt[0], grab[1] - catAt[1]]} /></g>
        </g>}
    </g>
  );
  const lens = back(t, 400, 409);
  const [lx, ly] = cam([letter.at[0] + 4, letter.at[1] - 1, letter.at[2]]);
  return (
    <g>
      <defs><Own.clipPath id="letter-floor"><path d={poly(cam, edge)} /></Own.clipPath><Own.clipPath id="letter-room"><path d={poly(cam, [[0, -69, -200], [0, -69, 300], [300, -69, 300], [300, -69, -200]])} /></Own.clipPath><Own.clipPath id="letter-look"><circle r={LOOK.r - 1} /></Own.clipPath></defs>
      <g transform={`translate(${f2(at[0])} ${f2(at[1])}) scale(${size.toFixed(4)})`} opacity={f2(part(t, HAND, HAND + 4))}>{Stage}</g>
      {t < 387 && <g transform={`matrix(${start.map((s, i) => mix(s, goal[i], carry).toFixed(4)).join(" ")})`}><Letter w={8} print={80} marks={28} dent={1} /></g>}
      {/* magnifier: follows the letter from the slot to the mat */}
      {lens > 0.01 && <g><path d={[-1, 1].map((k) => `M${f2(at[0] + lx * size + 9 * k)} ${f2(at[1] + ly * size - 5)} L${f2(LOOK.x + LOOK.r * 0.74 * k * lens)} ${f2(LOOK.y + LOOK.r * 0.62 * lens)}`).join(" ")} stroke={INK} strokeWidth="1.6" strokeDasharray="3 3" opacity={f2(part(t, 400, 409) * (1 - part(t, 415, 424)))} /><g transform={`translate(${LOOK.x} ${LOOK.y}) scale(${f4(lens)})`}><circle r={LOOK.r} fill="#F4E7C8" /><Own.g clipPath="url(#letter-look)"><g transform={`scale(${LOOK.size}) translate(${f2(-lx)} ${f2(-ly)})`}>{Stage}</g></Own.g><circle r={LOOK.r} fill="none" stroke={INK} strokeWidth="7" /><circle r={LOOK.r} fill="none" stroke="#DDAE48" strokeWidth="3" /><path d="M-31 -12 Q-26 -25 -14 -31" stroke={PAPER} strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.7" /></g></g>}
    </g>
  );
};

/* ------------------------------------------------------------------ all stages */
const LINE_SIZE = 0.274;
const POCKET_SIZE = 0.315;
const lineView = (x: number, y: number): [number, number] => [100 + (x - 104) * LINE_SIZE, 166 + y * LINE_SIZE];
const pocketView = (x: number, y: number): [number, number] => [100 + (x - GATE - 118) * POCKET_SIZE, 106 + (y - 112) * POCKET_SIZE];
const BOLD = 2.5;
/** Round magnifier over the machine: shows the place where the letter is being touched. */
const Glass = ({ t }: { t: number }) => {
  const k = back(t, 120, 130) * (1 - part(t, 228, 239));
  if (k <= 0.01) return null;
  const keys = [166, 174, 186, 194];
  const size = reach(t, keys, [1, 0.92, 0.92, 1.5]);
  const [fx, fy] = [reach(t, keys, [6, READER + 2, READER + 2, JET + 6]) + 20 * part(t, 200, 230), reach(t, keys, [-62, -48, -48, -20])];
  const cam = camera(0, LINE_TILT);
  const [cx, cy] = cam([fx, fy, 0]);
  const x = reach(t, keys, [76, 112, 112, 140]);
  const [px, py] = lineView(...cam([reach(t, keys, [2, READER, READER, JET]), reach(t, keys, [-64, -44, -44, -14]), 0]));
  const R = 48;
  return (
    <g>
      <g opacity={f2(part(t, 120, 130) * (1 - part(t, 228, 239)))}><path d={`M${f2(px - 7)} ${f2(py - 3)} L${f2(x - R * 0.72 * k)} ${f2(58 + R * 0.66 * k)} M${f2(px + 7)} ${f2(py - 3)} L${f2(x + R * 0.72 * k)} ${f2(58 + R * 0.66 * k)}`} stroke={INK} strokeWidth="1.6" strokeDasharray="3 3" /><circle cx={f2(px)} cy={f2(py)} r="8" fill="none" stroke={INK} strokeWidth="3.4" /><circle cx={f2(px)} cy={f2(py)} r="8" fill="none" stroke="#FFC53D" strokeWidth="1.6" /></g>
      <g transform={`translate(${f2(x)} 58) scale(${f4(k)})`}>
        <circle r={R} fill="#C9D6E6" /><Own.g clipPath="url(#letter-glass)"><g transform={`translate(${f2(-cx * size)} ${f2(-cy * size)}) scale(${size.toFixed(4)})`}><Machine t={t} stage="line" bold={1.1} /></g></Own.g>
        <circle r={R} fill="none" stroke={INK} strokeWidth="7" /><circle r={R} fill="none" stroke="#DDAE48" strokeWidth="3" /><path d="M-38 -14 Q-32 -30 -18 -37" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
      </g>
    </g>
  );
};
const BOX_NEAR: [number, number, number] = [83, 166, 1.36]; // foot of the post box and its size, before us and across the street
const BOX_FAR: [number, number, number] = [160, 168, 0.27];
export const LetterObject: Draw = ({ t: time }) => {
  const t = filmAt(time);
  const out = part(t, 43, 59);
  const [bx, by, bk] = [mix(BOX_NEAR[0], BOX_FAR[0], out), mix(BOX_NEAR[1], BOX_FAR[1], out), Math.exp(mix(Math.log(BOX_NEAR[2]), Math.log(BOX_FAR[2]), out))];
  const leave = part(t, 103, 113);
  const bag = part(t, 82, 91);
  const lift = part(t, 89, 94);
  const stopped = stoppedAt();
  const come = back(t, 106, 119);
  const lineGone = part(t, 234, 243);
  const pockets = ease(t, 242, 250);
  const bays = part(t, 247, 257); // the pockets come when our letter has passed below them
  const pack = part(t, stopped + 9, stopped + 17); // the tray goes into the truck
  const q = inPocket(t);
  // our letter runs on from the machine to the pockets while the view changes
  const over = part(t, 238, 255);
  const hero = (() => { const way = wayAt(t); const cam = camera(0, mix(LINE_TILT, POCKET_TILT, over)); const size = Math.exp(mix(Math.log(LINE_SIZE), Math.log(POCKET_SIZE), over)); const centre: V3 = [way - LETTER / 2, -44, 0]; const [a, b] = [lineView(...camera(0, LINE_TILT)(centre)), pocketView(...camera(0, POCKET_TILT)(centre))]; const [cx, cy] = cam(centre); return `translate(${f2(mix(a[0], b[0], over) - cx * size)} ${f2(mix(a[1], b[1], over) - cy * size)}) scale(${size.toFixed(4)}) ${plane(cam, [way - LETTER, -88, 0], [1, 0, 0], [0, 1, 0], 0.8)}`; })();
  const [vx, vy] = pocketView(0, 0);
  const pocketAt = (() => { const k = 1 - 0.62 * pack; return `translate(${f2(mix(0, 108 - 100 * k, pack))} ${f2(mix(0, 112 - 120 * k, pack))}) scale(${k.toFixed(4)}) translate(${f2(vx)} ${f2(vy)}) scale(${POCKET_SIZE})`; })();
  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.clipPath id="letter-plate"><rect x="-12" y="-7.2" width="24" height="14.4" /></Own.clipPath><Own.clipPath id="letter-glass"><circle r="47" /></Own.clipPath><Own.clipPath id="letter-line"><rect x={LINE_FROM + 32} y="-130" width={LINE_TO - LINE_FROM - 60} height="150" /></Own.clipPath><Own.clipPath id="letter-scan"><rect x={f2(220 * (1 - clamp01((wayAt(t) - READER) / LETTER)))} y="-5" width="230" height="120" /></Own.clipPath>
        {range(81).map((i) => <Own.clipPath key={i} id={`letter-print-${i}`}><rect x={220 - i} y="-2" width={i + 2} height="60" /></Own.clipPath>)}{range(SLICES).map((i) => <Own.clipPath key={i} id={`letter-strip-${i}`}><rect x={i * 20 - (i ? 0.7 : 10)} y="-10" width={i === 0 || i === SLICES - 1 ? 31 : 21.4} height="130" /></Own.clipPath>)}
      </defs>
      {/* 1: post box, 2: van */}
      {t > 48 && t < 116 && <g transform={`translate(${f2(-46 * leave)} 0)`} opacity={f2(ease(t, 50, 59) * (1 - leave))}><Road dash={0} /></g>}{t >= VAN.arrive - 4 && t < 116 && <Van t={t} />}
      {t < 116 && <g transform={`translate(${f2(-46 * leave)} 0)`} opacity={f2(1 - leave)}>
        <g transform={`translate(${f2(bx)} ${f2(by)}) scale(${bk.toFixed(4)})`}>{out < 0.9 && <g opacity={f2(1 - ease(out, 0.1, 0.8))}><Corner t={t} /></g>}<PostBox t={t} w={mix(1, 3, out)} gone={part(t, 80, 90)} doors={part(t, 76, 82) - part(t, 92, 98)} /></g>
        {t < 44 && <Gust t={t} />}
        {t > 79 && t < 101 && (() => { const long = part(t, 79, 87) - part(t, 93, 101); const small = part(t, 88, 94); const d = `M150 171 H${f2(mix(150, 70, long))} V${f2(171 - 24 * lift)}`; return <g><path d={d} {...line} strokeWidth="4.6" fill="none" /><path d={d} stroke={STEEL} strokeWidth="1.8" fill="none" />{t < 94 && <g transform={`translate(${f2(mix(148, 76.8, bag))} ${f2(169 - 25 * lift)}) scale(${f4(1.7 * part(t, 79, 87) - 0.5 * small)})`}><BagIcon /></g>}</g>; })()}
        <Plate t={t} />
      </g>}
      {/* 3: machine with magnifier */}
      {t >= 106 && t < 244 && <g transform={`translate(${f2(50 * (1 - come) - 70 * lineGone)} 0)`} opacity={f2(Math.min(1, ease(t, 106, 113)) * (1 - lineGone))}><g transform={`translate(${f2(100 - 104 * LINE_SIZE)} 166) scale(${LINE_SIZE})`}><Machine t={t} stage="line" bold={BOLD} /></g><Glass t={t} /></g>}
      {/* 4: pockets */}
      {t >= 238 && pack < 1 && <g opacity={f2(1 - part(pack, 0.15, 0.8))}><g transform={pocketAt} opacity={f2(pockets)}><Machine t={t} stage="back" bold={BOLD} /></g>{q < 0 && <g transform={hero}><Letter w={1.9 * BOLD} print={80} marks={28} dent={1} /></g>}<g transform={pocketAt} opacity={f2(bays)}><Machine t={t} stage="front" bold={BOLD} /></g></g>}
      {/* 5: truck, 6: houses, 7: door */}
      {t >= 308 && t < 352 && <Truck t={t} />}{t >= 343 && t < 383 && <Tour t={t} />}{t >= HAND && <HomeDoor t={t} />}
    </g>
  );
};
