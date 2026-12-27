import type { Spot } from "./homeSpace";
import { soften } from "./softSteps";

/**
 * The carton opens, then piece after piece rises out of it, grows on its way and sits down at its place: wall cupboards first, the units
 * below them with the cooker, the tap, the small things. Then water runs once, the oven gets its light, the pot steams.
 */
const { sin, PI } = Math;
/** Moment at which each piece leaves the carton. */
const START = { cups: 30, hood: 46, glass: 62, drawers: 82, cooker: 98, basin: 118, tap: 138, pot: 156, board: 170 };
export type Piece = keyof typeof START;
const FLIGHT = 36;
export const isOut = (piece: Piece, t: number) => t > START[piece];
/** Still in the opening of the carton: its near wall hides the lower part. */
export const isRising = (piece: Piece, t: number) => t < START[piece] + 11;
export const isThere = (piece: Piece, t: number) => t >= START[piece] + FLIGHT;
const share = (piece: Piece, t: number) => soften(t, START[piece] + 4, START[piece] + FLIGHT);
/** Size and place of a piece on its way from the carton (`mouth`) to its own middle. */
export const wayOf = (piece: Piece, t: number, mouth: Spot, middle: Spot) => {
  const p = share(piece, t);
  const up = soften(t, START[piece], START[piece] + 18) * (1 - p);
  return { size: 0.16 + 0.84 * soften(t, START[piece] + 6, START[piece] + FLIGHT - 2), x: mouth[0] + (middle[0] - mouth[0]) * p, y: mouth[1] + (middle[1] - mouth[1]) * p - 34 * up - 7 * sin(PI * p) };
};
/** Shadow on wall and floor: it comes as the piece gets near. */
export const shadeOf = (piece: Piece, t: number) => soften(t, START[piece] + FLIGHT - 12, START[piece] + FLIGHT);
export const flapsAt = (t: number) => soften(t, 6, 30);
const END = START.board + FLIGHT;
export const waterAt = (t: number) => soften(t, END + 4, END + 12) - soften(t, END + 74, END + 82);
export const leverAt = (t: number) => soften(t, END, END + 10) - soften(t, END + 70, END + 80);
export const lampAt = (t: number) => soften(t, END - 6, END + 12);
export const ovenAt = (t: number) => soften(t, END + 8, END + 34) * (0.9 + 0.1 * sin(t / 26));
export const steamAt = (t: number) => soften(t, END + 24, END + 64);
export const lidAt = (t: number) => steamAt(t) * (0.5 + 0.5 * sin(t / 13)) * 1.1;
export const cloudAt = (t: number) => 5 * sin(t / 130);
