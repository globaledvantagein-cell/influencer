import { mix } from "../vfxTools";
import { soft, softStart, standUp } from "./packTiming";

/**
 * A bottle that crosses the sea. Time in frames, lengths in pixels of a Short (90 px = 1 m).
 *  - Waves in deep water: every length has its own speed, w = sqrt(g k), so three trains always make new shapes. Steep waves have
 *    sharp crests and flat valleys (second term after Stokes, half of k A).
 *  - A bottle is small against the waves: it goes up and down with the water under it, turns with its slope, and swings a little
 *    longer than the wave (its heavy end is the thick bottom).
 *  - The wind drops at the coast; from then on the water stops the bottle: its speed falls like exp(-t / 16).
 */
const GRAVITY = 0.98; // pixels per frame²
const TRAINS = [{ k: 0.0128, high: 24, at: 0 }, { k: 0.0241, high: 11, at: 1.7 }, { k: 0.043, high: 4.6, at: 4.1 }] as const;
export const [NIGHT, DAWN, COAST, POPS, OPENS] = [96, 172, 206, 244, 252];
const SPEED = 7.4;
/** How far the bottle has come. */
export const travelled = (t: number) => SPEED * Math.min(t, COAST) + (t > COAST ? SPEED * 16 * (1 - Math.exp(-(t - COAST) / 16)) : 0);
export const JOURNEY = travelled(400);
/** Weather: fresh wind, a storm before the night, calm at the coast. */
export const windAt = (t: number) => 0.85 + 0.75 * soft(t, 26, 74) * (1 - soft(t, 84, 132)) - 0.4 * soft(t, 170, 230);
/** Height of the sea above its middle at the place x (world), `shift` tells the layers apart. */
export const seaAt = (x: number, t: number, wind: number, shift: number) => TRAINS.reduce((sum, { k, high, at }) => {
  const a = high * wind;
  const p = k * x - Math.sqrt(GRAVITY * k) * t + at + shift * 2.3;
  return sum + a * (Math.cos(p) + 0.5 * k * a * 2.2 * Math.cos(2 * p));
}, 0);
/** Height and slope of the water under something `long` pixels long. */
export const floatAt = (x: number, t: number, wind: number, shift: number, long: number) => {
  const h = (d: number) => seaAt(x + d * long, t, wind, shift);
  return { up: (h(-0.4) + h(-0.15) + h(0.15) + h(0.4)) / 4, tilt: (Math.atan2(h(-0.4) - h(0.4), long * 0.8) * 180) / Math.PI };
};
/** Light of the day, 0 = day, 1 = night. */
export const nightAt = (t: number) => { return soft(t, NIGHT - 24, NIGHT + 22) * (1 - soft(t, DAWN - 16, DAWN + 32)); };
/** The cork in slow motion: up with the pressure, then only gravity; it dips into the sea, comes up again and swims. */
const SLOW = 0.42;
export const corkAt = (t: number) => {
  const own = softStart(t - POPS, 10) * SLOW;
  const a = Math.min(34, own);
  const swims = Math.max(0, own - 34) / SLOW;
  const [fall, dive] = [(GRAVITY * 34 - 15) * SLOW, Math.exp(-swims / 18)]; // it goes on as fast as it came
  return { x: 3.4 * a + 57 * (1 - Math.exp(-swims / 40)), y: -15 * a + 0.5 * GRAVITY * a * a + (fall / 0.12) * dive * Math.sin(swims * 0.12) + 5 * Math.sin(swims * 0.08) * (1 - dive), turn: a * 11 + 83 * (1 - Math.exp(-swims / 18)) };
};
/** The letter opens like a blind that is braked: hardly over its width, then still. */
export const openAt = (t: number) => Math.max(0, standUp(t - OPENS - 22, 50));
/** Sun and moon rise and set on an arc: 0 = just up, 1 = down again. */
export const arcAt = (t: number, from: number, to: number) => { const s = (t - from) / (to - from); return s < -0.1 || s > 1.1 ? null : { x: mix(0.12, 0.88, s), up: Math.sin(Math.PI * s) }; };
