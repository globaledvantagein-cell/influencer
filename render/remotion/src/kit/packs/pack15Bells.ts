import { mix, pick, range } from "../vfxTools";
import type { Page, Spot } from "./pack15Page";
import { hump, soft } from "./packTiming";

/**
 * Church bells on ropes, and the news they ring out over a town.
 *  - A bell is a heavy pendulum. The rope lies in a wheel and can only pull, so it helps on one half of every swing until
 *    friction eats as much as it gives; the end of the rope goes up and down by wheel radius times angle.
 *  - The clapper is a second pendulum that hangs in the swinging bell (equation of the double pendulum, the bell is so much
 *    heavier that the clapper does not disturb it). When it catches up with the wall it strikes and bounces back a little.
 *  - Sound leaves the bell as a ring of constant speed (slowed down for the eye) and gets weaker with the distance.
 *    Every window of the town hears it after distance / speed, not before.
 */
export type Bell = { x: number; r: number; wheel: number; beat: number; from: number; side: number };
export const bellsOf = ({ board, isShort }: Page): Bell[] => {
  const half = (board.right - board.left) / 2;
  const places = isShort ? [[half - 47, 33]] : [[142, 34], [half - 74, 26]];
  return places.flatMap(([far, r], i) => [-1, 1].map((side) => ({ x: 100 + side * far, r: side > 0 ? r * 0.86 : r, wheel: Math.min(34, r + 3), beat: (side > 0 ? 40 : 45) - i * 5, from: 20 + i * 26 + (side > 0 ? 13 : 0), side })));
};

const WALL = 0.33; // angle between clapper and bell at which they touch
const STEPS = 4; // per frame
const LONGEST = 1500;
type Swing = { bell: number[]; clapper: number[]; strikes: number[] };
const cache = new Map<string, Swing>();
export const swingOf = ({ beat, from, side }: Bell): Swing => {
  const key = `${beat}/${from}/${side}`;
  const known = cache.get(key);
  if (known) return known;
  const w2 = (2 * Math.PI / beat) ** 2;
  let [a, va, c, vc, resting] = [0, 0, 0, 0, 0];
  const swing: Swing = { bell: [], clapper: [], strikes: [] };
  for (let f = 0; f < LONGEST; f++) {
    swing.bell.push(a * side); swing.clapper.push(c * side);
    for (let i = 0; i < STEPS; i++) {
      const dt = 1 / STEPS;
      const isPulled = f >= from && (f < from + 11 || (va > 0 && a < 0.1));
      const aa = -w2 * Math.sin(a) - 0.017 * va + (isPulled ? 0.0047 : 0);
      const gap = a - c;
      const ac = -w2 * 0.86 * Math.sin(c) - 0.3 * (aa * Math.cos(gap) - va * va * Math.sin(gap)) - 0.004 * vc;
      va += aa * dt; a += va * dt; vc += ac * dt; c += vc * dt;
      resting += dt;
      if (Math.abs(c - a) > WALL) {
        const hard = Math.abs(vc - va);
        const way = Math.sign(c - a);
        c = a + way * WALL;
        if ((vc - va) * way > 0) vc = va - 0.25 * (vc - va);
        if (hard > 0.022 && resting > 9) { swing.strikes.push(f + i * dt); resting = 0; }
      }
    }
  }
  cache.set(key, swing);
  return swing;
};
const between = (list: number[], t: number) => { const at = Math.min(list.length - 2, Math.max(0, t)); const i = Math.floor(at); return mix(list[i], list[i + 1], at - i); };
export const bellAt = (bell: Bell, t: number) => { const { bell: angles, clapper, strikes } = swingOf(bell); const last = strikes.filter((at) => at <= t).pop(); return { turn: between(angles, t), clapper: between(clapper, t), rung: last === undefined ? 999 : t - last }; };

/* ---------------------------------------------------------------- sound */
export const SPEED = 5.6; // units of the board per tick
/** Rings on their way: middle, radius, strength. */
export const ringsAt = (bells: Bell[], t: number, y: number, far: number) => bells.flatMap((bell) => swingOf(bell).strikes.filter((at) => at <= t && (t - at) * SPEED < far).map((at) => { const r = (t - at) * SPEED + bell.r; return { x: bell.x, y, r, strong: Math.min(1, 95 / r) * soft(t - at, 0, 12) * (1 - soft(r, far * 0.6, far)) }; }));
/** Time since the first ring reached a place; negative before. Every later ring that arrives makes `knock` swell to 1 and die away. */
export const heardAt = (bells: Bell[], y: number, [px, py]: Spot, t: number) => {
  let [first, last] = [Infinity, Infinity];
  for (const bell of bells) for (const at of swingOf(bell).strikes) {
    if (at > t) break;
    const age = t - at - (Math.hypot(px - bell.x, py - y) - bell.r) / SPEED;
    if (age >= 0) { first = first === Infinity ? age : Math.max(first, age); last = Math.min(last, age); }
  }
  return { since: first === Infinity ? -1 : first, knock: last === Infinity ? 0 : hump(Math.sqrt(last / 26), 1) };
};

