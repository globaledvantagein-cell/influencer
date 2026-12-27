import { loop, soft } from "./calm";

/** Hospital bed, ticks of the story: the back part rises slowly, the drip drips, the curves on the monitor run; both go on for ever. */
const [FROM, TO] = [18, 104];
/** Angle of the back part in degrees. */
export const backAt = (t: number) => 52 * soft(t, FROM, TO);
/** The key on the handset glows while the motor runs. */
export const motorAt = (t: number) => soft(t, FROM - 6, FROM + 4) * (1 - soft(t, TO - 4, TO + 10));
/** Place of the gap in the curves, 0 to 1. */
export const sweepAt = (t: number) => ((t + 60) % 112) / 112;
/** A drop grows (0 to 1) and falls (0 to 1). */
export const dropAt = (t: number) => { const p = loop(t, 0, 46); return { grown: soft(p, 0, 0.55), fallen: Math.max(0, (p - 0.62) / 0.38) ** 2 }; };
export const swingAt = (t: number) => Math.sin(t / 34);
