import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A net of elastic cords lies in space, a coil under the object hits it with one pulse after the other.
 * - The knots obey the wave equation z'' = c² (z_xx + z_yy) - 2 d z' on a net of square meshes: a ring runs outwards at c, gets
 *   lower with the way it has gone (its energy spreads over a longer ring) and is thrown back by the edge at the far end;
 *   the sides and the near edge let it out (first order absorbing edge), because the net goes on there.
 * - Marbles lie on it. A marble is only held by its weight: where the net goes down faster than gravity it flies on alone, and
 *   comes back with a third of its speed. On a slope it rolls.
 * On a Short the net lies in the free lower part with a coil of its own; the coil under the object feeds it through two cables.
 * On 16:9 the object stands on the coil of the net, which ends above the words.
 * Lengths are units of the object's board at the depth of the coil, time in frames (30 per second).
 */
export type Net = { cell: number; half: number; from: number; to: number; hub: number; ring: number };
export const EYE = 600; // from the eye to the coil
const NETS: Record<"short" | "long", Net> = {
  short: { cell: 15, half: 330, from: 430, to: 1000, hub: 42, ring: 11 },
  long: { cell: 26, half: 1196, from: 502, to: 1490, hub: 72, ring: 14 },
};
const C = 6.8; // units per frame
const DRAG = 0.004;
const GRAVITY = 1;
const PULSES = [{ at: 44, high: 22 }, { at: 98, high: 38 }, { at: 154, high: 56 }];
const EVERY = 88; // after the third pulse they go on for ever
const LAST = PULSES[2].at;
const FRAMES = LAST + EVERY * 3;
/** Lift of the plate: drawn down slowly by the charge, thrown up, back with one swing. */
export const plateAt = (t: number) => {
  let sum = 0;
  const all = [...PULSES, ...range(4).map((i) => ({ at: LAST + EVERY * (i + 1), high: 46 }))];
  for (const { at, high } of all) {
    const age = t - at;
    if (age < -20 || age > 40) continue;
    sum += age < 0 ? -high * 0.14 * EASE.inOut(ramp(age, -20, -3)) : high * (1.35 * Math.sin(age * 0.3 - 0.2) * Math.exp(-age / 5.5));
  }
  return sum;
};
/** The last stroke of the coil: how long ago and how strong. */
const strokeAt = (t: number) => {
  const known = PULSES.filter(({ at }) => at <= t).pop();
  if (!known) return { age: 1e4, high: 0 };
  return t < LAST + EVERY ? { age: t - known.at, high: known.high } : { age: (t - LAST) % EVERY, high: 46 };
};
/** On a Short the shock starts at the object and needs this long through the cables to the net. */
export const CABLE_WAY = 13;
/** How high the plate throws the object: a free flight, then one small bounce with a third of the speed. */
export const hopAt = (t: number, most: number) => {
  const { age, high } = strokeAt(t);
  const v = Math.sqrt(2 * GRAVITY * most * (high / PULSES[2].high));
  const flight = (2 * v) / GRAVITY;
  const [speed, a] = age < flight ? [v, age] : [v / 3, age - flight];
  return Math.max(0, speed * a - (GRAVITY * a * a) / 2);
};
/** 0-1: how full the coil is before the next pulse, and frames since the last one. */
export const chargeAt = (t: number) => {
  const marks = [...PULSES.map(({ at }) => at), ...range(400).map((i) => LAST + EVERY * (i + 1))];
  const next = marks.find((at) => at > t) ?? 0;
  const last = marks.filter((at) => at <= t).pop();
  const from = last === undefined ? 12 : last + 10;
  return { full: ramp(t, from, next - 2), age: last === undefined ? 999 : t - last };
};
type Run = { net: Net; cols: number; rows: number; at: Float32Array[]; marbles: Float32Array[] };
export const MARBLES = 15;
const runs: Partial<Record<"short" | "long", Run>> = {};
const surface = (z: Float32Array, { cell, half, from }: Net, cols: number, rows: number, x: number, d: number) => {
  const [fx, fd] = [Math.min(cols - 1.001, Math.max(0, (x + half) / cell)), Math.min(rows - 1.001, Math.max(0, (d - from) / cell))];
  const [i, j] = [Math.floor(fx), Math.floor(fd)];
  const [a, b] = [fx - i, fd - j];
  const o = j * cols + i;
  return mix(mix(z[o], z[o + 1], a), mix(z[o + cols], z[o + cols + 1], a), b);
};
/** Heights of all knots and places of all marbles for every frame; worked out once for each format. */
export const netOf = (format: "short" | "long"): Run => {
  const known = runs[format];
  if (known) return known;
  const net = NETS[format];
  const { cell, half, from, to, hub: core, ring } = net;
  const cols = Math.round((half * 2) / cell) + 1;
  const rows = Math.round((to - from) / cell) + 1;
  const PARTS = 4;
  const dt = 1 / PARTS;
  const k = ((C * dt) / cell) ** 2;
  const edge = (C * dt - cell) / (C * dt + cell);
  let [now, old, next] = [new Float32Array(cols * rows), new Float32Array(cols * rows), new Float32Array(cols * rows)];
  const hub: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (Math.hypot(i * cell - half, from + j * cell - EYE) < core + ring) hub.push(j * cols + i);
  const isLong = format === "long";
  const marbles = range(MARBLES).map((i) => {
    // on a Short all over the net, on 16:9 to the left and right of the object
    const d = mix(from + 20, isLong ? EYE + 330 : to - 110, ((i * 0.618) % 1) * 0.9 + pick(i, "gmd") * 0.1);
    const side = i % 2 ? 1 : -1;
    const near = Math.abs(d - EYE) < core + ring + 14 ? core + ring + 14 : 14;
    return { x: side * mix(near, (isLong ? 400 : 160) * (d / EYE), mix(0.08, 0.95, ((i >> 1) * 0.37 + 0.2) % 1)), d, z: 0, vx: 0, vd: 0, vz: 0, isDown: true };
  });
  const run: Run = { net, cols, rows, at: [], marbles: [] };
  for (let f = 0; f <= FRAMES; f++) {
    run.at.push(now.slice());
    run.marbles.push(Float32Array.from(marbles.flatMap(({ x, d, z }) => [x, d, z])));
    for (let p = 0; p < PARTS; p++) {
      const t = f + p * dt;
      for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
        const o = j * cols + i;
        const bend = now[o - 1] + now[o + 1] + now[o - cols] + now[o + cols] - 4 * now[o];
        next[o] = now[o] + (now[o] - old[o]) * (1 - 2 * DRAG * dt) + k * bend;
      }
      for (let j = 1; j < rows - 1; j++) { const o = j * cols; next[o] = now[o + 1] + edge * (next[o + 1] - now[o]); const e = o + cols - 1; next[e] = now[e - 1] + edge * (next[e - 1] - now[e]); }
      for (let i = 0; i < cols; i++) { next[i] = now[i + cols] + edge * (next[i + cols] - now[i]); next[(rows - 1) * cols + i] = 0; }
      const lift = plateAt(t + dt);
      for (const o of hub) next[o] = lift;
      [old, now, next] = [now, next, old];
      for (const m of marbles) {
        const at = (x: number, d: number) => surface(now, net, cols, rows, x, d);
        const [floor, before] = [at(m.x, m.d), surface(old, net, cols, rows, m.x, m.d)];
        const rise = (floor - before) / dt;
        m.vz -= GRAVITY * dt;
        m.z += m.vz * dt;
        m.isDown = m.z <= floor;
        if (m.isDown) {
          m.z = floor;
          m.vz = m.vz < rise - 2.5 ? rise + (rise - m.vz) * 0.33 : Math.max(m.vz, rise);
          m.vx += (-0.32 * GRAVITY * (at(m.x + 6, m.d) - at(m.x - 6, m.d))) / 12 * dt;
          m.vd += (-0.32 * GRAVITY * (at(m.x, m.d + 6) - at(m.x, m.d - 6))) / 12 * dt;
          m.vx *= 1 - 0.05 * dt; m.vd *= 1 - 0.05 * dt;
        }
        m.x += m.vx * dt; m.d += m.vd * dt;
      }
    }
  }
  return (runs[format] = run);
};
/**
 * The net at one moment. After the calculated time its last period is played again and again; the end of each round goes
 * over softly into the one before, so nothing jumps.
 */
export const momentOf = (run: Run, t: number) => {
  const late = t < FRAMES ? t : FRAMES - EVERY + ((t - FRAMES) % EVERY);
  const f = Math.round(late);
  const back = t < FRAMES - EVERY ? 0 : ramp(late, FRAMES - 26, FRAMES);
  const blend = (list: Float32Array[]) => (back ? list[f].map((v, i) => mix(v, list[f - EVERY][i], back)) : list[f]);
  const [knots, marbles] = [blend(run.at), blend(run.marbles)];
  return { knots, marbles, heightAt: (x: number, d: number) => surface(knots, run.net, run.cols, run.rows, x, d) };
};
/** Frames since the last ring came to a place that is `far` from the middle; big before the first one. */
export const sinceRing = ({ hub, ring }: Net, t: number, far: number) => chargeAt(t - Math.max(0, far - hub - ring) / C).age;
/** Frame in which ring number `n` (0-2) comes to a place `far` from the middle. */
export const arrivalOf = ({ hub, ring }: Net, n: number, far: number) => PULSES[n].at + Math.max(0, far - hub - ring) / C;
