/**
 * A tower crane builds a house, four storeys and a roof in 470 frames; the crane climbs one mast section on the way.
 * 4.4 units = 1 m. The building is a time lapse; the crane is shown 30 times faster than life, so a rope of 20 m
 * swings in 9 frames instead of 9 seconds. The load is a real pendulum behind a real way of trolley and jib, the
 * mast is a stiff spring that the counterweight bends back and a load pulls upright again.
 */
export const END = 470;
export const M = 4.4;
export const GROUND = 186;
export const BASE = 184; // top of the ground slab
export const STOREY = 13;
export const MAST_X = 60;
export const HOUSE = { x: 82, w: 96 };
export const level = (k: number) => BASE - STOREY * k; // top of the slab over storey k
export const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
export const mod = (v: number, n: number) => ((v % n) + n) % n;
const smooth = (k: number) => { const c = clamp01(k); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const even = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const DEG = Math.PI / 180;

/** Start and length of each storey: the works overlap more and more, so each one is shorter. */
export const START = [18, 84, 146, 246];
export const LENGTH = [66, 62, 58, 62];
export const when = (k: number, share: number) => START[k - 1] + LENGTH[k - 1] * share;
export const ROOF = 308;
export const PACKS = [327, 350, 377]; // frames at which three rafter packs land
export const PACK_X = [98, 130, 162];

/* ---------------------------------------------------------------- climbing */
export const CLIMB = { from: 204, first: [217, 225], second: [229, 237], slide: [237, 244], sink: [244, 246], to: 248 } as const;
const JIB_LOW = 66;
/** Lower edge of the jib: 13 units higher after climbing, in two strokes of the cylinder, then half a unit back down. */
export const jibAt = (t: number) => JIB_LOW - 0.5 * part(t, CLIMB.first[0], CLIMB.first[0] + 2) - 6.5 * part(t, ...CLIMB.first) - 6.5 * part(t, ...CLIMB.second) + 0.5 * part(t, ...CLIMB.sink);
/** Stroke of the cylinder, 0 to 6.5: it is drawn in again between the strokes. */
export const strokeAt = (t: number) => 6.5 * (part(t, ...CLIMB.first) - part(t, CLIMB.first[1], CLIMB.second[0]) + part(t, ...CLIMB.second) - part(t, CLIMB.sink[1], CLIMB.to));
export const slideAt = (t: number) => part(t, ...CLIMB.slide);

/* ---------------------------------------------------------------- way of the hook */
export type Load = "none" | "bricks" | "bucket" | "rafters" | "tree";
type Place = { psi: number; r: number; y: number };
const spot = (x: number, psi: number, y: number): Place => ({ psi, r: (x - MAST_X) / Math.cos(psi * DEG), y });
const REACH = 13; // hook over the ground on which a load stands: sling and load
const PALLET = spot(70, 72, GROUND - REACH);
const BUCKET = spot(77.4, 64, GROUND - REACH);
export const scaffoldTop = (k: number) => BASE - STOREY * (k + 1) - 6; // while storey k is built
const POUR = [90, 146]; // way of the bucket over a slab; the concrete is spread ahead of it
type Leg = { t0: number; t1: number; from: Place; to: Place; load: Load; top: number };
const LEGS: Leg[] = (() => {
  const legs: Leg[] = [];
  let here: Place = { ...PALLET };
  const go = (t0: number, t1: number, to: Place, load: Load, top: number) => { legs.push({ t0, t1, from: here, to, load, top }); here = to; };
  [1, 2, 3, 4].forEach((k) => {
    const floor = level(k - 1);
    const over = scaffoldTop(k) - 3;
    go(k === 1 ? 2 : k === 4 ? CLIMB.sink[1] : when(k, 0), when(k, 0.2), spot(91, 34, floor - REACH), "bricks", over - REACH);
    go(when(k, 0.24), when(k, 0.39), BUCKET, "none", over);
    const high = level(k) - REACH - 4;
    go(when(k, 0.41), when(k, 0.56), spot(POUR[0], 32, high), "bucket", Math.min(over - REACH, high));
    go(when(k, 0.56), when(k, 0.77), spot(POUR[1], 14, high), "bucket", high);
    go(when(k, 0.77), when(k, 0.94), BUCKET, "bucket", Math.min(over - REACH, high));
    if (k < 4) go(when(k, 0.945), when(k, 1) - 0.4, PALLET, "none", GROUND - 18);
    if (k === 3) go(CLIMB.from, CLIMB.first[0] - 1, spot(98, 14, 94), "bricks", 94); // the next bricks balance the crane while it climbs
  });
  const eaves = level(4);
  PACKS.forEach((at, i) => {
    const lift = [11, 11, 14][i];
    go(i ? PACKS[i - 1] + 1 : when(4, 0.945), at - lift - 0.4, PALLET, "none", i ? 104 : GROUND - 18);
    go(at - lift, at, spot(PACK_X[i], [26, 18, 10][i], eaves - 26), i === 2 ? "tree" : "rafters", 96 - (i === 2 ? 14 : 0));
  });
  go(PACKS[2] + 4, PACKS[2] + 30, { psi: 12, r: 22, y: 68 }, "none", 68);
  return legs;
})();
const legAt = (t: number) => { let leg = LEGS[0]; for (const l of LEGS) if (t >= l.t0) leg = l; return leg; };
export const RELEASE = 424; // the brake of the slewing ring is opened: the wind turns the jib
const windTurn = (t: number) => { const q = Math.max(0, t - RELEASE); return 0.5 * (q < 14 ? (q * q) / 28 : q - 7); };
/** Share of a leg at which the hook is highest: a long way up takes longer than a short way down. 0 = no such point. */
const highAt = (l: Leg) => { const [up, down] = [l.from.y - l.top, l.to.y - l.top]; return up < 0.5 && down < 0.5 ? 0 : Math.min(0.76, Math.max(0.24, up / (up + down))); };
/** Turn of the jib (0 = to the right, 90 = towards us), place of the trolley and height of the hook. */
export const hookPlan = (t: number): Place => {
  const l = legAt(t);
  const p = clamp01((t - l.t0) / (l.t1 - l.t0));
  const high = highAt(l);
  const turn = smooth(high ? (l.from.y > l.to.y ? (p - 0.1) / 0.9 : p / 0.9) : p);
  const y = high ? (p < high ? l.from.y + (l.top - l.from.y) * smooth(p / high) : l.top + (l.to.y - l.top) * smooth((p - high) / (1 - high))) : l.from.y + (l.to.y - l.from.y) * smooth(p);
  return { psi: l.from.psi + (l.to.psi - l.from.psi) * turn + windTurn(t), r: l.from.r + (l.to.r - l.from.r) * turn, y };
};
/** What hangs on the hook: a load goes on the hook with the leg and leaves it when the leg ends. */
export const loadAt = (t: number): Load => { const l = legAt(t); if (l.load === "bucket") return "bucket"; if (t >= CLIMB.from && t < CLIMB.sink[1]) return "bricks"; return l.load !== "none" && t >= l.t0 && t < l.t1 ? l.load : "none"; };
/** The hook is behind the scaffold from the highest point of the way in to the highest point of the way out. */
export const isBehind = (t: number) => { const l = legAt(t); const p = clamp01((t - l.t0) / (l.t1 - l.t0)); const inside = (q: Place) => q.y < GROUND - 26 && q.y > 100 && q.psi < 60; return inside(l.from) && inside(l.to) ? true : inside(l.to) ? p >= highAt(l) : inside(l.from) ? p < highAt(l) : false; };

const TONNES: Record<Load, number> = { none: 0, bricks: 3, bucket: 3.4, rafters: 1.8, tree: 1.9 };
const G = (9.81 * M * 900) / 900; // units per frame², 30 times faster than life
type Sim = { sway: number[]; bend: number[] };
let cache: Sim | undefined;
export const topX = (t: number) => { const p = hookPlan(t); return MAST_X + p.r * Math.cos(p.psi * DEG); };
/** Pendulum and mast, integrated once. sway in radians (positive = load ahead to the right), bend in units (negative = back). */
const simulate = (): Sim => {
  if (cache) return cache;
  const [sway, bend]: [number[], number[]] = [[], []];
  let [a, w, b, v] = [0, 0, -1, 0];
  const n = 40;
  const e = 0.25;
  const k = (2 * Math.PI) / 10;
  for (let f = 0; f <= END + 60; f++) {
    sway.push(a); bend.push(b);
    for (let i = 0; i < n; i++) {
      const t = f + i / n;
      const p = hookPlan(t);
      const rope = Math.max(12, p.y - jibAt(t));
      const pull = (topX(t + e) - 2 * topX(t) + topX(t - e)) / (e * e);
      const beat = Math.sqrt(G / rope);
      w += (-(G * Math.sin(a) + pull * Math.cos(a)) / rope - 0.5 * beat * w) / n; a += w / n;
      const target = -1 + (TONNES[loadAt(t)] * (p.r / M)) / 60;
      v += (k * k * (target - b) - 2 * 0.13 * k * v) / n; b += v / n;
    }
  }
  return (cache = { sway, bend });
};
const read = (list: number[], t: number) => { const c = Math.min(list.length - 1.001, Math.max(0, t)); const i = Math.floor(c); return list[i] + (list[i + 1] - list[i]) * (c - i); };
export const swayAt = (t: number) => read(simulate().sway, t);
/** Way of the mast head along the jib, 1 = the bend by the counterweight alone. */
export const bendAt = (t: number) => read(simulate().bend, t);
/** Left-over swing of a rope of 20 m after the trolley has started evenly in `seconds` to 1.2 m/s, in degrees (real time). */
export const leftSwing = (seconds: number) => { const [L, g] = [20, 9.81]; let [a, w, most] = [0, 0, 0]; const dt = 0.002; for (let i = 0; i < 40 / dt; i++) { const t = i * dt; const acc = t < seconds ? 1.2 / seconds : 0; w += (-(g / L) * Math.sin(a) - (acc / L) * Math.cos(a) - 0.02 * w) * dt; a += w * dt; if (t > seconds) most = Math.max(most, Math.abs(a)); } return most / DEG; };

/* ---------------------------------------------------------------- the house grows */
/** Laid courses of storey k, 0 to 10 with the part of the course that is being laid. */
export const coursesAt = (t: number, k: number) => 10 * even(t, when(k, 0.21), when(k, 0.55));
export const formsAt = (t: number, k: number) => part(t, when(k, 0.44), when(k, 0.57));
/** Share of the slab over storey k that has been poured: as far as the bucket has come. */
export const slabAt = (t: number, k: number) => { if (t < when(k, 0.56)) return 0; if (t >= when(k, 0.77)) return 1; const k0 = (topX(t) - POUR[0]) / (POUR[1] - POUR[0]); return clamp01(0.06 + 0.94 * k0); };
export const barsAt = (t: number, k: number) => part(t, when(k, 0.8), when(k, 0.92));
/** Height of the scaffold in storeys at the place `side` (0 left, 1 right): grows from the left, comes down at the end. */
export const DOWN = { from: 390, to: 424 };
export const scaffoldAt = (t: number, side: number) => { let h = 1; for (let k = 1; k <= 3; k++) h += part(t, when(k, 0.72) + side * 6, when(k, 0.72) + side * 6 + 8); return h; };
export const downAt = (t: number) => even(t, DOWN.from, DOWN.to);
export const plasterAt = (t: number) => even(t, DOWN.from + 1, DOWN.to + 1);
export const LAMPS = [428, 436, 444, 452];
export const tilesAt = (t: number) => even(t, 372, 396);
export const rainAt = (t: number) => part(t, 166, 172) - part(t, 188, 196);
export const TIP = 129;
export const BACK_ARM = 42;
/** Side view of a turning arm: how long it looks. */
export const seen = (length: number, psi: number) => length * Math.cos(psi * DEG);
