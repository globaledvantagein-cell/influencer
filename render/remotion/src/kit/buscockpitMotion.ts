import { soft } from "./calm";

/**
 * Driver's place of a city bus, ticks of the story: the bus rolls, somebody presses STOP, the sign lights up, the bus brakes at the stop,
 * its doors open and close, it rolls on. For ever: the way of one round is one piece of the street, so the end fits the start.
 */
const EVERY = 330;
const [PRESS, BRAKE, OPEN, CLOSE, GO] = [[22, 30], [54, 104], [112, 142], [216, 246], [262, 312]];
const FAST = 0.15; // metres a tick
/** Way of a speed that softly falls or rises: the area under `soft`, which is half of it at the end. */
const area = (p: number) => { const q = Math.min(1, Math.max(0, p)); return q ** 6 - 3 * q ** 5 + 2.5 * q ** 4; };
const wayTo = (now: number) => {
  const braking = BRAKE[1] - BRAKE[0];
  const going = GO[1] - GO[0];
  const before = Math.min(now, BRAKE[0]) + (now > BRAKE[0] ? Math.min(now - BRAKE[0], braking) - braking * area((now - BRAKE[0]) / braking) : 0);
  return FAST * (before + (now > GO[0] ? going * area((now - GO[0]) / going) + Math.max(0, now - GO[1]) : 0));
};
/** One round of the street, metres. */
export const ROUND = wayTo(EVERY);
const nowAt = (t: number) => ((t % EVERY) + EVERY) % EVERY;
/** Way driven, 0 to ROUND. */
export const wayAt = (t: number) => wayTo(nowAt(t));
/** Where the bus stands at its stop. */
export const STOP_WAY = wayTo(BRAKE[1] + 1);
/** 0 stands, 1 quite fast. */
export const speedAt = (t: number) => { const now = nowAt(t); return 1 - soft(now, BRAKE[0], BRAKE[1]) + soft(now, GO[0], GO[1]); };
export const doorAt = (t: number) => { const now = nowAt(t); return soft(now, OPEN[0], OPEN[1]) - soft(now, CLOSE[0], CLOSE[1]); };
/** The sign "Wagen hält" and the STOP button: on until the doors are open. */
export const stopAt = (t: number) => { const now = nowAt(t); return soft(now, PRESS[0], PRESS[1]) * (1 - soft(now, OPEN[1] - 12, OPEN[1] + 6)); };
/** The STOP button goes in once. */
export const pressAt = (t: number) => { const now = nowAt(t); return soft(now, PRESS[0] - 6, PRESS[0] + 2) * (1 - soft(now, PRESS[0] + 6, PRESS[0] + 18)); };
/** Steering wheel, degrees: into the stop, straight, out again, and small corrections while it rolls. */
export const steerAt = (t: number) => {
  const now = nowAt(t);
  return 34 * (soft(now, 46, 74) - soft(now, 80, 106)) - 40 * (soft(now, 262, 290) - soft(now, 296, 326)) + 3 * speedAt(t) * Math.sin((2 * Math.PI * now) / 110);
};
/** The indicator arrow: one soft beat in 40 ticks, right before the stop and left when it goes. */
export const indicatorAt = (t: number): { side: -1 | 1; lit: number } => {
  const now = nowAt(t);
  const side = now < 180 ? 1 : -1;
  const from = side === 1 ? 34 : 244;
  const beats = side === 1 ? 2 : 2;
  const p = (now - from) / 40;
  return { side, lit: p <= 0 || p >= beats ? 0 : 0.5 - 0.5 * Math.cos(2 * Math.PI * p) };
};
/** The body of the bus rocks a little while it rolls and nods when it stops. */
export const rockAt = (t: number) => { const now = nowAt(t); return 0.3 * speedAt(t) * Math.sin((2 * Math.PI * now) / 33) - 0.7 * (soft(now, 84, 104) - soft(now, 104, 126)); };
