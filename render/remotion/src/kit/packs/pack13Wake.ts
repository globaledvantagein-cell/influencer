import { mix, pick, ramp, range } from "../vfxTools";
import { soft } from "./softMotion";

/**
 * A motor boat tows a parasail over a lake, in units of the object's board. The picture goes along with the boat.
 * - Kelvin, 1887: in deep water a wave of length L runs with sqrt(g L / 2 pi), but its strength travels only half as fast.
 *   The waves that stay with a boat of speed U and run off at the angle a from its course have the speed U cos a. Crest n of
 *   them now lies U cos a / 2 x s from the place where the boat was s = 4 pi n U cos a / g ago. For all a together this gives
 *   the feathers inside a wedge of 19.5 degrees to each side, whatever the speed; only their distance grows with U^2.
 *   Worked out along the real course, so the pattern bends with the boat and its first waves are short.
 * - The canopy is blown open by the square of the speed; the air in it damps every swing, so it fills once and stands.
 * - The water is a flat plane seen from above at a slant: size goes with 1 / distance.
 */
export const SPEED = 4.5;
const GRAVITY = 1.96; // gives 65 units from crest to crest at full speed
export const LAST = 420;
const speedOf = (t: number) => SPEED * (0.1 + 0.9 * (ramp(t, 26, 92) ** 2 * (3 - 2 * ramp(t, 26, 92))));
/** Course: where the boat is on the water (x = along, z = away from us), its speed; from long before the start. */
const BEFORE = 420;
type Place = { x: number; z: number; speed: number; angle: number };
let course: Place[] | undefined;
const courseOf = () => {
  if (course) return course;
  let x = 0;
  const places = range(BEFORE + LAST).map((i) => {
    const t = i - BEFORE;
    const speed = speedOf(t);
    x += speed;
    return { x, z: 17 * Math.sin((x - 200) / 125) * ramp(t, 40, 130), speed, angle: 0 };
  });
  course = places.map((p, i) => { const [a, b] = [places[Math.max(0, i - 1)], places[Math.min(places.length - 1, i + 1)]]; return { ...p, angle: Math.atan2(b.z - a.z, b.x - a.x) }; });
  return course;
};
export const boatAt = (t: number): Place => {
  const all = courseOf();
  const at = Math.min(all.length - 1.001, Math.max(0, t + BEFORE));
  const [a, b, k] = [all[Math.floor(at)], all[Math.floor(at) + 1], at % 1];
  return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), speed: mix(a.speed, b.speed, k), angle: mix(a.angle, b.angle, k) };
};
export type Lake = { sky: number; line: number; boatX: number; middle: number; tilt: number }; // tilt = sine of the angle at which we look down
/** From the water (x relative to the boat, z away from us) to the page; `size` = how large things look there. */
export const onPage = (lake: Lake, x: number, z: number) => {
  const deep = (lake.line - lake.sky) / lake.tilt;
  const size = deep / Math.max(20, deep + z);
  return { x: lake.middle + (lake.boatX + x - lake.middle) * size, y: lake.sky + (lake.line - lake.sky) * size, size };
};
/** Crest number `n` for angles from `from` to `to` (radians), as lines of points on the water relative to the boat. */
export const crestAt = (t: number, n: number, from: number, to: number, steps: number) => {
  const now = boatAt(t);
  const lines: { x: number; z: number }[][] = [[]];
  let before: { x: number; z: number; fit: number } | undefined;
  for (let i = 0; i <= steps; i++) {
    const a = mix(from, to, i / steps);
    const wish = (s: number) => (4 * Math.PI * n * boatAt(t - s).speed * Math.cos(a)) / GRAVITY;
    let s = wish(0);
    for (let q = 0; q < 8; q++) s = 0.5 * s + 0.5 * wish(s);
    const then = boatAt(t - s);
    const way = (then.speed * Math.cos(a) * s) / 2;
    // while the boat was slow it made no waves worth drawing (`fit` < 0): the line ends exactly there, so it grows without steps
    const spot = { x: then.x + Math.cos(then.angle + a) * way - now.x, z: then.z + Math.sin(then.angle + a) * way - now.z, fit: Math.min(then.speed / SPEED - 0.62, (4 - Math.abs(wish(s) - s)) / 4) };
    if (before && before.fit > 0 !== spot.fit > 0) {
      const k = before.fit / (before.fit - spot.fit);
      const end = { x: mix(before.x, spot.x, k), z: mix(before.z, spot.z, k) };
      if (spot.fit > 0) lines.push([end]); else lines[lines.length - 1].push(end);
    }
    if (spot.fit > 0) lines[lines.length - 1].push(spot);
    before = spot;
  }
  return lines.filter((l) => l.length > 1);
};
/** The white water behind the screw: it widens with the root of its age. Both edges, on the water relative to the boat. */
export const foamAt = (t: number, ages: number, grow: number) => {
  const now = boatAt(t);
  const edge = (side: number) => range(Math.round(ages * 1.6)).map((i) => {
    const age = i * 1.25;
    const then = boatAt(t - age);
    const wide = grow * (2.6 + 1.05 * Math.sqrt(age) * Math.min(1, then.speed / 3)) * (1 + 0.2 * Math.sin(then.x * 0.11 + side) + 0.12 * Math.sin(then.x * 0.23 + side * 2)) * (1 - ramp(age, ages, ages * 2) * 0.75);
    return { x: then.x - now.x - 34, z: then.z - now.z + side * wide };
  });
  return [...edge(1), ...edge(-1).reverse()];
};
/** Has the wedge reached a thing that floats at (x, z) relative to the boat? Then it rocks, less and less. */
export const rockAt = (t: number, x: number, z: number) => {
  const late = -x - Math.abs(z) / Math.tan(0.34); // way since the edge of the wedge has passed
  if (late < -20) return 0.12 * Math.sin(t * 0.11);
  return 0.12 * Math.sin(t * 0.11) + ramp(late, -20, 10) * Math.exp(-Math.max(0, late) / 190) * Math.sin((late * 2 * Math.PI) / 150);
};
/** Drops from the bow: thrown out and up, they fall back in an even bend, as in a slow film. */
export const sprayAt = (t: number) => {
  const now = boatAt(t);
  return range(46).flatMap((i) => {
    const life = mix(17, 34, pick(i, "bsl"));
    const age = (t + pick(i, "bso") * life) % life;
    const born = boatAt(t - age);
    const force = Math.min(1, born.speed / SPEED) ** 2;
    if (force < 0.12) return [];
    const isStern = i % 4 === 0;
    const up = (isStern ? mix(0.7, 1.2, pick(i, "bsu")) : mix(0.6, 1.4, pick(i, "bsu"))) * force;
    const from = isStern ? -36 : mix(24, 34, pick(i, "bsf"));
    const high = up * age - 0.5 * 0.084 * age * age;
    const seen = ramp(force, 0.12, 0.4) * soft(age, 0, 5) * (1 - soft(age, life * 0.55, life)) * ramp(high, -1.5, 1);
    if (seen <= 0) return [];
    return [{ x: born.x - now.x + from + age * now.speed * (isStern ? 0.6 : 0.56), y: -high - 1, z: (i % 3 ? -1 : 1) * age * 0.57 * force, r: mix(0.8, 2.1, pick(i, "bsr")) * seen }];
  });
};
let canopy: number[] | undefined;
/** How far the canopy is open: 0..1. */
export const openAt = (t: number) => {
  if (!canopy) {
    let [open, change] = [0, 0];
    canopy = range(LAST).map((f) => { const pull = Math.min(1, (speedOf(f - 6) / SPEED) ** 2 * 1.1); change += 0.02 * (pull - open) - 0.28 * change; open += change; return open; });
  }
  const at = Math.min(LAST - 1, Math.max(0, t));
  return mix(canopy[Math.floor(at)], canopy[Math.ceil(at)], at % 1);
};
export const MIDDLE = { x: 100, crown: -25, wide: 126, high: 92 };
/** A point of the canopy: `across` -1..1 from side to side, `down` 0 = crown, 1 = skirt. */
export const onCanopy = (t: number, across: number, down: number) => {
  const open = openAt(t);
  const wide = MIDDLE.wide * (0.1 + 0.9 * open) * (1 + 0.012 * Math.sin(t * 0.1));
  const crown = mix(118, MIDDLE.crown, soft(t, 18, 72) * (0.8 + 0.2 * open));
  const a = across * 1.5;
  const u = down * 1.42;
  const flutter = down ** 4 * (1.6 + 5 * Math.max(0, 1 - open)) * Math.sin(t * 0.2 - across * 7);
  return { x: MIDDLE.x + Math.sin(a) * Math.sin(u) * wide + flutter * 0.3 + 2.5 * Math.sin(t * 0.05), y: crown + (1 - Math.cos(u)) * MIDDLE.high * (1.25 - 0.25 * Math.min(1, open)) + (1 - Math.cos(a)) * down * 16 + flutter };
};
