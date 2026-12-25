import { between } from "../clock";
import { range } from "../vfxTools";
import { pick } from "../vfxTools";
import { soften } from "./softMotion";
import type { Spot } from "./pack28Tools";

/**
 * The way through the offices: one route through a grid of cells for each format, four counters on it. The light rolls at an even
 * speed and slows down at every counter; the walls beside it sink when it will not come back to them.
 */
export const COUNTERS = ["Anmeldung", "Steuer-ID", "Konto", "Krankenkasse"] as const;
export type Plan = { cells: Spot[]; stops: number[]; rows: number; left: number; right: number; wide: number; far: number; tilt: readonly [number, number]; square: Spot; walls: Wall[]; high: number };
export type Kind = "drawers" | "binders" | "screen" | "chairs" | "counter" | "door";
export type Wall = { x: number; z: number; along: "x" | "z"; kind: Kind; seed: number; sinks: number; stop: number };

const SHORT_CELLS: Spot[] = [[-3, 0], [-2, 0], [-1, 0], [-1, 1], [-2, 1], [-2, 2], [-2, 3], [-1, 3], [-1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [1, 3], [2, 3], [2, 2]];
const LONG_CELLS: Spot[] = [[-7, 0], [-6, 0], [-6, 1], [-5, 1], [-4, 1], [-4, 0], [-3, 0], [-2, 0], [-2, 1], [-1, 1], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1], [4, 0], [5, 0], [5, 1]];
const STARTS = 33;
const PACE = 1 / 4.7; // cells a tick

/** How far the light is, in cells, for every tick; the same for both formats (20 cells, the same distances between stops). */
const travel = (stops: number[], end: number) => {
  const out = [0.42]; // it waits just inside the picture
  let u = 0.42;
  for (let i = 1; i < 460; i++) {
    for (let k = 0; k < 10; k++) {
      const slow = stops.reduce((s, at) => s - 0.8 * Math.exp(-(((u - at) / 0.42) ** 2)), 1);
      const start = soften((i + k / 10 - STARTS) / 26);
      const brake = Math.min(1, Math.max(0, (end - u) / 1.6));
      u += (PACE / 10) * slow * start * Math.sqrt(brake + 0.0004);
    }
    out.push(Math.min(end, u));
  }
  return Float64Array.from(out);
};
export const STOPS_SHORT = [1, 7, 12, 18];
export const STOPS_LONG = [3, 6, 12, 15];
const TABLES = { short: travel(STOPS_SHORT, 19), long: travel(STOPS_LONG, 19) };
export const wayAt = (isShort: boolean, t: number) => between(isShort ? TABLES.short : TABLES.long, t);
/** The tick at which the light has come to a place on its way. */
export const whenAt = (isShort: boolean, u: number) => { const table = isShort ? TABLES.short : TABLES.long; let i = 0; while (i < table.length - 1 && table[i] < u) i++; return i; };
export const ARRIVES = { short: whenAt(true, 18.6), long: whenAt(false, 18.6) };