/* ---------------------------------------------------------------- the town */
export type House = { x: number; y: number; k: number; w: number; wall: number; roof: number; look: 0 | 1 | 2; tone: number; seed: number };
/** Houses across the whole page: large ones where the page is free, small ones at the back of the square under the words. */
export const housesOf = ({ floor, isShort }: Page): House[] => {
  if (isShort) {
    const room = Math.min(1, (floor.high - 4) / 150);
    return [[-158, 58, 78, 44, 1, 0], [-102, 52, 62, 50, 0, 1], [-49, 50, 82, 34, 2, 2], [4, 54, 60, 56, 0, 3], [58, 50, 74, 38, 1, 4], [110, 52, 64, 50, 0, 5], [163, 56, 80, 38, 2, 0]].map(([x, w, wall, roof, look, tone], i) => ({ x, y: -17 - 3 * (i % 2), k: room, w, wall, roof, look: look as House["look"], tone, seed: i }));
  }
  const free = floor.half - floor.words;
  const near = Math.min(1.1, Math.max(0.55, free / 118));
  const large = [-1, 1].flatMap((side) => [[floor.half - 26 * near, 56, 82, 42, side < 0 ? 1 : 2, 0], [floor.half - 82 * near, 52, 64, 50, 0, 3]].map(([x, w, wall, roof, look, tone], i): House => ({ x: side * x, y: -14, k: near, w, wall, roof, look: look as House["look"], tone: tone + (side > 0 ? 2 : 0), seed: i + (side > 0 ? 10 : 0) })));
  const inner = floor.half - 116 * near;
  const small = Math.min(0.5, (floor.high - 26) / 112);
  const count = Math.floor((inner * 2) / (54 * small));
  const row = range(count).map((i): House => ({ x: (i - (count - 1) / 2) * ((inner * 2) / count), y: -24, k: small, w: mix(47, 55, pick(i, "town-w")), wall: mix(48, 64, pick(i, "town-h")), roof: mix(34, 46, pick(i, "town-r")), look: ([0, 1, 2, 0, 2] as const)[i % 5], tone: i * 5 % 6, seed: 20 + i }));
  return [...row, ...large];
};
export type Pane = { x: number; y: number; w: number; h: number };
/** Windows of a house in its own units, the foot of the wall is 0. */
export const panesOf = ({ w, wall, look }: House): Pane[] => {
  const rows = Math.floor((wall - 24) / 21);
  const columns = look === 2 ? 2 : 3;
  return range(rows).flatMap((r) => range(columns).map((c) => ({ x: (c - (columns - 1) / 2) * (w / (columns + 0.25)), y: -wall + 8 + r * 21, w: columns === 3 ? 7.4 : 9, h: 11.5 })));
};

/* ---------------------------------------------------------------- pigeons */
export type Pigeon = { x: number; y: number; flap: number; look: number; sits: number; k: number }; // look: -1 to 1, turning round; sits: 0 = in the air
/** Pigeons sit on the beam, are startled by the first stroke, fly one round (faster downhill, slower uphill) and come back. */
export const pigeonsAt = (t: number, startle: number, seats: Spot[], around: { x: number; y: number; rx: number; ry: number }): Pigeon[] => seats.map(([sx, sy], i) => {
  const age = t - startle - i * 4;
  const flight = 150 + 9 * i;
  const turned = (t + i * 23) / 90; // now and then one turns round
  const way0 = Math.floor(turned) % 2 ? 1 : -1;
  const rests = way0 * mix(-1, 1, soft(turned % 1, 0, 0.16));
  if (age < 0 || age > flight) return { x: sx, y: sy, flap: i, look: rests, sits: 1, k: 1 };
  const s = age / flight;
  const ease = s * s * (3 - 2 * s);
  const start = Math.atan2((sy - around.y) / around.ry, (sx - around.x) / around.rx);
  const a = start + (i % 2 ? -1 : 1) * Math.PI * 2 * (ease + 0.05 * Math.sin(Math.PI * 2 * ease));
  const far = Math.hypot((sx - around.x) / around.rx, (sy - around.y) / around.ry);
  const out = mix(far, 1 + 0.12 * i, Math.sin(Math.PI * s) ** 0.6);
  const way = -(i % 2 ? -1 : 1) * Math.sin(a);
  const sits = 1 - soft(age, 0, 9) * (1 - soft(age, flight - 9, flight));
  const flown = Math.max(-1, Math.min(1, way * 5));
  return { x: around.x + around.rx * out * Math.cos(a), y: around.y + around.ry * out * Math.sin(a), flap: age * 0.62 + i, look: mix(flown, rests, 1 - soft(age, 0, 14) * (1 - soft(age, flight - 14, flight))), sits, k: 1 };
});
