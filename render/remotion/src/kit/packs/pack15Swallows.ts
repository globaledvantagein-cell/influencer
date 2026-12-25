import { mix, pick, range } from "../vfxTools";
import { type Page, type Spot, springAt } from "./pack15Page";
import { soft } from "./packTiming";

/**
 * Swallows on five telephone wires are the notes of a song. Barn swallows really gather like that before they fly south.
 *  - The song: "Alle Voegel sind schon da" (folk tune, 18th century), in F major. `step` counts lines and spaces of a treble
 *    staff from its lowest line (E4 = 0). A bird sits on the wire at or just below its note.
 *  - A tight wire with a weight at one place forms a triangle, several weights add up; a bird that lands makes it swing.
 *  - A swallow lands by pulling up from below, so it is slow when it reaches the wire.
 *  - The staff round the object is a ring in space, turned past us like a page that is read from left to right.
 */
const SONG: [step: number, beats: number][] = [[1, 1.5], [3, 0.5], [5, 1], [8, 1], [6, 1], [8, 0.5], [6, 0.5], [5, 2], [4, 1.5], [5, 0.5], [3, 1], [1, 1], [2, 2], [1, 2]];
const BEAT = 15;
export const SINGS = 108;
const ROUND = SONG.reduce((sum, [, beats]) => sum + beats, 0) * BEAT;
export const NOTES = SONG.map(([step, beats], i) => ({ step, beats, from: SONG.slice(0, i).reduce((sum, [, b]) => sum + b, 0) * BEAT, line: Math.min(4, Math.floor(step / 2)) }));
export const NOTE_TONES = ["#1F6FEB", "#22A05A", "#8A55D6", "#E5383B", "#F08A1D"];

/** What note `i` does: how loud the bird sings it, and the times at which it was sung. */
export const songAt = (i: number, t: number) => {
  const age = t - SINGS - NOTES[i].from;
  if (age < 0) return { loud: 0, since: -1, rounds: 0 };
  const since = age % ROUND;
  return { loud: soft(since, 0, 6) * (1 - soft(since, NOTES[i].beats * BEAT - 6, NOTES[i].beats * BEAT + 5)), since, rounds: Math.floor(age / ROUND) + 1 };
};

/* ---------------------------------------------------------------- wires and birds */
export type Wires = { half: number; top: number; gap: number; k: number };
/** The wires in units of the floor. On a Short in the lower page, on a wide picture behind the object, where the page is free. */
export const wiresOf = ({ isShort, floor, toFloor }: Page): Wires => {
  if (!isShort) return { half: floor.edge - 18, top: toFloor([0, 34])[1], gap: 25, k: 1.45 };
  const top = Math.min(floor.high - 26, 158);
  return { half: 158, top: -top, gap: Math.min(15.5, (top - 84) / 4.6), k: 0.98 };
};
/** On a wide picture the middle stays free for the object. */
export const seatOf = ({ half }: Wires, isShort: boolean, i: number) => {
  if (isShort) return mix(-half + 52, half - 15, i / (NOTES.length - 1));
  const left = i < NOTES.length / 2;
  const n = NOTES.length / 2;
  return left ? mix(-half + 74, -150, i / (n - 1)) : mix(150, half - 34, (i - n) / (n - 1));
};
const FLIGHT = 58;
const landsAt = (i: number) => 62 + i * 3.4 + 7 * pick(i, "swallow-late");
/** Height of wire `line` (0 = lowest) at `x`, with the weight of the birds on it. */
export const wireAt = (wires: Wires, isShort: boolean, line: number, x: number, t: number) => {
  const s = (x + wires.half) / (2 * wires.half);
  const base = wires.top + (4 - line) * wires.gap + (isShort ? 5 : 11) * 4 * s * (1 - s) + 0.5 * Math.sin(t / 19 + line) * Math.sin(Math.PI * s);
  return NOTES.reduce((sum, note, i) => {
    if (note.line !== line) return sum;
    const at = (seatOf(wires, isShort, i) + wires.half) / (2 * wires.half);
    const load = springAt(t - landsAt(i) + 6, 0.17) + 0.3 * songAt(i, t).loud;
    return sum + 7.5 * wires.k * load * (s < at ? s * (1 - at) : at * (1 - s));
  }, base);
};
export type Swallow = { x: number; y: number; turn: number; flap: number; look: number; sits: number; lift: number }; // look: -1 to 1, turning round; sits: 0 = in the air
export const swallowAt = (wires: Wires, isShort: boolean, i: number, t: number): Swallow | null => {
  const lands = landsAt(i);
  const x = seatOf(wires, isShort, i);
  const side = i % 2 ? 1 : -1;
  const place = (at: number): Spot => {
    const k = Math.min(1, Math.max(0, 1 - (lands - at) / FLIGHT));
    const s = 1 - (1 - k) ** 1.9;
    const out = side * (wires.half + 60 + 50 * pick(i, "swallow-far"));
    return [mix(out, x, s), wireAt(wires, isShort, NOTES[i].line, x, lands) + (isShort ? 26 : 60) * Math.sin(Math.PI * Math.min(1, s * 1.02)) * (0.6 + 0.6 * pick(i, "swallow-dip"))];
  };
  if (t < lands - FLIGHT) return null;
  const comes = side < 0 ? 1 : -1;
  const sits = soft(t, lands - 9, lands);
  if (t < lands) {
    const [a, b] = [place(t), place(t + 1)];
    const y = mix(a[1], wireAt(wires, isShort, NOTES[i].line, x, t), soft(t, lands - 14, lands));
    return { x: a[0], y, turn: ((Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]) + 0.6) * 180) / Math.PI) * (1 - soft(t, lands - 14, lands)), flap: Math.sin(t * 0.62 + i * 2), look: comes, sits, lift: 0 };
  }
  // now and then one turns round
  const mood = (t + i * 37) / 110;
  const lookOf = (n: number) => (n <= Math.floor((lands + i * 37) / 110) ? comes : pick(i + n * 20, "swallow-look") > 0.5 ? 1 : -1);
  return { x, y: wireAt(wires, isShort, NOTES[i].line, x, t), turn: 0, flap: 0, look: mix(lookOf(Math.floor(mood) - 1), lookOf(Math.floor(mood)), soft(mood % 1, 0, 0.13)), sits: 1, lift: songAt(i, t).loud };
};