const planOf = (isShort: boolean): Plan => {
  const cells = isShort ? SHORT_CELLS : LONG_CELLS;
  const stops = isShort ? STOPS_SHORT : STOPS_LONG;
  const rows = isShort ? 4 : 2;
  const [left, right] = isShort ? [-5, 5] : [-10, 10];
  const order = new Map(cells.map(([x, z], i) => [`${x} ${z}`, i]));
  const nr = (x: number, z: number) => order.get(`${x} ${z}`);
  const square: Spot = isShort ? [0, 1.75] : [0, 0.5];
  const walls: Wall[] = [];
  const add = (x: number, z: number, along: "x" | "z", a: Spot, b: Spot) => {
    const [i, j] = [nr(...a), nr(...b)];
    if (i !== undefined && j !== undefined && Math.abs(i - j) === 1) return; // the way goes through here
    const seed = Math.round((x + 20) * 40 + z * 2 + (along === "x" ? 0 : 1000));
    const stop = along === "x" ? stops.findIndex((s) => i === s || (j === s && z > rows - 1)) : -1;
    const last = Math.max(i ?? -1, j ?? -1);
    const isEdge = i === undefined && j === undefined;
    if (isEdge && pick(seed, "gap") < 0.3) return; // dead ends and side ways
    const after = last >= 0 ? whenAt(isShort, Math.min(18.4, last + 0.9)) + 4 : (isShort ? ARRIVES.short : ARRIVES.long) + 4 + Math.hypot(x - square[0], z - square[1]) * 5;
    const kind: Kind = stop >= 0 ? "counter" : along === "z" ? (["drawers", "binders", "screen", "drawers"] as const)[Math.floor(pick(seed, "kd") * 4)] : (["drawers", "binders", "chairs", "screen", "door", "chairs"] as const)[Math.floor(pick(seed, "kd") * 6)];
    walls.push({ x, z, along, kind, seed, sinks: after, stop });
  };
  for (let x = left; x <= right; x++) for (let z = 0; z < rows; z++) {
    if (z < rows - 1) add(x, z + 0.5, "x", [x, z], [x, z + 1]);
    else add(x, z + 0.5, "x", [x, z], [x, z + 1]);
    if (x < right) add(x + 0.5, z, "z", [x, z], [x + 1, z]);
  }
  return { cells, stops, rows, left, right, wide: isShort ? 6.1 : 12.6, far: isShort ? 7.5 : 13, tilt: isShort ? [27, 43] : [19, 31], square, walls, high: isShort ? 0.62 : 0.5 };
};
const PLANS = { short: planOf(true), long: planOf(false) };
export const planFor = (isShort: boolean) => (isShort ? PLANS.short : PLANS.long);

/** The route with round corners: the place at `u` cells. */
export const routeAt = (cells: Spot[], u: number): Spot => {
  const at = Math.min(cells.length - 1, Math.max(0, u));
  const i = Math.round(at);
  const k = at - i + 0.5; // 0 to 1 between the middle of the side before and the middle of the side after this cell
  const c = cells[i];
  const p = cells[i - 1];
  const n = cells[i + 1];
  const [a, b]: [Spot, Spot] = [p ? [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2] : [c[0] * 2 - (c[0] + n[0]) / 2, c[1] * 2 - (c[1] + n[1]) / 2], n ? [(n[0] + c[0]) / 2, (n[1] + c[1]) / 2] : [c[0] * 2 - (c[0] + p[0]) / 2, c[1] * 2 - (c[1] + p[1]) / 2]];
  const q = 1 - k;
  return [q * q * a[0] + 2 * q * k * c[0] + k * k * b[0], q * q * a[1] + 2 * q * k * c[1] + k * k * b[1]];
};
export const routeLine = (cells: Spot[], from: number, to: number, step = 0.12): Spot[] => { const n = Math.max(1, Math.ceil((to - from) / step)); return range(n + 1).map((i) => routeAt(cells, from + ((to - from) * i) / n)); };

/** The ribbon round the object is one wave with two lanes in both formats; the light reaches its four signs at the same moments. */
export const RIBBON = { cells: LONG_CELLS, stops: STOPS_LONG } as const;
const JOINTS = [[0, ...STOPS_SHORT, 19], [0, ...STOPS_LONG, 19]];
const slopes = JOINTS[0].map((x, i) => { const s = (j: number) => (JOINTS[1][j + 1] - JOINTS[1][j]) / (JOINTS[0][j + 1] - JOINTS[0][j]); void x; const [a, b] = [i > 0 ? s(i - 1) : s(0), i < 5 ? s(i) : s(4)]; return (2 * a * b) / (a + b); });
export const onRibbon = (isShort: boolean, u: number) => {
  if (!isShort) return u;
  const [X, Y] = JOINTS;
  let i = 0;
  while (i < 4 && u > X[i + 1]) i++;
  const h = X[i + 1] - X[i];
  const k = (u - X[i]) / h;
  return Y[i] * (1 + 2 * k) * (1 - k) ** 2 + slopes[i] * h * k * (1 - k) ** 2 + Y[i + 1] * k * k * (3 - 2 * k) + slopes[i + 1] * h * k * k * (k - 1);
};
