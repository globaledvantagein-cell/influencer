import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, back, ease } from "./objectStyle";
import { soft } from "./calm";
import { Rod, Sheet3, type Tones, Turned3, type V, type View, Wire, createView, flatPath, hull, mixV, range, ringOf } from "./officeSpace";
import { STRIPS, penOut, penSwing, pinAt, ringAt, slipAt, slipSwing, stripSwing } from "./noticeboardMotion";

/**
 * A cork notice board, the "Schwarzes Brett" of a university: slips are pinned one after another, a draught runs along them, a pen on a string rings
 * the job slip while its tear-off strips flutter. Paper is moved by a simulation (noticeboardMotion.ts). x to the right, z up, the cork is at y = 0
 * and everything on it comes towards us (y < 0).
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const CORK = "#DDAA6B";
const CORK_D = "#B9824A";
const CORK_L = "#EFC78E";
const [BW, BH, BAR, DEEP] = [82, 71, 8, 5]; // half width, half height, width of the frame, how far it stands out from the cork
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------------------------------------------------------------- board */
const SPECKS = range(210).map((i) => ({ x: (rnd(i, 1) * 2 - 1) * (BW - BAR - 3), z: (rnd(i, 2) * 2 - 1) * (BH - BAR - 3), a: rnd(i, 3) * 3, r: 0.5 + rnd(i, 4) * 1.5, isDark: rnd(i, 5) > 0.42 }));
const Board = ({ view }: { view: View }) => {
  const at = (x: number, z: number, y = -DEEP): V => [x, y, z];
  const [iw, ih] = [BW - BAR, BH - BAR];
  const back4 = [at(-BW, -BH, 4), at(BW, -BH, 4), at(BW, BH, 4), at(-BW, BH, 4)];
  const bars: { d: V[]; fill: string }[] = [
    { d: [at(-BW, BH), at(BW, BH), at(iw, ih), at(-iw, ih)], fill: WOOD_L },
    { d: [at(-BW, -BH), at(-BW, BH), at(-iw, ih), at(-iw, -ih)], fill: WOOD },
    { d: [at(BW, -BH), at(BW, BH), at(iw, ih), at(iw, -ih)], fill: WOOD },
    { d: [at(-BW, -BH), at(BW, -BH), at(iw, -ih), at(-iw, -ih)], fill: WOOD },
  ];
  const grain = [[-60, BH - 2.6, 34], [10, BH - 5, 46], [-30, -BH + 3, 40], [30, -BH + 5.4, 30]];
  const upright = [[-BW + 3, -40, 44], [-BW + 5.4, 14, 30], [BW - 3, -20, 50], [BW - 5.4, -56, 26]];
  return (
    <>
      <path d={flatPath(hull([...back4, ...back4.map(([x, y, z]): V => [x + 5, y, z - 7])].map(view.p)))} fill={INK} opacity="0.16" />
      <path d={flatPath(hull([...back4, at(-BW, -BH), at(BW, -BH), at(BW, BH), at(-BW, BH)].map(view.p)))} fill={WOOD_D} {...line(5)} />
      <path d={view.d([at(-BW, BH), at(BW, BH), at(BW, BH, 4), at(-BW, BH, 4)])} fill={WOOD_L} />
      <path d={view.d([at(-iw, -ih, 0), at(iw, -ih, 0), at(iw, ih, 0), at(-iw, ih, 0)])} fill={CORK} />
      {[false, true].map((isDark) => <path key={`${isDark}`} fill="none" d={SPECKS.filter((q) => q.isDark === isDark).map((q) => view.d([at(q.x, q.z, 0), at(q.x + Math.cos(q.a) * q.r, q.z + Math.sin(q.a) * q.r, 0)], true)).join(" ")} {...line(1.1, isDark ? CORK_D : CORK_L)} />)}
      {/* shadow of the frame on the cork, holes of old pins, a corner that was torn off under its pin */}
      <path d={view.d([at(-iw, ih, 0), at(iw, ih, 0), at(iw, ih - 3, 0), at(-iw + 2.4, ih - 3, 0), at(-iw + 2.4, -ih, 0), at(-iw, -ih, 0)])} fill={INK} opacity="0.2" />
      {[[38, 13], [-36, 5], [61, -52], [30, -55], [-70, 7]].map(([x, z]) => <path key={x} d={view.d(ringOf(at(x, z, 0), [0, 1, 0], 0.8, 8))} fill={WOOD_D} />)}
      {/* the inner sides of the frame that we can see, then its front with mitred corners */}
      <path d={view.d([at(-iw, -ih, 0), at(-iw, ih, 0), at(-iw, ih), at(-iw, -ih)])} fill={WOOD_D} />
      <path d={view.d([at(-iw, -ih, 0), at(iw, -ih, 0), at(iw, -ih), at(-iw, -ih)])} fill={WOOD_L} {...line(1.4)} />
      {bars.map((q, i) => <path key={i} d={view.d(q.d)} fill={q.fill} {...line(1.6)} />)}
      <path d={[...grain.map(([x, z, len]) => view.d([at(x, z), at(x + len * 0.5, z + 0.5), at(x + len, z)], true)), ...upright.map(([x, z, len]) => view.d([at(x, z), at(x + 0.5, z + len * 0.5), at(x, z + len)], true))].join(" ")} fill="none" {...line(1, WOOD_D)} />
      <path d={view.d([at(iw, -ih, -DEEP), at(iw, ih, -DEEP)], true)} {...line(1.8)} />
      {/* hook for the string of the pen */}
      <path d={view.d(ringOf(at(BW - 5, BH - 13, -DEEP), [0, 1, 0], 2, 16))} fill="#C3CBD8" {...line(1.3)} />
    </>
  );
};

