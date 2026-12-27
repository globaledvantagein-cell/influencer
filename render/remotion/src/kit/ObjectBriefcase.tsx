import { blend, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { Own } from "./ownIds";
import { type Dot, createView, linePath, roundRect } from "./paperShapes";
import { Line, Tube } from "./SolidParts";
import { curveDots, hullOf } from "./solidShapes";

/**
 * Briefcase: a leather work bag. The two locks spring open, the flap lifts, folds over and stands behind the bag, and the
 * papers of a job rise out: a folder, a CV and a contract whose seal gets its tick; a pencil follows and the key tag swings.
 */
const [HIDE, HIDE_D, HIDE_L] = ["#A9643A", "#6F3D20", "#DDA06F"];
const [LINING, LINING_D] = ["#F0D9A8", "#CDAE70"];
const [BRASS, BRASS_D, BRASS_L] = ["#E5B84B", "#A87C18", "#FBE7A8"];
const [STEEL, STEEL_L] = ["#C6CDD9", "#F4F6FA"];
const f = (n: number) => n.toFixed(2);

/* the bag: x right, y away, z up; turned a little, so its right side shows */
const at = createView({ tilt: 20, far: 640, at: [93, 184], turn: 13 });
const [WIDE, DEEP, HIGH] = [82, 32, 86]; // half of the width, depth, height
const face = (dots: Dot[]) => dots.map(([x, z]) => at(x, 0, z));
const FRONT = roundRect(-WIDE, -HIGH, WIDE, 0, [2, 2, 9, 9], 6).map(([x, z]): Dot => [x, -z]);
const inset = (by: number, top: number): Dot[] => roundRect(-WIDE + by, -top, WIDE - by, -by, [1, 1, 6, 6], 5).map(([x, z]): Dot => [x, -z]);

/* ---------------------------------------------------------------- flap: a strip of leather that bends along its length */
const LONG = DEEP + 48;
const PARTS = 54;
/** Its line seen from the side, from the hinge to the tip, for `open` 0 (down over the front) to 1 (standing behind the bag). */
const bendOf = (open: number): [y: number, z: number, turned: number][] => {
  const dots: [number, number, number][] = [[DEEP, HIGH + 1, 0]];
  for (let i = 1; i <= PARTS; i++) {
    const s = ((i - 0.5) / PARTS) * LONG;
    const over = soft(s, DEEP - 7, DEEP + 7); // where it folds down over the front edge
    // the hinge leads and the tip follows
    const own = soft(open, (s / LONG) * 0.22, 0.78 + (s / LONG) * 0.22);
    const a = (((1 - own) * -90 * over + own * (99 + (s / LONG) * 7)) * Math.PI) / 180;
    const [y, z] = dots[i - 1];
    dots.push([y - (Math.cos(a) * LONG) / PARTS, z + (Math.sin(a) * LONG) / PARTS, a]);
  }
  return dots;
};
/** Half of its width: round corners at the tip and a tongue in the middle are cut into it. */
const halfAt = (s: number) => { const rest = LONG - s; return WIDE + 2 - (rest < 11 ? 11 - Math.sqrt(Math.max(0, 121 - (11 - rest) ** 2)) : 0); };

const Flap = ({ open }: { open: number }) => {
  const line = bendOf(open);
  const on = (x: number, s: number): Dot => { const k = Math.min(PARTS - 0.001, (s / LONG) * PARTS); const i = Math.floor(k); const [a, b] = [line[i], line[i + 1]]; return at(x, a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)); };
  const pieces = Array.from({ length: PARTS }, (_, i) => {
    const [s0, s1] = [(i / PARTS) * LONG, ((i + 1) / PARTS) * LONG];
    const dots = [on(-halfAt(s0), s0), on(halfAt(s0), s0), on(halfAt(s1), s1), on(-halfAt(s1), s1)];
    const area = dots.reduce((sum, a, k) => { const b = dots[(k + 1) % 4]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);
    return { s0, s1, dots, isOut: area > 0, a: line[i + 1][2] };
  });
  // the hinge turns over first: up to `turn` we see the lining, from there to the tip still the leather, so nothing jumps
  const turn = pieces.reduce((last, { isOut, s1 }) => (isOut ? last : s1), 0);
  const out = (s: number) => Math.max(s, Math.min(LONG, turn));
  const inner = (s: number) => Math.min(s, turn);
  const strap = (x: number) => turn < LONG - 7 && (
    <g key={x}>
      <Line dots={[...[4, 14, 24, 34, 44].map((s) => on(x - 7, out(s))), on(x - 7, LONG - 6), on(x + 7, LONG - 6), ...[44, 34, 24, 14, 4].map((s) => on(x + 7, out(s)))]} fill={HIDE_D} stroke={INK} width={2} />
      {[-4.6, 4.6].map((u) => <Line key={u} dots={[6, 18, 30, 42, LONG - 9].map((s) => on(x + u, out(s)))} isOpen stroke={HIDE_L} width={1.1} dash="2.6 2.4" />)}
    </g>
  );
  return (
    <>
      <path d={pieces.map(({ dots }) => linePath(dots)).join("")} fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {pieces.map(({ dots, isOut, a, s0 }) => { const colour = isOut ? blend(Math.min(1, Math.max(0, -a / 1.5)) * 0.9, blend(0.4, HIDE, HIDE_L), HIDE) : LINING; return <Line key={s0} dots={dots} fill={colour} stroke={colour} width={0.7} />; })}
      {turn < LONG - 6 && (
        <>
          <Line dots={[...[DEEP + 2, 44, 56, 66, 76].map((s) => on(halfAt(s) - 13, out(s))), ...[76, 66, 56, 44, DEEP + 2].map((s) => on(halfAt(s) - 1, out(s)))]} fill={HIDE_D} opacity={0.75} />
          <Line dots={[4, 14, 24, 34, 46, 58, 68, 72, 75.4].map((s) => on(-halfAt(s + 3) + 4, out(s)))} isOpen stroke={HIDE_L} width={1.4} dash="3.6 3" /><Line dots={[4, 14, 24, 34, 46, 58, 68, 72, 75.4].map((s) => on(halfAt(s + 3) - 4, out(s)))} isOpen stroke={HIDE_L} width={1.4} dash="3.6 3" /><Line dots={[on(-68, LONG - 4), on(68, LONG - 4)]} isOpen stroke={HIDE_L} width={1.4} dash="3.6 3" />
          {turn < DEEP + 3 && <Line dots={[on(-WIDE + 9, DEEP + 3), on(20, DEEP + 3)]} isOpen stroke={HIDE_L} width={2.4} />}
          {[-46, 46].map(strap)}
          {/* grip on two rings in the middle of the top */}
          {open < 0.45 && turn < 14 && <>{[-22, 22].map((x) => <Line key={x} dots={[on(x - 4, 14), on(x + 4, 14), on(x + 4, 20), on(x - 4, 20)]} fill={BRASS} stroke={INK} width={1.8} />)}<Tube dots={curveDots([[-22, 0], [-20, 11], [-11, 15], [11, 15], [20, 11], [22, 0]].map(([x, z]) => { const [px, py] = on(x, 17); return [px, py - z * (1 - open)]; }), 6)} fill={HIDE_D} light={HIDE_L} width={5} line={2.4} /></>}
        </>
      )}
      {turn > 9 && (
        <>
          <Line dots={[...[8, 24, 40, 56, 66, 73].map((s) => on(-halfAt(s + 5) + 6, inner(s))), ...[73, 66, 56, 40, 24, 8].map((s) => on(halfAt(s + 5) - 6, inner(s)))]} stroke={LINING_D} width={1.6} />
          {Array.from({ length: 24 }, (_, i) => { const s = 20 + Math.floor(i / 8) * 18 + (i % 2) * 8; const [x, y] = on(-63 + (i % 8) * 18, s); return s < turn - 2 && <path key={i} d={`M${f(x)} ${f(y - 2)} l2 2 l-2 2 l-2 -2 Z`} fill={LINING_D} />; })}
        </>
      )}
    </>
  );
};

/* ---------------------------------------------------------------- papers, each round the middle of its foot */
const Folder = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-32 -86 H-12 L-6 -79 H32 V4 H-32 Z" fill={BLUE_D} stroke={INK} strokeWidth="3.4" /><path d="M-26 -82 L27 -78 L24 -20 L-29 -24 Z" fill={PAPER} stroke={INK} strokeWidth="1.8" /><path d="M-19 -75 L10 -73" stroke={GREY} strokeWidth="2" />
    <path d="M-32 -68 H32 V4 H-32 Z" fill={BLUE} stroke={INK} strokeWidth="3.4" /><path d="M24 -66 H30 V2 H24 Z" fill={BLUE_D} /><path d="M-27 -63 H6" stroke={BLUE_L} strokeWidth="2.2" /><path d="M-16 -54 H16 V-38 H-16 Z" fill={PAPER} stroke={INK} strokeWidth="1.8" /><path d="M-11 -49 H9 M-11 -43.4 H2" stroke={GREY} strokeWidth="1.9" />
  </g>
);
const Resume = ({ t }: { t: number }) => {
  const long = (i: number) => soft(t, 56 + i * 3, 72 + i * 3);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-31 -91 H31 V4 H-31 Z" fill={PAPER} stroke={INK} strokeWidth="3.4" /><path d="M25 -89.4 H29.4 V3 H25 Z" fill={PAPER_D} /><path d="M-29.4 -89.4 H-26.6 V3 H-29.4 Z" fill={BLUE} />
      <path d="M-22 -84 H-5 V-66 H-22 Z" fill="#CFE0F8" stroke={INK} strokeWidth="1.8" /><path d="M-19 -77 H-8 V-69 H-19 Z M-16 -77 V-80 H-11 V-77 M-19 -73.4 H-8" fill={BLUE} stroke={INK} strokeWidth="1.2" />
      {([[1, -80, 19, INK, 3.2], [1, -73, 14, GREY, 2.2], [-21, -58, 40, INK, 2.2], [-21, -51, 33, GREY, 2.2], [-21, -44, 38, GREY, 2.2]] as const).map(([x, y, w, colour, width], i) => long(i) > 0.02 && <path key={y} d={`M${x} ${y} h${f(w * long(i))}`} stroke={colour} strokeWidth={width} />)}
    </g>
  );
};
const Contract = ({ seal, tick }: { seal: number; tick: number }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-33 -100 H20 L33 -87 V4 H-33 Z" fill={PAPER} stroke={INK} strokeWidth="3.4" /><path d="M27 -84 H31.4 V3 H27 Z" fill={PAPER_D} /><path d="M20 -100 V-87 H33 Z" fill={PAPER_D} stroke={INK} strokeWidth="2" />
    <path d="M-25 -91 H7" stroke={INK} strokeWidth="4" /><path d="M-25 -82 H13 M-25 -75 H5 M-25 -68 H-9 M-25 -61 H-11" stroke={GREY} strokeWidth="2.4" /><path d="M-25 -48 H-4" stroke={INK} strokeWidth="1.1" /><path d="M-23 -50 q3 -5 5 -1 q2 2 4 -2 q2 -2 3 1 t4 0" fill="none" stroke={BLUE} strokeWidth="1.5" />
    {seal > 0.01 && (
      <g transform={`translate(14 -58) scale(${f(seal)})`}>
        <path d="M-7 8 L-10 23 L-2 18 L4 24 L7 8 Z" fill={RED} stroke={INK} strokeWidth="2" /><path d="M2 10 L3.4 21 L5.4 10 Z" fill={RED_D} />
        <path d={`M${Array.from({ length: 48 }, (_, i) => { const a = (i * Math.PI) / 24; const r = 13.4 + Math.cos(a * 12) * 0.9; return `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`; }).join("L")}Z`} fill={GREEN} stroke={INK} strokeWidth="2.2" /><path d="M8.6 -9.6 A12.8 12.8 0 0 1 -3 12.4 A15 15 0 0 0 8.6 -9.6 Z" fill={GREEN_D} /><circle r="9.8" fill="none" stroke={PAPER} strokeWidth="1" strokeDasharray="0.1 2.6" />
        <path d="M-5.4 0.5 L-1.4 4.8 L6.4 -4.4" fill="none" stroke={PAPER} strokeWidth="3.6" pathLength={1} strokeDasharray="1 2" strokeDashoffset={f(1 - tick)} opacity={tick > 0.04 ? 1 : 0} />
      </g>
    )}
  </g>
);
const Pencil = () => (
  <g strokeLinejoin="round">
    <path d="M-4.6 6 V-62 H4.6 V6 Z" fill={YELLOW} stroke={INK} strokeWidth="2.8" /><path d="M1.6 6 V-62 H3.4 V6 Z" fill={YELLOW_D} /><path d="M-1.6 2 V-60" stroke={YELLOW_L} strokeWidth="1.4" />
    <path d="M-4.6 -62 L0 -75 L4.6 -62 Q2.4 -64.6 0 -62 Q-2.4 -64.6 -4.6 -62 Z" fill="#F4D6AE" stroke={INK} strokeWidth="2.2" /><path d="M-1.6 -70.4 L0 -75 L1.6 -70.4 Z" fill={INK} />
  </g>
);

