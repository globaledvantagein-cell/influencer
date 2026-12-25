import { flight } from "../particleTools";
import { mix, pick, ramp, range } from "../vfxTools";
import { nudge, soft, soften } from "./softMotion";

/**
 * A flat-top tower crane sets a crate down over the object; then it fetches a wreath from the truck. Units: the object's board.
 * - The load hangs on a rope of the length L: it swings like a pendulum that is pushed by its moving trolley,
 *   a'' = -(g sin a + x'') / L - c a', worked out step by step once for each page. The steel of the block and the wreath's
 *   own cords make the pendulum longer than the free rope.
 * - A wall that stands on its lower edge and is pushed gets faster like a falling rod; the air under it catches it, so it lies
 *   down softly.
 * - Straw is light: it is thrown out when the wall opens, brakes at once and sinks.
 */
export const FLOOR = 188;
export const CRATE = { x: 4, y: 3, w: 192, h: FLOOR - 3 };
const SWING_GRAVITY = 1.6;
export const LANDS = 28;
export const OPENS = { front: 48, left: 70, right: 78, back: 88 } as const;
export const DRIVE = { stops: 60, leaves: 250 } as const;
const TIMES = { away: [38, 104], down: [84, 140], hooked: 148, up: [154, 214], home: [198, 246] } as const;
export const HOOKED = TIMES.hooked;

/** Where the crane works on this page. */
export type Reach = { jib: number; pickX: number; pickY: number; homeX: number; homeY: number };
const smoother = (k: number) => k * k * k * (k * (k * 6 - 15) + 10); // starts and stops without a jerk, like a crane with soft drives
const trolleyAt = (reach: Reach, t: number) => mix(mix(100, reach.pickX, smoother(ramp(t, ...TIMES.away))), reach.homeX, smoother(ramp(t, ...TIMES.home)));
const HOOK_TOP = 14; // the hook block under the trolley, rope fully in
const ropeAt = (reach: Reach, t: number) => {
  const crate = mix(HOOK_TOP - 7, HOOK_TOP, soft(t, 0, LANDS)) - 4 * smoother(ramp(t, 30, 50));
  const low = reach.pickY - 9 - reach.jib; // the ring of the load lies 9 under the block
  return mix(mix(crate, low, smoother(ramp(t, ...TIMES.down))), reach.homeY - reach.jib, smoother(ramp(t, ...TIMES.up)));
};
const LAST = 420;
const STRAY = 8;
const swings = new Map<string, Float64Array>();
const swingOf = (reach: Reach) => {
  const key = JSON.stringify(reach);
  const known = swings.get(key);
  if (known) return known;
  const angles = new Float64Array(LAST + 2);
  let [angle, speed] = [0, 0];
  for (let i = 0; i <= LAST + 1; i++) {
    angles[i] = angle;
    const steps = 8;
    for (let q = 0; q < steps; q++) {
      const at = i + q / steps;
      const push = trolleyAt(reach, at + 1) - 2 * trolleyAt(reach, at) + trolleyAt(reach, at - 1);
      const wind = 0.0035 * Math.sin(at / 23) * ramp(at, HOOKED, HOOKED + 40);
      const long = 60 + ropeAt(reach, at);
      const paid = ropeAt(reach, at + 0.5) - ropeAt(reach, at - 0.5); // rope let out calms the swing, rope drawn in feeds it
      speed += (-(SWING_GRAVITY * Math.sin(angle) + push) / long - (0.09 + (2 * paid) / long) * speed + wind * 0.05) / steps;
      angle += speed / steps;
    }
  }
  swings.set(key, angles);
  return angles;
};
export type Hook = { trolley: number; x: number; y: number; angle: number; rope: number; hasWreath: boolean };
export const hookAt = (reach: Reach, t: number): Hook => {
  const rope = ropeAt(reach, t);
  const [table, at] = [swingOf(reach), Math.min(LAST, Math.max(0, t))];
  const angle = mix(table[Math.floor(at)], table[Math.floor(at) + 1], at % 1);
  const trolley = trolleyAt(reach, t);
  // the drives keep the load over its place: it never swings out further than `STRAY`
  const out = STRAY * Math.tanh((Math.sin(angle) * rope) / STRAY);
  return { trolley, angle: Math.asin(Math.max(-0.9, Math.min(0.9, out / rope))), rope, x: trolley + out, y: reach.jib + Math.sqrt(rope * rope - out * out), hasWreath: t >= HOOKED };
};
/** The wreath turns on its rope: on edge past the narrow strip beside the words, then towards us. */
export const yawAt = (t: number) => {
  const open = soft(t, TIMES.up[1] - 24, TIMES.up[1] + 46);
  return mix(1.22, 0, open) + 0.1 * Math.sin(t / 31) * open;
};