/* ---------------------------------------------------------------- slips */
type Slip = { x: number; top: number; w: number; h: number; turn: number; paper: string; pin: Tones; strips?: number; title: string; size: number };
const PIN_RED: Tones = { fill: RED, shade: RED_D, light: "#F0686C" };
const PIN_BLUE: Tones = { fill: BLUE, shade: BLUE_D, light: BLUE_L };
const PIN_GREEN: Tones = { fill: GREEN, shade: GREEN_D, light: "#5CC48A" };
const PIN_YELLOW: Tones = { fill: YELLOW, shade: YELLOW_D, light: YELLOW_L };
const SLIPS: Slip[] = [
  { x: -3, top: 55, w: 56, h: 76, turn: -1.2, paper: PAPER, pin: PIN_RED, strips: STRIPS.main, title: "JOBS", size: 19 },
  { x: -53, top: 56, w: 33, h: 46, turn: 2.6, paper: YELLOW_L, pin: PIN_BLUE, title: "ZIMMER", size: 9.6 },
  { x: 51, top: 57, w: 36, h: 43, turn: -2.2, paper: "#D5EFDD", pin: PIN_YELLOW, title: "FAHRRAD", size: 9 },
  { x: -52, top: 1, w: 35, h: 50, turn: -1.8, paper: "#D9E6FC", pin: PIN_GREEN, title: "DEUTSCH", size: 9 },
  { x: 51, top: 4, w: 35, h: 42, turn: 1.6, paper: "#FBD9D3", pin: PIN_BLUE, strips: STRIPS.side, title: "MINIJOB", size: 9 },
];
const CUT = 19; // length of the tear-off strips
const GONE: Record<number, number[]> = { 0: [2], 4: [0, 3] };

