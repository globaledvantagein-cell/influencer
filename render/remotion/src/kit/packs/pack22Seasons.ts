import { mix, pick, range } from "../vfxTools";
import { type Page, type Spot, springAt } from "./pack15Page";
import { soft } from "./packTiming";

/**
 * The year as a round world with four quarters: spring, summer, autumn, winter.
 *  - The world is heavy. It starts to turn slowly, turns by a quarter, comes to rest as slowly, stands still while its season
 *    is on top, and turns on again, for ever.
 *  - Whatever stands on it leans back when the world speeds up and forward when it brakes: lean = -(change of speed).
 *  - The arch over the object changes from the right to the left while the world turns.
 *  - Petals, leaves and flakes fall with the end speed of their kind and swing from side to side on the way.
 */
const [TURN, STEP] = [84, 122]; // ticks of one quarter turn, ticks from one start to the next
const START = 40; // rest of the first spring before the pattern begins
/** Quarters turned so far: 0 = spring on top, 1 = summer, ... 4 = spring again. Speed and push both start and end at nothing. */
export const yearAt = (t: number) => {
  const time = Math.max(0, t - START - 12);
  const n = Math.floor(time / STEP);
  const p = Math.min(1, (time - n * STEP) / TURN);
  return n + p * p * p * (10 - 15 * p + 6 * p * p);
};
/** 1 while the world rests, 0 while it turns: what is written on it can only be read at rest. */
export const calmAt = (t: number) => 1 - soft(Math.abs(yearAt(t + 1) - yearAt(t - 1)) / 2, 0.001, 0.013);
export const leanAt = (t: number) => 2400 * (yearAt(t + 1) - 2 * yearAt(t) + yearAt(t - 1)) - 40 * (yearAt(t + 1) - yearAt(t - 1)) * 0.5;
/** Season of one place of the arch, `s` = 0 at the right foot ... 1 at the left foot: whole number, and how far the change to the next is. */
export const placeSeason = (t: number, s: number) => {
  const time = t - START - 18 - s * 44;
  const n = Math.max(0, Math.floor(time / STEP) + 1);
  return { season: time < 0 ? 0 : n, age: time < 0 ? 99 : time - (n - 1) * STEP };
};

/** How much of season `kind` (0 spring ... 3 winter) is there at one place of the arch: it grows softly, the one before it shrinks away. */
export const shareAt = (t: number, s: number, kind: number) => {
  const { season, age } = placeSeason(t, s);
  if (season === 0) return kind === 0 ? 1 : 0;
  return season % 4 === kind ? springAt(age - 12, 0.12) : (season + 3) % 4 === kind ? 1 - soft(age, 0, 22) : 0;
};

/* ---------------------------------------------------------------- where the worlds stand */
export type World = { x: number; y: number; k: number; tilt: number; from: number; to: number }; // from, to: angles between which the ground is inside the picture
export const R = 250; // radius of the ground in units of the world itself
/** A Short has one big world below the words, a wide picture one in each lower corner. */
export const worldsOf = ({ floor, isShort }: Page): World[] => {
  if (isShort) return [{ x: 0, y: 140, k: 1, tilt: 0, from: -0.92, to: 0.92 }];
  // beside short words the worlds may stand high, otherwise only the strip under the words is free
  const high = floor.half - floor.words > 170 ? 130 : floor.high;
  const r = Math.min(168, high * 1.32);
  const cap = high - 6 - 80 * (r / R); // what of the world looks out, below the things that stand on it
  const [near, far] = [0.62, Math.acos(1 - cap / r) + 0.14];
  return [-1, 1].map((side) => ({ x: side * (floor.half - r * 0.55), y: r - cap, k: r / R, tilt: -side * 0.18, from: side < 0 ? -near : -far, to: side < 0 ? far : near }));
};

/* ---------------------------------------------------------------- the arch */
export type Twig = { x: number; y: number; out: Spot; s: number; long: number; seed: number };
/** The arch stands in two pots beside the object; `room` = highest place it may reach. */
export const archOf = (top: number, wide: number) => {
  const [foot, ry] = [176, 104 - top];
  const at = (s: number): Spot => {
    const a = mix(-0.62, Math.PI + 0.62, s);
    const y = 104 - ry * Math.sin(a);
    return [100 + wide * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8, Math.min(foot, y)];
  };
  const way = range(61).map((i) => at(i / 60));
  const twigs = range(46).map((i): Twig => {
    const s = (i + 0.5) / 46;
    const [[x, y], [x0, y0], [x1, y1]] = [at(s), at(s - 0.01), at(s + 0.01)];
    const far = Math.hypot(x1 - x0, y1 - y0) || 1;
    const side = i % 2 ? 1 : -1;
    const lean = 0.5 * (pick(i, "twig-lean") - 0.5);
    const [nx, ny] = [((y1 - y0) / far) * side, (-(x1 - x0) / far) * side];
    return { x, y, out: [nx + lean * ny, ny - lean * nx], s, long: mix(8, 13, pick(i, "twig-long")), seed: i };
  });
  return { way, twigs };
};

/* ---------------------------------------------------------------- weather */
export type Flake = { x: number; y: number; r: number; turn: number; flip: number; tone: number };
/** End speed per frame, width of the swing, speed of the swing: cherry petal, (summer has none), leaf, snow. */
const FALLS = [{ v: 0.82, swing: 11, rate: 0.054 }, { v: 0, swing: 0, rate: 0 }, { v: 1.15, swing: 17, rate: 0.056 }, { v: 0.68, swing: 7, rate: 0.034 }];
/** What falls in `season` over a field; the air is full of it at once, `strong` (0 ... 1) lets it grow and shrink. */
export const fallAt = (season: 0 | 2 | 3, t: number, strong: number, count: number, field: { left: number; right: number; top: number; bottom: number }): Flake[] => {
  if (strong <= 0) return [];
  const { v, swing, rate } = FALLS[season];
  const round = (field.bottom - field.top) / v;
  return range(count).map((i) => {
    const time = t + ((i + pick(i, `fall-at-${season}`)) / count) * round;
    const turns = Math.floor(time / round);
    const y = (time - turns * round) * v;
    const own = pick(i * 7 + turns, `fall-${season}`);
    const wave = time * rate + own * 6.3;
    const x = mix(field.left, field.right, pick(i * 13 + turns, `fall-x-${season}`)) + swing * Math.sin(wave) + y * 0.05;
    return { x, y: field.top + y - swing * 0.16 * Math.cos(2 * wave), r: mix(0.75, 1.25, own) * strong, turn: 40 * Math.cos(wave) + own * 360, flip: Math.sqrt(0.14 + 0.86 * Math.cos(wave * 0.9) ** 2), tone: i % 3 };
  });
};
/** Ticks in which season `n` (0 = first spring) rules the weather. */
const seasonSpan = (n: number) => ({ from: n === 0 ? 4 : START + 12 + (n - 1) * STEP + 22, to: START + 12 + n * STEP + 6 });
export const isSeen = (t: number, n: number) => { const { from, to } = seasonSpan(n); return soft(t, from, from + 36) * (1 - soft(t, to, to + 40)); };
