import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";

/**
 * Salt. Its crystals are cubes, so they tumble, jump on their corners (a third of the speed is left after a hit) and lie flat.
 * - Below, a spring scale counts one pinch: every crystal that falls on the pan pushes the pointer, which swings on its spring
 *   until oil slows it down. Then the pan throws the pinch in one arc into the pot.
 * - Hot water boils up when salt falls in: every crystal carries air in its cracks, and steam bubbles start from it. Bubbles
 *   grow on their way up and rise faster the bigger they are (speed ~ root of the radius).
 * Slow motion: gravity 0.36 units per frame².
 */
export const GRAVITY = 0.36;
export type Grain = { x: number; y: number; size: number; turn: number };

/** Shakers beside the object: when each of them is shaken, [from, to]. */
export const BOUTS = { salt: [[26, 60], [186, 214]], pepper: [[104, 134]] } as const;
export type Spice = keyof typeof BOUTS;
const BEAT = 0.95; // radians per frame, 4.5 strokes a second
export const shakeAt = (spice: Spice, t: number) => {
  const bout = BOUTS[spice].find(([from, to]) => t >= from - 16 && t < to + 26);
  if (!bout) return { out: 0, stroke: 0 };
  const [from, to] = bout;
  return { out: EASE.inOut(ramp(t, from - 16, from)) * (1 - EASE.inOut(ramp(t, to + 4, to + 26))), stroke: Math.sin((t - from) * BEAT) * 7 * ramp(t, from, from + 5) * (1 - ramp(t, to - 3, to + 5)) };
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
  let [x, y, vx, vy] = [hole.x + mix(-7, 7, p("x")), hole.y + mix(-4, 4, p("y")), side * mix(1, 5, p("v")), mix(-1.6, 1.4, p("u"))];
  let turn = p("t") * 90;
  for (let jump = 0; jump < 3; jump++) {
    const flight = (-vy + Math.sqrt(vy * vy + 2 * GRAVITY * (ground - y))) / GRAVITY;
    const a = Math.min(age, flight);
    turn += a * mix(3, 9, p("w")) * side / (jump + 1);
    if (age < flight) return [{ i, x: x + vx * a, y: y + vy * a + (GRAVITY * a * a) / 2, size: mix(2.4, 4.4, p("z")), turn, isFront: i % 3 !== 0 }];
    x += vx * flight; y = ground; vy = -(vy + GRAVITY * flight) * 0.33; vx *= 0.5; age -= flight;
  }
  return [{ i, x, y: ground, size: mix(2.4, 4.4, p("z")), turn: Math.round(turn / 90) * 90 + 4 * (p("r") - 0.5), isFront: i % 3 !== 0 }];
});
/** Pepper in the nose: the object leans back in small jerks, then sneezes and springs back. */
export const SNEEZE = 170;
export const sneezeAt = (t: number) => {
  const back = EASE.inOut(ramp(t, SNEEZE - 34, SNEEZE - 3)) * (1 - ramp(t, SNEEZE - 2, SNEEZE + 1));
  const age = t - SNEEZE;
  const v = 3.1;
  return { turn: -6 * back - (back > 0.1 ? Math.max(0, Math.sin(t * 0.75)) * 1.6 * back : 0) + swing(age, 9, 0.42, 0.16), y: age < 0 ? 0 : Math.max(0, v * age - (GRAVITY * age * age) / 2), age };
};