/** Where a point of a hanging sheet is: `u` across it, `s` down from its upper edge. Its bend grows towards the free edge; its length stays. */
const hang = (slip: Slip, swing: number, ripple: number, way: number, side: number) => {
  const q = (slip.turn * Math.PI) / 180 + way * 0.22 * Math.sign(side);
  const n = 14;
  const steps = range(n).reduce<[number, number][]>((list, k) => {
    const s = (k + 0.5) / n;
    const a = ((swing * 1.5 * s ** 1.25 + ripple * Math.sin(s * 5.2) * s) * Math.PI) / 180;
    const [out, down] = list[k];
    return [...list, [out + (Math.sin(a) * slip.h) / n, down + (Math.cos(a) * slip.h) / n]];
  }, [[0, 0]]);
  return (u: number, s: number): V => {
    const k = Math.min(n - 0.0001, Math.max(0, s) * n);
    const i = Math.floor(k);
    const [a, b] = [steps[i], steps[i + 1]];
    const [out, down] = [a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)];
    const curl = swing * 0.05 * (2 * u - 1) ** 2 * (1 - s); // the upper corners lift a little: only the pin holds the edge
    const [px, pz] = [(u - 0.5) * slip.w, 4 - down];
    return [slip.x + px * Math.cos(q) - pz * Math.sin(q) + way * 14 * side, -0.5 - out - curl - way * 70, slip.top - 4 + px * Math.sin(q) + pz * Math.cos(q) + way * (slip.top < 20 ? 12 : -20)];
  };
};
const tangent = (at: (u: number, s: number) => V, slip: Slip, x: number, y: number): [V, V, V] => {
  const o = at(x / slip.w, y / slip.h);
  const [a, b] = [at((x + 1) / slip.w, y / slip.h), at(x / slip.w, (y + 1) / slip.h)];
  return [o, [a[0] - o[0], a[1] - o[1], a[2] - o[2]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]]];
};
const Words = ({ view, at, slip, x, y, size, children, fill = INK }: { view: View; at: (u: number, s: number) => V; slip: Slip; x: number; y: number; size: number; children: string; fill?: string }) => (
  <g transform={view.lay(...tangent(at, slip, x, y))}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={fill}>{children}</text></g>
);
/** What is drawn on the small slips, in units from the upper left corner of the slip. */
const Picture = ({ kind, place }: { kind: number; place: string }) => (
  <g transform={place}>
    {kind === 1 && <><path d="M-8 1 V9 H8 V1" fill={PAPER} {...line(1.6)} /><path d="M-10.5 2.4 L0 -6.6 L10.5 2.4 Z" fill={RED} {...line(1.6)} /><path d="M-2 9 V3.6 H2.6 V9 Z" fill={BLUE} {...line(1.2)} /></>}
    {kind === 2 && <><circle cx="-7" cy="4" r="5.4" fill="none" {...line(1.6)} /><circle cx="8" cy="4" r="5.4" fill="none" {...line(1.6)} /><path d="M-7 4 L-3 -4.4 H4.6 L0.6 4 Z M-3 -4.4 L0.6 4 M4.6 -4.4 L8 4 M4.6 -4.4 L3.8 -7 H6.6 M-4.6 -6.4 H-1 M-3 -4.4 L-3.4 -6.4" fill="none" {...line(1.6, GREEN_D)} /></>}
    {kind === 3 && <><path d="M-12 -7 H12 V6 H-3 L-7 10.4 V6 H-12 Z" fill={BLUE} {...line(1.6)} /><text y="3.3" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="8.8" fill={PAPER}>Ä Ö Ü</text></>}
    {kind === 4 && <><path d="M-6.6 -4 H5 V3 Q5 6.6 1.4 6.6 H-3 Q-6.6 6.6 -6.6 3 Z" fill={PAPER} {...line(1.6)} /><path d="M5 -2 Q9.6 -2.4 9 0.8 Q8.4 3.4 5 3" fill="none" {...line(1.6)} /><path d="M-9 8.6 H8" fill="none" {...line(1.6)} /><path d="M-3.4 -6 q-1.2 -1.2 0 -2.4 M1 -6 q-1.2 -1.2 0 -2.4" fill="none" {...line(1.2, RED_D)} /></>}
  </g>
);
/** Things come in solid: they grow about their own middle instead of fading in. */
const grownFrom = ([x, y]: [number, number], k: number) => (k > 0.999 ? undefined : `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(3)}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`);
const Paper = ({ view, i, t }: { view: View; i: number; t: number }) => {
  const slip = SLIPS[i];
  const { grown, way } = slipAt(i, t);
  if (grown <= 0.02) return null;
  const swing = slipSwing(i, t);
  const side = [-1, 2.4, -2.4, 2.4, -2.4][i]; // they come in from the middle
  const at = hang(slip, swing + way * 9, Math.min(1, swing / 14) * 7 * Math.sin(t * 0.31 + i * 2), way, side);
  const flat = (v: V): V => [v[0] - v[1] * 0.34, -0.2, Math.max(BAR - BH, v[2] + v[1] * 0.5)]; // its shadow ends at the frame
  const edge = [at(0, 0), at(1, 0), ...range(7).map((k) => at(1, (k + 1) / 7)), ...range(7).map((k) => at(0, 1 - k / 7))];
  const bar = (x: number, y: number, len: number) => view.d(range(5).map((k) => at((x + (len * k) / 4) / slip.w, y / slip.h)), true);
  const n = slip.strips ?? 0;
  const strips = range(n).filter((k) => !(GONE[i] ?? []).includes(k)).map((k) => {
    const bend = (stripSwing(k, t, i === 0) + swing * 1.5) * (Math.PI / 180);
    const w = 1 / n;
    const own = (u: number, s: number): V => { // hangs on the cut line and bends further by itself
      const a = at((k + 0.06 + u * 0.88) * w, 1);
      const m = 6;
      let [out, down] = [0, 0];
      const steps = Math.max(0.0001, s) * m;
      for (let j = 0; j < steps; j++) { const part = Math.min(1, steps - j); const q = swing * 1.5 * (Math.PI / 180) + (bend - swing * 1.5 * (Math.PI / 180)) * Math.min(1, (j + 1) / 3.4); out += (Math.sin(q) * CUT * part) / m; down += (Math.cos(q) * CUT * part) / m; }
      return [a[0] + down * Math.sin((slip.turn * Math.PI) / 180), a[1] - out, a[2] - down];
    };
    return { k, own };
  });
  const lift = Math.min(1, way * 3);
  return (
    <g transform={grownFrom(view.p(at(0.5, 0.5)), grown)}>
      {/* shadows on the cork: a sheet that stands off throws it further to the right and down */}
      <path d={flatPath(edge.map((v) => view.p(flat([v[0] + 1, v[1], v[2] - 1.4]))))} fill={INK} opacity={0.22 * (1 - lift * 0.7)} />
      {strips.map(({ k, own }) => <path key={k} d={view.d([own(0, 0), own(1, 0), own(1, 0.5), own(1, 1), own(0, 1), own(0, 0.5)].map((v) => flat([v[0] + 0.8, v[1], v[2] - 1.2])))} fill={INK} opacity={0.2 * (1 - lift * 0.7)} />)}
      {strips.map(({ k, own }) => (
        <g key={k}>
          <Sheet3 view={view} at={(u, v) => own(u, 1 - v)} n={6} front={slip.paper} back={PAPER_D} outer={2.4} shade={0.6} level={0.42} />
          <path d={[0.3, 0.68].map((u) => view.d(range(5).map((m) => own(u, 0.2 + m * (u < 0.5 ? 0.16 : 0.12))), true)).join(" ")} fill="none" {...line(i ? 0.9 : 1.2, u01(i))} />
        </g>
      ))}
      <Sheet3 view={view} at={(u, v) => at(u, 1 - v)} n={12} across={6} front={slip.paper} back={PAPER_D} outer={3} shade={0.6} level={0.42} />
      {i === 0 ? (
        <>
          <Words view={view} at={at} slip={slip} x={28} y={27.4} size={slip.size}>{slip.title}</Words>
          <Words view={view} at={at} slip={slip} x={28} y={37.4} size={9.9} fill={BLUE_D}>IN ENGLISH</Words>
          <path d={[[8, 48, 40], [8, 54, 34], [8, 60, 38], [8, 66, 22]].map(([x, y, len]) => bar(x, y, len)).join(" ")} fill="none" {...line(1.5, GREY)} />
          <path d={view.d(range(5).map((k) => at(k / 4, 0.965)), true)} fill="none" {...line(1, GREY)} strokeDasharray="2.4 2.2" />
        </>
      ) : (
        <>
          <Words view={view} at={at} slip={slip} x={slip.w / 2} y={18} size={slip.size}>{slip.title}</Words>
          <Picture kind={i} place={view.lay(...tangent(at, slip, slip.w / 2, i === 4 ? 29.6 : 28.6))} />
          <path d={(i === 4 ? [] : i === 3 ? [[5, 41, 25], [5, 45.4, 17]] : i === 1 ? [[5, 41.6, 22]] : [[6, 39.4, 24]]).map(([x, y, len]) => bar(x, y, len)).join(" ")} fill="none" {...line(1.3, GREY)} />
        </>
      )}
      {i === 0 && ringAt(t) > 0 && <path d={view.d(range(1 + Math.ceil(ringAt(t) * 110)).map((k) => { const [x, y] = ringPoint(Math.min(ringAt(t), k / 110)); return at(x / slip.w, y / slip.h); }), true)} fill="none" {...line(2.6, RED)} />}
    </g>
  );
};
const u01 = (i: number) => (i ? RED_D : BLUE);
/** The ring by hand: a little more than once round, its end runs past its beginning. */
const ringPoint = (p: number): [number, number] => { const q = -2.2 - p * 6.9; const wide = 1 + 0.03 * Math.sin(q * 2 + 1) + p * 0.03; return [28 + Math.cos(q) * 25.4 * wide, 27.6 - Math.sin(q) * 17.6 * wide]; };

