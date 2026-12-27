import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * A beach basket is made ready: the hood, some 30 kg of wood and wicker, is let back into its notch, the two foot rests are drawn out, the
 * awning unrolls, the little table folds down and gets a glass. Then a gust comes in from the sea: it bends the grass, lifts the awning
 * and sets the ball rolling, which the sand brakes to a stop.
 * State: angle of the hood + speed, awning swing + speed, bend of the grass + speed, way of the ball + speed.
 */
export const FEET = [[50, 70], [58, 78]] as const;
export const AWNING = [80, 108] as const;
export const TABLE = [104, 122] as const;
export const GLASS = 120;
const [HOOD, GUST] = [16, 146];
const REST = 31; // degrees
const END = 420;
/** After the first gust the wind breathes for ever; the period fits the end of the table, so it goes on without a step. */
const BREATH = 105;
const wind = (time: number) => 0.24 + 0.16 * Math.sin((time / BREATH) * Math.PI * 2) + 0.9 * Math.exp(-(((time - GUST - 16) / 15) ** 2));

const run = simulate(END, [0, 0, 0, 0, 0, 0, 0, 0], (s, time, dt) => {
  s[1] += (0.0115 * soften(time, HOOD, HOOD + 14) * (REST - s[0]) - 0.21 * s[1]) * dt;
  s[0] += s[1] * dt;
  const push = wind(time);
  s[3] += (0.02 * (push * 13 - s[2]) - 0.14 * s[3]) * dt;
  s[2] += s[3] * dt;
  s[5] += (0.03 * (push * 15 - s[4]) - 0.13 * s[5]) * dt;
  s[4] += s[5] * dt;
  // the ball: blown on by the gust, braked by soft sand the more slowly it goes
  const blown = time > GUST && time < GUST + 34 ? 0.096 * Math.sin(((time - GUST) / 34) * Math.PI) ** 2 : 0;
  s[7] = Math.max(0, s[7] + (blown - 0.0165 * s[7] - (s[7] > 0.02 ? 0.006 : 0)) * dt);
  s[6] += s[7] * dt;
});
const later = (t: number) => (t < END - 1 ? t : END - 1 - BREATH + ((t - END + 1) % BREATH));
export const hoodAngle = (t: number) => stateAt(run, 0, t);
export const awningSwing = (t: number) => stateAt(run, 2, later(t));
export const grassBend = (t: number) => stateAt(run, 4, later(t));
export const ballWay = (t: number) => stateAt(run, 6, t);
