import { mix, pick, ramp } from "../vfxTools";
import { type Page } from "./pack15Page";
import { inOut, soft } from "./packTiming";

/**
 * Coloured sand that runs out of two glass globes and becomes a landscape in a bowl.
 *  - Unlike water, sand runs at the same rate until the globe is empty (the weight above rests on the walls), and a funnel
 *    opens in its surface.
 *  - The bowl is counted in 96 columns: every frame the stream adds its share where it lands; where a slope is steeper than
 *    the angle of repose (34 degrees for dry sand) the uppermost layer slides down to the neighbour until it holds.
 *  - What has fallen keeps its colour, so the layers show the order of time.
 */
export const COLUMNS = 96;
export const HALF = 128; // half the width of the bowl, units
export const DEEP = 108; // height of the bowl
const REPOSE = Math.tan((34 * Math.PI) / 180);
export const [FLOWS, ENDS] = [46, 268];
export const EPOCHS = 4; // colours in each globe
export const colourAt = (t: number) => Math.min(EPOCHS - 1, Math.max(0, Math.floor(((t - FLOWS) / (ENDS - FLOWS)) * EPOCHS)));
/** 0 to 1 in the last ticks of a colour, while the next one comes down the hose. */
export const nextAt = (t: number) => { const n = colourAt(t); return n < EPOCHS - 1 ? soft(((t - FLOWS) / (ENDS - FLOWS)) * EPOCHS - n, 0.76, 1) : 0; };
/** Half the inner width of the bowl at a height, and the height at which the glass begins at x. */
export const wallAt = (y: number) => HALF * Math.sqrt(Math.max(0.05, 1 - ((y - 50) / 80) ** 2));
const glassAt = (x: number) => Math.max(0, 50 - 80 * Math.sqrt(Math.max(0, 1 - (x / HALF) ** 2)));

export type Nozzle = { from: number; to: number; beat: number; late: number };
/** In a Short both streams fill one bowl, in a wide picture every stream has its own. */
export const nozzlesOf = (isShort: boolean): Nozzle[][] => {
  const left: Nozzle = { from: -92, to: 2, beat: 92, late: 0 };
  const right: Nozzle = { from: 96, to: 8, beat: 78, late: 9 };
  return isShort ? [[left, right]] : [[{ ...left, to: 92, beat: 130 }], [{ ...right, to: -92, beat: 120 }]];
};
/** The spout hangs on its hose and swings evenly from side to side. */
export const spoutAt = ({ from, to, beat, late }: Nozzle, t: number) => mix(from, to, 0.5 - 0.5 * Math.cos((2 * Math.PI * Math.max(0, t - FLOWS + 20 - late)) / beat));
export const FALL_TIME = 13; // ticks from the spout to the sand
/** Falling sand keeps the sideways speed of the spout, so it lands nearly below it; only the air holds it back a little. */
export const landsAt = (nozzle: Nozzle, t: number) => spoutAt(nozzle, t - 2);
export const isRunning = ({ late }: Nozzle, t: number) => t >= FLOWS + late && t < ENDS + late;

