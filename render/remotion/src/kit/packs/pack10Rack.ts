import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import type { Page } from "./pack10Page";

/**
 * A server rack, in the units of pack10Page.ts.
 * - Every unit is 482.6 mm wide and a multiple of 44.45 mm high ("1 U"): at 210 wide one U is 19.3 high.
 * - It rolls in on castors and is slowed by the same friction all the time: way = v² / 2a, so it eases out as a parabola,
 *   and the load on top leans on for a moment when it stands.
 * - Lamps of a disk flicker in bursts, as work comes in: short on, uneven pauses. Fans run up with 1 - exp(-t / 14).
 * - One disk of a storage unit may fail without a break in service: it is pulled out, a new one is pushed in and filled
 *   again from the others.
 */
export const WIDE = 210;
export const U = 19.3;
export const TIME = { rolls: 0, stands: 24, units: 24, plug: 58, power: 66, cable: 82, online: 112, fails: 138, out: 152, fresh: 168, whole: 206 };
export type UnitKind = "patch" | "switch" | "storage" | "server" | "blade" | "power";
export type Unit = { kind: UnitKind; y: number; high: number; born: number; wakes: number; seed: number };
export type Rack = { x: number; y: number; k: number; units: Unit[]; high: number; from: 1 | -1; hasCat: boolean };
export type Spot = readonly [x: number, y: number];
export type Cable = { points: Spot[]; ways: number[]; long: number; born: number; color: string; dark: string; ends: 1 | -1 };

