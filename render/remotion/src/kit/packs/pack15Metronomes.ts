import { mix, range } from "../vfxTools";
import { type Page, type Spot } from "./pack15Page";
import { soft } from "./packTiming";

/**
 * Metronomes on one board that rolls on two tins, as Huygens' clocks (1665) and the experiment of J. Pantaleone (Am. J. Phys.
 * 70, 2002). Every pendulum pushes the board the other way, the board pushes all the others, and they end up in one beat:
 *   a'' = -(1 + d) sin a - M ((a / A)^2 - 1) a' + cos a (B (sum of all sin a)'' + K sum of all (cos a a'))
 * d = small difference in tempo, M = push of the escapement, A = the swing it wants, B = share of one weight in the whole.
 * Real ones need more than twenty swings; K is a stronger pull towards the common beat (as in Kuramoto's model), so that it
 * takes seven seconds here. The tins roll half as far as the board, as every wheel under a load does.
 */
const RATE = (2 * Math.PI) / 34; // one swing there and back in 34 ticks
const [PUSH, WANTED, COUPLING, PULL] = [0.13, 0.2, 0.05, 0.062];
const HELD = 0.44; // the pendulums start from this side, where a clip holds them
export const TONES = ["#E5383B", "#1F6FEB", "#F5B01F", "#22A05A", "#8A55D6", "#EE7A2B"];
const DIFFERENCE = [0.012, -0.02, 0.006, 0.02, -0.012, 0.0];
/** When each clip is opened: five beats that have nothing to do with each other. */
export const FREED = [26, 33, 47, 57, 66, 78];
const LONGEST = 1500;
const STEPS = 5;
type Run = { angles: number[][]; board: number[]; ticks: number[][] };
const cache = new Map<number, Run>();
export const runOf = (count: number): Run => {
  const known = cache.get(count);
  if (known) return known;
  const [a, v] = [range(count).map(() => HELD), range(count).map(() => 0)];
  const run: Run = { angles: range(count).map(() => []), board: [], ticks: range(count).map(() => []) };
  const dt = RATE / STEPS;
  for (let f = 0; f < LONGEST; f++) {
    for (let i = 0; i < count; i++) run.angles[i].push(a[i]);
    run.board.push(-a.reduce((sum, q) => sum + Math.sin(q), 0));
    for (let n = 0; n < STEPS; n++) {
      const free = range(count).filter((i) => f >= FREED[i]);
      const own = free.map((i) => -(1 + DIFFERENCE[i]) * Math.sin(a[i]) - PUSH * ((a[i] / WANTED) ** 2 - 1) * v[i]);
      // the board's push depends on all accelerations at once; the equation is linear in them, so it is solved exactly
      const sum = free.reduce((s, i, q) => s + Math.cos(a[i]) * own[q] - Math.sin(a[i]) * v[i] ** 2, 0) / (1 - COUPLING * free.reduce((s, i) => s + Math.cos(a[i]) ** 2, 0));
      const pull = PULL * free.reduce((s, i) => s + Math.cos(a[i]) * v[i], 0);
      free.forEach((i, q) => {
        const before = a[i];
        v[i] += (own[q] + Math.cos(a[i]) * (COUPLING * sum + pull)) * dt;
        a[i] += v[i] * dt;
        if (before * a[i] < 0) run.ticks[i].push(f + n / STEPS);
      });
    }
  }
  cache.set(count, run);
  return run;
};
export const valueAt = (list: number[], t: number) => { const at = Math.min(list.length - 1.001, Math.max(0, t)); const i = Math.floor(at); return mix(list[i], list[i + 1], at - i); };

