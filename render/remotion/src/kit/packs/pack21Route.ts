import { mix, ramp, range } from "../vfxTools";
import { running, soft, standUp } from "./packTiming";

/**
 * A relief model of card plates and the best way up. Ground units: x to the right, z away from the viewer, height 0 to 1.
 * - The land is a sum of round hills; a plate is all land above its level (marching squares), so the edges are true contours.
 * - The way is the quickest one for a walker: speed = 6 exp(-3.5 |slope + 0.05|) km/h (Tobler, 1993), found with Dijkstra's
 *   search over 16 directions; a turn costs a little. Steep slopes are quicker in bends, so the hairpins come by themselves.
 * - The line is drawn with the same speed: fast on the flat, slow where it is steep.
 */
export const PLATES = 10;
const CELL = 4;
const [STEEP, WATER] = [120, 0.1]; // height of the highest point in ground units (for the slopes); level of the lake
type Hill = readonly [x: number, z: number, high: number, wide: number, deep: number];
export type Ground = { half: number; deep: number; hills: readonly Hill[]; stops: readonly (readonly [number, number])[] };
export const GROUNDS: Record<"short" | "long", Ground> = {
  short: { half: 192, deep: 204, hills: [[-134, 146, 0.93, 48, 46], [-60, 178, 0.45, 40, 30], [34, 186, 0.5, 46, 26], [118, 158, 0.6, 38, 36], [178, 96, 0.3, 40, 34], [-168, 30, 0.2, 46, 26], [96, 6, 0.16, 50, 22]], stops: [[150, 14], [98, 92], [-6, 122], [-88, 92], [-134, 146]] },
  long: { half: 560, deep: 204, hills: [[-492, 140, 0.93, 62, 52], [-350, 150, 0.46, 60, 44], [-220, 176, 0.45, 60, 34], [-90, 170, 0.36, 60, 30], [60, 178, 0.55, 64, 32], [240, 150, 0.62, 56, 46], [380, 176, 0.45, 60, 34], [500, 110, 0.4, 60, 50], [-440, 16, 0.2, 80, 26], [330, 4, 0.18, 80, 24]], stops: [[470, 16], [290, 82], [70, 112], [-230, 92], [-492, 140]] },
};
const LAKES: Record<"short" | "long", Hill> = { short: [16, 48, 0.24, 52, 26], long: [-20, 44, 0.24, 130, 28] };
type Spot = { x: number; z: number; high: number };
export type Relief = { plates: string[]; way: Spot[]; clock: number[]; stops: number[]; heightAt: (x: number, z: number) => number };
const known: Partial<Record<string, Relief>> = {};
/** Height drawn: the top of the plate a point lies on. */
export const plateOf = (high: number) => Math.max(0, Math.min(PLATES - 1, Math.floor(high * PLATES)));

const contour = (grid: Float64Array, columns: number, rows: number, level: number, place: (c: number, r: number) => readonly [number, number]) => {
  const next = new Map<number, { to: number; x: number; y: number }>();
  const at = (c: number, r: number) => grid[r * columns + c];
  const cut = (c: number, r: number, isDown: boolean) => { const [a, b] = [at(c, r), isDown ? at(c, r + 1) : at(c + 1, r)]; const k = (level - a) / (b - a); return { key: (r * columns + c) * 2 + (isDown ? 1 : 0), spot: isDown ? place(c, r + k) : place(c + k, r) }; };
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < columns - 1; c++) {
    const code = (at(c, r) >= level ? 1 : 0) | (at(c + 1, r) >= level ? 2 : 0) | (at(c + 1, r + 1) >= level ? 4 : 0) | (at(c, r + 1) >= level ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const side = [() => cut(c, r, false), () => cut(c + 1, r, true), () => cut(c, r + 1, false), () => cut(c, r, true)];
    // from side to side, high land always on the same hand
    const ways: Record<number, number[]> = { 1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2], 8: [2, 3], 9: [2, 0], 10: [0, 1, 2, 3], 11: [2, 1], 12: [1, 3], 13: [1, 0], 14: [0, 3] };
    const way = ways[code];
    for (let i = 0; i < way.length; i += 2) { const [a, b] = [side[way[i]](), side[way[i + 1]]()]; next.set(a.key, { to: b.key, x: a.spot[0], y: a.spot[1] }); }
  }
  let path = "";
  while (next.size) {
    let key = next.keys().next().value as number;
    const loop: [number, number][] = [];
    for (let step = next.get(key); step; step = next.get(key)) { loop.push([step.x, step.y]); next.delete(key); key = step.to; }
    if (loop.length < 8) continue;
    const thin = loop.filter((_, i) => i % (columns > 200 ? 3 : 2) === 0); // the wide relief is seen smaller
    const between = (i: number) => { const [a, b] = [thin[i % thin.length], thin[(i + 1) % thin.length]]; return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; };
    path += `M${between(0)}${thin.map((_, i) => { const q = thin[(i + 1) % thin.length]; return `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${between(i + 1)}`; }).join("")}Z`;
  }
  return path;
};