const PAPERS: { x: number; y: number; from: number; start: number; up: number; tilt: number; seed: number; Item: "folder" | "resume" | "contract" }[] = [
  { x: 44, y: 24, from: 36, start: 4, up: 36, tilt: 9, seed: 2, Item: "folder" }, { x: -42, y: 18, from: 41, start: 8, up: 42, tilt: -9, seed: 0, Item: "resume" }, { x: 2, y: 12, from: 46, start: 14, up: 54, tilt: 1.6, seed: 4, Item: "contract" },
];

export const BriefcaseObject: Draw = ({ t }) => {
  const open = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (t - 14) / 36))); // a softer middle than `soft`: the flap is as wide as the picture
  const isBehind = open > 0.5;
  const [shut, tick] = [soft(t, 68, 86), soft(t, 78, 94)];
  const bob = (seed: number) => Math.sin(t / 21 + seed) * 1.4;
  const swing = Math.sin(t / 19) * (4 + 5 * swell((t - 20) / 60));
  const [tagX, tagY] = at(WIDE - 13, -1, HIGH - 14);
  const lock = (x: number, i: number) => {
    const [px, py] = at(x, 0, HIGH - 43);
    const up = soft(t, 4 + i * 5, 20 + i * 5);
    return (
      <g key={x} transform={`translate(${f(px)} ${f(py)}) skewY(4)`} strokeLinejoin="round">
        <path d="M-10 -8 H10 V11 H-10 Z" fill={BRASS_D} stroke={INK} strokeWidth="2.2" /><path d="M-8.4 -6.6 H7 V9 H-8.4 Z" fill={BRASS} /><circle cx="-6.4" cy="7" r="1" fill={INK} /><circle cx="6.4" cy="7" r="1" fill={INK} /><path d="M-2.6 2 h5.2 M0 2 v4.4" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        {/* the clasp turns up on its pin */}
        <g transform={`translate(0 -3) scale(1 ${f(1 - 1.9 * up)})`}><path d="M-6.4 0 H6.4 L5 -11 Q0 -13 -5 -11 Z" fill={BRASS_L} stroke={INK} strokeWidth="2" /><path d="M-3.4 -2.4 L-3 -8.6" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" /></g><path d="M-8 -3 H8" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      </g>
    );
  };
  return (
    <>
      <Line dots={[at(-WIDE + 2, -3, 0), at(WIDE + 2, -3, 0), at(WIDE + 18, DEEP, 0), at(-WIDE + 8, DEEP, 0)]} fill={INK} opacity={0.22} />
      <g opacity={soft(t, -4, 3)}>
        {isBehind && <Flap open={open} />}
        {/* back wall, inside and side with its fold */}
        <Line dots={hullOf([...face(FRONT), ...FRONT.map(([x, z]) => at(x, DEEP, z))])} fill={HIDE_D} stroke={INK} width={5} />
        <Line dots={[at(-WIDE + 2, 2, HIGH), at(WIDE - 2, 2, HIGH), at(WIDE - 2, DEEP - 2, HIGH), at(-WIDE + 2, DEEP - 2, HIGH)]} fill="#2A160B" /><Line dots={[at(-WIDE + 2, DEEP - 2, HIGH), at(WIDE - 2, DEEP - 2, HIGH), at(WIDE - 2, DEEP - 2, HIGH - 8), at(-WIDE + 2, DEEP - 2, HIGH - 8)]} fill={LINING_D} />
        <Line dots={[at(WIDE, 0, HIGH), at(WIDE - 5, DEEP / 2, HIGH), at(WIDE, DEEP, HIGH), at(WIDE, DEEP, 8), at(WIDE, 0, 8)]} fill={HIDE_D} stroke={INK} width={1.6} /><Line dots={[at(WIDE - 5, DEEP / 2, HIGH), at(WIDE - 1, DEEP / 2, 10)]} isOpen stroke={INK} width={1.4} /><Line dots={[at(WIDE - 1, DEEP / 2 + 3, HIGH - 6), at(WIDE, DEEP / 2 + 4, 14)]} isOpen stroke={HIDE} width={1.6} />
        <Own.clipPath id="briefcase-inside"><path d={`M-20 -60 H220 V${f(at(0, 0, 8)[1])} H-20 Z`} /></Own.clipPath>
        <Own.g clipPath="url(#briefcase-inside)">
          {PAPERS.map(({ x, y, from, start, up, tilt, seed, Item }) => { const p = soft(t, from, from + 28); const [px, py] = at(x, y, 0); return <g key={Item} transform={`translate(${f(px + bob(seed) * 0.4)} ${f(py + start - p * up + bob(seed) * p)}) rotate(${f(tilt * p)})`}>{Item === "folder" ? <Folder /> : Item === "resume" ? <Resume t={t} /> : <Contract seal={shut} tick={tick} />}</g>; })}
          {(() => { const p = soft(t, 52, 80); const [px, py] = at(-70, 12, 0); return <g transform={`translate(${f(px + 4)} ${f(py + 14 - p * 58)}) rotate(${f(-13 * p)})`}><Pencil /></g>; })()}
        </Own.g>

        {/* front: leather with its shade, seam, pocket with zip, metal corners and feet */}
        <Line dots={face(FRONT)} fill={HIDE} stroke={INK} width={5} /><Line dots={face([[WIDE - 14, HIGH - 1], [WIDE - 1, HIGH - 1], [WIDE - 1, 8], [WIDE - 4, 3], [WIDE - 9, 1], [WIDE - 18, 1]])} fill={HIDE_D} /><Line dots={face([[-WIDE + 3, HIGH - 2.4], [WIDE - 18, HIGH - 2.4]])} isOpen stroke={HIDE_L} width={2} />
        <Line dots={face(inset(5, HIGH - 6))} stroke={HIDE_L} width={1.5} dash="3.6 3" />
        <Line dots={face(roundRect(-52, -34, 52, -8, 5, 5).map(([x, z]): Dot => [x, -z]))} fill={blend(0.25, HIDE, HIDE_D)} stroke={INK} width={2} /><Line dots={face([[-47, 29], [47, 29]])} isOpen stroke={INK} width={3.6} /><Line dots={face([[-47, 29], [47, 29]])} isOpen stroke={BRASS} width={2} dash="1.6 1.4" cap="butt" /><Line dots={face([[-47, 24], [-47, 13], [47, 13], [47, 24]])} isOpen stroke={HIDE_L} width={1.2} dash="3.2 2.8" />
        <Line dots={face([[-42, 30.4], [-36, 30.4], [-36, 27.6], [-42, 27.6]])} fill={BRASS} stroke={INK} width={1.4} /><Line dots={face([[-39, 28], [-39, 20]])} isOpen stroke={INK} width={3.6} /><Line dots={face([[-39, 27.4], [-39, 20.4]])} isOpen stroke={BRASS_L} width={1.6} />
        {[-1, 1].map((s) => <Line key={s} dots={face([[s * WIDE, 15], [s * (WIDE - 15), 0], [s * (WIDE - 6), 0], [s * (WIDE - 2), 3], [s * WIDE, 8]])} fill={s < 0 ? BRASS : BRASS_D} stroke={INK} width={2} />)}
        <Line dots={face(FRONT)} stroke={INK} width={3} />
        {[-WIDE + 16, WIDE - 20].map((x) => { const [px, py] = at(x, 0, 0); return <path key={x} d={`M${f(px - 5)} ${f(py + 1)} h10 l-1.4 3.6 h-7.2 Z`} fill="#3B414E" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />; })}
        {!isBehind && <Flap open={open} />}
        {[-46, 46].map(lock)}
        {/* key tag on its ring */}
        <g transform={`translate(${f(tagX)} ${f(tagY)}) rotate(${f(swing)}) scale(${f(soft(open, 0.05, 0.5))})`} strokeLinejoin="round" strokeLinecap="round">
          <circle cy="4" r="4.6" fill="none" stroke={INK} strokeWidth="4" /><circle cy="4" r="4.6" fill="none" stroke={STEEL} strokeWidth="1.7" /><path d="M0 9 V14" stroke={INK} strokeWidth="3.4" /><path d="M0 9.4 V13.6" stroke={STEEL_L} strokeWidth="1.2" />
          <path d="M-8 20 L0 12.4 L8 20 V43 Q8 45.6 5.4 45.6 H-5.4 Q-8 45.6 -8 43 Z" fill={RED} stroke={INK} strokeWidth="2.6" /><path d="M4 18 L6.4 20.6 V43.6 H3.4 Z" fill={RED_D} /><circle cy="19" r="1.9" fill={PAPER} stroke={INK} strokeWidth="1.1" /><path d="M-4 27 H2 M-4 32 H2 M-4 37 H0" stroke={PAPER} strokeWidth="1.7" />
        </g>
      </g>
    </>
  );
};
