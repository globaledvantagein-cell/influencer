import { flight } from "../particleTools";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A flat-top tower crane sets a crate down over the object; then it fetches a wreath from the truck. Units: the object's board.
 * - The load hangs on a rope of the length L: it swings like a pendulum that is pushed by its moving trolley,
 *   a'' = -(g sin a + x'') / L - c a', worked out step by step once for each page. The steel of the block and the wreath's
 *   own cords make the pendulum longer than the free rope.
 * - A wall that stands on its lower edge and is pushed falls like a rod: a'' = 3 g / (2 L) sin a. It hits the ground,
 *   keeps a quarter of its speed and falls again.
 * - Straw is light: it is thrown out when the wall opens, brakes at once and sinks.
 */
export const FLOOR = 188;
export const CRATE = { x: 4, y: 3, w: 192, h: FLOOR - 3 };
const GRAVITY = 0.9;
const SWING_GRAVITY = 1.6;
export const LANDS = 12;
export const OPENS = { front: 32, left: 47, right: 52, back: 60 } as const;
export const DRIVE = { stops: 38, leaves: 204 } as const;
const TIMES = { away: [19, 70], down: [70, 114], hooked: 122, up: [124, 174], home: [166, 200] } as const;
export const HOOKED = TIMES.hooked;

/** Where the crane works on this page. */
export type Reach = { jib: number; pickX: number; pickY: number; homeX: number; homeY: number };
const smoother = (k: number) => k * k * k * (k * (k * 6 - 15) + 10); // starts and stops without a jerk, like a crane with soft drives
const trolleyAt = (reach: Reach, t: number) => mix(mix(100, reach.pickX, smoother(ramp(t, ...TIMES.away))), reach.homeX, smoother(ramp(t, ...TIMES.home)));
const HOOK_TOP = 14; // the hook block under the trolley, rope fully in
const ropeAt = (reach: Reach, t: number) => {
  const crate = mix(HOOK_TOP - 7, HOOK_TOP, ramp(t, 0, LANDS) ** 2) - 4 * smoother(ramp(t, 17, 27));
  const low = reach.pickY - reach.jib;
  return mix(mix(crate, low, smoother(ramp(t, ...TIMES.down))), reach.homeY - reach.jib, smoother(ramp(t, ...TIMES.up)));
};
const LAST = 420;
const STRAY = 8;
const swings = new Map<string, Float64Array>();
const swingOf = (reach: Reach) => {
  const key = JSON.stringify(reach);
  const known = swings.get(key);
  if (known) return known;
  const angles = new Float64Array(LAST + 1);
  let [angle, speed] = [0, 0];
  for (let i = 0; i <= LAST; i++) {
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
  const angle = swingOf(reach)[Math.min(LAST, Math.max(0, Math.round(t)))];
  const trolley = trolleyAt(reach, t);
  // the drives keep the load over its place: it never swings out further than `STRAY`
  const out = STRAY * Math.tanh((Math.sin(angle) * rope) / STRAY);
  return { trolley, angle: Math.asin(Math.max(-0.9, Math.min(0.9, out / rope))), rope, x: trolley + out, y: reach.jib + Math.sqrt(rope * rope - out * out), hasWreath: t >= HOOKED };
};
/** The wreath turns on its rope: on edge past the narrow strip beside the words, then towards us. */
export const yawAt = (t: number) => {
  const open = ramp(t, TIMES.up[1] - 14, TIMES.up[1] + 34);
  return mix(1.22, 0, 1 - Math.exp(-open * 4) * Math.cos(open * 9)) + 0.1 * Math.sin(t / 31) * open;
};

const falls = new Map<number, Float64Array>();
/** Angle of a wall `age` frames after the push: 0 = upright, a quarter turn = flat on the ground. */
export const fallAt = (long: number, age: number) => {
  let table = falls.get(long);
  if (!table) {
    table = new Float64Array(91);
    let [angle, speed] = [0.02, 0.022];
    for (let i = 0; i <= 90; i++) {
      table[i] = angle;
      for (let q = 0; q < 10; q++) {
        speed += ((3 * GRAVITY * 1.5) / (2 * long)) * Math.sin(angle) * 0.1;
        angle += speed * 0.1;
        if (angle > Math.PI / 2) { angle = Math.PI / 2; speed = Math.abs(speed) > 0.012 ? -0.25 * speed : 0; }
      }
    }
    falls.set(long, table);
  }
  return age <= 0 ? 0 : table[Math.min(90, Math.round(age))];
};
let hits: Record<keyof typeof OPENS, number> | undefined;
/** The frame in which each wall hits the ground. */
export const hitsOf = () => {
  if (!hits) {
    const lasts = range(90).find((i) => fallAt(CRATE.h, i) > Math.PI / 2 - 0.02) ?? 30;
    hits = { front: OPENS.front + lasts, left: OPENS.left + lasts, right: OPENS.right + lasts, back: OPENS.back + lasts };
  }
  return hits;
};

/** Straw and paper chips that fly out of the opening crate. */
export const strawAt = (t: number) => range(70).flatMap((i) => {
  const age = t - OPENS.front - 7 - pick(i, "cst") * 12;
  if (age < 0) return [];
  const way = pick(i, "csw") * 2 - 1;
  const at = flight(age, way * 9, -mix(2, 8.5, pick(i, "csv")), mix(1.5, 2.6, pick(i, "csf")), 9, 0);
  const floor = FLOOR + mix(-2, 13, pick(i, "csg"));
  const start = mix(60, 165, pick(i, "csy"));
  const y = start + at.y;
  const isDown = y > floor;
  return [{ x: 100 + way * 70 + at.x + (isDown ? 0 : Math.sin(age / 4 + i) * 3), y: Math.min(floor, y), turn: isDown ? pick(i, "csa") * 0.7 - 0.35 : pick(i, "csa") * 6 + age * 0.16 * Math.sign(way), long: mix(5, 12, pick(i, "csl")), tone: i % 3 }];
});
/** Dust along the edge of something flat that hits the ground at `at`. */
export const slamAt = (t: number, at: number, from: number, to: number, seed: number) => {
  const age = t - at;
  if (age < 0 || age > 26) return [];
  return range(17).map((i) => {
    const k = (i + 1.6 * (pick(seed + i, "cdk") - 0.5)) / 16;
    const out = 1 - Math.exp(-age / 6);
    return { x: mix(from, to, k) + (k - 0.5) * 34 * out, y: FLOOR + 6 - pick(seed + i, "cdu") * 9 * out, r: mix(4, 13, pick(seed + i, "cdr") ** 1.6) * (0.35 + out) * (1 - age / 27) };
  });
};

/** The truck brakes, dips on its springs, waits, drives on with its engine puffing. `x` = way from its place, `roll` = turn of the wheels. */
export const truckAt = (t: number) => {
  const come = 1 - ramp(t, -10, DRIVE.stops);
  const gone = Math.max(0, t - DRIVE.leaves);
  const x = -230 * come ** 2 + 0.085 * gone ** 2;
  const age = t - DRIVE.stops;
  const dip = age > 0 ? 2.4 * Math.exp(-age / 9) * Math.sin(age * 0.5) : 0;
  const lift = t > HOOKED ? -1.6 * Math.exp(-(t - HOOKED) / 7) * Math.cos((t - HOOKED) * 0.6) : 0;
  return { x, roll: (x / 11) * (180 / Math.PI), pitch: dip - (gone > 0 ? 1.4 * Math.exp(-gone / 14) : 0), lift, isRunning: t < DRIVE.stops + 6 || gone > 0 };
};
