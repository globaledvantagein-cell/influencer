import { soft } from "./calm";

/** First day at work, ticks of the story: the staff card is held to the reader, the sign turns green, the glass wings open; green light runs through the passage for ever. */
const [UP, BACK, OPEN] = [[12, 44], [60, 96], [56, 92]];
const READ = 48;
/** 0 = card beside the gate, 1 = on the reader. */
export const cardAt = (t: number) => soft(t, UP[0], UP[1]) - soft(t, BACK[0], BACK[1]);
export const greenAt = (t: number) => soft(t, READ, READ + 9);
/** The ring of the reader sends out one wave of light at the touch, 0 to 1. */
export const flashAt = (t: number) => soft(t, READ - 4, READ + 18);
/** Wings: 0 = across the passage, 1 = open. */
export const openAt = (t: number) => soft(t, OPEN[0], OPEN[1]);
/** Swing of the card on its band, degrees, after it has come back. */
export const swayAt = (t: number) => 3.2 * soft(t, BACK[1] - 20, BACK[1] + 10) * Math.sin((t - BACK[1]) / 15);
/** Place of the running light, 0 to 1, and how bright all lights are. */
export const runAt = (t: number) => (Math.max(0, t - OPEN[1]) / 66) % 1;
export const lightsAt = (t: number) => soft(t, OPEN[1] - 14, OPEN[1] + 6);