export type Snapshot = Float32Array[]; // upper edge of every layer, from below: epoch 0 left, epoch 0 right, epoch 1 left ...
const cache = new Map<string, Snapshot[]>();
/** Upper edges of all layers for every frame, worked out once. */
export const sandOf = (nozzles: Nozzle[]): Snapshot[] => {
  const key = JSON.stringify(nozzles);
  const known = cache.get(key);
  if (known) return known;
  const wide = (HALF * 2) / COLUMNS;
  const layers = Array.from({ length: EPOCHS * nozzles.length }, () => new Float32Array(COLUMNS));
  const ground = Float32Array.from({ length: COLUMNS }, (_, i) => glassAt((i + 0.5) * wide - HALF));
  const total = ground.slice();
  const rate = 64 / nozzles.length / wide; // units of area per frame and stream, as height of one column
  const shots: Snapshot[] = [];
  for (let t = 0; t <= ENDS + 60; t++) {
    nozzles.forEach((nozzle, n) => {
      const thrown = t - FALL_TIME;
      if (!isRunning(nozzle, thrown)) return;
      const layer = layers[colourAt(thrown) * nozzles.length + n];
      const at = (landsAt(nozzle, t) + HALF) / wide;
      let sum = 0;
      const shares: [number, number][] = [];
      for (let i = Math.floor(at) - 5; i <= at + 5; i++) if (i >= 0 && i < COLUMNS) { const w = Math.exp(-(((i + 0.5 - at) / 2.2) ** 2)); shares.push([i, w]); sum += w; }
      for (const [i, w] of shares) { const d = (rate * w) / sum; layer[i] += d; total[i] += d; }
    });
    const top = Math.min(layers.length - 1, colourAt(t - FALL_TIME) * nozzles.length + nozzles.length - 1);
    for (let round = 0; round < 24; round++) for (let j = 0; j < COLUMNS - 1; j++) {
      const i = round % 2 ? COLUMNS - 2 - j : j;
      const step = total[i] - total[i + 1];
      const over = Math.abs(step) - REPOSE * wide;
      if (over <= 0) continue;
      const [high, low] = step > 0 ? [i, i + 1] : [i + 1, i];
      let rest = over * 0.5;
      for (let l = top; l > top - nozzles.length && l >= 0 && rest > 0; l--) { const d = Math.min(rest, layers[l][high]); layers[l][high] -= d; layers[l][low] += d; total[high] -= d; total[low] += d; rest -= d; }
    }
    const sum = ground.slice();
    shots.push(layers.map((layer) => { for (let i = 0; i < COLUMNS; i++) sum[i] += layer[i]; return sum.slice(); }));
  }
  cache.set(key, shots);
  return shots;
};
/** The sand at any moment, also between two counted ticks. */
export const shotAt = (shots: Snapshot[], t: number): Snapshot => {
  const at = Math.max(0, Math.min(shots.length - 1, t));
  const n = Math.min(shots.length - 2, Math.floor(at));
  const share = at - n;
  if (share < 1e-6) return shots[n];
  return shots[n].map((layer, l) => layer.map((h, c) => h + (shots[n + 1][l][c] - h) * share));
};
/** Height of the sand at x (units, 0 = middle of the bowl). */
export const heightAt = (shot: Snapshot, x: number) => { const at = Math.max(0, Math.min(COLUMNS - 1.001, ((x + HALF) / (HALF * 2)) * COLUMNS - 0.5)); const i = Math.floor(at); const edge = shot[shot.length - 1]; return mix(edge[i], edge[i + 1], at - i); };

/** Share of the sand that is still in a globe. */
export const restAt = ({ late }: Nozzle, t: number) => 1 - ramp(t, FLOWS + late, ENDS + late);
/** Height (-1 bottom ... 1 top) up to which a globe is filled when it holds this share of its volume (cap of a sphere). */
export const levelOf = (share: number) => { let [a, b] = [-1, 1]; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (((1 + m) ** 2 * (2 - m)) / 4 < share) a = m; else b = m; } return (a + b) / 2; };

/** Grains that are thrown up again where the stream lands, in slow motion: each has its own place, flight and size. */
export const grainsAt = (nozzle: Nozzle, t: number, spoutY: number, shot: Snapshot, seed: number): [number, number, number][] => {
  const life = 34;
  return Array.from({ length: 22 }, (_, i): [number, number, number] => {
    const time = t + (i + pick(i + seed, "grain-t")) * (life / 22);
    const round = Math.floor(time / life);
    const age = time - round * life;
    if (!isRunning(nozzle, t - age - FALL_TIME)) return [0, 0, 0];
    const x0 = landsAt(nozzle, t - age) + 5 * (pick(i + seed + round * 31, "grain-x") - 0.5);
    const vx = 0.9 * (pick(i * 3 + seed + round * 31, "grain-v") - 0.5);
    return [x0 + vx * age, Math.min(-heightAt(shot, x0 + vx * age) - 0.6, -heightAt(shot, x0) - (0.42 + 0.46 * pick(i + seed + round * 7, "grain-u")) * age + 0.026 * age * age), 1.25 * inOut(age, life, 5, 9)];
  }).filter(([, y, r]) => r > 0.05 && y > spoutY);
};

/* ---------------------------------------------------------------- places */
export type SandBowl = { x: number; y: number; k: number; nozzles: Nozzle[]; sides: number[] };
export const bowlsOf = ({ floor, isShort }: Page): SandBowl[] => {
  const nozzles = nozzlesOf(isShort);
  if (isShort) return [{ x: 0, y: -27, k: Math.min(1.12, (floor.high - 67) / 130), nozzles: nozzles[0], sides: [-1, 1] }];
  const k = Math.min(0.95, Math.max((floor.edge - floor.words - 6) / 2 / (HALF + 12), (floor.high - 26) / 156)); // beside the words or below them
  return [-1, 1].map((side, i) => ({ x: side * (floor.edge - (HALF + 9) * k), y: -20, k, nozzles: nozzles[i], sides: [side] }));
};
/** Small things that are set into the finished landscape: they come down softly, sink in and lean a little. */
export const landedAt = (i: number, t: number) => { const age = t - ENDS - 14 - i * 14; const long = 44; return age < 0 ? undefined : { up: 62 * (1 - soft(age, 0, long)), age: age - long, seen: soft(age, 0, 16) }; };
