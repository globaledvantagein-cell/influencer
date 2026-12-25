import { mix, pick, ramp, range } from "../vfxTools";
import { settleIn, soft } from "./softMotion";

/**
 * A steam train calls at a small station, in units of the object's board (`k` = its size).
 * - Brakes and pull are nearly even forces: the way to the stop and away from it are parabolas; only the last and the first
 *   moment are softer, as a good driver does it, so nobody feels a jerk.
 * - Two cylinders that push both ways give four beats for one turn of the wheels: one puff for every quarter turn. When it
 *   pulls away the wheels slip once, because standing steam pushes harder than the rail holds.
 * - A puff is a ball of warm air: it takes in the air round it, so it grows with its way, gets heavier and slower, and the
 *   way goes with the root of its age. Below the words the air is calm and a lid of warm air holds the smoke; beside them it
 *   climbs, and the eddy behind the object takes it round it: up on the right, over the top, down on the left.
 */
export const LOCO = { long: 88, wheel: 10.5, crank: 4.6, rod: 25, drivers: [-27, -48.5, -70], chimney: { x: -14, y: -48 }, whistle: { x: -65, y: -42 } };
export const CALL = { stop: 86, signal: 122, whistle: 140, go: 160 };
const BRAKE = 0.116;
const PULL = 0.045;
const SOFTNESS = 14; // ticks round the stand in which the force comes and goes
const SLIP = 9; // units the rim of the wheels runs on the spot

/** Way of the train in front of (-) or behind (+) its stop. */
const rollAway = (age: number) => age ** 3 / (age + SOFTNESS);
export const wayAt = (t: number) => (t < CALL.stop ? -0.5 * BRAKE * rollAway(CALL.stop - t) : 0.5 * PULL * rollAway(Math.max(0, t - CALL.go)));
/** Way of a vehicle behind the engine: every coupling first has to become tight. */
export const pulledAt = (t: number, place: number) => Math.min(wayAt(t), Math.max(wayAt(t) - place * 1.6, wayAt(Math.max(CALL.stop, t - place * 2.5))));
const slipAt = (t: number) => { const s = ramp(t, CALL.go + 5, CALL.go + 38); return SLIP * 4 * (s - Math.sin(s * 2 * Math.PI) / (2 * Math.PI)); };
export const wheelTurn = (t: number, radius: number, k: number) => wayAt(t) / (radius * k);
export const driverTurn = (t: number, k: number) => wheelTurn(t, LOCO.wheel, k) + slipAt(t) / LOCO.wheel;
/** Where the crank pushes the crosshead. */
export const crossheadAt = (turn: number) => LOCO.crank * Math.cos(turn) + Math.sqrt(LOCO.rod ** 2 - (LOCO.crank * Math.sin(turn)) ** 2);

