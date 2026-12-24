import { mix, pick, range } from "../vfxTools";
import { byTone, druse, type Face, jagged, lump, pathOf, prismFaces, type Spot, toneOf } from "./pack17Facets";
import type { Page } from "./pack17Page";

/**
 * A geode: a bubble in old lava. Water left thin layers of agate on its wall, then crystals that grew inwards.
 *
 * Three blows of a geologist's hammer: each opens the cracks further, the third breaks the front. The pieces fall with
 * g = 0.45 units per frame² and get smaller on the way (they fall away from us, down to the scene under the words).
 * They keep 30 % of their speed at the first bounce: from 350 units up they arrive with 17.7 and hop 31 units high for
 * 23 frames, far enough to hit the next stone.
 * The small stones split into two half balls. A half ball rests on its round back, so its middle stays one radius above
 * the ground; it rocks round its rest like a pendulum and calms down.
 */
export const HITS = [20, 38, 56] as const;
export const BREAK = HITS[2];
const GRAVITY = 0.45;
const BOUNCE = 0.3;

export const MIDDLE: Spot = [100, 89];
const [WIDE, TALL] = [138, 118];
const FOOT = 190; // it stands where the object stands
/** Smaller where the brand mark is close above the object. */
export const fitOf = (page: Page) => Math.min(1, (FOOT + page.room - 8) / (FOOT + 34));
/** Spot on the big stone: `k` = 1 at its outside, 0 in the middle. The inner layers get rounder waves of their own. */
export const rim = (angle: number, k: number): Spot => {
  const r = k * lump(angle, 1.3) + k * (1 - k) * 0.24 * Math.cos(4 * angle + 0.6 + k * 2);
  return [MIDDLE[0] + Math.cos(angle) * r * WIDE, MIDDLE[1] + Math.sin(angle) * r * TALL];
};
export const ringPath = (k: number) => pathOf(range(72).map((i) => rim((i / 72) * Math.PI * 2, k)));
/** The part of a layer that stands in front of the object's foot. */
const LIP = [0.1 * Math.PI, 0.9 * Math.PI] as const;
export const lipPath = (k: number, inner: number) => {
  const at = range(37).map((i) => mix(LIP[0], LIP[1], i / 36));
  return pathOf([...at.map((a) => rim(a, k)), ...at.reverse().map((a) => { const fade = Math.min(1, Math.min(a - LIP[0], LIP[1] - a) / 0.35); return rim(a, mix(k, inner, fade)); })]);
};

const wallPrisms = (from: number, to: number, count: number, base: number, size: number, seed: string) => {
  const list = range(count).map((i) => {
    const a = mix(from, to, (i + 0.5 + (pick(i, `${seed}a`) - 0.5) * 0.7) / count);
    const [x, y] = rim(a, base);
    const long = size * mix(0.62, 1.25, pick(i, `${seed}l`));
    return prismFaces({ x, y, angle: Math.atan2((MIDDLE[1] - y) * 1.1, MIDDLE[0] - x) + (pick(i, `${seed}t`) - 0.5) * 0.5, long, wide: long * mix(0.24, 0.32, pick(i, `${seed}w`)), tip: long * 0.42, turn: pick(i, `${seed}r`) * 1.05 });
  });
  // short ones last: they stand in front
  return { faces: byTone(list.flatMap((prism) => prism.faces)), outline: list.map((prism) => pathOf(prism.outline)), all: list };
};
type Inside = { back: string[]; glitter: string[]; tips: Spot[]; wall: { fill: string[]; outline: string }[]; foot: { fill: string[]; outline: string }[] };
let inside: Inside | undefined;
/** The crystals of the big stone: the field at the back, those on the wall all round, those in front of the object. */
export const insideOf = (): Inside => (inside ??= (() => {
  const isInside = (x: number, y: number) => ((x - MIDDLE[0]) / WIDE) ** 2 + ((y - MIDDLE[1]) / TALL) ** 2 < 0.69;
  const field = druse(isInside, { x: MIDDLE[0] - WIDE, y: MIDDLE[1] - TALL, wide: WIDE * 2, tall: TALL * 2 }, 19, "gd");
  const back = byTone(field.faces);
  const glitter = range(3).map((n) => field.faces.filter((face, i) => face.tone >= 2 && Math.floor(pick(i, "gdg") * 14) === n).map((face) => pathOf(face.points)).join(""));
  const layer = (from: number, to: number, count: number, base: number, size: number, seed: string) => { const { faces, outline } = wallPrisms(from, to, count, base, size, seed); return { fill: faces, outline: outline.join("") }; };
  return {
    back, glitter, tips: field.tips.filter(([x, y]) => Math.hypot(x - MIDDLE[0], y - MIDDLE[1]) > 80),
    wall: [layer(0, Math.PI * 2, 30, 0.85, 42, "gw1"), layer(0.1, Math.PI * 2 + 0.1, 36, 0.86, 25, "gw2")],
    foot: [layer(0.16 * Math.PI, 0.84 * Math.PI, 17, 0.86, 18, "gw3")],
  };
})());

