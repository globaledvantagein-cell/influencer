import { soft } from "./calm";

/** Forklift, ticks of the story: it drives its forks into the pallet, tilts the mast back and lifts the load; the lamp on its roof turns for ever. */
const [DRIVE, FREE_LIFT, TILT, LIFT] = [[8, 66], [70, 82], [78, 98], [92, 158]];
export const WAY = 38;
/** Place of the truck along its way. */
export const driveAt = (t: number) => WAY * soft(t, DRIVE[0], DRIVE[1]);
/** Mast leaning back, degrees. */
export const tiltAt = (t: number) => 4 * soft(t, TILT[0], TILT[1]);
/** Height of the forks above their place near the floor. */
export const liftAt = (t: number) => 3 * soft(t, FREE_LIFT[0], FREE_LIFT[1]) + 60 * soft(t, LIFT[0], LIFT[1]) + 0.9 * soft(t, LIFT[1], LIFT[1] + 40) * Math.sin((t - LIFT[1]) / 16);
/** Is the load on the forks? From here on it moves with them. */
export const LOADED = FREE_LIFT[0] + 3;
/** Where the light of the roof lamp looks, radians; it turns once in two seconds. */
export const beaconAt = (t: number) => (t / 48) * 2 * Math.PI;
/** Steering wheel, degrees. */
export const steerAt = (t: number) => 26 * (soft(t, 10, 26) - 2 * soft(t, 30, 46) + soft(t, 48, 62));
