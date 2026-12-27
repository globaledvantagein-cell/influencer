import { loop, soft } from "./calm";

/**
 * Dentist's treatment place, ticks of the story: the chair rises and lies back, the lamp swings over it and lights up, the tray comes,
 * the cup is filled, the screen writes a tick; then water runs round the bowl for ever.
 */
const [BACK, LAMP, TRAY, LIGHT, FILL, CHECK] = [[8, 66], [46, 92], [62, 106], [90, 106], [104, 136], [122, 138]];
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const chairAt = (t: number) => {
  const p = soft(t, BACK[0], BACK[1]);
  return { back: mix(66, 13, p), legs: mix(-52, -7, p), seat: mix(27, 34, soft(t, BACK[0], BACK[1] - 14)), tilt: mix(3, 6, p) };
};
/** Place of the lamp over the floor; the arm follows it with two links. */
export const lampAt = (t: number): [number, number, number] => { const p = soft(t, LAMP[0], LAMP[1]); return [mix(14, 45, p), mix(45, 25, p), mix(92, 80, soft(t, LAMP[0] + 8, LAMP[1]))]; };
export const lightAt = (t: number) => soft(t, LIGHT[0], LIGHT[1]);
/** Direction of the arm of the tray, degrees. */
export const trayAt = (t: number) => mix(-142, -56, soft(t, TRAY[0], TRAY[1]));
export const fillAt = (t: number) => { const p = Math.min(1, Math.max(0, (t - FILL[0] - 5) / (FILL[1] - FILL[0] - 5))); return { share: p, runs: soft(t, FILL[0], FILL[0] + 5) * (1 - soft(t, FILL[1], FILL[1] + 5)) }; };
export const checkAt = (t: number) => soft(t, CHECK[0], CHECK[1]);
/** Water that runs round the bowl: grows out of its spout after the cup is full. */
export const rinseAt = (t: number) => ({ share: soft(t, 138, 166), turn: loop(t, 138, 60) });
/** The line that goes over the picture of the tooth. */
export const scanAt = (t: number) => 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 130);