/* the front of the big stone: a net of cracks that starts where the hammer hits */
export const HIT: Spot = [184, 26];
const SECTORS = 8;
type Piece = { points: Spot[]; middle: Spot; pits: Spot[]; side: number; order: number; delay: number; spin: number; rise: number; tone: number; inner: string[] };
let stone: { cracks: Spot[][]; pieces: Piece[]; pits: { at: Spot; r: number }[] } | undefined;
export const stoneOf = () => (stone ??= (() => {
  const angles = range(SECTORS).map((i) => ((i + 0.3 + (pick(i, "gsa") - 0.5) * 0.4) / SECTORS) * Math.PI * 2);
  const out = angles.map((a) => rim(a, 1));
  const mids = out.map((q, i): Spot => { const s = mix(0.5, 0.64, pick(i, "gsm")); return [mix(HIT[0], q[0], s), mix(HIT[1], q[1], s)]; });
  const spokesIn = mids.map((q, i) => jagged(HIT, q, 4, 0.34, `gsi${i}`));
  const spokesOut = mids.map((q, i) => jagged(q, out[i], 4, 0.3, `gso${i}`));
  const across = mids.map((q, i) => jagged(q, mids[(i + 1) % SECTORS], 3, 0.3, `gsc${i}`));
  const edge = (i: number) => { const [a, b] = [angles[i], angles[(i + 1) % SECTORS] + (i === SECTORS - 1 ? Math.PI * 2 : 0)]; const steps = Math.max(4, Math.round((b - a) * 9)); return range(steps + 1).map((j) => rim(mix(a, b, j / steps), 1)); };
  const shapes = [
    ...range(SECTORS).map((i) => [...spokesOut[i], ...edge(i), ...[...spokesOut[(i + 1) % SECTORS]].reverse(), ...[...across[i]].reverse()]),
    ...range(SECTORS / 2).map((n) => { const i = n * 2; const last = (i + 2) % SECTORS; return [...spokesIn[i], ...across[i], ...across[i + 1], ...[...spokesIn[last]].reverse()]; }),
  ];
  const pits = range(46).map((i) => { const a = pick(i, "gpa") * Math.PI * 2; return { at: rim(a, Math.sqrt(pick(i, "gpr")) * 0.92), r: mix(1.1, 3.4, pick(i, "gps") ** 2) }; });
  const middles = shapes.map((points): Spot => [points.reduce((sum, q) => sum + q[0], 0) / points.length, points.reduce((sum, q) => sum + q[1], 0) / points.length]);
  // as many pieces to the left as to the right, the lower ones first
  const order = [...middles.keys()].sort((a, b) => middles[a][0] - middles[b][0]);
  const pieces = shapes.map((points, i): Piece => {
    const [x, y] = middles[i];
    const side = order.indexOf(i) < shapes.length / 2 ? -1 : 1;
    const mates = order.filter((j) => (order.indexOf(j) < shapes.length / 2 ? -1 : 1) === side).sort((a, b) => middles[b][1] - middles[a][1]);
    const local = points.map(([px, py]): Spot => [px - x, py - y]);
    const wide = Math.max(...local.map(([px]) => Math.abs(px))), tall = Math.max(...local.map(([, py]) => Math.abs(py)));
    const within = (px: number, py: number) => Math.hypot(px / wide, py / tall) < 0.62;
    return {
      points: local, middle: [x, y], side, order: mates.indexOf(i), delay: mates.indexOf(i) * 1.6, spin: side * mix(3, 7, pick(i, "gsp")), rise: mix(1.2, 3.4, pick(i, "gsr")),
      pits: pits.filter(({ at }) => Math.hypot(at[0] - x, at[1] - y) < Math.min(wide, tall) * 0.72).map(({ at }): Spot => [at[0] - x, at[1] - y]),
      tone: toneOf((x - MIDDLE[0]) / WIDE, (y - MIDDLE[1]) / TALL, 0.7), inner: byTone(druse(within, { x: -wide, y: -tall, wide: wide * 2, tall: tall * 2 }, 13, `gin${i}`, 0.05).faces),
    };
  });
  return { cracks: [...spokesIn.map((points, i) => [...points, ...spokesOut[i].slice(1)]), ...across], pieces, pits };
})());

