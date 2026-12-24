import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Milk in coffee.
 * - The big cup: whisks turn the coffee as a solid in the middle, while it sticks to the wall. A drop of milk is only carried
 *   along: each of its points turns by the angle its own radius has turned, so a round drop is drawn out into a spiral band,
 *   the longer the finer. Afterwards friction takes the speed away: it falls by the same share in every second.
 * - The two small cups: poured foam does not mix, it pushes away what already floats there. A round pour of radius r at c moves
 *   a point p to c + (p - c) * sqrt(1 + r² / |p - c|²): every area stays the same. The last pull through the picture drags the
 *   surface along a line, less and less to both sides. A leaf and a heart come out of these two rules alone.
 */
type Point = readonly [number, number];
const TAU = Math.PI * 2;

export const WHISK_ON = 62;
const TURNS = 1.9;
/** Angle the middle of the coffee has turned: started in 24 frames, driven until 130, then slowing down. */
export const whiskAt = (t: number) => {
  const a = Math.max(0, t - WHISK_ON);
  const [up, drive, slow] = [24, 68, 46];
  const speed = (TURNS * TAU) / (up / 2 + (drive - up) + slow);
  if (a < up) return (speed * a * a) / (2 * up);
  if (a < drive) return speed * (up / 2 + a - up);
  return speed * (up / 2 + drive - up + slow * (1 - Math.exp(-(a - drive) / slow)));
};
/** Share of that angle at radius `r` (wall = 1): still at the wall, a little behind in the very middle. */
const shareAt = (r: number) => (1 - Math.max(0, (r - 0.5) / 0.5) ** 1.6) * (0.82 + 0.18 * Math.min(1, r / 0.5));
export const DROPS = range(7).map((i) => ({ at: 16 + i * 6, r: [0.72, 0.6, 0.76, 0.62, 0.78, 0.58, 0.7][i], angle: (i * 2.4 + 0.7) % TAU, size: [0.23, 0.2, 0.18, 0.24, 0.17, 0.21, 0.16][i] }));
/** The edge of milk drop `i` at time `t`, on a cup of radius 1: it spreads like every poured liquid, then the flow draws it out. */
export const milkBand = (i: number, t: number): Point[] => {
  const { at, r, angle, size } = DROPS[i];
  const wide = size * Math.min(1, Math.cbrt(Math.max(0, t - at) / 30));
  if (wide <= 0) return [];
  const turned = whiskAt(t);
  const steps = 8 + Math.round(Math.min(1, turned / 8) * 52);
  const [from, to] = [r - wide, Math.min(0.985, r + wide)];
  const edge = (side: number) => range(steps + 1).map((n): Point => {
    const q = mix(from, to, (1 - Math.cos((n / steps) * Math.PI)) / 2);
    const half = Math.sqrt(Math.max(0, wide * wide - (q - r) ** 2)) / q;
    const a = angle + side * half + turned * shareAt(q);
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
  return [...edge(1), ...edge(-1).reverse()];
};
/** How far milk and coffee have become one drink. */
export const mixedAt = (t: number) => 1 - Math.exp(-Math.max(0, t - WHISK_ON - 10) / 90);

/** One pour: where, how big, white foam or the brown that is drawn in between two waves of the jug. */
type Pour = { x: number; y: number; r: number; isMilk: boolean };
/** Leaf: the jug swings from side to side while it goes back. Heart: it stays, ring grows in ring. */
const LEAF: Pour[] = range(9).flatMap((i) => { const side = i % 2 ? 1 : -1; const y = mix(0.34, -0.5, i / 8); const big = mix(0.27, 0.13, i / 8); return [{ x: side * 0.13, y, r: big, isMilk: true }, { x: -side * 0.05, y: y - 0.02, r: big * 0.5, isMilk: false }]; });
const HEART: Pour[] = range(5).flatMap((i) => [{ x: 0, y: 0.05, r: i === 4 ? 0.26 : 0.29 - i * 0.012, isMilk: true }, ...(i < 4 ? [{ x: 0, y: 0.05, r: 0.15, isMilk: false }] : [])]);
export type Art = "leaf" | "heart";
const POURS: Record<Art, Pour[]> = { leaf: LEAF, heart: HEART };
export const POUR_START: Record<Art, number> = { leaf: 34, heart: 74 };
export const POUR_LONG = 108; // frames of pouring
export const PULL_LONG = 20; // frames of the last pull
/** What floats in the cup at time `t`, on a cup of radius 1, bottom first; and where the milk falls just now. */
export const artAt = (art: Art, t: number) => {
  const pours = POURS[art];
  const age = t - POUR_START[art];
  const done = Math.min(pours.length, (Math.max(0, age) / POUR_LONG) * pours.length);
  const shapes: { points: [number, number][]; isMilk: boolean }[] = [];
  pours.slice(0, Math.ceil(done)).forEach(({ x, y, r, isMilk }, n) => {
    const now = r * Math.sqrt(Math.min(1, done - n)); // equal flow: the area grows evenly
    for (const { points } of shapes) for (const p of points) { const [dx, dy] = [p[0] - x, p[1] - y]; const k = Math.sqrt(1 + (now * now) / Math.max(1e-6, dx * dx + dy * dy)); p[0] = x + dx * k; p[1] = y + dy * k; }
    shapes.push({ isMilk, points: range(64).map((i) => { const a = (i / 64) * TAU + Math.PI / 2; return [x + Math.cos(a) * now, y + Math.sin(a) * now]; }) });
  });
  const pull = EASE.inOut(ramp(age, POUR_LONG + 4, POUR_LONG + 4 + PULL_LONG));
  const [deep, wide] = art === "leaf" ? [-0.34, 0.07] : [0.42, 0.13];
  if (pull > 0) for (const { points } of shapes) for (const p of points) p[1] += deep * pull * Math.exp(-Math.abs(p[0]) / wide);
  const n = Math.min(pours.length - 1, Math.floor(done));
  const next = pours[Math.min(pours.length - 1, n + 1)];
  const k = EASE.inOut(done - n);
  const isPull = age > POUR_LONG + 4;
  const [px, py] = isPull ? [0, art === "leaf" ? mix(-0.6, 0.55, 1 - pull) : mix(-0.62, 0.7, pull)] : [mix(pours[n].x, next.x, k), mix(pours[n].y, next.y, k)];
  return { shapes, spot: [px, py] as const, isPouring: age > 0 && age < POUR_LONG + 4 + PULL_LONG, flow: isPull ? 0.4 : 1, poured: ramp(age, 0, POUR_LONG), age };
};
/** The jug leans over to its pour, more and more as it gets empty, and swings back upright at the end. */
export const jugAt = (art: Art, t: number) => {
  const age = t - POUR_START[art];
  const end = POUR_LONG + 4 + PULL_LONG;
  const lean = EASE.inOut(ramp(age, -20, 0)) * mix(48, 74, ramp(age, 0, POUR_LONG));
  const back = 1 - EASE.inOut(ramp(age, end, end + 20));
  return { lean: lean * back, near: EASE.inOut(ramp(age, -26, -4)) * back };
};
/** Bubbles of foam that collect at the wall. */
export const BUBBLES = range(46).map((i) => { const a = pick(i, "mba") * TAU; const r = mix(0.9, 0.975, pick(i, "mbr")); return { a, r, size: mix(0.006, 0.02, pick(i, "mbs") ** 2) }; });
