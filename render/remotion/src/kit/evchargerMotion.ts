import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { cruise, soften } from "./softSteps";

/**
 * An electric car at a charging post under a roof with solar modules. The flap of the car opens, the plug is drawn out of its holder, comes
 * over and goes into the socket. The ring round the socket and the lamp of the post turn green, the battery on the display fills bar by bar.
 * Then the light in the cable goes on wandering and the shine of the sun passes over the modules.
 */
const { sin, sqrt, hypot, max } = Math;
/** Where the plug sits: its front end in the holder of the post and in the socket of the car. */
export const HOLDER: Vec3 = [59.9, 25, 8];
export const SOCKET: Vec3 = [29.5, 27, 14];
const OUT = 15; // so far it is drawn out before it moves sideways
export const flapAt = (t: number) => 152 * soften(t, 12, 34);
export const plugAt = along(HOLDER, [[26, 44, [HOLDER[0], HOLDER[1] + 2, HOLDER[2] + OUT]], [38, 78, [SOCKET[0], SOCKET[1], SOCKET[2] + OUT]], [74, 96, SOCKET]]);
/** 0 = off, 1 = the connection stands. */
export const linkAt = (t: number) => soften(t, 97, 112);
/** The battery: a rest at the beginning, full at the end. */
export const chargeAt = (t: number) => 0.2 + 0.8 * cruise(t, 108, 262, 24);
/** Slow breathing of the green lights, once in about three seconds. */
export const breath = (t: number) => 0.8 + 0.2 * sin(t / 14);
/** Place of light i of n in the cable: 0 = post, 1 = car. */
export const pulseAt = (t: number, i: number, n: number) => (((t - 108) / 78 + i / n) % 1 + 1) % 1;
/** Shine on the modules: 0 = left edge, 1 = right edge; most of the time it is away. */
export const shineAt = (t: number) => (((t + 40) / 210) % 1) * 1.9 - 0.3;
export const sunSway = (t: number) => sin(t / 60);

const LENGTH = 66; // of the cable
/** Points of the cable from the post to the plug: it hangs through as far as its length lets it and lies on the ground where it touches it. */
export const cablePoints = (from: Vec3, till: Vec3, n = 28): Vec3[] => {
  const way = hypot(till[0] - from[0], till[1] - from[1], till[2] - from[2]);
  const sag = sqrt(max(0, (LENGTH * LENGTH - way * way) * 0.24));
  return Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const s = i / n;
    const hang = 4 * s * (1 - s);
    const y = from[1] + (till[1] - from[1]) * s - sag * hang;
    // a soft lower limit: the ground
    const low = 1.6;
    const on = y > low + 6 ? y : low + 6 * Math.exp((y - low - 6) / 6);
    return [from[0] + (till[0] - from[0]) * s, on, from[2] + (till[2] - from[2]) * s + 5 * hang];
  });
};