/* the scene: where the small stones lie and where the pieces go */
export type Small = { x: number; ground: number; r: number; hue: number; opensAt: number; seed: number };
type Landing = { lane: number; first: number; x: number; ground: number };
export type Plan = { small: Small[]; landings: (side: number, order: number) => Landing; shrink: number; middle: number };
export const planOf = (page: Page): Plan => {
  if (page.isShort) return {
    shrink: 0.34, middle: 480,
    small: [{ x: -28, ground: 488, r: 25, hue: 0, opensAt: 96, seed: 2 }, { x: 229, ground: 486, r: 25, hue: 2, opensAt: 102, seed: 5 }, { x: 100, ground: 506, r: 32, hue: 1, opensAt: 118, seed: 3.4 }],
    landings: (side, order) => {
      const lane = side < 0 ? -66 : 266;
      // the second piece on the left hops on to the stone in the middle and off again
      if (side < 0 && order === 1) return { lane, first: 446, x: 72, ground: 452 };
      return { lane: lane + (order % 3) * 3 * -side, first: 440 + (order % 3) * 14, x: lane - side * [58, 4, 34, 70, 14, 84][order % 6], ground: [454, 510, 514, 513, 452, 458][order % 6] };
    },
  };
  return {
    shrink: 0.36, middle: 164,
    small: [{ x: -132, ground: 166, r: 37, hue: 1, opensAt: 84, seed: 3.4 }, { x: 340, ground: 166, r: 35, hue: 0, opensAt: 88, seed: 2 }, { x: -262, ground: 163, r: 29, hue: 2, opensAt: 116, seed: 5 }],
    landings: (side, order) => {
      // the piece from the very top hits the middle stone on the left and hops on to the outer one
      if (side < 0 && order === 5) return { lane: -124, first: 88, x: -248, ground: 160 };
      const lane = side < 0 ? -70 - order * 14 : 270 + order * 14;
      return { lane, first: 158, x: lane + side * [6, 44, 20, 72, 110, 88][order % 6], ground: [170, 172, 168, 173, 170, 171][order % 6] };
    },
  };
};
export type Flying = { x: number; y: number; turn: number; flip: number; k: number; isLoose: boolean; landedFor: number };
/** Where a piece is; before the third blow it sits in the stone. */
export const pieceAt = (piece: Piece, t: number, page: Page, plan: Plan): Flying => {
  const fit = fitOf(page);
  const [x0, y0] = [page.x(100 + (piece.middle[0] - 100) * fit), page.y(FOOT + (piece.middle[1] - FOOT) * fit)];
  const age = t - BREAK - piece.delay;
  const gap = t < BREAK ? 0 : Math.min(1, (t - BREAK) / 3) * 2.4;
  if (age <= 0) return { x: x0 + ((x0 - 100) / 100) * gap, y: y0 + ((y0 - page.y(MIDDLE[1])) / 100) * gap, turn: 0, flip: 1, k: page.k * fit, isLoose: false, landedFor: -1 };
  const { lane, x, ground, ...landing } = plan.landings(piece.side, piece.order);
  const first = Math.max(landing.first, y0 + 6); // a piece from low down has nothing to fall
  const lands = (piece.rise + Math.sqrt(piece.rise ** 2 + 2 * GRAVITY * (first - y0))) / GRAVITY;
  const speed = GRAVITY * lands - piece.rise;
  const [whole, small] = [page.k * fit, page.k * plan.shrink];
  const turnAt = (time: number) => piece.spin * time;
  if (age < lands) {
    // out to the side within the first 14 frames, then straight down past the words
    const across = 1 - Math.exp(-age / 6.5);
    return { x: mix(x0, lane, across) + piece.side * gap, y: y0 - piece.rise * age + (GRAVITY / 2) * age ** 2, turn: turnAt(age), flip: Math.cos(age * 0.12), k: mix(whole, small, 1 - (1 - Math.min(1, age / 20)) ** 2), isLoose: true, landedFor: -1 };
  }
  const up = speed * BOUNCE;
  const drop = ground - first;
  const hop = (up + Math.sqrt(Math.max(0, up ** 2 + 2 * GRAVITY * drop))) / GRAVITY;
  const since = age - lands;
  const s = Math.min(1, since / hop);
  const [flipped, turned] = [lands * 0.12, turnAt(lands)];
  // it comes to lie with its crystals up, but never quite flat
  const rest = (2 * Math.round((flipped / Math.PI + 0.6 - 1) / 2) + 1) * Math.PI + 0.5;
  const rock = since > hop ? Math.exp(-(since - hop) / 5) * Math.sin((since - hop) * 0.9) * 9 : 0;
  return { x: mix(lane, x, s), y: since < hop ? first - up * since + (GRAVITY / 2) * since ** 2 : ground, turn: turned + piece.spin * hop * 0.8 * s + rock, flip: Math.cos(mix(flipped, rest, s)), k: small, isLoose: true, landedFor: since };
};

