import { soft } from "./calm";

/** Workshop cart, ticks of the story: one drawer at a time comes out, shows its tools and goes back (only one can be open); round and round for ever. */
const FIRST = 12;
const EVERY = 112;
const MOVE = 30; // a drawer opens or closes
const REST = 88; // it starts to close
export const OPENING = 3; // the three upper drawers take part
/** How far drawer `i` is out, 0 to 1. */
export const drawerAt = (t: number, i: number) => {
  const since = t - FIRST - i * EVERY;
  if (since <= 0) return 0;
  const now = since % (EVERY * OPENING);
  return soft(now, 0, MOVE) - soft(now, REST, REST + MOVE);
};
/** The spanner that is needed comes out of its foam and goes back, 0 to 1. */
export const liftAt = (t: number) => { const now = Math.max(0, t - FIRST) % (EVERY * OPENING); return soft(now, 34, 50) - soft(now, 66, 82); };
