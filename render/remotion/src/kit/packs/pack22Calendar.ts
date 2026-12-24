import { mix, pick, ramp } from "../vfxTools";
import { type Page, type Spot, springAt } from "./pack15Page";

/**
 * A tear-off calendar with a German word for every day of one week; Sunday, the day of rest, stays on it.
 *  - A sheet is torn along its holes from the left to the right: first slowly, then the rest gives way at once.
 *  - In the air it is quick at first and is slowed down by drag (distance = 1 - e^(-kt)), and it tumbles; beside the words it
 *    turns its edge to us, so nothing lies in front of them.
 *  - On the cord it is a pendulum that swings out, and its weight pulls the cord down a little.
 */
export const DAYS = [
  { day: "MONTAG", article: "der", noun: "Vertrag", english: "contract" },
  { day: "DIENSTAG", article: "die", noun: "Wohnung", english: "flat" },
  { day: "MITTWOCH", article: "das", noun: "Gehalt", english: "salary" },
  { day: "DONNERSTAG", article: "der", noun: "Termin", english: "appointment" },
  { day: "FREITAG", article: "der", noun: "Feierabend", english: "end of work" },
  { day: "SAMSTAG", article: "das", noun: "Brötchen", english: "bread roll" },
  { day: "SONNTAG", article: "die", noun: "Ruhe", english: "quiet" },
] as const;
export type Day = (typeof DAYS)[number];
/** Learners mark the three genders with colours: der blue, die red, das green. */
export const GENDER = { der: "#1F6FEB", die: "#D93025", das: "#22A05A" } as const;
export const COUNT = 6; // sheets that are torn off
export const [SHEET_W, SHEET_H] = [48, 60];

const EVERY = 35; // frames of one day
const FIRST = 36;
const RIP = 15;
const FLY = 44;
export const tornAt = (i: number) => FIRST + i * EVERY;
/** How far sheet i is torn off: 0 ... 1. */
export const ripOf = (i: number, t: number) => { const s = ramp(t, tornAt(i) - RIP, tornAt(i)); return s < 0.6 ? 0.9 * s * s : mix(0.324, 1, ((s - 0.6) / 0.4) ** 1.5); };
export const hangsAt = (i: number) => tornAt(i) + FLY;
/** Share of the current day that is over, for the sunlight that wanders over the desk. */
export const dayTime = (t: number) => { const s = (t - FIRST + EVERY) / EVERY; return s < 0 || s > COUNT + 1 ? -1 : s - Math.floor(s); };

/* ---------------------------------------------------------------- places */
export type Hook = { x: number; row: number };
/** Cords behind the object and the places on them, in the order of the days; units of the board. */
export const cordsOf = ({ board, isShort }: Page) => {
  const [l, r] = [board.left + 41, board.right - 41];
  const top = board.top + 12;
  if (isShort) return { k: 1, rows: [top, top + 73, top + 146], hooks: [[l, 0], [r, 0], [l, 1], [r, 1], [l, 2], [r, 2]].map(([x, row]): Hook => ({ x, row })) };
  return { k: 1.22, rows: [top + 4, top + 96], hooks: [[-186, 0], [-98, 0], [298, 0], [386, 0], [-142, 1], [342, 1]].map(([x, row]): Hook => ({ x, row })) };
};
/** Height of a cord at x: it hangs through (a parabola) and is pulled down where a sheet hangs. */
export const cordY = (x: number, row: number, base: number, { hooks }: { hooks: Hook[] }, from: number, to: number, t: number) => {
  const s = (x - from) / (to - from);
  const sag = 9 * 4 * s * (1 - s);
  return base + sag + hooks.reduce((sum, hook, i) => { if (hook.row !== row) return sum; const weight = 5 * springAt(t - hangsAt(i), 0.3, 0.1); return sum + weight * Math.max(0, 1 - Math.abs(x - hook.x) / (x < hook.x ? hook.x - from + 1 : to - hook.x + 1)); }, 0);
};
export const swingOf = (i: number, t: number) => { const age = t - hangsAt(i); return age < 0 ? 0 : 17 * Math.exp(-age / 34) * Math.sin(age * 0.2) * (i % 2 ? 1 : -1) + 1.6 * Math.sin(t / 19 + i * 1.7) * ramp(age, 20, 60); };
/** When all hang there, the sheets turn round one after the other: German, English, German ... `turn` = cosine of the angle. */
export const turnedAt = (i: number, t: number) => {
  const time = t - hangsAt(COUNT - 1) - 16 - i * 6;
  if (time < 0) return 0;
  const [pause, long] = [58, 20];
  const n = Math.floor(time / pause);
  const s = Math.min(1, (time - n * pause) / long);
  return n + s * s * (3 - 2 * s);
};

/** Flight of a sheet through its way points: place, size (0 = as on the calendar, 1 = as on the cord), tilt and turn. */
export const flightAt = (i: number, t: number, way: readonly Spot[]) => {
  const s = Math.min(1, Math.max(0, (t - tornAt(i)) / FLY));
  const drag = (1 - Math.exp(-3.1 * s)) / (1 - Math.exp(-3.1));
  const run = mix(s * s * (3 - 2 * s), drag, 0.62);
  const lengths = way.slice(1).map(([x, y], n) => Math.hypot(x - way[n][0], y - way[n][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let rest = run * total;
  let n = 0;
  while (n < lengths.length - 1 && rest > lengths[n]) { rest -= lengths[n]; n++; }
  const at = (q: number) => way[Math.max(0, Math.min(way.length - 1, q))];
  const [a, b, c, d] = [at(n - 1), at(n), at(n + 1), at(n + 2)];
  const q = Math.min(1, rest / lengths[n]);
  const spline = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q ** 3);
  const air = Math.sin(Math.PI * Math.min(1, run * 1.02));
  return { x: spline(0), y: spline(1), small: run, tilt: air * 24 * Math.sin(s * 9 + i), flip: Math.cos(Math.PI * 2 * run) };
};
/** Small things on the desk hop when a sheet comes off: a throw of 0.95 up and gravity 0.16, `late` frames after it. */
export const hopAt = (t: number, late: number) => Math.max(0, ...DAYS.map((_, i) => { const age = t - tornAt(i) - late; return i < COUNT && age > 0 ? 0.95 * age - 0.08 * age * age : 0; }));
/** Bits of paper that jump off the holes when a sheet is torn. */
export const crumbsAt = (i: number, t: number): { x: number; y: number; turn: number }[] => {
  const age = t - tornAt(i) + 3;
  if (age < 0 || age > 34) return [];
  return Array.from({ length: 7 }, (_, n) => { const own = pick(i * 7 + n, "crumb"); return { x: mix(-34, 34, n / 6) + (own - 0.5) * age * 1.7 * Math.exp(-age / 40), y: -(1.3 + own) * age + 0.075 * age * age, turn: age * 17 * (own - 0.5) }; });
};
