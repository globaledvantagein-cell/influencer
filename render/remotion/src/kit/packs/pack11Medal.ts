import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A screw press strikes medals (the machine of the old mints: a heavy arm turns a steep screw, two iron balls store the energy).
 * - The arm is pulled evenly: its angle grows with the square of the time, the ram follows the screw (one turn = 28 units).
 * - The blow stops it at once; steel is elastic, so the screw jumps back a little.
 * - The medal is thrown by a spring and flies as a parabola, turning over at an even rate, with the ribbon behind it.
 * - It falls in front of the object until the ribbon is tight, then it is a pendulum with friction.
 */
export const CYCLE = 118;
export const STRIKE = 50;
const START = 16; // the arm begins to turn
const TURNS = 2;
export const OPEN = 56; // the way of the ram
/** Turn of the arm (in turns), how far the ram is down (0 to 1), and frames since the last blow. */
export const pressAt = (t: number, blows = 3) => {
  const n = Math.max(0, Math.floor(t / CYCLE));
  const s = t - n * CYCLE;
  const since = s >= STRIKE ? s - STRIKE : n > 0 ? s + CYCLE - STRIKE : -1;
  if (n >= blows || t < 0) return { turn: 0, down: 0, since: -1, blow: blows };
  const down = s < STRIKE ? ramp(s, START, STRIKE) ** 2 : 1 - 0.09 * Math.exp(-(s - STRIKE) / 5) * Math.abs(Math.sin((s - STRIKE) * 0.6)) - EASE.inOut(ramp(s, STRIKE + 11, STRIKE + 48));
  return { turn: down * TURNS, down, since, blow: n };
};
/** A new blank rolls down the rail at the end of every cycle. */
export const rollAt = (t: number) => ramp(t % CYCLE, CYCLE - 26, CYCLE - 4) ** 2;

export type Spot = { x: number; y: number };
export type Way = { die: Spot; pad: Spot | null; wall: number | null; top: Spot };
export const LEAVE = STRIKE + 16; // it is thrown off the die
export const BOING = STRIKE + 33; // it meets the spring
export const OVER = 128; // it stands still in the air above the object
/** The medal between the press and the top of the object. */
export const flyAt = (t: number, way: Way): Spot & { flip: number } => {
  const flip = Math.max(0, t - LEAVE) * 0.31;
  if (way.pad && t < BOING) {
    const s = ramp(t, LEAVE, BOING);
    return { x: mix(way.die.x, way.pad.x, s), y: mix(way.die.y, way.pad.y, s) - 4 * 120 * s * (1 - s), flip };
  }
  const from = way.pad ?? way.die;
  const start = way.pad ? BOING : LEAVE + 8;
  const whole = OVER - start;
  const s = Math.max(0, t - start);
  const g = (2 * (from.y - way.top.y)) / whole ** 2;
  const y = way.top.y + (g * (whole - s) ** 2) / 2;
  if (way.wall === null) return { x: mix(from.x, way.top.x, s / whole), y, flip };
  const touch = whole * 0.33; // off the edge of the page, just above the words
  return { x: s < touch ? mix(from.x, way.wall, s / touch) : mix(way.wall, way.top.x, (s - touch) / (whole - touch)), y, flip };
};
/** Points of the ribbon behind the flying medal: where it was, blown to a wave. */
export const tailAt = (t: number, way: Way, long: number): Spot[] => range(13).map((i) => {
  const back = Math.max(way.pad ? BOING - 2 : LEAVE + 8, t - (i / 12) * long);
  const p = flyAt(back, way);
  return { x: p.x + Math.sin(i * 0.9 - t * 0.55) * i * 1.1, y: p.y + i * 2.2 };
});

/** On the object, in units of its board: the medal falls past its face until the ribbon holds it. */
export const HANG = { y: 160, tight: OVER + 30 };
export const hangAt = (t: number, top: number) => {
  const age = t - OVER;
  const s = Math.min(1, age / (HANG.tight - OVER));
  const after = Math.max(0, t - HANG.tight);
  const jump = 17 * Math.exp(-after / 9) * Math.abs(Math.sin(after * 0.3)); // the ribbon is a little elastic
  const swing = after > 0 ? 15 * Math.exp(-after / 34) * Math.sin(after * 0.17) + 1.2 * Math.sin(after * 0.05) : 0;
  return { x: 100 + swing, y: mix(top, HANG.y, s * s) - jump, slack: Math.max(1 - s * s, jump / 30), flip: (1 - s) ** 1.5 * 6.65, yaw: after > 0 ? 0.75 * Math.exp(-after / 46) * Math.sin(after * 0.24) + 0.16 * Math.sin(after * 0.045) : 0 };
};

/** Glowing scale that bursts out between the dies; each piece is braked by the air and falls. */
const SCALE = range(34).map((i) => ({ side: i % 2 ? 1 : -1, v: mix(5, 17, pick(i, "msv")), up: mix(-2, 9, pick(i, "msu")), life: mix(12, 28, pick(i, "msl")) }));
export const scaleAt = (age: number) => SCALE.map((s) => {
  if (age <= 0 || age > s.life) return null;
  const run = (q: number) => { const brake = (1 - Math.exp(-0.09 * q)) / 0.09; return [s.side * (32 + s.v * brake), -s.up * brake + 0.32 * q * q] as const; };
  return { from: run(Math.max(0, age - 1.6)), to: run(age), left: 1 - age / s.life };
}).filter((s) => s !== null);
