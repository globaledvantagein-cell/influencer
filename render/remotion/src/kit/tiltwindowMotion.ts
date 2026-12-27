import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * A tilt-and-turn window does two things with one handle, and only while it is shut: handle up = the top leans into the room, handle
 * sideways = it swings open on its hinges. The sash is heavy and is led by hand; the curtain is a light cloth in the air that comes in.
 * State: angle of the swing + speed, tilt + speed, how far the curtain is blown into the room + speed. Degrees, except the last (0 to 1).
 */
export const LOOP = 330;
const [UP, TILTED, UPRIGHT] = [[8, 26], 30, 92];
const [SIDEWAYS, OPENS, SHUTS] = [[114, 130], 134, 240];
const DOWN = [296, 312];
const [WIDE, LEAN] = [74, 7.5];

const run = simulate(LOOP, [0, 0, 0, 0, 0, 0], (s, time, dt) => {
  const lead = (value: number, speed: number, from: number, till: number, far: number, w: number) => {
    const isOut = time > from && time < till;
    const start = isOut ? soften(time, from, from + 14) : soften(time, till, till + 14);
    return w * w * start * ((isOut ? far : 0) - value) - 2 * w * speed;
  };
  s[1] += lead(s[0], s[1], OPENS, SHUTS, WIDE, 0.105) * dt;
  s[0] = Math.max(0, s[0] + s[1] * dt);
  s[3] += lead(s[2], s[3], TILTED, UPRIGHT, LEAN, 0.14) * dt;
  s[2] = Math.max(0, s[2] + s[3] * dt);
  // the wind comes in slow gusts, through the gap a little, through the open window a lot
  const wind = (0.18 * s[2]) / LEAN + (0.8 * s[0]) / WIDE;
  const gust = 0.78 + 0.22 * Math.sin(time / 15) + 0.1 * Math.sin(time / 8.3 + 1);
  s[5] += (0.0065 * (wind * gust - s[4]) - 0.085 * s[5]) * dt;
  s[4] += s[5] * dt;
});
const calm = (c: number) => soften(c, LOOP, LOOP - 10); // what little is left when the story starts again
export const sashTurn = (t: number) => stateAt(run, 0, t % LOOP) * calm(t % LOOP);
export const sashTilt = (t: number) => stateAt(run, 2, t % LOOP) * calm(t % LOOP);
export const curtainWind = (t: number) => stateAt(run, 4, t % LOOP) * calm(t % LOOP);
/** Where the handle points: 0 = down (shut), 90 = sideways (swing), 180 = up (tilt). */
export const handleTurn = (t: number) => { const c = t % LOOP; return 180 * soften(c, UP[0], UP[1]) - 90 * soften(c, SIDEWAYS[0], SIDEWAYS[1]) - 90 * soften(c, DOWN[0], DOWN[1]); };
/** Mist on the panes: it goes while the window is wide open and slowly comes back. */
export const mist = (t: number) => { const c = t % LOOP; return 1 - soften(c, 150, 214) + soften(c, 290, LOOP); };
