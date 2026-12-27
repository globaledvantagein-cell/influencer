import { simulate, stateAt } from "./physics";
import { during, soften } from "./softSteps";

/**
 * How a house door answers the bell: the strike hums, the latch is free, the leaf is pushed and swings inwards; the closer above it brakes,
 * holds it for a while and then draws it shut slowly. The box tree beside it feels the air the leaf moves.
 * State: angle of the leaf (degrees) + speed, lean of the plant + speed.
 */
export const LOOP = 290;
export const PLATE_IN = [6, 40] as const; // the new name slides under its cover, only the first time
export const PRESS = [56, 78] as const; // the button goes down and comes up again
export const TALK = [74, 132] as const;
export const BUZZ = [112, 160] as const;
const OPEN = [126, 226] as const; // from the push to the moment the closer takes over
const WIDE = 74;

const run = simulate(LOOP, [0, 0, 0, 0], (s, time, dt) => {
  const isPushed = time > OPEN[0] && time < OPEN[1];
  const wanted = isPushed ? WIDE : 0;
  const pull = isPushed ? 0.0042 : 0.0062;
  const start = isPushed ? soften(time, OPEN[0], OPEN[0] + 16) : soften(time, OPEN[1], OPEN[1] + 16);
  // the oil in the closer brakes harder the faster it goes
  s[1] += (pull * start * (wanted - s[0]) - (isPushed ? 0.115 : 0.15) * s[1]) * dt;
  s[0] = Math.max(0, s[0] + s[1] * dt);
  s[3] += (s[1] * 0.05 - 0.03 * s[2] - 0.14 * s[3]) * dt;
  s[2] += s[3] * dt;
});
export const doorAngle = (t: number) => { const c = t % LOOP; return stateAt(run, 0, c) * soften(c, LOOP, LOOP - 12); };
export const plantLean = (t: number) => stateAt(run, 2, t % LOOP) * soften(t % LOOP, LOOP, LOOP - 12);
export const pressed = (t: number) => { const c = t % LOOP; return soften(c, PRESS[0], PRESS[0] + 9) * soften(c, PRESS[1], PRESS[1] - 9); };
export const talking = (t: number) => during(t % LOOP, TALK[0], TALK[1], 10);
export const buzzing = (t: number) => during(t % LOOP, BUZZ[0], BUZZ[1], 10);
/** Light in the stairs: on with the bell, off when the door is shut again. */
export const hallLight = (t: number) => during(t % LOOP, PRESS[0] + 12, LOOP - 4, 22);
export const plateWay = (t: number) => soften(t, PLATE_IN[0], PLATE_IN[1]);
