import { between } from "./clock";
import { soft } from "./calm";
import { minJerk } from "./objectStyle";
import { simulate } from "./physics";

/**
 * Paper on a notice board. Every slip hangs on its pin like a flap: its weight and its stiffness pull it flat, a draught that runs along the board
 * from left to right pushes under its free edge. The tear-off strips do the same on their own, lighter and quicker. Ticks of the story.
 */
export const SLIP_EVERY = 17;
export const FIRST_SLIP = 3;
const FLY = 15;
export const PIN_IN = 11; // the pin comes while the slip arrives and goes in right after
export const DRAUGHT = 96;
export const RING = 134;
export const RING_LONG = 34;
const LOOP = 230; // the draught comes back for ever
const LEARN = 2; // rounds until it swings the same way every time

export const slipAt = (i: number, t: number) => { const s = t - FIRST_SLIP - i * SLIP_EVERY; return { grown: minJerk(Math.min(1, Math.max(0, s / 7))), way: 1 - minJerk(Math.min(1, Math.max(0, s / FLY))) }; };
/** Pin of slip `i`: 1 = away from the board, 0 = in the cork. It is set on and then pressed in. */
export const pinAt = (i: number, t: number) => { const s = t - FIRST_SLIP - i * SLIP_EVERY - PIN_IN; return { grown: minJerk(Math.min(1, Math.max(0, s / 7))), way: 1 - 0.88 * soft(s, 0, 9) - 0.12 * soft(s, 9, 15) }; };

/** Strength of the draught at time `t` (ticks after it began), at place `x` (0 = left, 1 = right). */
const gust = (t: number, from: number, long: number, strong: number) => { const p = (t - from) / long; return p <= 0 || p >= 1 ? 0 : strong * minJerk(Math.min(1, p * 3)) * minJerk(Math.min(1, (1 - p) * 1.8)); };
export const windAt = (t: number, x: number) => {
  const late = (((t - x * 13) % LOOP) + LOOP) % LOOP;
  return t - x * 13 < 0 ? 0 : (gust(late, 0, 74, 1) + gust(late, 66, 62, 0.62) + gust(late, 150, 60, 0.5)) * (1 + 0.24 * Math.sin(late * 0.62 + x * 4) + 0.13 * Math.sin(late * 1.07));
};

type Flap = { x: number; heavy: number; quick: number; push: number };
/** Angle in degrees of a flap for every tick since the draught began. */
const swingOf = ({ x, heavy, quick, push }: Flap) => {
  const run = simulate(LOOP * (LEARN + 1), [0, 0], (s, time, dt) => {
    const wind = windAt(time, x);
    const force = push * wind * Math.cos((s[0] * Math.PI) / 180) - heavy * Math.sin((s[0] * Math.PI) / 180) * 57.3 - 2 * quick * s[1];
    s[1] += force * dt;
    s[0] += s[1] * dt;
    if (s[0] < 0) { s[0] = 0; s[1] *= -0.15; } // the cork is behind it
  });
  return run.map((s) => s[0]);
};
const read = (table: number[], t: number) => { const s = t - DRAUGHT; if (s <= 0) return 0; return between(table, s < LOOP * LEARN ? s : LOOP * LEARN + (s % LOOP)); };
/** Places of the five slips along the board, and their swings. */
export const SLIP_X = [0.48, 0.14, 0.82, 0.14, 0.82];
const SLIPS = SLIP_X.map((x, i) => swingOf({ x, heavy: [0.05, 0.06, 0.066, 0.055, 0.058][i], quick: 0.11, push: [1.05, 1.5, 1.5, 1.35, 1.35][i] }));
export const slipSwing = (i: number, t: number) => read(SLIPS[i], t);
const strips = (n: number, x: number, seed: number) => Array.from({ length: n }, (_, k) => swingOf({ x: x + k * 0.03, heavy: 0.085 + 0.03 * Math.abs(Math.sin(k * 2.3 + seed)), quick: 0.07 + 0.02 * Math.abs(Math.sin(k * 1.7 + seed)), push: 3.6 + 1.1 * Math.sin(k * 3.1 + seed) }));
export const STRIPS = { main: 7, side: 5 };
const [MAIN, SIDE] = [strips(STRIPS.main, 0.4, 1), strips(STRIPS.side, 0.78, 4)];
export const stripSwing = (k: number, t: number, isMain: boolean) => read((isMain ? MAIN : SIDE)[k], t);

/** The pen: 0 = hangs on its string, 1 = at the paper. */
export const penOut = (t: number) => soft(t, RING - 24, RING - 1) * (1 - soft(t, RING + RING_LONG + 2, RING + RING_LONG + 32));
export const ringAt = (t: number) => { const p = Math.min(1, Math.max(0, (t - RING) / RING_LONG)); return p * 0.55 + minJerk(p) * 0.45; };
/** Back on its string it swings like any pendulum, a little less every time; the draught moves it now and then. */
const pendulum = simulate(LOOP * 3, [9, 0], (s, time, dt) => {
  s[1] += (-0.012 * s[0] - 0.035 * s[1] + 0.05 * windAt(time + RING + RING_LONG + 24 - DRAUGHT, 1.02)) * dt;
  s[0] += s[1] * dt;
}).map((s) => s[0]);
export const penSwing = (t: number) => { const s = t - RING - RING_LONG - 24; if (s < 0) return 9 * soft(t, RING - 24, RING + RING_LONG); return between(pendulum, s < LOOP * 2 ? s : LOOP + (s % LOOP)); };