/** The pinch: crystals out of the hopper, on the pan, through the air, into the pot. */
export const PINCH = 14;
export const FIRST = 24;
const EACH = 4.4;
const FALL = 17; // frames from the hopper to the pan
export const HOPPER = { x: 14, y: -147 };
export const PAN = { x: 2, y: -92 };
export const READY = FIRST + (PINCH - 1) * EACH + FALL + 4;
export const THROW = READY + 24;
export const RISE = 73;
const landOf = (i: number) => FIRST + i * EACH + FALL;
let needle: number[][] | undefined;
/** Pointer of the scale, 0-1 = empty to one pinch. */
export const needleAt = (t: number) => {
  needle ??= simulate(260, [0, 0], (s, time, dt) => {
    const load = time > THROW ? 0 : range(PINCH).filter((i) => time > landOf(i)).length / PINCH;
    s[1] += (0.11 * (load - s[0]) - 0.13 * s[1]) * dt;
    s[0] += s[1] * dt;
  });
  return stateAt(needle, 0, t);
};
/** The pan is a lever on a hinge at its right end: pressed down a little by its load, let go, it throws and rings. */
export const panAt = (t: number) => (t < THROW ? -needleAt(t) * 2 - 7 * EASE.inOut(ramp(t, THROW - 12, THROW - 2)) : 46 * EASE.out(ramp(t, THROW, THROW + 4)) * (1 - EASE.inOut(ramp(t, THROW + 10, THROW + 34))) + swing(t - THROW - 4, 5, 1.1, 0.12));
export const pinchAt = (t: number, i: number, pot: { x: number; y: number; half: number }) => {
  const size = mix(4.2, 6.4, pick(i, "psz"));
  const spin = mix(5, 11, pick(i, "psp"));
  const seat = { x: PAN.x + mix(-24, 24, ((i * 0.618) % 1)), y: PAN.y - 3 - (i % 3) * 5.5 };
  const [start, land] = [FIRST + i * EACH, landOf(i)];
  if (t < start) return null;
  if (t < land) { const k = (t - start) / FALL; return { where: "falls" as const, x: mix(HOPPER.x, seat.x, k), y: mix(HOPPER.y, seat.y, k * k), size, turn: (t - land) * spin, age: 0 }; }
  const leave = THROW + 2 + (i % 5) * 0.9;
  if (t < leave) return { where: "pan" as const, x: seat.x, y: seat.y - Math.abs(swing(t - land, 5, 0.6, 0.3)), size, turn: (i % 4) * 7 - 10, age: 0 };
  const from = { x: seat.x - 14, y: seat.y - 14 };
  const rise = RISE * mix(0.82, 1, pick(i, "prs"));
  const [up, down] = [Math.sqrt((2 * rise) / GRAVITY), Math.sqrt((2 * (rise + pot.y - from.y)) / GRAVITY)];
  const a = t - leave;
  const aim = pot.x + mix(-pot.half, pot.half, pick(i, "pax"));
  if (a < up + down) return { where: "flies" as const, x: mix(from.x, aim, a / (up + down)), y: from.y - rise + (GRAVITY * (a - up) ** 2) / 2, size, turn: a * spin, age: 0 };
  // in the water: stopped at once, it sinks at one speed and dissolves
  const age = a - up - down;
  const left = 1 - ramp(age, 0, 58);
  return left > 0 ? { where: "water" as const, x: aim + Math.sin(age * 0.2 + i) * 3, y: pot.y + age * 1.15, size: size * Math.sqrt(left), turn: a * spin * 0.3, age } : null;
};
export const SPLASH = THROW + 2 + Math.round(Math.sqrt((2 * RISE) / GRAVITY) + Math.sqrt((2 * (RISE - 8)) / GRAVITY));
/** 0-1: how hard the water boils. A quiet simmer, the salt makes it rush up, then a lively boil. */
export const boilAt = (t: number) => mix(0.16, 0.3, ramp(t, 0, 80)) + ramp(t, SPLASH, SPLASH + 10) * mix(0.34, 0.7, Math.exp(-Math.max(0, t - SPLASH - 10) / 34));
/** Bubbles between the bottom (0) and the surface (1). A place on the bottom sends out one after the other. */
export const bubblesAt = (t: number, count: number) => range(count).flatMap((i) => {
  // a place wakes up when the water boils hard enough
  const need = i / count;
  const big = mix(1.3, 3.6, pick(i, "bbr"));
  const every = 62 / Math.sqrt(big);
  const a = (t + pick(i, "bbt") * every) % every;
  if (boilAt(t - a) < need) return [];
  const k = a / every;
  return [{ x: pick(i, "bbx") * 2 - 1 + Math.sin(a * 0.35 + i) * 0.02, way: mix(k, k * k, 0.35), r: big * (0.45 + 0.55 * k) }];
});