export type Air = { chimneyY: number; stopX: number; calmLeft: number; calmRight: number; low: number; wordsTop: number; ceiling: number; gap: number; k: number };
export type Puff = { x: number; y: number; r: number; age: number; seed: number; isLow: boolean };
type Beat = { t: number; x: number; force: number };
let beats: { k: number; list: Beat[] } | undefined;
/** Moments at which the chimney gives a puff: by the turn of the wheels, and by the blower while the engine stands. */
const beatsOf = (k: number) => {
  if (beats?.k === k) return beats.list;
  const list: Beat[] = [];
  let last = Math.floor(driverTurn(0, k) / (Math.PI / 2));
  let quiet = 0;
  for (let t = 0.25; t < 420; t += 0.25) {
    const now = Math.floor(driverTurn(t, k) / (Math.PI / 2));
    quiet += 0.25;
    if (now !== last && quiet >= 3) { list.push({ t, x: wayAt(t), force: t > CALL.go ? 1.12 : 0.9 }); last = now; quiet = 0; }
    else if (quiet >= 5.5 && t < CALL.go) { list.push({ t, x: wayAt(t), force: 0.92 }); quiet = 0; }
  }
  beats = { k, list };
  return list;
};
const LIFE = 250;
const SMOKE = { middle: [100, 86], wide: 112, high: 86, from: 0.32, turn: 3.75 }; // the eddy round the object
type Track = { spots: { x: number; y: number }[]; ways: number[]; free: number };
let track: { key: string; line: Track } | undefined;
/** The way of the smoke: up beside the words, a bend towards the object, round it. `free` = way up to the end of the words. */
const trackOf = (air: Air): Track => {
  const key = Object.values(air).map((v) => v.toFixed(2)).join();
  if (track?.key === key) return track.line;
  const x0 = air.stopX + LOCO.chimney.x * air.k;
  const onEddy = (a: number) => ({ x: SMOKE.middle[0] + Math.cos(a) * SMOKE.wide, y: SMOKE.middle[1] + Math.sin(a) * SMOKE.high });
  const start = onEddy(SMOKE.from);
  const knee = air.wordsTop - 4;
  const spots = [
    ...range(20).map((i) => ({ x: x0, y: mix(air.chimneyY, knee, i / 20) })),
    ...range(20).map((i) => { const q = i / 20; const m = { x: mix(x0, start.x + 14, 0.3), y: start.y + 34 }; return { x: (1 - q) ** 2 * x0 + 2 * q * (1 - q) * m.x + q * q * start.x, y: (1 - q) ** 2 * knee + 2 * q * (1 - q) * Math.min(knee, m.y) + q * q * start.y }; }),
    ...range(61).map((i) => onEddy(SMOKE.from - (i / 60) * SMOKE.turn)),
  ];
  const ways = [0];
  for (let i = 1; i < spots.length; i++) ways.push(ways[i - 1] + Math.hypot(spots[i].x - spots[i - 1].x, spots[i].y - spots[i - 1].y));
  track = { key, line: { spots, ways, free: air.chimneyY - knee } };
  return track.line;
};
export const puffsAt = (t: number, air: Air): Puff[] => {
  const { spots, ways, free } = trackOf(air);
  const whole = ways[ways.length - 1];
  return beatsOf(air.k).flatMap((beat, i): Puff[] => {
    const age = t - beat.t;
    if (age < 0 || age > LIFE) return [];
    const born = air.stopX + beat.x + LOCO.chimney.x * air.k;
    if (born < air.calmLeft - 260 || born > air.calmRight + 190) return [];
    const strong = mix(0.86, 1.14, pick(i, "sps")) * beat.force;
    const rise = Math.sqrt(age * 0.75 + 6) - Math.sqrt(6);
    const comes = soft(age, -1, 7);
    if (born < air.calmRight) {
      const life = 124;
      const r = (3.4 + 1.25 * rise) * strong * air.k * comes * (1 - soft(age, life * 0.4, life));
      const room = Math.max(3, air.chimneyY - air.low - 12 * air.k);
      return r < 0.05 ? [] : [{ x: born - age * 0.16 * air.k, y: air.chimneyY - room * Math.tanh((rise * 17 * air.k) / room) * mix(0.72, 1, pick(i, "sph")), r, age, seed: i, isLow: true }];
    }
    const way = Math.min(whole, (rise * whole) / 12.6) * mix(0.93, 1.03, pick(i, "sph"));
    let q = 1;
    while (q < ways.length - 1 && ways[q] < way) q++;
    const part = Math.min(1, (way - ways[q - 1]) / (ways[q] - ways[q - 1]));
    const beyond = Math.max(0, way - free);
    const r = Math.min(4.4 * air.k + 0.072 * Math.min(way, free), air.gap) * strong + 17 * (1 - Math.exp(-beyond / 120)) * strong;
    const loose = (pick(i, "spx") - 0.5) * r * (beyond > 0 ? 0.9 : 0.3);
    return [{ x: mix(spots[q - 1].x, spots[q].x, part) + (born - air.stopX - LOCO.chimney.x * air.k) * Math.exp(-way / 130) + loose, y: Math.max(air.ceiling + r * 1.3 + 4, mix(spots[q - 1].y, spots[q].y, part) + loose * 0.5), r: Math.max(0.05, r * comes * (1 - soft(age, LIFE * 0.7, LIFE))), age, seed: i, isLow: false }];
  });
};
/** The balls of one puff: it rolls outwards like a smoke ring, so its lumps turn. */
export const lumpsOf = (p: Puff) => range(4).map((q) => {
  const a = p.seed * 1.9 + (q / 4) * 6.283 + (p.seed % 2 ? 1 : -1) * p.age * 0.012;
  return { x: p.x + Math.cos(a) * p.r * 0.52, y: p.y + Math.sin(a) * p.r * 0.42, r: p.r * mix(0.56, 0.78, pick(p.seed * 4 + q, "spl")) };
});
/** The arm of the signal: pulled up by a wire, let down again; it comes to its stop without a knock. */
export const armAt = (t: number) => -45 * (settleIn(t - CALL.signal, 46) - settleIn(t - CALL.go - 92, 46));
