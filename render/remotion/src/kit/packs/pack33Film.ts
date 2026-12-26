import { BANDS } from "../bubbleMotion";
import { pick, range } from "../vfxTools";
import { clamp01, n2, type P2, type P3, TAU } from "./pack33Page";
import { blend, nudge, soften } from "./softMotion";

/**
 * A soap bubble that thins out and tears, in slow motion. Its colours are those of a water film of the thickness it has there
 * (BANDS, worked out from the wavelengths): the liquid runs down, so the top gets gold, white and at last colourless; there the hole
 * opens. Its edge runs round the ball at an even speed (Taylor and Culick: surface tension against the mass it collects), throws
 * off threads and drops along the skin, and the air soon brakes them. Units: the ball has the radius 1 round 0 0, y runs down.
 */
export const TEAR = 30; // ticks the hole needs to run round the ball
const AXIS: P3 = (() => { const v: P3 = [0.3, -0.86, 0.42]; const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })(); // where it opens: high up, a little towards us
const E1: P3 = (() => { const v: P3 = [AXIS[1], -AXIS[0], 0]; const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l, 0]; })();
const E2: P3 = [AXIS[1] * E1[2] - AXIS[2] * E1[1], AXIS[2] * E1[0] - AXIS[0] * E1[2], AXIS[0] * E1[1] - AXIS[1] * E1[0]];
/** Half the opening angle of the hole: softly begun, then even. */
export const holeAt = (age: number) => { const p = clamp01(age / TEAR); return Math.PI * 1.04 * (p < 0.16 ? (p * p) / 0.32 : p - 0.08) / 0.92; };
const onBall = (hole: number, turn: number): P3 => { const [c, s, a, b] = [Math.cos(hole), Math.sin(hole), Math.cos(turn), Math.sin(turn)]; return [AXIS[0] * c + (E1[0] * a + E2[0] * b) * s, AXIS[1] * c + (E1[1] * a + E2[1] * b) * s, AXIS[2] * c + (E1[2] * a + E2[2] * b) * s]; };

