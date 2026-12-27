import { during, soft } from "./calm";

/** Vocabulary exercise, ticks of the story: card with a gap, the right answer goes down and turns green, the gap is filled, the card turns over to the next word. For ever. */
const FIRST = 16;
export const EVERY = 104;
export const WORDS = 3;
const TURN = 22; // half a turn of the card to each side of the change
const nowAt = (t: number) => { const since = Math.max(0, t - FIRST); return { round: Math.floor(since / EVERY), now: t < FIRST ? 0 : since % EVERY }; };
/** The word on the card. */
export const wordAt = (t: number) => nowAt(t).round % WORDS;
/** How wide the card is seen: 1 flat, 0 on its edge (then the word changes). */
export const cardAt = (t: number) => { const { round, now } = nowAt(t); return Math.max(0.02, Math.cos((Math.PI / 2) * (soft(now, EVERY - TURN, EVERY) + (round > 0 ? 1 - soft(now, 0, TURN) : 0)))); };
/** The right button: how deep it is pressed and how green it is. */
export const pressAt = (t: number) => during(nowAt(t).now, 32, 58, 10, 14);
export const rightAt = (t: number) => { const { now } = nowAt(t); return soft(now, 40, 56) * (1 - soft(now, EVERY - TURN, EVERY)); };
export const tickAt = (t: number) => { const { now } = nowAt(t); return soft(now, 48, 62) * (1 - soft(now, EVERY - TURN, EVERY - 6)); };
/** The bar: one third for each word; before the first word of a new round it runs back slowly. */
export const barAt = (t: number) => {
  const { round, now } = nowAt(t);
  const k = round % WORDS;
  return k === 0 && round > 0 ? (1 - soft(now, 0, 36)) + (soft(now, 48, 70)) / WORDS : (k + soft(now, 48, 70)) / WORDS;
};
