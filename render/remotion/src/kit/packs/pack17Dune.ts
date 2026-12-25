import { mix, pick, range } from "../vfxTools";
import type { Spot } from "./pack17Facets";
import type { ScenePage } from "./pack17Page";
import { hump, inOut, soft } from "./packTiming";

/**
 * Sand that the wind takes away.
 *
 * The heap over the object is worked out step by step on a line of 171 spots. The wind comes from the left and takes the
 * more, the more a spot sticks out; part of it is dropped again in the lee. After that every slope steeper than 34° slides
 * (the angle at which dry sand stops) until none is left. So the crest gets lower and wanders to the right, as in nature.
 * What is blown over the end of the rock falls: a stream gets faster by g and therefore thinner, wide = wide0 / √(1 + 2gy/v²).
 * A dune walks, because sand goes up its long back and slides down its steep front; its speed goes with 1 / height
 * (Bagnold), so small dunes overtake big ones. The hours pass quickly here: some hundred years in six seconds.
 */
export const FRAMES = 260;
export const FIRST = -70; // board units: left end of the heap
export const STEP = 2;
const SPOTS = 171;
export const [LEFT, RIGHT] = [-52, 252]; // the heap reaches from here to there
export const TOP = 192; // the rock it lies on
const REPOSE = Math.tan((34 * Math.PI) / 180);
export const WIND = 22; // frame in which it starts to blow
type Heap = { high: Float32Array[]; flow: Float32Array };
let heap: Heap | undefined;
export const heapOf = (): Heap => (heap ??= (() => {
  const h = new Float32Array(SPOTS);
  for (let i = 0; i < SPOTS; i++) {
    const x = FIRST + i * STEP;
    const rough = 2.4 * Math.sin(x / 17) + 1.5 * Math.sin(x / 7.3 + 1);
    h[i] = Math.max(0, Math.min((x - LEFT) * REPOSE * 0.98, (RIGHT - x) * REPOSE * 0.98, 118 + rough));
  }
  const relax = () => {
    for (let n = 0; n < 60; n++) {
      let isMoving = false;
      for (let i = 0; i < SPOTS - 1; i++) {
        const over = Math.abs(h[i] - h[i + 1]) - REPOSE * STEP;
        if (over <= 0.01) continue;
        const move = over * 0.5 * Math.sign(h[i] - h[i + 1]);
        h[i] -= move; h[i + 1] += move; isMoving = true;
      }
      if (!isMoving) break;
    }
    // at both ends of the rock there is nothing to lean on
    for (let i = 0; i < SPOTS; i++) h[i] = Math.max(0, Math.min(h[i], (i * STEP + FIRST - LEFT) * REPOSE, (RIGHT - FIRST - i * STEP) * REPOSE));
  };
  // grains that hop fill the small hollows
  const smooth = (part: number) => { let before = h[0]; for (let i = 1; i < SPOTS - 1; i++) { const own = h[i]; h[i] += part * (before + h[i + 1] - 2 * own); before = own; } };
  for (let n = 0; n < 40; n++) smooth(0.24);
  relax();
  const [high, flow] = [[] as Float32Array[], new Float32Array(FRAMES)];
  for (let t = 0; t < FRAMES; t++) {
    const blows = Math.max(0, Math.min(1, (t - WIND) / 18));
    let carried = 0;
    if (blows > 0) for (let i = 1; i < SPOTS - 1; i++) {
      // exposed to the wind: high above what lies 40 units to windward
      const lee = h[Math.max(0, i - 20)];
      const open = Math.max(0, h[i] - lee * 0.55);
      const taken = Math.min(h[i], blows * (0.012 * open + (h[i] > 3 ? 0.075 : 0.02 * h[i])));
      h[i] -= taken; carried += taken;
      const dropped = h[i] < lee ? carried * 0.028 : 0;
      h[i] += dropped; carried -= dropped;
    }
    flow[t] = carried;
    relax();
    if (blows > 0) for (let n = 0; n < 3; n++) smooth(0.24);
    high.push(Float32Array.from(h));
  }
  const most = Math.max(...flow);
  return { high, flow: flow.map((v) => v / most) };
})());
/** The heap is known for every tick and every second unit; in between it is read off a straight line. */
const partsOf = (at: number, last: number): [number, number, number] => { const c = Math.max(0, Math.min(last - 0.001, at)); const i = Math.floor(c); return [i, i + 1, c - i]; };
/** Surface of the heap on the object's board. */
export const surfaceAt = (t: number): Spot[] => { const { high } = heapOf(); const [a, b, s] = partsOf(t, FRAMES - 1); return Array.from(high[a], (h, i): Spot => [FIRST + i * STEP, TOP - mix(h, high[b][i], s)]); };
export const heightAt = (t: number, x: number) => {
  const { high } = heapOf();
  const [[a, b, s], [i, j, q]] = [partsOf(t, FRAMES - 1), partsOf((x - FIRST) / STEP, SPOTS - 1)];
  return mix(mix(high[a][i], high[a][j], q), mix(high[b][i], high[b][j], q), s);
};
export const flowAt = (t: number) => { if (t < 0) return 0; const { flow } = heapOf(); const [a, b, s] = partsOf(t, FRAMES - 1); return mix(flow[a], flow[b], s); };

