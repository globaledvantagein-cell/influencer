import { soften } from "./softSteps";

/**
 * Burnt toast in a one-room flat. Smoke rises from the toaster to the ceiling and into the smoke detector, whose half is cut away: in its
 * dark chamber the smoke scatters the beam onto the receiver, the alarm sounds. The toast comes up, the window is tilted, the smoke leaves
 * and it gets quiet again.
 */
const { sin, PI } = Math;
const [SMOKE, INSIDE, ALARM, POP, TILT, QUIET] = [8, 58, 92, 112, 148, 212];
/** Colour of the toast: 0 = golden, 1 = black at its edges. */
export const burntAt = (t: number) => 0.25 + 0.75 * soften(t, 0, POP - 8);
/** Way of the toast and of the lever upwards, 0 .. 1. */
export const popAt = (t: number) => soften(t, POP, POP + 16);
export const coilGlow = (t: number) => 1 - soften(t, POP + 2, POP + 34);

/** Smoke is a stream of soft puffs. Way of puff `i` from the toaster to a slot, 0 .. 1; the last one leaves when the toast has come up. */
export const PUFFS = 130;
export const puffWay = (i: number, t: number) => Math.max(0, Math.min(1, (t - SMOKE - (i * (POP + 14 - SMOKE)) / PUFFS) / (INSIDE - SMOKE + 14)));
/** The rest that hangs under the ceiling is drawn out through the tilted window. */
export const DRAIN_PUFFS = 48;
export const drainWay = (i: number, t: number) => Math.max(0, Math.min(1, (t - TILT + 26 - i * 0.9) / 62));
/** Smoke in the chamber. */
export const chamberSmoke = (t: number) => soften(t, INSIDE, ALARM - 2) * (1 - soften(t, QUIET - 40, QUIET - 4));

export const alarmAt = (t: number) => soften(t, ALARM, ALARM + 10) * (1 - soften(t, QUIET, QUIET + 16));
/** The red lamp: during the alarm it swells about once a second, later it glows softly now and then to show that it works. */
export const lampAt = (t: number) => {
  const alarm = alarmAt(t);
  return alarm * (0.62 + 0.38 * sin((t * PI) / 14)) + (1 - alarm) * 0.4 * soften(t, QUIET + 20, QUIET + 50) * Math.max(0, sin((t * PI) / 60)) ** 6;
};
/** Rings of sound: way of ring `i` outwards, for ever; they are seen only while the alarm is on. */
export const soundWay = (i: number, t: number) => { const way = t / 34 + i / 3; return way - Math.floor(way); };

/** Window: the handle turns up first (0 = down, closed; 1 = up), then the sash leans into the room. */
export const handleTurn = (t: number) => soften(t, TILT - 16, TILT + 2);
export const tiltAt = (t: number) => soften(t, TILT, TILT + 26) * (1 + 0.012 * sin(t / 21));