const Pin = ({ view, i, t }: { view: View; i: number; t: number }) => {
  const { grown, way } = pinAt(i, t);
  if (grown <= 0.02) return null;
  const slip = SLIPS[i];
  const foot: V = [slip.x + way * 10, -0.8 - way * 46, slip.top - 4 - way * 16];
  const near = 1 - Math.min(1, way * 4);
  return (
    <g transform={grownFrom(view.p(foot), grown)}>
      <path d={flatPath(ringOf([slip.x + 3 + way * 14, -0.7, slip.top - 7 - way * 18], [0, 1, 0], 4.2, 36).map(view.p))} fill={INK} opacity={0.1 + 0.16 * near} />
      {way > 0.02 && <path d={view.d([foot, [foot[0], foot[1] + 8, foot[2] + 1.2]], true)} {...line(1.6, "#6B7280")} />}
      <Turned3 view={view} foot={foot} axis={[0.3, -1, 0.42]} shape={[[0, 4.6], [1.6, 4.8], [2.4, 2.8], [7, 2.5], [8.4, 4.4], [10.6, 4.6], [11.4, 3.9]]} tones={slip.pin} outer={2.6} inner={0.9} crease={50} />
    </g>
  );
};

/* ---------------------------------------------------------------- pen on its string */
const [CORD, COILS] = [122, 9];
const HOOK: V = [BW - 5, -DEEP - 1, BH - 15];
const Pen = ({ view, t }: { view: View; t: number }) => {
  const out = penOut(t);
  const swing = (penSwing(t) * Math.PI) / 180;
  const slip = SLIPS[0];
  const at = hang(slip, slipSwing(0, t), Math.min(1, slipSwing(0, t) / 14) * 7 * Math.sin(t * 0.31), 0, 1);
  const [x, y] = ringPoint(ringAt(t));
  const paper = at(x / slip.w, y / slip.h);
  const hung: V = [HOOK[0] + Math.sin(swing) * 62, HOOK[1] - 3, HOOK[2] - Math.cos(swing) * 62];
  const hungEnd: V = [HOOK[0] + Math.sin(swing) * 34, HOOK[1] - 3, HOOK[2] - Math.cos(swing) * 34];
  const arc = Math.sin(out * Math.PI) * 16;
  const tip = mixV(hung, [paper[0], paper[1] - 0.6, paper[2]], out);
  tip[1] -= arc;
  const held: V = [tip[0] + 17, tip[1] - 18, tip[2] - 12];
  const end = mixV([hungEnd[0] - hung[0] + tip[0], hungEnd[1] - hung[1] + tip[1], hungEnd[2] - hung[2] + tip[2]], held, soft(out, 0.05, 0.95));
  const on = (k: number) => mixV(tip, end, k);
  // a spiral cord: its wire keeps its length, so the coils open when it is pulled and get narrower
  const way = Math.hypot(end[0] - HOOK[0], end[1] - HOOK[1], end[2] - HOOK[2]);
  const sag = Math.max(0, 46 - way) * soft(out, 0, 0.5);
  const middle = (k: number): V => { const p = mixV(HOOK, end, k); return [p[0], p[1] - 2, p[2] - 4 * k * (1 - k) * sag]; };
  const coil = Math.sqrt(Math.max(0.6, (CORD / COILS) ** 2 - (way / COILS) ** 2)) / (2 * Math.PI);
  const string = range(COILS * 16 + 1).map((i): V => { const k = i / (COILS * 16); const p = middle(k); const q = (i / 16) * 2 * Math.PI; const r = coil * Math.min(1, k * 14, (1 - k) * 14); return [p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r, p[2] + Math.sin(q) * r * 0.5]; });
  const red: Tones = { fill: RED, shade: RED_D, light: "#F0686C" };
  return (
    <>
      <path d={view.d([mixV(tip, end, 0.1), end].map((v): V => [v[0] + 3 - v[1] * 0.3, -0.4, v[2] - 4 + v[1] * 0.4]), true)} {...line(6)} opacity={0.16} fill="none" />
      <path d={view.d(string, true)} fill="none" {...line(1.5)} />
      <Rod view={view} from={on(0.02)} to={on(0.16)} r={1.1} tones={red} outer={3} inner={0} />
      <Turned3 view={view} foot={on(0.12)} axis={[end[0] - tip[0], end[1] - tip[1], end[2] - tip[2]]} shape={[[0, 1.6], [3.4, 3.1], [6, 3.3]]} tones={{ fill: "#3C414B", shade: "#23262D", light: "#6B7280" }} outer={3.4} inner={0} />
      <Rod view={view} from={on(0.32)} to={on(0.9)} r={3.3} tones={{ fill: PAPER, shade: PAPER_D, light: PAPER }} outer={3.6} inner={1.2} />
      <Rod view={view} from={on(0.5)} to={on(0.76)} r={3.36} tones={red} outer={0} inner={1} />
      <Rod view={view} from={on(0.9)} to={on(1)} r={2.6} tones={red} outer={3.4} inner={1.2} />
      <Wire view={view} points={[on(1), on(1.05)]} r={0.5} tones={red} outer={1.4} />
    </>
  );
};

export const NoticeboardObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const view = createView({ turn: 11, pitch: 7, far: 620, look: [1, 0, 0], at: [100, 103.4], zoom: 1.09 });
  const order = [1, 2, 3, 4, 0].sort((a, b) => Number(slipAt(a, t).way > 0.12) - Number(slipAt(b, t).way > 0.12)); // a slip on its way is in front of all
  return (
    <g transform={`translate(0 ${((1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Board view={view} />
      {order.map((i) => <React.Fragment key={i}><Paper view={view} i={i} t={t} /><Pin view={view} i={i} t={t} /></React.Fragment>)}
      <Pen view={view} t={t} />
    </g>
  );
};