/* ---------------------------------------------------------------- the staff round the object */
const RING = { y: 146, rx: 126, ry: 25, gap: 7.4 };
const turnAt = (t: number) => (t - SINGS) * 0.0195;
/** Place on the ring at angle `a` (0 = right, a quarter turn = in front) and `step` on the staff; `grown` = how high the staff is open. */
export const ringAt = (a: number, step: number, t: number, grown: number): Spot => {
  const wave = 4 * Math.sin(2 * a - t * 0.045) - 9 * Math.cos(a);
  const near = 1 + 0.16 * Math.sin(a);
  return [100 + RING.rx * Math.cos(a), RING.y + RING.ry * Math.sin(a) + wave - (step / 2 - 2) * RING.gap * near * grown];
};
/** Angle of note `i`. In front the staff moves to the left, so the notes pass in the order in which they are sung. */
export const angleOf = (i: number, t: number) => Math.PI * 0.12 + turnAt(t) - (i * 2 * Math.PI) / (NOTES.length + 1);
export const RISES = 72;
/** A sung note on its way: from the beak past the words to its place on the ring. Null when it is not on the way. */
export const riseAt = (i: number, t: number, from: Spot, page: Page): { at: Spot; k: number } | null => {
  const { since, rounds } = songAt(i, t);
  if (since < 0 || since > RISES || rounds > 1) return null;
  const k = since / RISES;
  const s = k * k * (3 - 2 * k);
  const side = from[0] < 100 ? -1 : 1;
  const edge = side < 0 ? page.board.left + 14 : page.board.right - 16;
  const end = ringAt(angleOf(i, t), NOTES[i].step, t, 1);
  const stops: Spot[] = page.isShort ? [from, [edge, page.board.textTop + 104], [edge, page.board.textTop - 8], end] : [from, [mix(from[0], end[0], 0.35), from[1] - 26], end];
  const all = [stops[0], ...stops, stops[stops.length - 1]];
  const at = Math.min(stops.length - 1.0001, s * (stops.length - 1));
  const n = Math.floor(at);
  const [a, b, c, d] = [all[n], all[n + 1], all[n + 2], all[n + 3]];
  const q = at - n;
  const glide = (z: 0 | 1) => 0.5 * (2 * b[z] + (c[z] - a[z]) * q + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * q * q + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * q ** 3);
  return { at: [glide(0) + 3 * Math.sin(since / 9 + i) * Math.sin(Math.PI * k), glide(1)], k };
};
/** Flowers of the meadow: place, size, kind. */
export const flowersOf = (half: number, count: number) => range(count).map((i) => ({ x: mix(-half, half, (i + 0.2 + 0.6 * pick(i, "flower-x")) / count), k: mix(1, 1.5, pick(i, "flower-k")), kind: Math.floor(pick(i, "flower-kind") * 3), high: mix(14, 27, pick(i, "flower-h")) }));
