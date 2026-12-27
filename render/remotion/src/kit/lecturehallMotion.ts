import { soft } from "./calm";

/** Lecture hall, ticks of the story: the blinds go down, the room gets darker, the projector throws the first slide; slides follow one another for ever. */
const [BLINDS, LAMP] = [[12, 52], [44, 72]];
const SLIDES = { first: 150, every: 130, change: 30, count: 3 };
export const blindsAt = (t: number) => soft(t, BLINDS[0], BLINDS[1]);
export const darkAt = (t: number) => soft(t, BLINDS[0] + 6, BLINDS[1] + 10);
export const beamAt = (t: number) => soft(t, LAMP[0], LAMP[1]);
/** How much of slide `i` is to be seen. */
export const slideAt = (t: number, i: number) => {
  const { first, every, change, count } = SLIDES;
  if (t < first) return i === 0 ? 1 : 0;
  const turn = Math.floor((t - first) / every);
  const now = (t - first) % every;
  const [come, go] = [soft(now, change / 2 - 2, change), soft(now, 0, change / 2 - 2)]; // the old one is gone before the new one comes
  return (turn + 1) % count === i ? come : turn % count === i ? 1 - go : 0;
};
/** Ticks since slide `i` came: its drawing grows then. */
export const slideAgeAt = (t: number, i: number) => {
  const { first, every, count } = SLIDES;
  const from = first + (i - 1) * every;
  return i === 0 || t < from ? (i === 0 ? 999 : 0) : (t - from) % (every * count);
};
/** Dust in the beam: place along the beam and across it. */
export const dustAt = (t: number, i: number) => ({ way: 0.24 + 0.66 * (0.5 + 0.5 * Math.sin(t / (150 + i * 9) + i * 2.1)), across: Math.sin(t / (110 + i * 13) + i * 1.3) * 0.7, up: Math.sin(t / (130 + i * 7) + i * 2.9) * 0.7 });
