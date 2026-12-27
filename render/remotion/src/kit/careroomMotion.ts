import { loop, soft } from "./calm";

/** Care room, ticks of the story: the rollator comes to the chair, then day after day a lid opens, its pill goes into the small cup, the lid closes. */
const ROLL = [8, 66];
const FIRST = 62;
const EVERY = 118;
const [OPEN, PILL, CLOSE] = [[0, 24], [24, 62], [70, 94]];
const WAY = 38;
/** How far the rollator still has to go. */
export const awayAt = (t: number) => WAY * (1 - soft(t, ROLL[0], ROLL[1]));
/** Which day it is (0 = Monday, goes on for ever) and how far the lid is open. */
export const dayAt = (t: number) => {
  const now = Math.max(0, t - FIRST);
  const count = Math.floor(now / EVERY);
  const part = now % EVERY;
  return { day: count % 7, open: soft(part, OPEN[0], OPEN[1]) * (1 - soft(part, CLOSE[0], CLOSE[1])), pill: Math.min(1, Math.max(0, (part - PILL[0]) / (PILL[1] - PILL[0]))), isFirst: count < 7 };
};
export const lampAt = (t: number) => soft(t, 20, 60);
/** Steam: position of wisp `i` on its way up, 0 to 1. */
export const steamAt = (t: number, i: number) => loop(t + 60 + i * 37, 0, 74);
