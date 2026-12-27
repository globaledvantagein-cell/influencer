import { soft } from "./calm";

/** Exam hall, ticks of the story: papers come down on the desks, the pen writes line after line, the clock goes round, the pen lies down, tick. */
export const LINES = 4;
const WRITE = 96;
const EVERY = 32;
const LONG = 25;
const END = WRITE + LINES * EVERY;
/** Paper `i` on its way down: 0 above, 1 on the desk. */
export const paperAt = (t: number, i: number) => soft(t, 14 + i * 8, 46 + i * 8);
/** How much of line `i` is written. */
export const lineAt = (t: number, i: number) => soft(t, WRITE + i * EVERY, WRITE + i * EVERY + LONG);
/** The pen: `up` 1 lying beside the paper, 0 writing; `row` counts lines (with parts between them), `along` 0 to 1 on the line. */
export const penAt = (t: number) => {
  const now = Math.min(LINES * EVERY - 0.001, Math.max(0, t - WRITE));
  const k = Math.floor(now / EVERY);
  const part = now % EVERY;
  const back = k < LINES - 1 ? soft(part, LONG, EVERY) : 0;
  return { up: 1 - soft(t, WRITE - 24, WRITE) + soft(t, END, END + 26), row: k + back, along: soft(part, 0, LONG) * (1 - back), shake: Math.sin(now * 0.9) * soft(part, 0, 4) * (1 - soft(part, LONG - 4, LONG)) };
};
/** The hand of the clock, 0 to 1 once round. */
export const clockAt = (t: number) => soft(t, 80, END + 6);
export const tickAt = (t: number) => soft(t, END + 20, END + 46);
/** The thin hand goes on for ever: turns. */
export const secondAt = (t: number) => t / 420;
