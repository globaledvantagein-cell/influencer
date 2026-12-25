import { mix, pick, ramp, range } from "../vfxTools";
import type { Page } from "./pack10Page";
import { rollOn, soft } from "./softMotion";

/**
 * A teleprinter with a tape punch, in the units of pack10Page.ts.
 * - The holes are real: the five-unit code of all teleprinters (ITA2), a small feed hole between the second and the third
 *   row, a shift sign before digits and one before letters. The tape says 10 PRINT HALLO 20 GOTO 10, a loop without end.
 * - The keyboard is a German one (QWERTZ). Here 3.7 signs a second are typed; the motor punch behind the red key runs at
 *   130 a second, and needs half a second to run up and to stop.
 * - The tape is a strip in space: `up` is its half width as the eye sees it. Where it gets thin it stands on edge, and
 *   behind that point its other side is seen.
 */
export type Vec = readonly [x: number, y: number];
export const HALF = 9; // half the width of the tape
export const PITCH = 3.5; // from sign to sign
const SIGNS: Record<string, number[]> = {
  A: [1, 2], B: [1, 4, 5], C: [2, 3, 4], D: [1, 4], E: [1], F: [1, 3, 4], G: [2, 4, 5], H: [3, 5], I: [2, 3], J: [1, 2, 4], K: [1, 2, 3, 4], L: [2, 5], M: [3, 4, 5], N: [3, 4], O: [4, 5], P: [2, 3, 5], Q: [1, 2, 3, 5],
  R: [2, 4], S: [1, 3], T: [5], U: [1, 2, 3], V: [2, 3, 4, 5], W: [1, 2, 5], X: [1, 3, 4, 5], Y: [1, 3, 5], Z: [1, 5], " ": [3], "<": [1, 2, 3, 4, 5], ">": [1, 2, 4, 5],
};
/** Digits are the upper case of the first row of letters. */
const DIGITS: Record<string, string> = { 1: "Q", 2: "W", 3: "E", 4: "R", 5: "T", 6: "Z", 7: "U", 8: "I", 9: "O", 0: "P" };
const PROGRAM = "10 PRINT HALLO 20 GOTO 10  ";
type Sign = { key: string; print: string; holes: number[] };
/** The program as it is typed, with the shift keys (">" to digits, "<" to letters). */
export const TYPED: Sign[] = (() => {
  const out: Sign[] = [];
  let isDigit = false;
  for (const c of PROGRAM) {
    if (c !== " " && isDigit !== c in DIGITS) { isDigit = !isDigit; const shift = isDigit ? ">" : "<"; out.push({ key: shift, print: " ", holes: SIGNS[shift] }); }
    const key = DIGITS[c] ?? c;
    // Z and Y stand for each other on a German keyboard, the code stays with the letter
    out.push({ key, print: c, holes: SIGNS[key] });
  }
  return out;
})();
export const signOf = (n: number) => TYPED[n % TYPED.length];

export const TIME = { types: 36, run: 76, stops: 204, again: 212 };
const BEAT = 8; // ticks for one sign typed by keys
const FAST = 15; // units of tape per tick when the motor runs
const TYPED_FIRST = Math.floor((TIME.run - 6 - TIME.types) / BEAT);
/** Way at an even speed of 1 that swells up over `swells` ticks and dies away as softly: the area under the speed. */
const wayOf = (time: number, lasts: number, swells: number) => {
  const age = Math.min(lasts, Math.max(0, time));
  return age < swells ? (age * age) / (2 * swells) : age < lasts - swells ? age - swells / 2 : lasts - swells - (lasts - age) ** 2 / (2 * swells);
};
const RUNS_UP = 32;
/** Tape that has left the punch: evenly while keys are typed, then as fast as the motor pulls. */
export const fedAt = (t: number) => {
  const typing = TYPED_FIRST * BEAT;
  const first = (wayOf(t - TIME.types, typing, BEAT) / (typing - BEAT)) * TYPED_FIRST * PITCH;
  return first + wayOf(t - TIME.run, TIME.stops - TIME.run, RUNS_UP) * FAST + (rollOn(t - TIME.again, BEAT) / BEAT) * PITCH;
};
/** How fast the tape goes now, in units per tick. */
export const speedAt = (t: number) => fedAt(t + 0.5) - fedAt(t - 0.5);
/** The key that goes down now, and how deep it is (0 to 1 to 0). */
export const keyAt = (t: number) => {
  const part = t >= TIME.again ? { age: t - TIME.again, before: Math.round(fedAt(TIME.again) / PITCH) } : t >= TIME.types && t < TIME.types + TYPED_FIRST * BEAT ? { age: t - TIME.types, before: 0 } : null;
  if (!part) return { key: "", deep: 0 };
  const n = Math.floor(part.age / BEAT);
  const age = part.age - n * BEAT;
  return { key: signOf(part.before + n).key, deep: Math.sin((Math.PI * age) / BEAT) ** 2 };
};
export const ROWS = ["QWERTZUIOP", "ASDFGHJKL", ">YXCVBNM<"];
export const runs = (t: number) => soft(t, TIME.run, TIME.run + 22) * (1 - soft(t, TIME.stops - 26, TIME.stops));

