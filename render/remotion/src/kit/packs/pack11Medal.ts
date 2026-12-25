import { mix, pick, ramp, range } from "../vfxTools";
import { bump, rollOn, soft, soften, wave } from "./softMotion";

/**
 * A screw press strikes medals (the machine of the old mints: a heavy arm turns a steep screw, two iron balls store the energy).
 * - The arm is pulled round faster and faster, the ram follows the screw (one turn = 28 units); in the last bit the metal
 *   gives way and brakes it.
 * - A spring takes the medal up softly and throws it: it flies as a parabola, turning over at an even rate, with the ribbon behind it.
 * - It sinks in front of the object until the ribbon holds it, then it is a pendulum with friction.
 */
export const CYCLE = 128;
export const STRIKE = 46;
const START = 4; // the arm begins to turn
const TURNS = 2;
export const OPEN = 56; // the way of the ram
/** Turn of the arm (in turns), how far the ram is down (0 to 1), and frames since the last blow. */
export const pressAt = (t: number, blows = 3) => {
  const n = Math.max(0, Math.floor(t / CYCLE));
  const s = t - n * CYCLE;
  const since = s >= STRIKE ? s - STRIKE : n > 0 ? s + CYCLE - STRIKE : -1;
  if (n >= blows || t < 0) return { turn: 0, down: 0, since: t < 0 ? -1 : t - (blows - 1) * CYCLE - STRIKE, blow: blows };
  const down = s < STRIKE ? soften(ramp(s, START, STRIKE) ** 1.35) : 1 - soft(s, STRIKE + 4, STRIKE + 56);
  return { turn: down * TURNS, down, since, blow: n };
};
/** A new blank rolls down the rail at the end of every cycle. */
export const rollAt = (t: number) => soft(t % CYCLE, CYCLE - 48, CYCLE - 14);
export const FEED = 14; // ticks in which it drops from the rail on the die

export type Spot = { x: number; y: number };
export type Way = { die: Spot; pad: Spot | null; wall: number | null; top: Spot };
export const LEAVE = STRIKE + 24; // it is thrown off the die
export const BOING = LEAVE + 28; // it lies on the spring
export const OVER = 148; // it stands still in the air above the object
const TAKES_OFF = 6; // ticks until it has its full speed
export const TOUCH = BOING + 21; // it turns at the edge of the page, just above the words
const FLIP = 12.93; // two turns, and then as the object part takes it over (see `hangAt`)
/** How far the spring is pressed down by the medal, in pixels. */
export const pressedAt = (t: number) => 20 * bump(t, BOING - 13, BOING + 13);
/** The medal between the press and the top of the object. */
export const flyAt = (t: number, way: Way): Spot & { flip: number } => {
  const flip = (FLIP * rollOn(Math.min(t, OVER) - LEAVE, TAKES_OFF)) / rollOn(OVER - LEAVE, TAKES_OFF);
  if (way.pad && t < BOING) {
    const s = soft(t, LEAVE, BOING);
    return { x: mix(way.die.x, way.pad.x, s), y: mix(way.die.y, way.pad.y, s) - 4 * 100 * s * (1 - s) + pressedAt(t), flip };
  }
  const from = way.pad ?? way.die;
  const start = way.pad ? BOING : LEAVE + 4;
  const part = (at: number) => Math.min(1, rollOn(at - start, TAKES_OFF) / rollOn(OVER - start, TAKES_OFF));
  const s = part(t);
  const y = mix(from.y, way.top.y, 1 - (1 - s) ** 2) + (way.pad ? pressedAt(t) : 0);
  if (way.wall === null) return { x: mix(from.x, way.top.x, 1 - (1 - s) ** 1.6), y, flip };
  const touch = part(TOUCH);
  const u = (s - touch) / (1 - touch);
  return { x: s < touch ? mix(from.x, way.wall, 1 - (1 - s / touch) ** 2) : mix(way.wall, way.top.x, u * u * (3 - 2 * u)), y, flip };
};
/** Points of the ribbon behind the flying medal: where it was, blown to a wave. */
export const tailAt = (t: number, way: Way, long: number): Spot[] => range(13).map((i) => {
  const start = way.pad ? BOING : LEAVE + 4;
  const back = Math.max(start, t - (i / 12) * long);
  const p = flyAt(back, way);
  const loose = soft(t, start, start + 16);
  return { x: p.x + Math.sin(i * 0.7 - t * 0.2) * i * 1.1 * loose, y: p.y + i * 2.2 * loose };
});

/** On the object, in units of its board: the medal falls past its face until the ribbon holds it. */
export const HANG = { y: 160, tight: OVER + 44 };
export const hangAt = (t: number, top: number) => {
  const age = t - OVER;
  const s = Math.min(1, age / (HANG.tight - OVER));
  const down = soft(age, 0, HANG.tight - OVER);
  const after = Math.max(0, t - HANG.tight + 16);
  return { x: 100 + 7 * wave(after, 104, 52) + 1.2 * Math.sin(after * 0.04), y: mix(top, HANG.y, down), slack: 1 - down, flip: (1 - s) ** 1.6 * 6.65, yaw: 0.42 * wave(after, 92, 60) + 0.16 * Math.sin(after * 0.036) };
};

/** Glowing scale that bursts out between the dies; each piece is braked by the air and falls. */
const SCALE = range(34).map((i) => ({ side: i % 2 ? 1 : -1, v: mix(2.5, 8.5, pick(i, "msv")), up: mix(-1, 4.5, pick(i, "msu")), life: mix(28, 62, pick(i, "msl")) }));
export const scaleAt = (age: number) => SCALE.map((s) => {
  if (age <= 0 || age > s.life) return null;
  const run = (q: number) => { const brake = (1 - Math.exp(-0.045 * rollOn(q, 2))) / 0.045; return [s.side * (32 + s.v * brake), -s.up * brake + 0.07 * q * q] as const; };
  return { from: run(Math.max(0, age - 3)), to: run(age), glows: soft(age, 0, 5) * (1 - soft(age / s.life, 0.3, 1)) };
}).filter((s) => s !== null);
