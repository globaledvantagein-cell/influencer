import { soft } from "./calm";

/**
 * A mind map on a mobile whiteboard, ticks of the story: a blue marker writes "KONTAKTE", a red one "INTERVIEW", the sponge wipes "SPÄTER" away, a
 * sticky note "HEUTE" comes in its place. A line is there only where the tip has been. Places on the board: u to the right, v down, 150 x 100.
 */
export type Uv = [number, number];
const FETCH = 13;
export const BLUE_PEN = { start: 4, write: 9, end: 60, home: 76 };
export const RED_PEN = { start: 68, write: 68 + FETCH, end: 134, home: 149 };
export const SPONGE = { start: 140, write: 140 + FETCH + 2, end: 192, home: 208 };
const NOTE = 200;

/* ---------------------------------------------------------------- letters of single strokes, in a box 1 x 1 */
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 12): Uv[] => Array.from({ length: n + 1 }, (_, i) => { const q = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; });
const A: Uv[][] = [[[0.02, 1], [0.5, 0], [0.98, 1]], [[0.2, 0.66], [0.8, 0.66]]];
const LETTERS: Record<string, Uv[][]> = {
  A, "Ä": [...A, [[0.2, -0.16], [0.21, -0.14]], [[0.8, -0.16], [0.81, -0.14]]],
  B: [[[0.1, 0], [0.1, 1]], [[0.1, 0], ...arc(0.5, 0.24, 0.36, 0.24, -90, 90), [0.1, 0.48], ...arc(0.54, 0.74, 0.4, 0.26, -90, 90), [0.1, 1]]],
  C: [arc(0.56, 0.5, 0.5, 0.5, -48, -312, 18)],
  E: [[[0.86, 0], [0.12, 0], [0.12, 1], [0.88, 1]], [[0.12, 0.48], [0.74, 0.48]]],
  H: [[[0.08, 0], [0.08, 1]], [[0.92, 0], [0.92, 1]], [[0.08, 0.5], [0.92, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]]],
  J: [[[0.8, 0], [0.8, 0.66], ...arc(0.45, 0.68, 0.35, 0.32, 0, 150)]],
  K: [[[0.1, 0], [0.1, 1]], [[0.88, 0], [0.12, 0.56]], [[0.34, 0.42], [0.92, 1]]],
  N: [[[0.08, 1], [0.08, 0], [0.92, 1], [0.92, 0]]],
  O: [arc(0.5, 0.5, 0.48, 0.5, -90, -450, 24)],
  P: [[[0.1, 1], [0.1, 0], ...arc(0.5, 0.27, 0.38, 0.27, -90, 90), [0.1, 0.54]]],
  R: [[[0.1, 1], [0.1, 0], ...arc(0.5, 0.26, 0.36, 0.26, -90, 90), [0.1, 0.52]], [[0.44, 0.52], [0.92, 1]]],
  S: [[...arc(0.5, 0.25, 0.38, 0.25, -25, -250, 12), ...arc(0.48, 0.74, 0.42, 0.26, -70, 155, 14)]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
  U: [[[0.08, 0], [0.08, 0.6], ...arc(0.5, 0.62, 0.42, 0.38, 180, 0), [0.92, 0]]],
  V: [[[0.02, 0], [0.5, 1], [0.98, 0]]],
  W: [[[0, 0], [0.26, 1], [0.5, 0.2], [0.74, 1], [1, 0]]],
};
const WIDE: Record<string, number> = { I: 0.34, W: 1.3, E: 0.86, J: 0.86 };
/** A word written by hand: every letter a little different in place and slant. `v` = its upper line. */
export const wordOf = (text: string, u: number, v: number, high: number): Uv[][] => {
  let x = u;
  return [...text].flatMap((letter, i) => {
    const wide = high * 0.6 * (WIDE[letter] ?? 1);
    const [o, dy, slant] = [x, Math.sin(i * 2.3 + u) * high * 0.04, 0.05 + 0.03 * Math.sin(i * 1.7)];
    x += wide + high * 0.23;
    return LETTERS[letter].map((stroke) => stroke.map(([a, b]): Uv => [o + a * wide + (1 - b) * high * slant, v + dy + b * high]));
  });
};
/** Closed line round a word, drawn by hand: its end runs a little past its start. */
export const ovalOf = (u: number, v: number, ru: number, rv: number): Uv[] => Array.from({ length: 55 }, (_, i) => { const q = -2.2 + (i / 50) * 2 * Math.PI; const wave = 1 + 0.02 * Math.sin(q * 2 + u) + i * 0.0007; return [u + Math.cos(q) * ru * wave, v + Math.sin(q) * rv * wave]; });
/** Curve from the middle to a word with its arrow head. */
export const arrowOf = (a: Uv, bend: Uv, b: Uv): Uv[][] => {
  const line = Array.from({ length: 17 }, (_, i): Uv => { const k = i / 16; return [0, 1].map((j) => (1 - k) ** 2 * a[j] + 2 * k * (1 - k) * bend[j] + k * k * b[j]) as Uv; });
  const q = Math.atan2(b[1] - bend[1], b[0] - bend[0]);
  const wing = (s: number): Uv => [b[0] - Math.cos(q + s) * 4.6, b[1] - Math.sin(q + s) * 4.6];
  return [line, [wing(0.55), b, wing(-0.55)]];
};
export const DRAWN = {
  job: [ovalOf(73, 48, 26, 14), ...wordOf("JOB", 57.5, 41, 14)],
  cv: [...arrowOf([51, 39], [43, 36], [38, 30]), ovalOf(28, 21, 15, 10), ...wordOf("CV", 20.5, 16, 10)],
  contacts: [...arrowOf([94, 39], [100, 35], [104, 26.5]), ...wordOf("KONTAKTE", 84, 12, 9.6)],
  interview: [...arrowOf([55, 60], [47, 64], [43, 71]), ...wordOf("INTERVIEW", 12, 75, 9.6)],
  later: [...arrowOf([94, 56], [101, 56.5], [105, 63.2]), ...wordOf("SPÄTER", 92, 72, 9.6)],
};
export const NOTE_WORD = wordOf("HEUTE", 0, 0, 6.6);

/* ---------------------------------------------------------------- the way of a marker: on the board and, lifted, to the next line */
const far = (a: Uv, b: Uv) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const planOf = (strokes: Uv[][]) => {
  const parts: { a: Uv; b: Uv; cost: number; line: number; isDown: boolean }[] = [];
  strokes.forEach((stroke, line) => {
    if (line > 0) { const last = strokes[line - 1]; const [a, b] = [last[last.length - 1], stroke[0]]; parts.push({ a, b, cost: 2 + far(a, b) * 0.6, line, isDown: false }); }
    stroke.slice(1).forEach((b, i) => parts.push({ a: stroke[i], b, cost: far(stroke[i], b), line, isDown: true }));
  });
  return { strokes, parts, total: parts.reduce((sum, q) => sum + q.cost, 0) };
};
const PLANS = { contacts: planOf(DRAWN.contacts), interview: planOf(DRAWN.interview) };
/** What a marker has written at time `t`, where its tip is and how far it is lifted (0 = on the board). */
export const writingAt = (name: keyof typeof PLANS, pen: { write: number; end: number }, t: number): { strokes: Uv[][]; tip: Uv; lift: number } => {
  const { strokes, parts, total } = PLANS[name];
  const k = Math.min(1, Math.max(0, (t - pen.write) / (pen.end - pen.write)));
  // even speed with a soft start and stop
  const eased = k < 0.06 ? (k * k) / 0.12 / 0.94 : k > 0.94 ? 1 - ((1 - k) * (1 - k)) / 0.12 / 0.94 : (k - 0.03) / 0.94;
  let way = eased * total;
  const done: Uv[][] = [];
  for (const q of parts) {
    if (q.isDown && way > 0) { if (!done[q.line]) done[q.line] = [q.a]; }
    if (way <= q.cost) {
      const p = q.cost ? Math.max(0, way) / q.cost : 1;
      const tip: Uv = [q.a[0] + (q.b[0] - q.a[0]) * p, q.a[1] + (q.b[1] - q.a[1]) * p];
      if (q.isDown && way > 0) done[q.line].push(tip);
      return { strokes: done.filter(Boolean), tip, lift: q.isDown ? 0 : Math.sin(p * Math.PI) };
    }
    if (q.isDown) done[q.line].push(q.b);
    way -= q.cost;
  }
  const last = strokes[strokes.length - 1];
  return { strokes, tip: last[last.length - 1], lift: 0 };
};
/** 0 = on the tray, 1 = at work. */
export const fetchedAt = (tool: { start: number; write: number; end: number; home: number }, t: number) => soft(t, tool.start, tool.write) - soft(t, tool.end, tool.home);

/* ---------------------------------------------------------------- sponge and note */
const ROWS: Uv[] = [[90, 71.5], [139, 71.5], [139, 80], [90, 80]];
const WIPE = [23, 5, 21]; // ticks for each piece
/** Way of the sponge so far: the middle of its pad. */
export const wipedAt = (t: number): Uv[] => {
  let from = SPONGE.write;
  const way: Uv[] = [ROWS[0]];
  for (let i = 0; i < WIPE.length; i++) {
    const k = soft(t, from, from + (WIPE[i] * (SPONGE.end - SPONGE.write)) / 49);
    if (k <= 0) break;
    way.push([ROWS[i][0] + (ROWS[i + 1][0] - ROWS[i][0]) * k, ROWS[i][1] + (ROWS[i + 1][1] - ROWS[i][1]) * k]);
    from += (WIPE[i] * (SPONGE.end - SPONGE.write)) / 49;
  }
  return way;
};
export const noteAt = (t: number) => soft(t, NOTE, NOTE + 14);
/** Air under the lower edge of the note, and the light of the window that wanders over the board, for ever. */
export const airAt = (t: number) => 0.6 + 0.28 * Math.sin(t / 21) + 0.12 * Math.sin(t / 12.7);
export const lightAt = (t: number) => 5 * Math.sin(t / 58);