const STEPS = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [-1, 2], [-1, 1], [-2, 1], [-1, 0], [-2, -1], [-1, -1], [-1, -2], [0, -1], [1, -2], [1, -1], [2, -1]] as const;
const toblerSpeed = (slope: number) => Math.exp(-3.5 * Math.abs(slope + 0.05));
/** Quickest way between two cells; a state is a cell and the direction it was entered from. */
const search = (land: Float64Array, columns: number, rows: number, from: number, to: number) => {
  const count = columns * rows * STEPS.length;
  const best = new Float64Array(count).fill(Infinity);
  const before = new Int32Array(count).fill(-1);
  const heap: [number, number][] = [];
  const push = (cost: number, state: number) => { let i = heap.push([cost, state]) - 1; while (i > 0) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
  const pop = () => { const first = heap[0]; const last = heap.pop() as [number, number]; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const [l, r] = [2 * i + 1, 2 * i + 2]; let small = i; if (l < heap.length && heap[l][0] < heap[small][0]) small = l; if (r < heap.length && heap[r][0] < heap[small][0]) small = r; if (small === i) break; [heap[small], heap[i]] = [heap[i], heap[small]]; i = small; } } return first; };
  STEPS.forEach((_, d) => { best[from * STEPS.length + d] = 0; push(0, from * STEPS.length + d); });
  let end = -1;
  while (heap.length) {
    const [cost, state] = pop();
    if (cost > best[state]) continue;
    const cell = Math.floor(state / STEPS.length);
    if (cell === to) { end = state; break; }
    const [c, r, d] = [cell % columns, Math.floor(cell / columns), state % STEPS.length];
    STEPS.forEach(([dc, dr], q) => {
      const [nc, nr] = [c + dc, r + dr];
      if (nc < 2 || nr < 2 || nc > columns - 3 || nr > rows - 3) return;
      const cell2 = nr * columns + nc;
      if (land[cell2] < WATER + 0.02) return;
      const long = Math.hypot(dc, dr) * CELL;
      const slope = ((land[cell2] - land[cell]) * STEEP) / long;
      const bend = Math.min(Math.abs(q - d), STEPS.length - Math.abs(q - d));
      const cost2 = cost + long / toblerSpeed(slope) + (cost === 0 ? 0 : bend * 0.9);
      const state2 = cell2 * STEPS.length + q;
      if (cost2 < best[state2]) { best[state2] = cost2; before[state2] = state; push(cost2, state2); }
    });
  }
  const cells: number[] = [];
  for (let s = end; s >= 0; s = before[s]) cells.push(Math.floor(s / STEPS.length));
  return cells.reverse();
};
/** Everything that is worked out once for a format. `depth` = how much of the ground's depth is seen. */
export const reliefOf = (format: "short" | "long", depth: number): Relief => {
  const key = `${format}-${depth}`;
  const old = known[key];
  if (old) return old;
  const ground = GROUNDS[format];
  const lake = LAKES[format];
  const [columns, rows] = [Math.round((ground.half * 2) / CELL) + 1, Math.round(ground.deep / CELL) + 1];
  const bump = (x: number, z: number, [hx, hz, high, wide, deep]: Hill) => high * Math.exp(-(((x - hx) / wide) ** 2) - ((z - hz) / deep) ** 2);
  const heightAt = (x: number, z: number) => Math.max(0.012, Math.min(0.995, 0.2 + 0.018 * Math.sin(x * 0.07 + z * 0.05) + 0.016 * Math.sin(x * 0.031 - z * 0.09 + 1) + ground.hills.reduce((sum, hill) => sum + bump(x, z, hill), 0) * 0.84 - bump(x, z, lake)));
  const land = new Float64Array(columns * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) land[r * columns + c] = heightAt(c * CELL - ground.half, r * CELL);
  const closed = land.map((v, i) => { const [c, r] = [i % columns, Math.floor(i / columns)]; return c === 0 || r === 0 || c === columns - 1 || r === rows - 1 ? -0.4 : v; });
  const plates = range(PLATES).map((i) => (i === 0 ? "" : contour(closed, columns, rows, i / PLATES, (c, r) => [c * CELL - ground.half, -r * CELL * depth])));
  const cellOf = ([x, z]: readonly [number, number]) => Math.min(rows - 3, Math.max(2, Math.round(z / CELL))) * columns + Math.min(columns - 3, Math.max(2, Math.round((x + ground.half) / CELL)));
  const cells: number[] = [];
  const marks: number[] = [0];
  ground.stops.slice(1).forEach((stop, i) => { cells.push(...search(land, columns, rows, cellOf(ground.stops[i]), cellOf(stop)).slice(i ? 1 : 0)); marks.push(cells.length - 1); });
  // corners cut twice (Chaikin), then the clock of the walker
  let line = cells.map((q) => [(q % columns) * CELL - ground.half, Math.floor(q / columns) * CELL] as [number, number]);
  for (let round = 0; round < 2; round++) line = line.flatMap((a, i) => { const b = line[i + 1]; return b ? [[mix(a[0], b[0], 0.25), mix(a[1], b[1], 0.25)], [mix(a[0], b[0], 0.75), mix(a[1], b[1], 0.75)]] as [number, number][] : [a]; });
  const way = line.map(([x, z]) => ({ x, z, high: heightAt(x, z) }));
  const clock = [0];
  for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]]; const long = Math.hypot(b.x - a.x, b.z - a.z) || 0.01; clock.push(clock[i - 1] + long / toblerSpeed(((b.high - a.high) * STEEP) / long)); }
  const whole = clock[clock.length - 1];
  const relief = { plates, way, clock: clock.map((c) => c / whole), stops: marks.map((m) => Math.min(way.length - 1, m * 4)), heightAt };
  return (known[key] = relief);
};
export const TRIP = { rise: 28, walk: [96, 220], ride: [226, 288] } as const;
/** Height of plate i on its way up: one after the other, as soft as card on foam. */
export const liftOf = (t: number, i: number) => standUp(t - TRIP.rise - i * 4.5, 40);
const [OFF, WHOLE] = [18, TRIP.walk[1] - TRIP.walk[0] - 18]; // the walker needs OFF ticks to get going and to stop
/** When the walker passes the place that is `share` of the time along the way. */
export const passedAt = (share: number) => TRIP.walk[0] + (share <= 0 ? 0 : OFF / 2 + share * WHOLE);
/** How far along the way (index) the point is. */
export const walkedAt = (relief: Relief, t: number) => { const now = running(t, TRIP.walk[0], TRIP.walk[1] - OFF, OFF) / WHOLE; const i = relief.clock.findIndex((c) => c > now); return i < 0 ? relief.way.length - 1 : Math.max(0, i - 1 + (now - relief.clock[i - 1]) / (relief.clock[i] - relief.clock[i - 1])); };
/** The cabin on the rope: starts and stops softly and swings after it, a pendulum of 48 frames. */
export const cabinAt = (t: number) => {
  const s = ramp(t, TRIP.ride[0], TRIP.ride[1]);
  const after = (from: number) => { const age = t - from; return age < 0 ? 0 : Math.exp(-age / 24) * Math.sin((age * 2 * Math.PI) / 48) * soft(age, 0, 16); };
  return { k: s ** 3 * (10 - 15 * s + 6 * s * s), swing: 6 * after(TRIP.ride[0]) - 6 * after(TRIP.ride[1] - 14) };
};