const FALLS = 52; // ticks a wall needs to lie down
/** Angle of a wall `age` ticks after the push: 0 = upright, a quarter turn = flat on the ground. */
export const fallAt = (age: number) => (Math.PI / 2) * soften(Math.max(0, Math.min(1, age / FALLS)) ** 1.25);
/** The moment in which each wall presses the air out from under it. */
export const HITS = { front: OPENS.front + 38, left: OPENS.left + 38, right: OPENS.right + 38 } as const;

/** Straw and paper chips that fly out of the opening crate. */
export const strawAt = (t: number) => range(70).flatMap((i) => {
  const age = t - OPENS.front - 14 - pick(i, "cst") * 26;
  if (age < 0) return [];
  const way = pick(i, "csw") * 2 - 1;
  const at = flight(age * 0.42, way * 9, -mix(2, 8.5, pick(i, "csv")), mix(1.5, 2.6, pick(i, "csf")), 9, 0);
  const floor = FLOOR + mix(-2, 13, pick(i, "csg"));
  const start = mix(60, 165, pick(i, "csy"));
  // it settles on the ground: the last way gets slower, the swaying and turning end with it
  const far = floor - start - at.y;
  const high = far > 9 ? far : far < -9 ? 0 : (far + 9) ** 2 / 36;
  return [{ x: 100 + way * 70 + at.x + Math.sin(age / 11 + i) * 3 * soft(high, 0, 50), y: floor - high, turn: pick(i, "csa") * 0.7 - 0.35 + high * 0.022 * Math.sign(way), long: mix(5, 12, pick(i, "csl")) * soft(age, 0, 12), tone: i % 3 }];
});
/** Dust along the edge of something flat that hits the ground at `at`. */
export const slamAt = (t: number, at: number, from: number, to: number, seed: number) => {
  const age = t - at;
  if (age < 0 || age > 66) return [];
  return range(17).map((i) => {
    const k = (i + 1.6 * (pick(seed + i, "cdk") - 0.5)) / 16;
    const out = 1 - Math.exp(-age / 18);
    return { x: mix(from, to, k) + (k - 0.5) * 38 * out, y: FLOOR + 6 - pick(seed + i, "cdu") * (9 * out + age * 0.12), r: mix(4, 13, pick(seed + i, "cdr") ** 1.6) * (0.35 + out) * soft(age, 0, 16) * (1 - soft(age, 16, 66)) };
  });
};

/** The truck brakes, dips on its springs, waits, drives on with its engine puffing. `x` = way from its place, `roll` = turn of the wheels. */
export const truckAt = (t: number) => {
  const come = 1 - ramp(t, -14, DRIVE.stops);
  const gone = Math.max(0, t - DRIVE.leaves);
  const x = -230 * come ** 2.6 + 0.04 * gone ** 2;
  // it nods once when it brakes, leans back when it pulls away, comes up when the load is off
  return { x, roll: (x / 11) * (180 / Math.PI), pitch: 1.5 * nudge(t - DRIVE.stops + 26, 20) - 1.1 * nudge(gone, 16), lift: -1.2 * soft(t, HOOKED + 4, HOOKED + 34), running: 1 - soft(t, DRIVE.stops, DRIVE.stops + 26) + soft(t, DRIVE.leaves - 24, DRIVE.leaves) };
};
