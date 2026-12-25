import { mix, pick, ramp, range } from "../vfxTools";
import { EASE } from "../motion";
import { GRAVITY } from "./pack01Crown";

/**
 * Bubbles rising in water. Lengths in units of the object's board, time in frames.
 *  - A bubble soon rises at an even speed: buoyancy against drag. For all but the smallest it is 0.707 * sqrt(g d) (Davies
 *    and Taylor), so big ones overtake small ones. In a column they drag the water up with them and go faster together.
 *  - Small ones are round and go straight. Middle ones are flattened by the water they push away and swing from side to side,
 *    leaning into each turn. The pressure gets less on the way up, so all of them grow a little.
 *  - The stream of water parts before what stands in its way and closes again behind it: here it goes round the words.
 *  - Bubbles that meet become one: volumes add up, so its radius grows with the cube root. Big ones quiver between flat and
 *    tall, and at last break up into many.
 */
const DRAGGED = 2.5; // speed of the water that rises with the bubbles
type Way = { x: number; y: number; wide: number }[];
/** The middle and the width of one stream, from the shell on the ground to the surface (`side` = -1 left, 1 right). */
export const wayOf = (from: number, ground: number, lane: number, words: readonly [number, number], surface: number, side: number): Way => {
  const stops = [
    { x: from, y: ground, wide: 8 }, { x: mix(from, 100 + side * lane, 0.35), y: ground - 34, wide: 10 }, { x: 100 + side * lane, y: words[1] - 8, wide: 9 }, { x: 100 + side * lane, y: words[0] + 14, wide: 8 },
    // on a wide picture they come from far away and are drawn in little by little, still climbing
    ...(lane > 200 ? [{ x: 100 + side * lane * 0.86, y: words[0] - 38, wide: 14 }, { x: 100 + side * lane * 0.58, y: 104, wide: 18 }, { x: 100 + side * 126, y: 48, wide: 22 }] : [{ x: 100 + side * lane * 0.92, y: words[0] - 32, wide: 15 }, { x: 100 + side * 98, y: 92, wide: 25 }]),
    { x: 100 + side * 92, y: surface, wide: 40 },
  ];
  const at = (i: number) => stops[Math.max(0, Math.min(stops.length - 1, i))];
  // a smooth line through all stops (Catmull and Rom)
  const through = (a: number, b: number, c: number, d: number, k: number) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
  return range(stops.length - 1).flatMap((i) => range(10).map((n) => { const k = n / 10; const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return { x: through(a.x, b.x, c.x, d.x, k), y: through(a.y, b.y, c.y, d.y, k), wide: mix(b.wide, c.wide, k) }; })).concat(stops[stops.length - 1]);
};
const placeOn = (way: Way, far: number) => {
  let left = far;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= long) { const k = left / long; return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), wide: mix(a.wide, b.wide, k) }; }
    left -= long;
  }
  return null;
};