/* ---------------------------------------------------------------- the lines the pendulums write */
export const FLOW = 4.2; // units of the board per tick
/** Point of the ring round the object, a rounded rectangle; `a` = 0 at the top, grows towards `side`. */
const ringAt = (a: number, side: number, rx: number, ry: number): Spot => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return [100 + side * rx * Math.sign(s) * Math.abs(s) ** 0.8, 93 - ry * Math.sign(c) * Math.abs(c) ** 0.8];
};
const glide = (a: Spot, b: Spot, c: Spot, d: Spot, k: number): Spot => [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3)) as unknown as Spot;
export type Way = { at: Spot; out: Spot; far: number }[];
/** Middle line of one stream in units of the board: up from the metronomes, past the words, round the object to its top. */
export const wayOf = ({ board, isShort }: Page, side: number, start: Spot): Way => {
  const half = (board.right - board.left) / 2;
  const [rx, ry] = [Math.min(127, half - 22), Math.min(110, 88 - board.top)];
  const edge = isShort ? half - 12 : half * 0.8;
  const up: Spot[] = isShort
    ? [[100 + side * (edge - 8), start[1] - 26], [100 + side * edge, start[1] - 58], [100 + side * edge, 250], [100 + side * (edge - 1), 205], [100 + side * (rx + 16), 150]]
    : [[start[0], start[1] - 50], [100 + side * edge, 176], [100 + side * mix(rx, edge, 0.5), 134], [100 + side * (rx + 16), 136]];
  const stops: Spot[] = [start, ...up, ...range(8).map((i) => ringAt(Math.PI * mix(0.48, 0, i / 7), side, rx, ry))];
  const points = stops.slice(1).flatMap((_, i) => { const n = Math.max(6, Math.round(Math.hypot(stops[i + 1][0] - stops[i][0], stops[i + 1][1] - stops[i][1]) / 6)); return range(n).map((q) => glide(stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(stops.length - 1, i + 2)], q / n)); });
  points.push([100, 93 - ry]);
  let far = 0;
  return points.map((at, i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) far += Math.hypot(at[0] - points[i - 1][0], at[1] - points[i - 1][1]);
    // both streams meet at the top: level there
    return { at, out: i === points.length - 1 ? [0, -1] as const : [(side * -(b[1] - a[1])) / long, (side * (b[0] - a[0])) / long] as const, far };
  });
};
/** Every pendulum has its own lane in the stream, side by side, so that five lines in step make one striped ribbon. */
export const LANE = 2.4;
/** How far the tip of a line has come: it sets off softly, keeps the pace of the stream and comes softly to its end. */
const START = 26;
export const headAt = (age: number, long: number) => {
  const all = long / FLOW + START;
  if (age <= 0) return 0;
  if (age < START) return (FLOW * age * age) / (2 * START);
  if (age > all - START) return long - (FLOW * Math.max(0, all - age) ** 2) / (2 * START);
  return FLOW * (age - START / 2);
};
/** The tip fades away over this length, in so many steps; when it has arrived there is no fade any more. */
const FADE = { long: 64, steps: 8 };
/** A line as pieces with their opacity: first all that is written, then its tip. */
export const fadedAt = (line: Spot[], fars: number[], long: number): { points: Spot[]; shown: number }[] => {
  const head = fars[fars.length - 1] ?? 0;
  const fade = Math.min(FADE.long, head * 0.8) * (1 - soft(head, long - 90, long));
  if (fade < 1) return [{ points: line, shown: 1 }];
  const cut = (far: number): Spot => { const i = Math.max(1, fars.findIndex((f) => f >= far)); const k = (far - fars[i - 1]) / (fars[i] - fars[i - 1] || 1); return [mix(line[i - 1][0], line[i][0], k), mix(line[i - 1][1], line[i][1], k)]; };
  const piece = (a: number, b: number): Spot[] => [...(a > 0 ? [cut(a)] : []), ...line.filter((_, i) => fars[i] > a - (a > 0 ? 0 : 1) && fars[i] < b), cut(b)];
  return [{ points: piece(0, head - fade), shown: 1 }, ...range(FADE.steps).map((n) => ({ points: piece(head - fade + (fade * n) / FADE.steps, head - fade + (fade * (n + 1)) / FADE.steps), shown: 1 - (n + 0.5) / FADE.steps }))];
};
/** The line of one pendulum along a way: what it did `far / FLOW` frames ago. It comes from its own place `from`. */
export const strandAt = (way: Way, { angles, freed, lane, from, t }: { angles: number[]; freed: number; lane: number; from: number; t: number }) => {
  const long = way[way.length - 1].far;
  const head = headAt(t - freed, long);
  // the line ends exactly where it has come to, not at the last point before it
  const n = way.findIndex(({ far }) => far > head);
  const written = head <= 0 ? [] : n < 0 ? way : way.slice(0, n);
  if (n > 0 && head > 0) {
    const [a, b] = [way[n - 1], way[n]];
    const k = (head - a.far) / (b.far - a.far);
    written.push({ far: head, at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k)], out: [mix(a.out[0], b.out[0], k), mix(a.out[1], b.out[1], k)] });
  }
  return fadedAt(written.map(({ at, out, far }): Spot => {
    const joined = soft(far, 0, 84);
    const aside = joined * (valueAt(angles, t - far / FLOW) * 11 + lane * LANE);
    return [at[0] + out[0] * aside + (from - way[0].at[0]) * (1 - joined) ** 2.6, at[1] + out[1] * aside];
  }), written.map(({ far }) => far), long);
};
/** Point of a way after `far` units. */
export const onWay = (way: Way, far: number): Spot | null => {
  const i = way.findIndex((p) => p.far > far);
  if (i < 1) return null;
  const k = (far - way[i - 1].far) / (way[i].far - way[i - 1].far);
  return [mix(way[i - 1].at[0], way[i].at[0], k), mix(way[i - 1].at[1], way[i].at[1], k)];
};
/** Beats at which all pendulums pass their middle within three ticks and a half. */
export const togetherAt = (run: Run) => run.ticks[0].filter((at) => run.ticks.every((list) => list.some((other) => Math.abs(other - at) < 3.5)));
