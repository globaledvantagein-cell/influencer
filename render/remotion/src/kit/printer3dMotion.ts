import { soft } from "./calm";

/** 3D printer, ticks of the story: head and bed draw layer after layer of a small house; then the head goes up and the bed shows the house. */
export const HOUSE = { wide: 38, deep: 28, wall: 19, roof: 17 };
export const FULL = HOUSE.wall + HOUSE.roof;
const [START, END] = [2, 168];
/** Height that is printed; at the beginning there are some layers already. */
export const heightAt = (t: number) => {
  const k = Math.min(1, Math.max(0, (t - START) / (END - START)));
  return 7 + (FULL - 7) * k;
};
/** 1 while it prints, 0 when head and bed are at rest. */
const busyAt = (t: number) => 1 - soft(t, END - 8, END + 14);
/** Side to side and front to back, -1 to 1: a rectangle with round corners, one round in about two seconds. */
const turnAt = (t: number) => (Math.min(t, END + 14) / 46) * 2 * Math.PI;
const flat = (v: number) => Math.sin((Math.PI / 2) * Math.sin(v));
export const sideAt = (t: number) => flat(turnAt(t)) * busyAt(t);
export const depthAt = (t: number) => flat(turnAt(t) + Math.PI / 2) * busyAt(t);
/** At the end: head goes up, then to the left; the bed comes to the front. */
export const parkUpAt = (t: number) => soft(t, END, END + 20);
export const parkSideAt = (t: number) => soft(t, END + 16, END + 48);
export const showAt = (t: number) => soft(t, END + 12, END + 48);
/** The spool gives as much as is printed; the fan on the head runs for ever. */
export const spoolAt = (t: number) => heightAt(t) * 0.11;
export const fanAt = (t: number) => (t / 60) * 2 * Math.PI;
export const doneAt = (t: number) => soft(t, END, END + 14);
/** Soft light in the bed, for ever. */
export const glowAt = (t: number) => 0.5 + 0.5 * Math.sin(t / 14);