export type Tape = { at: Vec[]; up: Vec[]; isFront: boolean[]; long: number; step: number };
type Setting = { tape: Tape; machine: { x: number; y: number; k: number } };
const settings: Record<string, Setting> = {};
export const settingOf = (page: Page): Setting => (settings[`${page.isShort}${page.k}${page.top}`] ??= build(page));
const STEP = 4;
const build = (page: Page): Setting => {
  const { isShort, k } = page;
  const machine = isShort ? { x: 112, y: 500, k: 1 } : { x: 404, y: 196, k: 0.74 };
  // where the tape leaves the punch, seen from the middle of the machine's foot
  const out: Vec = [machine.x - 128 * machine.k, machine.y - 82 * machine.k];
  const [radius, deep] = [114 * k, 19 * k];
  const levels = [page.y(160), page.y(17)] as const; // low round its foot, then high at its top: the middle of the object stays free
  const start: Vec = [100 - radius, levels[0]];
  // corners of the way to the object with the direction of `up` at each of them
  const lead: { at: Vec; up: Vec }[] = isShort
    ? [{ at: out, up: [0, -1] }, { at: [out[0] - 20, out[1] - 1], up: [0, -1] }, { at: [-57, out[1] - 14], up: [0.72, -0.72] }, { at: [-64, out[1] - 44], up: [1, 0] }, { at: [-66, 330], up: [1, 0] }, { at: [-67, 270], up: [1, 0.05] }, { at: [-64, page.y(222)], up: [1, 0] }, { at: [-52, page.y(194)], up: [0.75, -0.3] }, { at: [mix(-52, start[0], 0.7), page.y(178)], up: [0.35, -0.8] }]
    : [{ at: out, up: [0, -1] }, { at: [out[0] - 30, out[1] + 1], up: [0, -1] }, { at: [out[0] - 66, out[1] + 9], up: [0, -1] }, { at: [194, levels[0] + 11], up: [0, -1] }, { at: [176, levels[0] + 14.6], up: [0, -1] }];
  // Short: up at the left edge, away behind the object, back in front of it, two turns, and out behind it to the right.
  // Wide page: from the machine on the right in front of the object, round it, and out in front of it to the left.
  // It climbs only while it is behind the object.
  const [from, to] = isShort ? [0, 4.55] : [0.33, 2.6];
  const climb = isShort ? [2, 3] : [1, 2];
  const turns = range(41).map((i) => {
    const a = mix(from, to, i / 40) * Math.PI;
    const side = isShort ? -1 : 1;
    return { at: [100 + side * Math.cos(a) * radius, mix(levels[0], levels[1], (1 - Math.cos(Math.PI * ramp(a / Math.PI, climb[0], climb[1]))) / 2) + side * Math.sin(a) * deep] as Vec, up: [0, -1] as Vec, isFront: Math.sin(a) * side > 0 };
  });
  const last = turns[turns.length - 1].at;
  const tail: { at: Vec; up: Vec }[] = (isShort ? [[42, -2], [88, 1], [138, 9], [190, 6], [250, 0]] : [[-60, -6], [-120, 6], [-190, 22], [-270, 8], [-350, 16], [-460, 40], [-600, 40]]).map(([dx, dy]) => ({ at: [last[0] + dx, last[1] + dy], up: [0, -1] }));
  const knots = [...lead.map((l) => ({ ...l, isFront: !isShort })), ...turns, ...tail.map((l) => ({ ...l, isFront: !isShort }))];
  // even steps along a smooth curve through all of them
  const fine: { at: Vec; up: Vec; isFront: boolean }[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)], knots[i], knots[i + 1], knots[Math.min(knots.length - 1, i + 2)]];
    const count = Math.max(2, Math.ceil(Math.hypot(c.at[0] - b.at[0], c.at[1] - b.at[1]) / 1.5));
    range(count).forEach((s) => {
      const q = s / count;
      const spot = (n: 0 | 1) => 0.5 * (2 * b.at[n] + (c.at[n] - a.at[n]) * q + (2 * a.at[n] - 5 * b.at[n] + 4 * c.at[n] - d.at[n]) * q * q + (3 * b.at[n] - a.at[n] - 3 * c.at[n] + d.at[n]) * q ** 3);
      fine.push({ at: [spot(0), spot(1)], up: [mix(b.up[0], c.up[0], q), mix(b.up[1], c.up[1], q)], isFront: q < 0.5 ? b.isFront : c.isFront });
    });
  }
  const tape: Tape = { at: [], up: [], isFront: [], long: 0, step: STEP };
  let [way, next] = [0, 0];
  fine.forEach((f, i) => {
    if (i) way += Math.hypot(f.at[0] - fine[i - 1].at[0], f.at[1] - fine[i - 1].at[1]);
    if (way >= next) { tape.at.push(f.at); tape.up.push(f.up); tape.isFront.push(f.isFront); next += STEP; }
  });
  tape.long = (tape.at.length - 1) * STEP;
  return { tape, machine };
};
/** A place on the tape, `s` units from the punch and `across` (-1 lower edge .. 1 upper edge); air moves what hangs free. */
export const spotOn = (tape: Tape, s: number, across: number, t: number, end: number): Vec => {
  const f = Math.min(tape.at.length - 1.001, Math.max(0, s / tape.step));
  const i = Math.floor(f);
  const k = f - i;
  // a wave runs along the tape and grows towards the free end
  const free = Math.exp(-(end - s) / 60);
  const wave = Math.sin(s * 0.035 - t * 0.09) * (1.1 * Math.min(1, s / 60) + 6 * free) * (1 - Math.exp(-s / 40));
  return [mix(tape.at[i][0], tape.at[i + 1][0], k) + across * HALF * mix(tape.up[i][0], tape.up[i + 1][0], k), mix(tape.at[i][1], tape.at[i + 1][1], k) + across * HALF * mix(tape.up[i][1], tape.up[i + 1][1], k) + wave];
};