/** Grains in the wind hop: up fast, then a long flat arc, and the next hop starts where they come down. */
export const hopsAt = (t: number, count: number, from: number, to: number, seed: string): { x: number; up: number; long: number }[] => range(count).map((i) => {
  const speed = mix(2.6, 4.4, pick(i, `${seed}v`));
  const x = from + ((pick(i, `${seed}x`) * (to - from) + t * speed) % (to - from));
  const s = ((x - from) / mix(26, 52, pick(i, `${seed}l`)) + pick(i, `${seed}p`)) % 1;
  return { x, up: mix(3, 15, pick(i, `${seed}h`)) * 4 * (1 - Math.sqrt(s)) * Math.sqrt(s), long: speed * 1.4 * inOut(x - from, to - from, 30, 30) };
});

/* the falling sand */
export type Fall = { x: number; from: number; way: number };
export const fallsOf = (page: ScenePage): { left: number; right: number; falls: Fall[] } => {
  const left = page.isShort ? Math.max(page.left + 18, Math.min(page.x(LEFT - 2), page.words.left - 6)) : page.words.left - 24;
  const right = page.isShort ? Math.min(page.right - 18, Math.max(page.x(RIGHT + 2), page.words.right + 6)) : page.words.right + 24;
  const y = page.y(TOP);
  return { left, right, falls: [{ x: right + 3, from: y + 2, way: 1 }, { x: left - 3, from: y + 2, way: -1 }] };
};
const GRAVITY = 0.2, OVER = 1.1; // slow motion
/** Down the wind it goes on and on; at the other end only the foot of the heap slides off once. */
export const strengthOf = (way: number, t: number) => (way > 0 ? flowAt(t) : 0.45 * flowAt(t) * Math.exp(-Math.max(0, t - 48) / 16));
/** Outline of the stream: every piece of it is as thick as the sand that left the edge at its time. */
export const streamAt = ({ x, from, way }: Fall, to: number, t: number): Spot[] | null => {
  const steps = 22;
  const [near, far]: Spot[][] = [[], []];
  const depthOf = (s: number) => (to - from) * s * s; // close together at the top, where it bends
  const ageOf = (y: number) => (-OVER + Math.sqrt(OVER ** 2 + 2 * GRAVITY * y)) / GRAVITY;
  const LEAST = 0.002;
  const over = Array.from({ length: 121 }, (_, i) => strengthOf(way, t - ageOf(depthOf(i / 120))) - LEAST);
  // both ends of the stream lie between two of these places, so they move evenly
  const first = over.findIndex((v) => v > 0);
  if (first < 0) return null;
  const after = over.findIndex((v, i) => i > first && v <= 0);
  const start = first === 0 ? 0 : (first - over[first] / (over[first] - over[first - 1])) / 120;
  const end = after < 0 ? 1 : (after - over[after] / (over[after] - over[after - 1])) / 120;
  if (end - start < 0.02) return null;
  for (let i = 0; i <= steps; i++) {
    const s = mix(start, end, i / steps);
    const y = depthOf(s);
    const age = ageOf(y);
    const strong = Math.max(0, strengthOf(way, t - age));
    const half = (6.4 * Math.sqrt(strong)) / Math.sqrt(Math.sqrt(1 + (2 * GRAVITY * y) / OVER ** 2)) + 0.5 * Math.sin(y / 11 - t * 0.45) * strong;
    const across = x - way * 7 + way * 11.5 * (1 - Math.exp(-age / 4.5)); // it comes from under the edge of the rock
    near.push([across - half, from + y]); far.push([across + half, from + y]);
  }
  return near.length > 2 ? [...near, ...far.reverse()] : null;
};

/* the dunes below */
/** Outline of a dune, 1 high: long back to the wind, crest at 0, steep front. */
const BACK = 2.9, FRONT = 1.5;
export const duneHeight = (x: number) => {
  if (x <= -BACK || x >= FRONT) return 0;
  if (x > 0) return 1 - x / FRONT;
  const s = (x + BACK) / BACK;
  return s * s * (3 - 2 * s);
};
/** Way of the big dune: slow start with the wind, then steady; once past, it creeps on. */
export const crestAt = (t: number, from: number, to: number) => {
  const s = Math.max(0, (t - WIND) / 112);
  return from + (to - from) * (s < 1 ? s * s * (3 - 2 * s) : 1 + (s - 1) * 0.02);
};
export type Low = { base: number; k: number; from: number; to: number; sign: number; chest: number; fox: number };
/** The scene under the words: `k` = its size, 1 on a Short. */
export const lowOf = (page: ScenePage, top: number): Low => {
  const k = page.isShort ? 1 : Math.min(0.62, (page.low - top) / 158);
  return page.isShort ? { base: page.low - 18, k, from: 78, to: 396, sign: 38, chest: 132, fox: -42 } : { base: page.low - 10, k, from: 60, to: 420, sign: 20, chest: 160, fox: -120 };
};
/** The fox comes out when the dune is gone; its ears move on their own. */
export const FOX_OUT = 142;
export const foxAt = (t: number) => {
  const twitch = (every: number, off: number) => hump((t + off) % every, 26);
  return { out: soft(t, FOX_OUT, FOX_OUT + 34), left: twitch(67, 0), right: twitch(83, 20), look: soft(Math.sin(t / 37), -0.35, 0.35), blink: hump(t % 97, 12) };
};
