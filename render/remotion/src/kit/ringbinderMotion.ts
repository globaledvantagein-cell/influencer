import { soft } from "./calm";
import { minJerk } from "./objectStyle";
import { simulate, stateAt } from "./physics";

/**
 * How a lever arch file is used: the lever goes up and its roller pushes the arches open, sheets come down on the posts, the lever goes down, the
 * clamp slides over the arches onto the pile, the cover falls shut, the file is tipped onto its lower edge and pushed into the row.
 * Lengths: 1 mm = 0.34 units. Times are ticks of the story.
 */
export const LEVER_UP = 6;
export const FIRST_SHEET = 20;
export const SHEET_EVERY = 19;
export const SHEETS = 4;
const GLIDE = 24; // a sheet's way through the air until it hovers over the posts
export const LEVER_DOWN = 116;
export const CLAMP = 130;
export const SHUT = 148;
export const TIP = 194;
export const PUSH = 228;
export const HOME = 248;

const part = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** Lever: 0 = lies flat, 1 = stands up. */
export const leverAt = (t: number) => soft(t, LEVER_UP, LEVER_UP + 18) - soft(t, LEVER_DOWN, LEVER_DOWN + 18);
/** The roller first runs along the crank without moving it much: the arches follow late and come to rest early. */
export const archAt = (t: number) => { const k = leverAt(t); return minJerk(Math.min(1, Math.max(0, (k - 0.12) / 0.8))); };

/** A sheet let go over the pile: it falls, and the air under it that has to get out brakes it more the lower it is. */
const HOVER = 15;
const fall = simulate(40, [HOVER, 0], (s, _time, dt) => {
  const cushion = 0.16 + 1.5 / (s[0] + 0.5);
  s[1] += (-0.16 - cushion * s[1]) * dt;
  s[0] = Math.max(0, s[0] + s[1] * dt);
});
export type SheetPose = { there: number; x: number; y: number; z: number; turn: number; droop: number };
/** Pose of sheet `i`: away from its place in x and y, height over the pile, turn in degrees, how much its free edges hang. */
export const sheetAt = (i: number, t: number): SheetPose | null => {
  const s = t - FIRST_SHEET - i * SHEET_EVERY;
  if (s <= 0) return null;
  const p = minJerk(part(s, 0, GLIDE));
  const z = s < GLIDE - 4 ? HOVER : stateAt(fall, 0, s - GLIDE + 4);
  const side = i % 2 ? -1 : 1;
  return { there: Math.min(1, s / 2.4), x: (1 - p) * -10 * (i % 2 ? 0.2 : 1), y: (1 - p) * 20, z: z + (1 - p) * 20, turn: (1 - p) * 9 * side, droop: Math.min(1, z / HOVER) * (0.75 + 0.25 * Math.sin(s * 0.16)) };
};
/** Clamp: way along the arch, 0 = parked on the open arch near its shaft, 1 = down on the pile. */
export const clampAt = (t: number) => soft(t, CLAMP, CLAMP + 20);
/** Front cover: 0 = lies open, 1 = shut. It is lifted, passes the top and falls slowly on the trapped air. */
export const coverAt = (t: number) => { const p = part(t, SHUT, SHUT + 44); return minJerk(p); };
/** File tipped from lying (0) to standing (1). */
export const tipAt = (t: number) => soft(t, TIP, TIP + 36);
/** Pushed into the row (1). */
export const pushAt = (t: number) => soft(t, PUSH, HOME);
/** Then for ever: the finger hole pulls the file out a little, and it slides back. */
const REST = 70;
const EVERY = 190;
export const pullAt = (t: number) => { const s = t - HOME - REST; if (s < 0) return 0; const q = s % EVERY; return soft(q, 0, 40) - soft(q, 70, 112); };