/** Strokes of the signs the machine prints, on a field 2 wide and 4 high. */
export const GLYPHS: Record<string, Vec[][]> = {
  A: [[[0, 4], [0, 1], [1, 0], [2, 1], [2, 4]], [[0, 2.4], [2, 2.4]]], G: [[[2, 0.6], [1.2, 0], [0, 0.8], [0, 3.2], [1, 4], [2, 3.4], [2, 2.2], [1.2, 2.2]]], H: [[[0, 0], [0, 4]], [[2, 0], [2, 4]], [[0, 2], [2, 2]]], I: [[[1, 0], [1, 4]]], L: [[[0, 0], [0, 4], [2, 4]]],
  N: [[[0, 4], [0, 0], [2, 4], [2, 0]]], O: [[[0, 1], [1, 0], [2, 1], [2, 3], [1, 4], [0, 3], [0, 1]]], P: [[[0, 4], [0, 0], [1.4, 0], [2, 0.6], [2, 1.5], [1.4, 2.1], [0, 2.1]]], R: [[[0, 4], [0, 0], [1.4, 0], [2, 0.6], [2, 1.4], [1.4, 2], [0, 2]], [[1, 2], [2, 4]]], T: [[[0, 0], [2, 0]], [[1, 0], [1, 4]]],
  0: [[[0, 1], [1, 0], [2, 1], [2, 3], [1, 4], [0, 3], [0, 1]], [[0.6, 2.8], [1.4, 1.2]]], 1: [[[0.3, 0.9], [1.1, 0], [1.1, 4]]], 2: [[[0, 0.8], [1, 0], [2, 0.9], [0, 4], [2, 4]]],
};
/** Chads: every hole leaves a dot of paper. They jump out of the punch and fall into the jar below it. */
export const chadAt = (i: number, t: number) => {
  const age = (t + i * 2.62) % 28;
  const speed = runs(t - age);
  if (speed <= 0) return null;
  return { x: mix(-1.5, 1.5, pick(i, "tpX")) + mix(-0.25, 0.25, pick(i, "tpV")) * age, y: 0.066 * age * age, size: speed * soft(age, 0, 6) };
};
