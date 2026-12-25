import { mix, pick } from "../vfxTools";
import { type Page, type Spot, springAt } from "./pack15Page";
import { hump, inOut, settle, soft } from "./packTiming";

/**
 * A tear-off calendar with a German word for every day of one week; Sunday, the day of rest, stays on it.
 *  - A sheet is torn along its holes from the left to the right, softly, and goes on into the air from there.
 *  - In the air it glides like paper in slow motion and turns round once; beside the words it turns its edge to us, so
 *    nothing lies in front of them.
 *  - On the cord it sways once and hangs still, and its weight pulls the cord down a little.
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

const EVERY = 38; // ticks of one day
const FIRST = 42;
const RIP = 28;
const FLY = 60;
export const tornAt = (i: number) => FIRST + i * EVERY;
/** How far sheet i is torn off: 0 ... 1. */
export const ripOf = (i: number, t: number) => soft(t, tornAt(i) - RIP, tornAt(i));
/** In the air the sheet straightens again from the pose in which it came off. */
export const straightAt = (i: number, t: number) => 1 - soft(t, tornAt(i), tornAt(i) + 26);
export const hangsAt = (i: number) => tornAt(i) + FLY;
/** Share of the current day that is over, for the sunlight that wanders over the desk. */
export const dayTime = (t: number) => { const s = (t - FIRST + EVERY) / (EVERY * 2); return s < 0 || s > COUNT / 2 ? -1 : s - Math.floor(s); };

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
  return base + sag + hooks.reduce((sum, hook, i) => { if (hook.row !== row) return sum; const weight = 5 * springAt(t - hangsAt(i) + 4, 0.13); return sum + weight * Math.max(0, 1 - Math.abs(x - hook.x) / (x < hook.x ? hook.x - from + 1 : to - hook.x + 1)); }, 0);
};
export const swingOf = (i: number, t: number) => { const age = t - hangsAt(i); return age < 0 ? 0 : settle(age, 7, 52) * (i % 2 ? 1 : -1) + 1.6 * Math.sin(t / 23 + i * 1.7) * soft(age, 10, 70); };
/** When all hang there, the sheets turn round one after the other: German, English, German ... `turn` = cosine of the angle. */
export const turnedAt = (i: number, t: number) => {
  const time = t - hangsAt(COUNT - 1) - 16 - i * 6;
  if (time < 0) return 0;
  const [pause, long] = [84, 40];
  const n = Math.floor(time / pause);
  const s = Math.min(1, (time - n * pause) / long);
  return n + s * s * (3 - 2 * s);
};

/** Flight of a sheet through its way points: place, size (0 = as on the calendar, 1 = as on the cord), tilt and turn. */
export const flightAt = (i: number, t: number, way: readonly Spot[]) => {
  const s = Math.min(1, Math.max(0, (t - tornAt(i)) / FLY));
  const early = s ** 0.84; // leaves softly and has a longer landing than start
  const run = early * early * early * (10 - 15 * early + 6 * early * early);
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
  return { x: spline(0), y: spline(1), small: run, tilt: air * 15 * Math.sin(s * 5 + i), flip: Math.cos(Math.PI * 2 * run) };
};
/** Small things on the desk lift a little and sink again when a sheet comes off, `late` ticks after it. */
export const hopAt = (t: number, late: number) => DAYS.reduce((sum, _, i) => sum + (i < COUNT ? 2 * hump(t - tornAt(i) - late, 34) : 0), 0);
/** Bits of paper that float off the holes when a sheet is torn, and how clearly they are seen. */
export const crumbsSeen = (i: number, t: number) => inOut(t - tornAt(i) + 14, 66, 12, 26);
export const crumbsAt = (i: number, t: number): { x: number; y: number; turn: number }[] => {
  const age = t - tornAt(i) + 14;
  if (age < 0 || age > 66) return [];
  return Array.from({ length: 7 }, (_, n) => { const own = pick(i * 7 + n, "crumb"); return { x: mix(-34, 34, n / 6) + (own - 0.5) * age * 0.85 * Math.exp(-age / 80), y: -(0.6 + 0.5 * own) * age + 0.0165 * age * age, turn: age * 7 * (own - 0.5) }; });
};
