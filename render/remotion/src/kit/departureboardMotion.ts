import { soft } from "./calm";

/** Split-flap board, ticks of the story: three rows turn to their cities one after the other, letter by letter; later one row at a time turns round once more. */
const ALPHABET = " ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ";
export const CELLS = 7;
const BEFORE = ["KÖLN", "BREMEN", "LEIPZIG"];
export const CITIES = ["MÜNCHEN", "BERLIN", "HAMBURG"];
const START = 14; // first leaf of the first row
const ROW_LATER = 27;
const CELL_LATER = 3.4;
const LEAF_LONG = 8.5; // one leaf falls
const AGAIN = { from: 216, every: 96, leaves: 3 };
const letterOf = (word: string, cell: number) => word[cell] ?? " ";
/** The letter `back` leaves before this one on the drum. */
const before = (letter: string, back: number) => { const n = ALPHABET.length; return ALPHABET[(((ALPHABET.indexOf(letter) - back) % n) + n) % n]; };

/** What a cell shows: the letter that goes, the letter that comes, and how far the leaf has fallen (0 to 1). */
export const cellAt = (t: number, row: number, cell: number) => {
  const goal = letterOf(CITIES[row], cell);
  const start = START + row * ROW_LATER + cell * CELL_LATER;
  const leaves = 4 + ((cell * 2 + row) % 3);
  const way = leaves * soft(t, start, start + leaves * LEAF_LONG);
  if (way >= leaves) {
    // long after: a whole round of the drum, shown by three leaves
    const since = t - AGAIN.from - row * AGAIN.every - cell * CELL_LATER;
    if (since <= 0) return { from: goal, to: goal, fall: 0 };
    const again = AGAIN.leaves * soft(since % (AGAIN.every * CITIES.length), 0, AGAIN.leaves * LEAF_LONG);
    const done = Math.floor(again);
    if (done >= AGAIN.leaves) return { from: goal, to: goal, fall: 0 };
    return { from: done === 0 ? goal : before(goal, AGAIN.leaves - done), to: before(goal, AGAIN.leaves - done - 1), fall: again - done };
  }
  const done = Math.floor(way);
  return { from: done === 0 ? letterOf(BEFORE[row], cell) : before(goal, leaves - done), to: before(goal, leaves - done - 1), fall: way - done };
};
/** Lamp at the head of a row: on when its city is there, then a slow wave from row to row. */
export const lampAt = (t: number, row: number) => {
  const there = START + row * ROW_LATER + CELLS * CELL_LATER + 5 * LEAF_LONG;
  return soft(t, there, there + 14) * (0.62 + 0.38 * Math.cos((t / 75) * 2 * Math.PI - row * 1.4));
};
/** Second hand in degrees: it glides once round in a minute. */
export const secondsAt = (t: number) => 90 + t * 0.25 * 0.8;