/** How far the skin is from round in a direction: slow swings in two and three waves, more just before it tears. */
export const swingOf = (t: number, seed: number, lively = 1) => {
  const [a, b, c] = [0.017 * Math.sin(t / 11 + seed), 0.01 * Math.sin(t / 8.3 + seed * 2), 0.007 * Math.sin(t / 6.1 + seed * 3)].map((v) => v * lively);
  return (x: number, y: number) => { const d = Math.atan2(y, x); return 1 + a * Math.cos(2 * d + 0.4) + b * Math.cos(3 * d + t / 40) + c * Math.cos(4 * d - t / 30); };
};
/** The thinnest film is nearly invisible; pale here, so that it does not look like dirt. */
const TONES = BANDS.map(({ from, colour }) => (from < 128 ? blend(colour, "#F2F7FF", 0.85 - from / 420) : colour));
const COLUMNS = range(27).map((i) => -Math.cos((i / 26) * Math.PI));
const ROWS = 34;
export type Film = { bands: { d: string; colour: string }[]; edge: string; rim: string; behind: string };
/** The skin as coloured bands. `thin` 0 to 1 = how much of the liquid has run down, `age` = ticks since the hole opened (below 0: none). */
export const filmOf = (t: number, thin: number, age: number, seed: number, lively = 1): Film => {
  const swing = swingOf(t, seed, lively);
  const at = (x: number, y: number) => { const k = swing(x, y); return `${n2(x * k * 100)} ${n2(y * k * 100)}`; };
  const hole = age > 0 ? holeAt(age) : 0;
  const cut = Math.cos(hole);
  const thick = 900 * Math.exp(-1.2 * thin);
  const lines: P2[][] = BANDS.map(() => []);
  const tops: P2[] = [];
  for (const u of COLUMNS) {
    const high = Math.sqrt(Math.max(0, 1 - u * u));
    let top = -high;
    if (hole > 0) {
      const wavy = 0.05 * Math.sin(u * 17 + seed + t / 9) * clamp01(hole * 1.6) + 0.03 * Math.sin(u * 31 + seed * 2);
      for (let i = 0; i <= 40; i++) { // from below upwards: the first place the hole has reached
        const v = high * (1 - i / 20);
        const f = u * AXIS[0] + v * AXIS[1] + Math.sqrt(Math.max(0, 1 - u * u - v * v)) * AXIS[2];
        if (f > cut + wavy * 0.5) { top = i ? v + (high / 20) * 0.5 : high; break; }
      }
    }
    tops.push([u, top]);
    let [k, before, last] = [1, 0, -high];
    lines[0].push([u, top]);
    for (let j = 0; j <= ROWS && k < BANDS.length; j++) {
      const v = -high + (2 * high * j) / ROWS;
      const stir = 0.05 * Math.sin(u * 3.1 + t / 17 + v * 2.2 + seed) + 0.032 * Math.sin(u * 5.7 - t / 23 + v * 4.3 + seed * 2) + 0.018 * Math.sin(u * 10 + t / 13);
      const slant = Math.sqrt(1 - Math.min(1, u * u + v * v) / 1.769);
      const h = Math.max(before, thick * (0.1 + clamp01((v + 1) / 2 + stir)) * (0.55 + 0.45 * slant));
      while (k < BANDS.length && h >= BANDS[k].from) { lines[k].push([u, Math.max(top, last + ((v - last) * (BANDS[k].from - before)) / Math.max(1e-6, h - before))]); k++; }
      [before, last] = [h, v];
    }
    while (k < BANDS.length) lines[k++].push([u, Math.max(top, high)]);
  }
  const bottom: P2[] = COLUMNS.map((u, i) => [u, Math.max(tops[i][1], Math.sqrt(Math.max(0, 1 - u * u)))]);
  const bands = BANDS.flatMap((_, k) => {
    const [upper, lower] = [lines[k], lines[k + 1] ?? bottom];
    if (!upper.some(([, y], i) => lower[i][1] - y > 0.004)) return [];
    return [{ d: `M${[...upper, ...[...lower].reverse()].map(([x, y]) => at(x, y)).join("L")}Z`, colour: TONES[k] }];
  });
  // the outline of what is left, and the edge of the hole in front and behind
  const round = range(73).map((i): P2 => [Math.cos((i / 72) * TAU), Math.sin((i / 72) * TAU)]);
  let [edge, isGoing] = ["", false];
  for (const [x, y] of round) { const isLeft = hole === 0 || x * AXIS[0] + y * AXIS[1] < cut; edge += isLeft ? `${isGoing ? "L" : "M"}${at(x, y)}` : ""; isGoing = isLeft; }
  let [rim, behind, was] = ["", "", 0];
  if (hole > 0.02 && hole < Math.PI) for (let i = 0; i <= 150; i++) {
    const wild = 0.045 * Math.sin((i / 150) * TAU * 11 + seed) * Math.min(1, hole);
    const [x, y, z] = onBall(Math.min(Math.PI, hole + wild), (i / 150) * TAU);
    const side = z >= 0 ? 1 : -1;
    const step = `${was === side ? "L" : "M"}${at(x, y)}`;
    if (side > 0) rim += step; else behind += step;
    was = side;
  }
  return { bands, edge, rim, behind };
};

export type Drop = { x: number; y: number; r: number; tone: number; see: number };
/** Drops torn off the edge of the hole. `ground` = where they land, `ceiling` = above it they melt away; in units of the radius. */
export const dropsAt = (age: number, count: number, ground: number, ceiling: number, seed: string): Drop[] => {
  if (age <= 0) return [];
  return range(count).flatMap((i) => {
    const born = TEAR * (0.1 + 0.86 * (0.5 - Math.sin(Math.asin(1 - 2 * pick(i, `${seed}h`)) / 3)));
    const q = age - born;
    if (q <= 0 || q > 130) return [];
    const [hole, turn] = [holeAt(born), pick(i, `${seed}t`) * TAU];
    const [a, b] = [onBall(hole, turn), onBall(hole + 0.05, turn)];
    const [along, off] = [0.35 + 0.75 * pick(i, `${seed}v`) ** 2, 0.1 + 0.4 * pick(i, `${seed}n`)];
    const size = 0.008 + 0.034 * pick(i, `${seed}r`) ** 3;
    const drag = 7 + 260 * size;
    const go = 1 - Math.exp(-q / drag);
    const x = a[0] + ((b[0] - a[0]) / 0.05 * along * 0.55 + a[0] * off) * go;
    const y = a[1] + ((b[1] - a[1]) / 0.05 * along * 0.55 + a[1] * off) * go + 0.0011 * drag * (q - drag * go) * (0.4 + size * 12);
    const see = soften(q / 5) * (1 - soften((q - 60 - 45 * pick(i, `${seed}e`)) / 30)) * soften((y - ceiling) / 0.16);
    if (y > ground || see <= 0) return [];
    return [{ x, y, r: size * (0.4 + 0.6 * soften(q / 7)), tone: i % 4, see }];
  });
};
/** The last shiver before it tears. */
export const shiverAt = (t: number, burst: number) => 1 + 1.5 * nudge(t - burst + 34, 26);
