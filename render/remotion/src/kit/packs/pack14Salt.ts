
import { simulate, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";
import { brake, hump, soft } from "./packTiming";

/**
 * Salt. Its crystals are cubes, so they tumble, jump on their corners (a third of the speed is left after a hit) and lie flat.
 * - Below, a spring scale counts one pinch: every crystal that falls on the pan pushes the pointer, which swings on its spring
 *   until oil slows it down. Then the pan throws the pinch in one arc into the pot.
 * - Hot water boils up when salt falls in: every crystal carries air in its cracks, and steam bubbles start from it. Bubbles
 *   grow on their way up and rise faster the bigger they are (speed ~ root of the radius).
 * Slow motion: gravity 0.2 units per tick².
 */
export const GRAVITY = 0.2;
export type Grain = { x: number; y: number; size: number; turn: number };

/** Shakers beside the object: when each of them is shaken, [from, to]. */
export const BOUTS = { salt: [[24, 74], [196, 234]], pepper: [[98, 142]] } as const;
export type Spice = keyof typeof BOUTS;
const BEAT = 0.42; // radians per tick, 2 strokes a second
export const shakeAt = (spice: Spice, t: number) => {
  const bout = BOUTS[spice].find(([from, to]) => t >= from - 26 && t < to + 36);
  if (!bout) return { out: 0, stroke: 0 };
  const [from, to] = bout;
  return { out: soft(t, from - 26, from) * (1 - soft(t, to + 4, to + 36)), stroke: Math.sin((t - from) * BEAT) * 7 * soft(t, from, from + 14) * (1 - soft(t, to - 12, to + 8)) };
};
export const PER_SHAKER = 76;
/** Grains out of a shaker, whose holes are at `hole`; they fall to `floor` and jump twice. `side` = 1 throws to the right. */
export const grainsAt = (spice: Spice, t: number, hole: { x: number; y: number }, side: number, floor: (i: number) => number, count: number): (Grain & { isFront: boolean; i: number })[] => range(count).flatMap((i) => {
  const p = (what: string) => pick(i, `${spice}${what}`);
  const bouts = BOUTS[spice];
  const [from, to] = bouts[i % bouts.length];
  // they leave when the stroke stops at its lowest point
  const strokes = Math.floor(((to - from) * BEAT) / (2 * Math.PI));
  const start = from + ((Math.floor(p("s") * strokes) + 0.3) * 2 * Math.PI) / BEAT + p("d") * 2;
  let age = t - start;
  if (age < 0) return [];
  const ground = floor(i);
  let [x, y, vx, vy] = [hole.x + mix(-7, 7, p("x")), hole.y + mix(-4, 4, p("y")), side * mix(0.7, 3.7, p("v")), mix(-1.2, 1, p("u"))];
  let turn = p("t") * 90;
  let turned = 0;
  const size = mix(2.4, 4.4, p("z")) * soft(age, 0, 6);
  for (let jump = 0; jump < 3; jump++) {
    const flight = (-vy + Math.sqrt(vy * vy + 2 * GRAVITY * (ground - y))) / GRAVITY;
    const a = Math.min(age, flight);
    const spin = (mix(2.2, 6.5, p("w")) * side) / (jump + 1);
    turned = turn + a * spin;
    // on the last small jump it comes to lie on one of its sides
    if (jump === 2) { const lies = Math.round((turn + flight * spin) / 90) * 90 + 4 * (p("r") - 0.5); turned = mix(turn, lies, Math.sin((a / flight) * Math.PI * 0.5)); }
    if (age < flight) return [{ i, x: x + vx * a, y: y + vy * a + (GRAVITY * a * a) / 2, size, turn: turned, isFront: i % 3 !== 0 }];
    x += vx * flight; y = ground; vy = -(vy + GRAVITY * flight) * 0.33; vx *= 0.5; age -= flight; turn = turned;
  }
  return [{ i, x, y: ground, size, turn, isFront: i % 3 !== 0 }];
});
/** Pepper in the nose: the object leans back slowly, sneezes with one long nod and stands again. */
export const SNEEZE = 170;
export const sneezeAt = (t: number) => {
  const age = t - SNEEZE;
  return { turn: -7 * soft(t, SNEEZE - 46, SNEEZE - 4) + 13 * soft(age, -4, 14) - 6 * soft(age, 14, 58), y: 9 * hump(age + 2, 36), age };
};

/** The pinch: crystals out of the hopper, on the pan, through the air, into the pot. */
export const PINCH = 14;
export const FIRST = 24;
const EACH = 4.4;
const FALL = 24; // ticks from the hopper to the pan
export const HOPPER = { x: 14, y: -147 };
export const PAN = { x: 2, y: -92 };
export const READY = FIRST + (PINCH - 1) * EACH + FALL + 4;
export const THROW = READY + 22;
export const RISE = 73;
const landOf = (i: number) => FIRST + i * EACH + FALL;
let needle: number[][] | undefined;
/** Pointer of the scale, 0-1 = empty to one pinch: oil slows it down, so it does not swing. */
export const needleAt = (t: number) => {
  needle ??= simulate(260, [0, 0], (s, time, dt) => {
    const load = time > THROW ? 0 : range(PINCH).filter((i) => time > landOf(i)).length / PINCH;
    s[1] += (0.11 * (load - s[0]) - 0.62 * s[1]) * dt;
    s[0] += s[1] * dt;
  });
  return stateAt(needle, 0, t);
};
/** The pan is a lever on a hinge at its right end: pressed down by its load, let go, it throws in one round movement. */
const HINGE = { x: 46, y: -80 };
export const panAt = (t: number) => -needleAt(t) * 2 - 7 * soft(t, THROW - 18, THROW - 2) + 53 * soft(t, THROW - 2, THROW + 13) - 46 * soft(t, THROW + 18, THROW + 56);
export const pinchAt = (t: number, i: number, pot: { x: number; y: number; half: number }) => {
  const size = mix(4.2, 6.4, pick(i, "psz"));
  const spin = mix(5, 11, pick(i, "psp"));
  const seat = { x: PAN.x + mix(-24, 24, ((i * 0.618) % 1)), y: PAN.y - 3 - (i % 3) * 5.5 };
  const [start, land] = [FIRST + i * EACH, landOf(i)];
  if (t < start) return null;
  const lies = (i % 4) * 7 - 10;
  const lands = brake(t - start, FALL, 3); // the pan gives way, so it is caught within a few ticks
  if (t < land + 3) { const k = lands / FALL; return { where: "falls" as const, x: mix(HOPPER.x, seat.x, k), y: mix(HOPPER.y, seat.y, k * k), size: size * soft(t, start, start + 6), turn: lies + (lands - FALL) * spin, age: 0 }; }
  const leave = THROW + 5 + (i % 5) * 0.9;
  if (t < leave) return { where: "pan" as const, x: seat.x, y: seat.y, size, turn: lies, age: 0 };
  // it leaves the pan where the pan has carried it
  const lifted = (panAt(leave) * Math.PI) / 180;
  const [ax, ay] = [seat.x - HINGE.x, seat.y - HINGE.y];
  const from = { x: HINGE.x + ax * Math.cos(lifted) - ay * Math.sin(lifted), y: HINGE.y + ax * Math.sin(lifted) + ay * Math.cos(lifted) };
  const rise = RISE * mix(0.82, 1, pick(i, "prs"));
  const [up, down] = [Math.sqrt((2 * rise) / GRAVITY), Math.sqrt((2 * (rise + pot.y - from.y)) / GRAVITY)];
  const a = t - leave;
  const aim = pot.x + mix(-pot.half, pot.half, pick(i, "pax"));
  if (a < up + down) return { where: "flies" as const, x: mix(from.x, aim, a / (up + down)), y: from.y - rise + (GRAVITY * (a - up) ** 2) / 2, size, turn: lies + panAt(leave) + a * spin, age: 0 };
  // in the water: it is slowed down, sinks at one speed and dissolves
  const age = a - up - down;
  const left = 1 - ramp(age, 0, 76);
  const slowed = 1 - Math.exp(-age / 5);
  return left > 0 ? { where: "water" as const, x: aim + Math.sin(age * 0.13 + i) * 3 * soft(age, 0, 20), y: pot.y + age * 0.6 + slowed * 12, size: size * Math.sin(left * Math.PI * 0.5), turn: lies + panAt(leave) + (up + down + slowed * 5 + age * 0.12) * spin, age } : null;
};
export const SPLASH = THROW + 5 + Math.round(Math.sqrt((2 * RISE) / GRAVITY) + Math.sqrt((2 * (RISE - 8)) / GRAVITY));
/** 0-1: how hard the water boils. A quiet simmer, the salt makes it rush up, then a lively boil. */
export const boilAt = (t: number) => mix(0.16, 0.3, ramp(t, 0, 80)) + soft(t, SPLASH, SPLASH + 34) * mix(0.34, 0.66, 1 - soft(t, SPLASH + 34, SPLASH + 120));
/** Bubbles between the bottom (0) and the surface (1). A place on the bottom sends out one after the other. */
export const bubblesAt = (t: number, count: number) => range(count).flatMap((i) => {
  // a place wakes up when the water boils hard enough
  const need = i / count;
  const big = mix(1.3, 3.6, pick(i, "bbr"));
  const every = 92 / Math.sqrt(big);
  const a = (t + pick(i, "bbt") * every) % every;
  if (boilAt(t - a) < need) return [];
  const k = a / every;
  return [{ x: pick(i, "bbx") * 2 - 1 + Math.sin(a * 0.2 + i) * 0.02, way: mix(k, k * k, 0.35), r: big * (0.45 + 0.55 * k) * soft(k, 0, 0.12) * (1 - soft(k, 0.93, 1)) }];
});