/** The shell opens, lets a cloud of bubbles go and closes again: 0 = shut, 1 = wide open. */
const PUFF = { first: 26, every: 58 };
export const openAt = (t: number) => {
  const age = t - PUFF.first;
  if (age < -8) return 0;
  const u = ((age + 8) % PUFF.every) - 8 + (age + 8 < 0 ? PUFF.every : 0);
  return EASE.inOut(ramp(u, -8, 10)) * (1 - EASE.inOut(ramp(u, 20, 42)));
};
export type Bubble = { id: number; x: number; y: number; r: number; flat: number; lean: number; isFront: boolean };
const PER_PUFF = 36;
/** All bubbles on their way up at time `t`; also where and how long ago the last ones reached the surface. */
export const bubblesAt = (t: number, ways: Way[], share: number) => {
  const rising: Bubble[] = [];
  const popped: { id: number; x: number; age: number; r: number }[] = [];
  const last = Math.floor((t - PUFF.first) / PUFF.every);
  for (let puff = Math.max(0, last - 5); puff <= last; puff++) for (let i = 0; i < PER_PUFF * share; i++) {
    const id = puff * PER_PUFF + i;
    const way = ways[i % ways.length];
    const age = t - PUFF.first - puff * PUFF.every - (46 * (i + pick(id, "bubble-late"))) / PER_PUFF; // one after the other, so that few overlap
    if (age < 0) continue;
    const small = mix(1.3, 7.2, pick(id, "bubble-r") ** 1.8);
    const speed = DRAGGED * mix(0.85, 1.1, pick(id, "bubble-drag")) + 0.707 * Math.sqrt(GRAVITY * 2 * small);
    const far = speed * age - speed * 9 * (1 - Math.exp(-age / 9)); // at rest first, then faster
    const long = way.slice(1).reduce((sum, p, n) => sum + Math.hypot(p.x - way[n].x, p.y - way[n].y), 0);
    const r = small * (1 + 0.28 * Math.min(1, far / long));
    const across = (pick(id, "bubble-x") - 0.5) * 2;
    const at = placeOn(way, far);
    if (!at) {
      popped.push({ id, x: way[way.length - 1].x + across * way[way.length - 1].wide, age: (far - long) / speed, r });
      continue;
    }
    const swings = ramp(small, 1.8, 3.4);
    const turn = age * 0.27 + pick(id, "bubble-turn") * 6.3;
    rising.push({ id, x: at.x + across * at.wide + Math.sin(turn) * swings * 3.2, y: at.y, r, flat: 1 - 0.24 * swings + 0.05 * Math.sin(age * 0.36 + id), lean: Math.cos(turn) * swings * 17, isFront: pick(id, "bubble-front") < 0.35 });
  }
  return { rising, popped };
};

/** The two streams meet under the object: one big bubble grows round it, quivers, rises off it and breaks up. */
const BIG = { first: 118, every: 174, grows: 44, holds: 104, breaks: 116 };
const SWARM = 15;
export const bigAt = (t: number) => {
  const n = Math.floor((t - BIG.first) / BIG.every);
  if (n < 0) return null;
  const age = t - BIG.first - n * BIG.every;
  const r = 103 * EASE.inOut(ramp(age, 0, BIG.grows)) ** 0.6;
  const lift = Math.max(0, age - BIG.holds);
  const y = mix(176, 95, EASE.inOut(ramp(age, 0, BIG.grows))) - 0.09 * lift * lift;
  const quiver = (order: number, start: number, high: number) => { const a = age - start; return a < 0 ? 0 : high * Math.sin(a * 0.2 * Math.sqrt(order * (order * order - 1) / 6)) * Math.exp(-a / 30); };
  // the outline swings in its two lowest tones, which die out slowly; it is stirred again when it leaves
  const [two, three] = [quiver(2, 6, 0.07) + quiver(2, BIG.holds, 0.09), quiver(3, 14, 0.028) + quiver(3, BIG.holds, 0.04)];
  const outline = range(60).map((i) => { const a = (i / 60) * Math.PI * 2; const k = 1 + two * Math.cos(2 * a) + three * Math.cos(3 * (a + Math.PI / 2)) + 0.006 * Math.sin(age * 0.17 + 4 * a); return [100 + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.97] as const; });
  const after = age - BIG.breaks;
  const swarm: Bubble[] = after < 0 || after > 100 ? [] : range(SWARM).flatMap((i) => {
    const id = 9000 + n * SWARM + i;
    const a = (i / SWARM) * Math.PI * 2;
    const small = mix(3.5, 9, pick(id, "swarm-r"));
    const apart = 1 + 0.35 * (1 - Math.exp(-after / 10));
    const rise = (1.2 + 0.707 * Math.sqrt(GRAVITY * 2 * small)) * after;
    const y1 = y0OfBreak + Math.sin(a) * 90 * apart * 0.8 - rise;
    return [{ id, x: 100 + Math.cos(a) * 97 * apart + Math.sin(after * 0.27 + i) * 3, y: y1, r: small * EASE.out(ramp(after, 0, 12)), flat: 0.78, lean: Math.cos(after * 0.27 + i) * 15, isFront: i % 2 === 0 }];
  });
  return { age, r, y, outline, isWhole: after < 12, film: 1 - EASE.camera(ramp(after, 0, 12)), swarm };
};
const y0OfBreak = 95 - 0.09 * (BIG.breaks - BIG.holds) ** 2;
