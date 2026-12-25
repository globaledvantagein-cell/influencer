import { minJerk } from "../objectStyle";
import { mix, pick, ramp, range } from "../vfxTools";
import type { Page } from "./pack10Page";
import { inOut, soft } from "./packTiming";
import type { Dot } from "./pack18Shapes";

/**
 * A school of fish and one more that finds it, in units of pack10Page.ts; x to the right, y down, z towards us.
 *  - Nobody leads. Every fish looks at the others near it (Aoki 1982, Couzin 2002): closer than a body length it moves away,
 *    up to three lengths it takes their direction, up to five it closes up. Together that turns a loose heap into a school.
 *  - A current of places gives the rough way: a round over the sea bed, up beside the words, then round and round the object. A ring
 *    in which all swim behind one another is what schools do by themselves when they stay in one place ("mill").
 *    So that the ring closes, a fish that has come too near to the one ahead swims a little slower than its place in the round.
 *  - A fish cannot step aside: it only turns, by a few degrees in a frame, and goes where its nose points.
 *  - The tail beats 1.5 x speed / length times: a fifth of the length wide, at the swimming number 0.3 all fish keep.
 *    Shown in slow motion, at two fifths of that, or sixty pictures a second would tear the beat apart.
 */
const FRAMES = 1000;
const SCHOOL = 40;
export const LENGTH = { school: 24, hero: 31 };
export const TIDE = { from: 84, to: 148 };
const JOIN = 92; // the lonely fish turns to the school
const UP = 126;
const TAIL = 1.5 * 0.4;
const ROLLS = 14; // ticks in which a fish turns its other side to us
const STAYS = 31; // the last ones do not go up, they keep swimming round the slate
type Swim = { at: Float32Array; heading: Float32Array; beat: Float32Array; side: Float32Array }; // x, y, z and direction x, y, z for every fish and frame
const swims: Record<string, Swim> = {};
type Spot = [number, number, number];
/** Direction of the current at a place, and how fast it is there. */
const currentAt = ([x, y, z]: Spot, t: number, isShort: boolean, i: number): { way: Spot; speed: number } => {
  const own = pick(i, "school-lane") - 0.5;
  const mill = isShort ? { cx: 98, cy: 104, rx: 130, rz: 96 } : { cx: 100, cy: 98, rx: 160, rz: 104 };
  const inMill = y < (isShort ? 200 : 205);
  const goes = i < STAYS && t > UP + i * 0.55;
  if (goes && inMill) {
    // round the object: an ellipse in depth, seen a little from above
    const [dx, dz] = [(x - mill.cx) / mill.rx, z / mill.rz];
    const r = Math.max(0.05, Math.hypot(dx, dz));
    const pull = (1 + own * 0.34 - r) * 1.5;
    const plane = mill.cy + z * 0.36 + own * 64;
    return { way: [(-dz / r + (dx / r) * pull) * mill.rx, (plane - y) * 1.6, (dx / r + (dz / r) * pull) * mill.rz], speed: (r > 1.35 ? 5 : 3.1) * (1 + 0.45 * Math.sin((i * 2.399) + (t * 3.1) / 118 - Math.atan2(dz, dx))) };
  }
  const gate = isShort ? 263 + own * 12 : -307 + own * 18;
  if (goes) {
    // up through the gap beside the words
    const under = isShort ? 352 : 318;
    if (y > under - 14 && Math.abs(gate - x) > 26) return { way: [gate - x, (under + 16 - y) * 2, -z * 0.6], speed: isShort ? 4.2 : 5.6 };
    return { way: [(gate - x) * 2.4, -46, -z * 0.6], speed: isShort ? 4.6 : 5.4 };
  }
  const bed = isShort ? { cx: 98, cy: 428, rx: 112, ry: 36 } : { cx: -130, cy: 362, rx: 150, ry: 17 };
  if (x < (isShort ? -60 : -300)) return { way: [60, (bed.cy + bed.ry * 0.6 + own * 40 - y) * 0.5, -z * 0.2], speed: 3.9 };
  const [dx, dy] = [(x - bed.cx) / bed.rx, (y - bed.cy) / bed.ry];
  const r = Math.max(0.1, Math.hypot(dx, dy));
  const pull = (1 + own * 0.7 - r) * 1.1;
  return { way: [(dy / r + (dx / r) * pull) * bed.rx, (-dx / r + (dy / r) * pull) * bed.ry, (own * 60 - z) * 0.8], speed: isShort ? 3 : 4.2 };
};
/** The way of the fish that is still alone: it looks behind a stone, follows some big striped fish and gives up. */
const aloneAt = (t: number, isShort: boolean): Spot => {
  const [cx, cy, wide, high] = isShort ? [64, 446, 78, 24] : [-120, 366, 96, 12];
  return [cx + wide * Math.sin(t / 27 - 1.1), cy + high * Math.sin(t / 15.5 + 0.8), 26];
};
const swimOf = (isShort: boolean): Swim => (swims[String(isShort)] ??= simulate(isShort));
const simulate = (isShort: boolean): Swim => {
  const count = SCHOOL + 1;
  const [at, heading, beat, side] = [new Float32Array(FRAMES * count * 3), new Float32Array(FRAMES * count * 3), new Float32Array(FRAMES * count), new Float32Array(FRAMES * count)];
  const zero = isShort ? -112 : -372;
  const place = range(count).map((i): Spot => i ? [zero - pick(i, "school-x") * 150, (isShort ? 432 : 362) + (pick(i, "school-y") - 0.5) * (isShort ? 80 : 44), (pick(i, "school-z") - 0.5) * 70] : aloneAt(0, isShort));
  const way = range(count).map((i): Spot => { const a = (pick(i, "school-a") - 0.5) * 1.2; return [Math.cos(a), Math.sin(a), 0]; });
  const speed = range(count).map(() => 0.6);
  const beats = range(count).map((i) => pick(i, "school-beat"));
  const [looks, sides] = [range(count).map(() => 1), range(count).map(() => 1)];
  for (let f = 0; f < FRAMES; f++) {
    const [before, facing] = [place.map((p): Spot => [...p]), way.map((w): Spot => [...w])];
    for (let i = 0; i < count; i++) {
      const p = before[i];
      if (i === 0 && f < JOIN) {
        const next = aloneAt(f + 1, isShort);
        const d: Spot = [next[0] - p[0], next[1] - p[1], 0.001];
        const v = Math.hypot(...d);
        place[0] = next;
        way[0] = [d[0] / v, d[1] / v, 0];
        speed[0] = v;
      } else if (f > 24 || i === 0) {
        const { way: current, speed: wanted } = currentAt(p, f, isShort, i);
        const pushed = Math.max(1, Math.hypot(...current));
        const go: Spot = [(current[0] / pushed) * 1.5, (current[1] / pushed) * 1.5, (current[2] / pushed) * 1.5];
        const mean: Spot = [0, 0, 0];
        for (let j = 0; j < count; j++) {
          if (j === i || (j === 0 && f < JOIN)) continue;
          const d: Spot = [before[j][0] - p[0], before[j][1] - p[1], (before[j][2] - p[2]) * 0.8];
          const far = Math.hypot(...d);
          if (far > 95 || far < 0.01) continue;
          if (far < 32) { const k = (1.5 * (32 - far)) / 32 / far; go[0] -= d[0] * k; go[1] -= d[1] * k * 1.5; go[2] -= d[2] * k * 1.3; }
          else if (far < 66) { mean[0] += facing[j][0]; mean[1] += facing[j][1]; mean[2] += facing[j][2]; }
          else { go[0] += (d[0] / far) * 0.03; go[1] += (d[1] / far) * 0.03; }
        }
        const agree = Math.hypot(...mean);
        if (agree > 0) for (let q = 0; q < 3; q++) go[q] += (mean[q] / agree) * 0.55;
        // nobody swims through the words or into the sand
        const [gap, roof, bed] = isShort ? [263, 352, 494] : [-307, 326, 384];
        if (p[1] < roof && p[1] > 208 && Math.abs(p[0] - gap) > 32) go[1] += 0.16 * (roof + 12 - p[1]);
        if (p[1] > bed) go[1] -= 0.16 * (p[1] - bed);
        const full = Math.max(0.01, Math.hypot(...go));
        const turn = 0.17;
        const next = way[i].map((w, q) => w + turn * (go[q] / full - w)) as Spot;
        const long = Math.max(0.01, Math.hypot(...next));
        way[i] = [next[0] / long, next[1] / long, next[2] / long];
        speed[i] += 0.09 * (wanted * (i === 0 && f < JOIN + 40 ? 1.45 : 1) * mix(0.92, 1.08, pick(i, "school-speed")) - speed[i]);
        for (let q = 0; q < 3; q++) place[i][q] += way[i][q] * speed[i];
      }
      beats[i] += (TAIL * speed[i]) / (i ? LENGTH.school : LENGTH.hero);
      if (Math.abs(way[i][0]) > 0.22) looks[i] = Math.sign(way[i][0]);
      sides[i] = Math.min(1, Math.max(-1, sides[i] + (looks[i] * 2) / ROLLS));
      const n = (f * count + i) * 3;
      for (let q = 0; q < 3; q++) { at[n + q] = place[i][q]; heading[n + q] = way[i][q]; }
      beat[f * count + i] = beats[i];
      side[f * count + i] = sides[i];
    }
  }
  return { at, heading, beat, side };
};
export type Fish = { i: number; x: number; y: number; z: number; way: number; tilt: number; seen: number; beat: number; k: number; layer: "page" | "back" | "front" };
/** Every fish at a moment. The way is worked out for the biggest object; near a smaller one the places are drawn together with it. */
export const schoolAt = (page: Page, t: number): Fish[] => {
  const { at, heading, beat, side } = swimOf(page.isShort);
  const now = Math.min(FRAMES - 1.001, Math.max(0, t));
  const f = Math.floor(now);
  const read = (table: Float32Array, n: number, step: number) => table[n] + (table[n + step] - table[n]) * (now - f);
  return range(SCHOOL + 1).map((i) => {
    const one = f * (SCHOOL + 1) + i;
    const [n, row] = [one * 3, (SCHOOL + 1) * 3];
    const [x, y, z] = [read(at, n, row), read(at, n + 1, row), read(at, n + 2, row)];
    const [wx, wy] = [read(heading, n, row), read(heading, n + 1, row)];
    const near = page.isShort ? 1 - ramp(y, 205, 330) : (1 - ramp(y, 200, 300)) * (1 - ramp(Math.abs(x - 100), 190, 290));
    const isNear = page.isShort ? y < 206 : y < 204 && Math.abs(x - 100) < 188;
    return {
      i, x: mix(x, page.x(x), near), y: mix(y, page.y(y), near), z, way: Math.sin((read(side, one, SCHOOL + 1) * Math.PI) / 2), tilt: Math.atan2(wy, Math.max(0.35, Math.abs(wx))),
      // swimming towards us or away it looks short, but never like a line
      seen: Math.max(0.36, Math.min(1, Math.hypot(wx, wy))), beat: read(beat, one, SCHOOL + 1), k: (1 + z / 420) * mix(1, page.k, near), layer: !isNear ? "page" as const : z < 0 ? "back" as const : "front" as const,
    };
  }).sort((a, b) => a.z - b.z);
};
/** Height of the water: first only the sea under the words, then the tide comes and the object stands in it too. */
export const levelAt = (page: Page, t: number) => {
  const [low, high] = page.isShort ? [350, Math.min(-12, page.y(-10))] : [326, -30];
  return mix(low, high, minJerk(ramp(t, TIDE.from, TIDE.to)));
};
export const surfaceAt = (x: number, t: number, level: number) => { const rising = soft(t, TIDE.from, TIDE.from + 24) * (1 - soft(t, TIDE.to - 10, TIDE.to + 40)); return level + (2.6 + 2.6 * rising) * Math.sin(x / 26 + t / 18) + 1.5 * Math.sin(x / 11 - t / 14) + 2 * rising * Math.sin(x / 61 - t / 22); };
/** The big striped ones: they pass by, five in a loose line, and do not wait. */
export const stripedAt = (isShort: boolean, t: number) => range(4).flatMap((i) => {
  const [left, right, y, step] = isShort ? [-120, 320, 404, 1] : [-380, 580, 350, 0.45];
  const x = left - i * 58 + (t - 25) * 4.6 * (isShort ? 1 : 1.5);
  return x < left - 120 || x > right + 120 ? [] : [{ i, x, y: y + (22 * Math.sin(i * 2.4) + 6 * Math.sin(t / 21 + i)) * step, tilt: 0.05 * Math.sin(t / 17 + i), beat: (t * 4.6 * TAIL) / 44 + i * 0.3 }];
});
/** A crab walks sideways over the sand, stops, looks, goes on. */
export const crabAt = (isShort: boolean, t: number) => {
  const [a, b] = isShort ? [206, 20] : [330, -150];
  const steps = [[40, 0], [78, 0.3], [118, 0.3], [160, 0.62], [214, 0.62], [262, 1], [330, 1], [470, 0]];
  const u = t < 40 ? 40 : 40 + ((t - 40) % 430);
  const n = Math.min(steps.length - 2, steps.reduce((last, [from], i) => (from <= u ? i : last), 0));
  const q = minJerk(ramp(u, steps[n][0], steps[n + 1][0]));
  const walks = steps[n][1] === steps[n + 1][1] ? 0 : Math.sin(Math.PI * q); // the legs go as far as the crab does
  const x = mix(a, b, mix(steps[n][1], steps[n + 1][1], q));
  return { x, legs: x * 0.24, walks, wave: (1 - Math.min(1, walks * 2)) * Math.sin(t / 24) ** 2 };
};
/** Bubbles: they grow a little as they rise, 4 units a frame at most, and wobble from side to side. */
export const bubblesAt = (sources: readonly Dot[], t: number, level: number, begins = 24) => range(18).flatMap((i) => {
  const [every, from] = [90, sources[i % sources.length]];
  const age = (t + pick(i, "bubble-at") * every) % every;
  const y = from[1] - age * mix(1.6, 3, pick(i, "bubble-v"));
  const seen = inOut(age, every) * soft(y - level, 6, 30) * soft(t, begins, begins + 18);
  return seen <= 0 ? [] : [{ x: from[0] + Math.sin(age / 11 + i) * 3, y, r: mix(1.2, 3.2, pick(i, "bubble-r")) * (1 + age / 220) * seen }];
});
