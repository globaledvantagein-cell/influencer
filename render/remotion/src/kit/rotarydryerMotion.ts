import { soften } from "./softSteps";

/**
 * Rotary clothes dryer in a garden. Folded at first; the ring slides up the pole and the struts push its four arms open. The washing comes
 * out of the basket piece by piece onto the side that faces us, then the dryer turns by a quarter for the next side. When all sides are
 * full, the wind takes over and turns it slowly for ever, a little faster and slower.
 */
const { sin, cos, sqrt, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
export const wind = (t: number) => sin(t / 21) * 0.6 + sin(t / 9.7 + 1) * 0.3 + sin(t / 5.3 + 2) * 0.1;

/* ---------------------------------------------------------------- opening: a linkage of pole, arm and strut */
export const HEAD = 92;
export const ARM = 60;
/** Where the strut holds the arm, measured from the ring, and how long the strut is. */
export const HOLD = 21;
const STRUT = 18.8;
const [FOLDED, OPEN] = [88.5, 28];
/** Angle of the arms above the horizontal, in degrees. */
export const armAngle = (t: number) => FOLDED + (OPEN - FOLDED) * soften(t, 10, 44);
/** The strut hangs on the head and has a fixed length, so the angle of the arms gives the height of the ring. */
export const ringHeight = (t: number) => { const a = rad(armAngle(t)); return HEAD - HOLD * sin(a) - sqrt(STRUT ** 2 - (HOLD * cos(a)) ** 2); };

/* ---------------------------------------------------------------- hanging up, side by side */
const [FIRST, PERIOD, TURN] = [44, 46, 22];
/** When each side faces us and gets its washing. */
export const sideStart = (side: number) => FIRST + side * PERIOD;
const FLIGHT = 20;
/** Start of the way of one piece; the second piece of a side follows a little later. */
export const pieceStart = (side: number, place: number) => sideStart(side) + place * 3.5;
/** 0 = in the basket, 1 = on the line: first up out of the basket, then across. */
export const pieceUp = (t: number, start: number) => soften(t, start, start + FLIGHT - 5);
export const pieceAcross = (t: number, start: number) => soften(t, start + 4, start + FLIGHT);
export const isHung = (t: number, start: number) => t >= start + FLIGHT;

/* ---------------------------------------------------------------- turning */
const LAST = sideStart(3) + FLIGHT + 6;
/** Distance after x ticks for something that takes `edge` ticks to reach the speed 1. */
const rolled = (x: number, edge: number) => (x <= 0 ? 0 : x < edge ? (x * x * x) / (edge * edge) - (x * x * x * x) / (2 * edge * edge * edge) : x - edge / 2);
/** Turn of the whole dryer as seen from above, in degrees. */
export const dryerTurn = (t: number) => {
  const quarters = [1, 2, 3].reduce((sum, side) => sum + soften(t, sideStart(side) - TURN + 2, sideStart(side) + 2), 0);
  const free = rolled(t - LAST, 60);
  return -90 * quarters - 0.62 * free - 7 * sin(free / 27) * soften(t, LAST, LAST + 80);
};
/** Degrees per tick: the washing trails behind it. */
export const turnSpeed = (t: number) => dryerTurn(t + 0.5) - dryerTurn(t - 0.5);
