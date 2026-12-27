import { loop, soft } from "./calm";
import { cruise } from "./softSteps";

/**
 * Milling machine, ticks of the story: cutter down, round the pocket, two holes, cutter up, table out, new block in. For ever.
 * The spindle only goes up and down; the table carries the block under it, as in the real machine.
 */
const FIRST = 6;
const EVERY = 300;
const [DOWN, ROUND, LIFT, TO_FIRST, HOLE_1, TO_SECOND, HOLE_2, UP, OUT, IN] = [[0, 16], [14, 128], [126, 136], [132, 146], [144, 164], [162, 174], [172, 192], [194, 212], [208, 250], [252, 292]];
export const POCKET = { x: 10.4, y: 4.4, r: 3.4 }; // half sizes of the way of the cutter, radius of its corners
export const HOLES = [5.4, -5.4];

/** The way round the pocket, clockwise from its left end, and then through its middle to the right: `s` from 0 to 1. */
export const pocketAt = (s: number): [number, number] => {
  const { x, y, r } = POCKET;
  const [a, b, c] = [2 * (x - r), 2 * (y - r), (Math.PI / 2) * r];
  let way = Math.min(1, Math.max(0, s)) * (2 * a + 2 * b + 4 * c + 2 * x);
  const parts: [number, (k: number) => [number, number]][] = [];
  const bend = (cx: number, cy: number, from: number): [number, (k: number) => [number, number]] => [c, (k) => { const q = ((from - 90 * k) * Math.PI) / 180; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; }];
  parts.push([b / 2, (k) => [-x, (k * b) / 2]], bend(-x + r, y - r, 180), [a, (k) => [-x + r + k * a, y]], bend(x - r, y - r, 90), [b, (k) => [x, y - r - k * b]], bend(x - r, -y + r, 0), [a, (k) => [x - r - k * a, -y]], bend(-x + r, -y + r, -90), [b / 2, (k) => [-x, -y + r + (k * b) / 2]], [2 * x, (k) => [-x + 2 * x * k, 0]]);
  for (const [long, at] of parts) { if (way <= long) return at(way / long); way -= long; }
  return [x, 0];
};
export const cncAt = (t: number) => {
  const now = t < FIRST ? 0 : (t - FIRST) % EVERY;
  const round = cruise(now, ROUND[0], ROUND[1], 12);
  const [first, second] = [soft(now, HOLE_1[0], HOLE_1[0] + 10), soft(now, HOLE_2[0], HOLE_2[0] + 10)];
  const [a, b] = [soft(now, TO_FIRST[0], TO_FIRST[1]), soft(now, TO_SECOND[0], TO_SECOND[1])];
  const [px, py] = pocketAt(round);
  const place: [number, number] = [px + (HOLES[0] - px) * a + (HOLES[1] - HOLES[0]) * b, py * (1 - a)];
  // height of the cutter above the bottom of the pocket: 0 while it cuts, 1 quite up
  const over = 0.42;
  const up = 1 - soft(now, DOWN[0], DOWN[1]) + over * soft(now, LIFT[0], LIFT[1]) - over * first + over * soft(now, HOLE_1[1] - 8, HOLE_1[1]) - over * second + soft(now, UP[0], UP[1]);
  const away = soft(now, OUT[0], OUT[1]) - soft(now, IN[0], IN[1]);
  const isNew = now >= OUT[1];
  const cutting = Math.min(1, soft(now, 10, 18) * (1 - soft(now, ROUND[1] - 6, ROUND[1] + 2)) + soft(now, HOLE_1[0] + 2, HOLE_1[0] + 8) * (1 - soft(now, HOLE_1[1] - 8, HOLE_1[1])) + soft(now, HOLE_2[0] + 2, HOLE_2[0] + 8) * (1 - soft(now, HOLE_2[1], HOLE_2[1] + 6)));
  return {
    place: [place[0] * (1 - soft(now, UP[1], OUT[1])) + (isNew ? -POCKET.x * soft(now, IN[0], IN[1]) : 0), place[1]] as [number, number],
    round: isNew ? 0 : round, isDug: !isNew && now > 9, holes: isNew ? [0, 0] : [first, second], up, away, cutting,
    flow: soft(now, 0, 10) * (1 - soft(now, UP[0] - 8, UP[0] + 4)),
    done: soft(now, UP[0], UP[0] + 14) * (1 - soft(now, IN[1] - 14, IN[1])),
  };
};
/** The cutter turns; seen are only its two bright edges that wander across. */
export const spinAt = (t: number) => (t / 22) % 1;
export const chipAt = (t: number, i: number, n: number) => loop(t + (i * 34) / n + 100, 0, 34);
export const dropAt = (t: number, i: number) => loop(t + i * 67, 0, 190);
