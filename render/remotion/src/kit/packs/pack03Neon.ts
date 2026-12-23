import { range } from "../vfxTools";

/**
 * The neon sign: its shape and its clock. Lengths on the object's 200 x 200 board (about 1.4 m wide, so 1 unit = 1 cm).
 *  - One glass tube, 15 mm thick, is bent into the outline of an arrow. Glass cannot be folded, so no corner is sharper
 *    than about its own thickness: the drawn outline is smoothed over 5 units.
 *  - The sign hangs 60 cm under its hooks: a pendulum of that length swings in 2 pi sqrt(0.6 / 9.81) = 1.55 s = 47 frames.
 *  - Glass is bent at about 800 degrees C: the end that is being bent glows orange and cools down behind it.
 *  - Switched on, cold gas lights up from both electrodes, sags once while the transformer finds its load, then stays.
 *  - Light bulbs warm up in about 0.1 s and cool down in about 0.25 s: the running light has a soft tail.
 */
export type Point = [number, number];
const LEFT = -44;
const RIGHT = 236;
const TOP = -6;
const BEND = 90;
const TUBE_OFF = 13; // from the middle of the arrow to the tube on each side

/** The way along the middle of the arrow, moved sideways by `off` (outside = positive), from the tail to the neck of the head. */
const arch = (off: number): Point[] => {
  const r = BEND + off;
  const bow = (cx: number, from: number) => range(23).map((i): Point => { const a = from + (i / 22) * (Math.PI / 2); return [cx + Math.cos(a) * r, TOP + BEND + Math.sin(a) * r]; });
  return [[LEFT - off, 196], ...bow(LEFT + BEND, Math.PI), ...bow(RIGHT - BEND, 1.5 * Math.PI), [RIGHT + off, 116]];
};
const lengthsOf = (line: Point[]) => { const out = [0]; for (let i = 1; i < line.length; i++) out.push(out[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return out; };
/** The same line with a point every `step` units. */
export const evenly = (line: Point[], step: number): Point[] => {
  const at = lengthsOf(line);
  const n = Math.max(2, Math.round(at[at.length - 1] / step));
  let k = 0;
  return range(n + 1).map((i) => {
    const want = (at[at.length - 1] * i) / n;
    while (k < line.length - 2 && at[k + 1] < want) k++;
    const f = (want - at[k]) / Math.max(1e-6, at[k + 1] - at[k]);
    return [line[k][0] + (line[k + 1][0] - line[k][0]) * f, line[k][1] + (line[k + 1][1] - line[k][1]) * f];
  });
};
const soften = (line: Point[], by: number, isClosed = false): Point[] => line.map((_, i) => {
  let [x, y, n] = [0, 0, 0];
  const reach = isClosed ? by : Math.min(by, i, line.length - 1 - i);
  for (let j = -reach; j <= reach; j++) { const p = line[(i + j + line.length) % line.length]; x += p[0]; y += p[1]; n++; }
  return [x / n, y / n];
});
const star = (cx: number, cy: number, r: number, turn: number): Point[] => {
  const tips = range(11).map((i): Point => { const a = ((i * 36 + turn - 90) * Math.PI) / 180; const far = i % 2 ? r * 0.46 : r; return [cx + Math.cos(a) * far, cy + Math.sin(a) * far]; });
  return soften(evenly(tips, 1.5).slice(0, -1), 1, true);
};
const FLAT = 0.04; // a point this near to the straight line between its neighbours cannot be seen and is left out
export const toPath = (line: Point[], isClosed = false) => {
  let d = "";
  let was = line[0];
  for (let i = 0; i < line.length; i++) {
    const [p, next] = [line[i], line[i + 1]];
    if (i && next) {
      const [dx, dy] = [next[0] - was[0], next[1] - was[1]];
      const long = Math.hypot(dx, dy);
      if (long > 1e-6 && Math.abs(dx * (p[1] - was[1]) - dy * (p[0] - was[0])) < FLAT * long && dx * (p[0] - was[0]) + dy * (p[1] - was[1]) > 0 && (next[0] - p[0]) * dx + (next[1] - p[1]) * dy > 0) continue;
    }
    d += `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    was = p;
  }
  return isClosed ? `${d}Z` : d;
};

const OUTLINE: Point[] = [[LEFT + 4, 188], [LEFT + TUBE_OFF, 200], ...arch(-TUBE_OFF).slice(1), [RIGHT - 31, 116], [RIGHT, 166], [RIGHT + 31, 116], ...[...arch(TUBE_OFF)].reverse().slice(0, -1), [LEFT - TUBE_OFF, 200], [LEFT - 4, 188]];
export type Tube = { line: Point[]; isClosed: boolean; color: string; hot: string; litAt: number };
/** The arrow first, then the stars; `litAt` = frame in which the gas starts to glow. */
export const TUBES: Tube[] = [
  { line: soften(evenly(OUTLINE, 2), 2), isClosed: false, color: "#FF2F3D", hot: "#FFD9CF", litAt: 49 },
  { line: star(-45, -4, 21, -10), isClosed: true, color: "#FFB81F", hot: "#FFF6D2", litAt: 72 },
  { line: star(229, -3, 16, 14), isClosed: true, color: "#2E8BFF", hot: "#DDF1FF", litAt: 80 },
  { line: star(259, 27, 10, -6), isClosed: true, color: "#FFB81F", hot: "#FFF6D2", litAt: 88 },
];
export const BULBS: Point[] = evenly([...arch(0).slice(0, -1), [RIGHT, 142]].map(([x, y], i): Point => [x, i ? y : 178]), 14.5);

const ease = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const SWITCH_AT = 46;
export const GROWN = 34;
/** The middle of the arrow as a path; the board and the tube grow along it, `headOf` = where the hot end is now. */
export const SPINE = evenly([...arch(0).slice(0, -1), [RIGHT, 186]].map(([x, y], i): Point => [x, i ? y : 212]), 3);
export const grownAt = (t: number) => { const k = Math.min(1, Math.max(0, t / GROWN)); return k * k * (3 - 2 * k); };
export const headOf = (grown: number) => SPINE[Math.min(SPINE.length - 1, Math.round(grown * (SPINE.length - 1)))];
/** Let go at the end of the bending: it sinks into its chains with a little bounce and swings until the swing has died out. */
export const hangAt = (t: number) => {
  const after = Math.max(0, t - GROWN);
  return { y: 3.2 * (1 - Math.exp(-after / 9) * (Math.cos(after * 0.5) + 0.22 * Math.sin(after * 0.5))), turn: 1.1 * Math.exp(-after / 62) * Math.sin((after / 47) * 2 * Math.PI) + 0.16 * Math.sin(after / 37) };
};
/** Stars are clipped on one after the other: a pop with one overshoot. */
export const starAt = (i: number, t: number) => { const age = t - 26 - i * 5; return age <= 0 ? 0 : 1 - Math.exp(-age / 3.2) * Math.cos(age * 0.55); };
/** Handle of the switch: 0 = off, 1 = on. It is pulled faster and faster and knocks against its stop. */
export const switchAt = (t: number) => { const k = Math.min(1, Math.max(0, (t - SWITCH_AT + 8) / 8)); return k < 1 ? k * k : 1 - 0.09 * Math.exp(-(t - SWITCH_AT) / 4) * Math.abs(Math.sin((t - SWITCH_AT) * 0.9)); };
/** How much of the tube glows (0..1, from both ends) and how bright. */
export const glowAt = (tube: Tube, t: number) => {
  const age = t - tube.litAt;
  if (age <= 0) return { filled: 0, bright: 0 };
  const sag = 0.45 * Math.exp(-(((age - 13) / 3.4) ** 2));
  return { filled: ease(age / 14), bright: age > 30 ? 1 : Math.min(1, age / 7) * (1 - sag) };
};
const WAVE = 46; // frames between two runs of the running light
/** Brightness of bulb `i`: they come on one after the other from the tail to the head, later light keeps running that way. */
export const bulbAt = (i: number, t: number) => {
  const age = t - 92 - i * 1.1;
  if (age <= 0) return 0;
  const phase = ((((t - 128 - i * 1.55) % WAVE) + WAVE) % WAVE);
  const run = t < 128 + i * 1.55 ? 0 : Math.min(1, phase / 3) * Math.exp(-Math.max(0, phase - 5) / 8);
  return Math.min(1, age / 4) * (0.55 + 0.45 * run);
};