const HIGH: Record<UnitKind, number> = { patch: 1, switch: 1, storage: 2, server: 1, blade: 2, power: 2 };
const unitsOf = (kinds: UnitKind[], seed: number): Unit[] => {
  let y = 0;
  return kinds.map((kind, i) => { const unit = { kind, y: y * U, high: HIGH[kind] * U, born: TIME.units + seed * 3 + i * 5, wakes: TIME.power + (kinds.length - i) * 4 + seed * 3, seed: seed * 10 + i }; y += HIGH[kind]; return unit; });
};
/** Corners become quarter circles; the way along the cable is kept for every point, so that its end can be led along it. */
const cableOf = (corners: Spot[], r: number, born: number, color: string, dark: string, ends: 1 | -1): Cable => {
  const points: Spot[] = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]];
    const cut = (to: Spot): Spot => { const far = Math.hypot(to[0] - b[0], to[1] - b[1]) || 1; const k = Math.min(r, far * 0.49) / far; return [mix(b[0], to[0], k), mix(b[1], to[1], k)]; };
    const [p, q] = [cut(a), cut(c)];
    const last = points[points.length - 1];
    const steps = Math.max(1, Math.round(Math.hypot(p[0] - last[0], p[1] - last[1]) / 12));
    range(steps).forEach((s) => points.push([mix(last[0], p[0], (s + 1) / steps), mix(last[1], p[1], (s + 1) / steps)]));
    range(6).forEach((s) => { const k = (s + 1) / 6; points.push([(1 - k) ** 2 * p[0] + 2 * k * (1 - k) * b[0] + k * k * q[0], (1 - k) ** 2 * p[1] + 2 * k * (1 - k) * b[1] + k * k * q[1]]); });
  }
  points.push(corners[corners.length - 1]);
  const ways = [0];
  for (let i = 1; i < points.length; i++) ways.push(ways[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, ways, long: ways[ways.length - 1], born, color, dark, ends };
};
/** How much of a cable is laid, and where its plug is: position and direction. The last bit is a push into the socket. */
export const laidAt = (cable: Cable, t: number) => {
  const PUSH = 12;
  const long = (cable.long - PUSH) * EASE.inOut(ramp(t, cable.born, cable.born + 24)) + PUSH * EASE.in(ramp(t, cable.born + 27, cable.born + 31));
  const i = Math.max(1, cable.ways.findIndex((way) => way >= long - 1e-6));
  const [a, b] = [cable.points[i - 1], cable.points[i]];
  const k = (long - cable.ways[i - 1]) / (cable.ways[i] - cable.ways[i - 1] || 1);
  return { long, x: mix(a[0], b[0], k), y: mix(a[1], b[1], k), turn: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
};
export const PLUGGED = 31; // frames after a cable is born

/** A mains lead: a fixed way (path) and the loose bend with the plug at its end. */
export type Lead = { way: string; bend: [Spot, Spot, Spot]; socket: Spot };
type Scene = { racks: Rack[]; cables: Cable[]; leads: Lead[]; strip: Spot | null };
const scenes: Record<string, Scene> = {};
export const sceneOf = (page: Page): Scene => (scenes[`${page.isShort}${page.k}${page.top}`] ??= build(page));
const COLORS: [string, string][] = [["#1F6FEB", "#1148A5"], ["#FFC53D", "#B07A00"], ["#22A05A", "#0F6B39"], ["#DD1F26", "#8F1218"]];
const build = (page: Page): Scene => {
  const { isShort, k } = page;
  const router = page.y(193);
  const reach = 72 * k; // half the width of the router under the object
  if (isShort) {
    const units = unitsOf(["patch", "switch", "storage", "server", "power"], 0);
    const rack: Rack = { x: 2, y: 360, k: 0.91, units, high: 7 * U, from: 1, hasCat: true };
    const port = rack.y + U * 1.5 * rack.k;
    const cables = [0, 1, 2, 3].map((i) => {
      const side = i % 2 ? 1 : -1;
      const row = i >> 1;
      const margin = side < 0 ? -62 - row * 7 : 262 + row * 7;
      const y = router + (row ? 4.5 : -2.5);
      return cableOf([[side < 0 ? 22 + row * 12 : 178 - row * 12, port], [side < 0 ? 22 + row * 12 : 178 - row * 12, port + 9 - row * 3], [margin, port + 9 - row * 3], [margin, y], [100 + side * reach, y]], 12, TIME.cable + i * 5, ...COLORS[i], side);
    });
    return { racks: [rack], cables, leads: [{ way: "M-5 468", bend: [[-24, 478], [-38, 462], [-42, 454]], socket: [-50, 454] }], strip: null };
  }
  const racks: Rack[] = [-1, 1].map((side, i) => ({ x: side < 0 ? -300 : 356, y: 22, k: 0.6, units: unitsOf(i ? ["patch", "switch", "blade", "server", "storage", "server", "server", "blade", "power"] : ["patch", "switch", "storage", "server", "blade", "server", "server", "storage", "power"], i), high: 14 * U, from: side as 1 | -1, hasCat: side < 0 }));
  const cables = [0, 1, 2, 3].map((i) => {
    const side = i % 2 ? 1 : -1;
    const row = i >> 1;
    const rack = racks[i % 2];
    const x = side < 0 ? rack.x + (WIDE - 14 - row * 12) * rack.k : rack.x + (14 + row * 12) * rack.k;
    const y = router + (row ? 4.5 : -2.5);
    const port = rack.y + U * 1.5 * rack.k;
    const out = side < 0 ? rack.x + WIDE * rack.k + 26 + row * 8 : rack.x - 16 - row * 8;
    return cableOf([[x, port], [x, port + 6], [out, port + 6], [out, y], [100 + side * reach, y]], 9, TIME.cable + i * 5, ...COLORS[i], side);
  });
  return { racks, cables, strip: [100, 350], leads: [-1, 1].map((side): Lead => { const margin = side < 0 ? -322 : 522; const near = 100 + side * 150; return { way: `M${margin - side * 44} 190H${margin + side * 1}Q${margin} 190 ${margin} 202V336Q${margin} 350 ${margin - side * 14} 350H${near}`, bend: [[near - side * 16, 350], [100 + side * 116, 366], [100 + side * 84, 352]], socket: [100 + side * 82, 350] }; }) };
};

/** Where the rack is: from outside the page to its place with even braking; and how far its load leans. */
export const rollAt = (t: number) => {
  const left = 1 - ramp(t, TIME.rolls, TIME.stands);
  const age = t - TIME.stands;
  const lean = age < 0 ? -1.1 * Math.min(1, t / 4) : -1.1 * Math.exp(-age / 6) * Math.cos(age * 0.7);
  return { away: 330 * left * left, lean };
};
/** A unit is pushed in towards the page: 1 = still in front of it, 0 = in its place, with a small stop at the end. */
export const pushedAt = (age: number) => 1 - EASE.out(ramp(age, 0, 9));
/** One lamp for the work of a disk: 0 or 1, in bursts. */
export const worksAt = (seed: number, t: number) => {
  const slow = Math.sin(t * 0.045 + seed * 1.9) + Math.sin(t * 0.028 + seed * 3.7);
  return slow > -0.5 && Math.sin(t * mix(0.13, 0.19, pick(seed, "rkBeat")) + seed * 2.3) > 0.1 ? 1 : 0.25;
};
export const fanAt = (age: number) => (age <= 0 ? 0 : 0.7 * (age - 14 * (1 - Math.exp(-age / 14))));

/** The disk that fails: how far it stands out of the rack, where it goes, and how much of the new one is filled. */
export const swapAt = (t: number) => {
  const out = EASE.inOut(ramp(t, TIME.out - 8, TIME.out));
  const falls = Math.max(0, t - TIME.out);
  const back = pushedAt(t - TIME.fresh);
  const isOld = t < TIME.fresh;
  return { isOld, isFailing: t >= TIME.fails && t < TIME.whole, front: isOld ? out : back, dx: isOld ? falls * 1.6 : 0, dy: isOld ? 0.55 * falls * falls - falls * 2.2 : 0, turn: isOld ? falls * 3.2 : 0, filled: ramp(t, TIME.fresh + 9, TIME.whole) };
};
/** The cat on the warm top: it breathes 24 times a minute, its tail swings slowly, and one eye opens at the alarm. */
export const catAt = (t: number) => ({
  breath: Math.sin((t / 75) * Math.PI * 2),
  tail: Math.sin(t * 0.07) * 9 + Math.sin(t * 0.17) * 3,
  eye: ramp(t, TIME.fails + 6, TIME.fails + 12) * (1 - ramp(t, TIME.fails + 46, TIME.fails + 54)),
  ear: Math.max(0, Math.sin((t - 40) * 0.5)) * (t % 97 > 84 ? 1 : 0) * 16,
});
