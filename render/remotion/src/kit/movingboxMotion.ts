import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * How a removal box is packed. The flat tube is pulled open, its bottom is folded in and taped, it is tipped up onto that bottom; the lid
 * flaps fall outwards by their own weight against the stiff crease, things are let down, the lid is shut and taped, a label is put on and
 * the plant, which nobody tapes into a box, comes to stand on top.
 * State: angle and speed of the long lid flaps, of the short ones, lean of the plant and its speed. 0 = upright, 90 = outwards, -90 = shut.
 */
export const OPENED = [3, 27] as const;
export const SHORT_IN = [22, 36] as const; // bottom flaps
export const LONG_IN = [30, 46] as const;
export const TAPE_LOW = [46, 66] as const;
export const TIP = [68, 92] as const;
export const DROPS = { books: [94, 101, 108, 115], mug: 126, lamp: 134 } as const; // first moment of each thing on its way down
export const FALL = 24; // ticks a thing needs to come down
export const CLOSE = [164, 172] as const; // short flaps, long flaps
export const TAPE_TOP = [204, 226] as const;
export const LABEL = [228, 244] as const;
export const PLANT = [240, 264] as const;
const END = 420;

const run = simulate(END, [0, 0, 0, 0, 0, 0], (s, time, dt) => {
  const isFree = time > TIP[1] - 8;
  [[0, CLOSE[1], 118], [2, CLOSE[0], 112]].forEach(([i, shut, rest]) => {
    const wanted = !isFree ? 0 : time < shut ? rest : -90;
    const start = !isFree ? 0 : time < shut ? soften(time, TIP[1] - 8, TIP[1] + 8) : soften(time, shut, shut + 12);
    s[i + 1] += (0.034 * start * (wanted - s[i]) - 0.34 * s[i + 1]) * dt;
    s[i] += s[i + 1] * dt;
  });
  // the leaves come to rest later than the pot
  const stop = time > PLANT[1] - 9 && time < PLANT[1] ? 0.16 : 0;
  s[5] += (stop - 0.03 * s[4] - 0.11 * s[5]) * dt;
  s[4] += s[5] * dt;
});
export const longFlap = (t: number) => stateAt(run, 0, t);
export const shortFlap = (t: number) => stateAt(run, 2, t);
export const plantLean = (t: number) => stateAt(run, 4, t);
/** 0 = high above the box, 1 = in its place: it comes quickly, is slowed down by the hands that do not show, and is set down. */
export const fallen = (t: number, from: number, length = FALL) => { const p = soften(t, from, from + length); return 1 - (1 - p) ** 1.25; };
