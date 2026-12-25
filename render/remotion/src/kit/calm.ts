import { minJerk } from "./objectStyle";

/** Small tools with which the object drawings move softly: nothing switches, everything passes over. Times are ticks. */
const part = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 0→1 from `a` to `b`, slow at both ends: for things that travel, open, turn or light up. */
export const soft = (t: number, a: number, b: number) => minJerk(part(t, a, b));
/** There from `a` to `b`: comes within `rise` ticks and goes within `fall` ticks before `b`. */
export const during = (t: number, a: number, b: number, rise = 12, fall = 18) => soft(t, a, a + rise) * (1 - soft(t, b - fall, b));
/** Position 0→1 in a loop that starts at `from`; 0 before. Whatever uses it must be invisible at 0 and at 1: see `puff`. */
export const loop = (t: number, from: number, every: number) => (t <= from ? 0 : ((t - from) % every) / every);
/** How much there is of a thing that loops (smoke, ring, spark): 0 at both ends, most at `top`. */
export const puff = (p: number, top = 0.3) => (p <= 0 || p >= 1 ? 0 : p < top ? minJerk(p / top) : 1 - minJerk((p - top) / (1 - top)));
/** 0→1→0→1 ..., resting a little at both ends; one way there takes `half` ticks. Starts at 0. */
export const toAndFro = (t: number, half: number) => { const p = 0.5 - 0.5 * Math.cos((Math.PI * Math.max(0, t)) / half); return p * p * (3 - 2 * p); };
/** A lamp that glows up and down: 0 at the start, once every `every` ticks. */
export const lamp = (t: number, every: number) => 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / every);

const channels = new Map<string, number[]>();
/** Red, green, blue of `#rrggbb`, or of a colour that is already a mixture: `rgb(1,2,3)`. */
const channelsOf = (colour: string) => (colour.startsWith("rgb") ? (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) : [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)));
  if (known) return known;
  const long = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const made = [1, 3, 5].map((i) => parseInt(long.slice(i, i + 2), 16));
  channels.set(hex, made);
  return made;
};
/** From one colour (#rrggbb) to another. */
export const blend = (p: number, from: string, to: string) => {
  if (p <= 0 || from === to) return from;
  if (p >= 1) return to;
  const [a, b] = [channelsOf(from), channelsOf(to)];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * p)).join(",")})`;
};
/** Through a row of colours and round again; `at` counts colours. */
export const roundOf = (colours: string[], at: number) => { const i = Math.floor(at); const n = colours.length; return blend(minJerk(at - i), colours[((i % n) + n) % n], colours[(((i + 1) % n) + n) % n]); };

/** Way covered since `from` by a thing that reaches speed 1 within `rise` ticks: belts, wheels and scrolling lines start softly with it. */
export const roll = (t: number, from: number, rise = 24) => { const s = t - from; return s <= 0 ? 0 : s < rise ? (s * s) / (2 * rise) : s - rise / 2; };
/** Height 0→1→0 of something thrown and caught: a real arc, but let go and caught softly. */
export const toss = (p: number) => { if (p <= 0 || p >= 1) return 0; const q = p - 0.13 * Math.sin(2 * Math.PI * p); return 4 * q * (1 - q); };