/** Angle of the hammer in degrees from upright: lifted, thrown down ever faster, thrown back by the stone. */
export const STRIKE = -30;
export const hammerAt = (t: number) => {
  const lifted = [-7, -5, 1];
  const next = HITS.findIndex((at) => t < at);
  const swing = 6;
  if (next < 0) { const age = t - BREAK; return STRIKE + 150 * (1 - Math.exp(-age / 14)); } // after the last blow it swings out of the picture
  const [high, until] = [lifted[next], HITS[next] - t];
  if (until <= swing) return mix(STRIKE, high, 1 - ((swing - until) / swing) ** 2);
  const from = next ? t - HITS[next - 1] : t + 8;
  const back = 1 - Math.exp(-from / 3);
  return mix(next ? STRIKE : 46, high, back * (1 - Math.exp(-from / 4) * 0.2));
};
/** The stone gives a little at every blow. */
export const jolt = (t: number) => HITS.reduce((sum, at) => (t < at ? sum : sum + Math.exp(-(t - at) / 3.2) * Math.cos((t - at) * 1.5)), 0);
/** How far the cracks have run, 0..1. */
export const crackedAt = (t: number) => [0.3, 0.68, 1].reduce((sum, to, i) => (t < HITS[i] ? sum : mix(sum, to, 1 - Math.exp(-(t - HITS[i]) / 1.6))), 0);

/* the small stones */
export type Half = { x: number; y: number; r: number; side: number; angle: number; slant: number };
const TARGET = [0.36, -0.5, 0.79] as const;
/** One half of a small stone `age` frames after it split: middle, direction of its cut face and how far that looks at us (0..1). */
export const halfAt = (small: Small, side: number, age: number): Half => {
  const s = age <= 0 ? 0 : 1 - Math.exp(-age / 11) * Math.cos(age * 0.21);
  const v = [mix(1, TARGET[0], s), mix(0, TARGET[1], s), mix(0, TARGET[2], s)];
  const long = Math.hypot(...v);
  return { x: small.x + side * small.r * Math.min(1.02, s * 0.98), y: small.ground - small.r, r: small.r, side, angle: Math.atan2(v[1], -side * v[0]), slant: v[2] / long };
};
const LAYERS = [1, 0.92, 0.86, 0.8, 0.75];
export type HalfDrawing = { back: string; shade: string; layers: string[]; crystals: string[] };
const drawn = new Map<string, HalfDrawing>();
/** The half ball: its rough back, and the cut face with its layers and crystals, as an ellipse. */
export const drawHalf = (half: Half, seed: number): HalfDrawing => {
  const key = [seed, half.side, half.r, half.angle.toFixed(2), half.slant.toFixed(2)].join("|");
  const known = drawn.get(key);
  if (known) return known;
  const [c, s] = [Math.cos(half.angle), Math.sin(half.angle)];
  // u = towards the open side (squeezed by the slant), v = across
  const at = (u: number, v: number, squeeze = half.slant): Spot => [(c * u * squeeze - s * v) * half.r, (s * u * squeeze + c * v) * half.r];
  const round = (k: number, from: number, to: number, squeeze?: number) => range(29).map((i) => { const a = mix(from, to, i / 28); const r = k * lump(a * -half.side, seed, k > 0.95 ? 1 : 1.8); return at(Math.cos(a) * r, Math.sin(a) * r, squeeze); });
  const back = [...round(1, Math.PI / 2, Math.PI * 1.5, 1), ...round(1, -Math.PI / 2, Math.PI / 2)];
  const field = druse((x, y) => Math.hypot(x, y) < 0.66, { x: -0.8, y: -0.8, wide: 1.6, tall: 1.6 }, 0.27, `gh${seed}`);
  const faces = field.faces.map((face): Face => {
    const [mx, my] = [face.points.reduce((sum, q) => sum + q[0], 0) / 3, face.points.reduce((sum, q) => sum + q[1], 0) / 3];
    // the hollow is deep: its far wall is lit, the near one lies in the shade
    const [wx, wy] = at(mx, my);
    const deep = Math.round((wx * 0.5 + wy * 0.8) / half.r * 1.5 - 0.1);
    return { points: face.points.map(([x, y]) => at(x, y)), tone: Math.max(0, Math.min(4, face.tone + deep)) };
  });
  const low = range(17).map((i): Spot => { const a = mix(0.02, 0.98, i / 16) * Math.PI; return [Math.cos(a) * half.r * 0.98, Math.sin(a) * half.r * 0.98]; });
  const drawing = {
    back: pathOf(back), shade: pathOf([...low, ...[...low].reverse().map(([x, y]): Spot => [x * 0.96 - half.r * 0.07, y * 0.62])]),
    layers: LAYERS.map((k) => pathOf(round(k, 0, Math.PI * 2))), crystals: byTone(faces),
  };
  if (drawn.size > 600) drawn.clear();
  drawn.set(key, drawing);
  return drawing;
};
