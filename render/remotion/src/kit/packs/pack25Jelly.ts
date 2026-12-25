import { mix, pick, range } from "../vfxTools";
import type { P } from "./pack25Tide";
import { soft } from "./packTiming";

/**
 * Jellyfish that swim by pushing water out, and a light that goes from one to the next. Time in frames, 1 = half the width of a bell.
 *  - One beat: the bell closes in a third of the time and opens slowly. It glides up while it closes, loses that speed in the
 *    water again, then it sinks a little until the next beat.
 *  - Arms and tentacles have no strength of their own: every part passes the place where the part above it was a moment ago, so
 *    the beats run down along them as waves.
 *  - The light spreads like a word: a jellyfish lights up when the ring of light of the last one reaches it.
 */
export type Swim = { x: number; from: number; to: number; r: number; beat: number; at: number; sway: number; seed: number; settle?: number };
const SLOW = 1.35; // slow motion: every beat takes a third longer than in the sea
const phaseOf = (s: Swim, t: number) => (((t + s.at) / (s.beat * SLOW)) % 1 + 1) % 1;
/** 0 = open .. 1 = closed. */
export const closedAt = (s: Swim, t: number) => { const p = phaseOf(s, t); return p < 0.32 ? Math.sin((p / 0.32) * (Math.PI / 2)) ** 2 : ((1 + Math.cos(((p - 0.32) / 0.68) * Math.PI)) / 2) ** 1.1; };
export const bodyAt = (s: Swim, t: number): { x: number; y: number; tilt: number } => {
  const p = phaseOf(s, t);
  const glide = (x: number) => 1 - (1 + 7 * x) * Math.exp(-7 * x);
  const shot = glide(p) / glide(1) - p;
  const late = Math.max(0, t) / (s.settle ?? 90);
  const come = 1 - (1 + 1.8 * late) * Math.exp(-1.8 * late);
  const way = t / 58 + s.seed * 2.1;
  return { x: s.x + s.sway * Math.sin(way), y: mix(s.from, s.to, come) - shot * s.r * 0.62, tilt: 9 * Math.cos(way) + 3 * Math.sin(way * 2.3) };
};
export const widthOf = (c: number) => 1 - 0.23 * c;
export const heightOf = (c: number) => 0.8 + 0.2 * c;
/** A line that hangs from the edge of the bell at `side` (-1 .. 1), `long` bells long, as points round the place of the bell now. */
export const trailAt = (s: Swim, t: number, side: number, long: number, seed: number, n = 12): P[] => {
  const now = bodyAt(s, t);
  return range(n + 1).map((j): P => {
    const k = j / n;
    const past = t - k * long * 11;
    const then = bodyAt(s, past);
    const wide = widthOf(closedAt(s, past));
    const lean = (then.tilt * Math.PI) / 180;
    const wave = 0.09 * k * Math.sin(k * long * 2.6 - t * 0.11 + seed * 5);
    return [((then.x - now.x) * 1.5) / s.r + side * wide * (1 - 0.34 * k) + wave - Math.sin(lean) * k * long * 0.5, k * long * (1 - 0.1 * closedAt(s, past)) + ((then.y - now.y) / s.r) * 0.55 * Math.sin(k * Math.PI)];
  });
};
/** A frilled mouth arm: a ribbon with ruffles that get finer to its end. */
export const armAt = (s: Swim, t: number, side: number, long: number, seed: number) => {
  const mid = trailAt(s, t, side, long, seed, 18);
  const edge = (e: 1 | -1) => mid.map(([x, y], j): P => { const k = j / 18; const fat = 0.17 * (1 - k * 0.8) * (1 + 0.55 * Math.sin(j * 2.35 * e + t * 0.1 + seed * 3)); return [x + e * fat, y + 0.03 * Math.sin(j * 2.1 + e)]; });
  return { ring: [...edge(1), ...edge(-1).reverse()], mid };
};
/** The bell from the side, seen a little from above: dome, then the lobes of its edge back along the near rim. */
export const bellOf = (c: number, lobes: number) => {
  const [w, h] = [widthOf(c), heightOf(c)];
  const rim = 0.17 + 0.05 * c;
  const dome = range(25).map((i): P => { const a = Math.PI * (1 - i / 24); return [w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.86, -h * Math.sin(a) ** 0.94]; });
  const edge = range(lobes * 4 + 1).map((i): P => { const a = (i / (lobes * 4)) * Math.PI; return [w * Math.cos(a), rim * Math.sin(a) + 0.055 * Math.abs(Math.sin((i / 4) * Math.PI)) ** 0.7]; });
  /** a place on the dome: `u` -1 .. 1 from side to side, `v` 0 top .. 1 edge */
  const on = (u: number, v: number): P => { const a = v * (Math.PI / 2); return [w * Math.sin(u * 1.5) * Math.sin(a) ** 0.9, -h * Math.cos(a) + rim * Math.cos(u * 1.5) * v ** 3]; };
  return { w, h, rim, dome, edge, on };
};

/** The light of the deep. Order and moment in which the jellyfish light up; the last one is behind the object. */
export const FIRST = 52;
export const HERO = 168;
/** The lamp of the big fish, and an eye that shuts softly now and then. */
export const blinkAt = (t: number) => { const s = ((t % 96) + 96) % 96; return 1 - 0.9 * soft(s, 0, 6) * (1 - soft(s, 7, 14)); };
export const litTimes = (all: readonly Swim[], speed: number) => { // speed of the ring of light in pixels per frame
  const times = all.map(() => Infinity);
  times[0] = FIRST;
  const open = new Set(range(all.length));
  while (open.size) {
    const i = [...open].reduce((a, b) => (times[a] <= times[b] ? a : b));
    open.delete(i);
    for (const j of open) times[j] = Math.min(times[j], times[i] + Math.hypot(all[i].x - all[j].x, all[i].to - all[j].to) / speed + 4);
  }
  return times;
};
/** Tiny animals that glow when something passes: place 0 .. 1 of the water, size, moment. */
export const PLANKTON = range(64).map((i) => ({ x: pick(i, "plx"), y: pick(i, "ply") ** 0.8, r: mix(1.4, 4.2, pick(i, "plr") ** 2), late: pick(i, "pll") * 70, drift: mix(0.1, 0.5, pick(i, "pld")) }));
