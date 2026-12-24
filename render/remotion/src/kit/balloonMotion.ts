/**
 * A hot-air balloon of 2800 m³ is filled on a meadow, set up by the flame, flies over the land and comes down again, six
 * times faster than life. It has 5 tonnes of moving mass (most of it air), so it answers a burn only 10 to 20 seconds
 * later: the climb starts slowly and bends over with height, because the wind is stronger up there. It moves WITH the
 * wind, so it hangs upright and nothing flutters. The path follows a separate simulation of air temperature, lift and
 * drift. Lengths in metres.
 */
export const END = 440;
export const FAN = [22, 106];
export const RAISE = [108, 158];
export const OFF = 176;
export const TOUCH = 398;
export const BURNS: [number, number][] = [[108, 118], [128, 137], [148, 158], [172, 186], [218, 228], [262, 271], [302, 309]];
type P2 = [number, number];
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const curve = (points: P2[]) => { const n = points.length; const s = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0])); const m = points.map((_, i) => (i === 0 || i === n - 1 ? 0 : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]))); return (x: number) => { if (x <= points[0][0]) return points[0][1]; if (x >= points[n - 1][0]) return points[n - 1][1]; let i = 0; while (x > points[i + 1][0]) i++; const h = points[i + 1][0] - points[i][0]; const k = (x - points[i][0]) / h; return points[i][1] * (1 + 2 * k) * (1 - k) ** 2 + m[i] * h * k * (1 - k) ** 2 + points[i + 1][1] * k * k * (3 - 2 * k) + m[i + 1] * h * k * k * (k - 1); }; };
const height = curve([[0, 0], [OFF + 6, 0], [OFF + 24, 2.2], [OFF + 48, 9], [OFF + 84, 24], [OFF + 124, 40], [OFF + 150, 45], [OFF + 178, 36], [OFF + 206, 12], [TOUCH, 0], [END, 0]]);
export const heightAt = (t: number) => { const q = t - TOUCH; return height(t) + (q > 0 && q < 9 ? 0.7 * Math.sin((q / 9) * Math.PI) : 0); };
export const driftAt = curve([[0, 0], [OFF + 30, 0.3], [OFF + 60, 3], [OFF + 100, 14], [OFF + 140, 32], [OFF + 180, 52], [OFF + 206, 62], [TOUCH, 66], [TOUCH + 14, 68], [END, 68]]);
/** How full the envelope is; while it fills, waves run through the cloth from the fan to the crown. */
export const fillAt = (t: number) => (t < FAN[1] ? 0.06 + 0.72 * Math.min(1, Math.max(0, (t - FAN[0]) / (FAN[1] - FAN[0]))) : 0.78 + 0.22 * part(t, FAN[1], RAISE[1] - 8));
/** 0 = it lies on the meadow, 90 = it stands. Slow, fast, slow, and a little over the top. */
export const standAt = (t: number) => 90 * part(t, RAISE[0], RAISE[1]) + (t > RAISE[1] - 6 ? 3 * Math.exp(-(t - RAISE[1] + 6) / 12) * Math.sin((t - RAISE[1] + 6) * 0.24) : 0);
/** The basket is tipped up by the ropes at the end, with a hop; at the landing it leans and comes back. */
export const tipAt = (t: number) => { const q = t - RAISE[1] + 14; const up = 90 * (1 - part(t, RAISE[1] - 24, RAISE[1] - 14)) - (q > 0 ? 5 * Math.exp(-q / 6) * Math.sin(q * 0.6) : 0); const l = t - TOUCH; return up + (l > 0 ? 17 * Math.exp(-l / 12) * Math.sin(l * 0.24) : t > OFF + 6 ? 1.6 * Math.exp(-(t - OFF - 6) / 60) * Math.sin((t - OFF - 6) * 0.165) : 0); };
/** Light of the flame in the envelope: swells in six frames, fades in ten; one burn at a time. */
export const burnAt = (t: number) => BURNS.reduce((m, [a, b]) => Math.max(m, Math.min(1, Math.max(0, (t - a) / 6)) * (t > b ? Math.max(0, 1 - (t - b) / 10) : 1)), 0);
export const isBurning = (t: number) => BURNS.some(([a, b]) => t >= a && t < b);
/** Radius of the envelope (1 = widest) at the share s of its height: a cone below, widest above the middle, round on top. */
export const shapeAt = curve([[0, 0.3], [0.08, 0.46], [0.17, 0.61], [0.25, 0.74], [0.33, 0.85], [0.42, 0.93], [0.5, 0.98], [0.58, 1], [0.67, 0.98], [0.75, 0.93], [0.83, 0.81], [0.92, 0.59], [0.97, 0.36], [1, 0.001]]);
export const TALL = 2.1; // its height in shares of the largest radius
export const RADIUS = 8.7;
/** Camera: height of the eye, distance to the balloon. */
export const eyeAt = (t: number) => 2.4 + heightAt(t - 4) * 0.93;
export const farAt = (t: number) => 25 + 20 * part(t, OFF - 16, OFF + 70) - 14 * part(t, TOUCH - 60, TOUCH - 4);
export const ventAt = (t: number) => part(t, OFF + 146, OFF + 156) * (1 - part(t, TOUCH + 10, TOUCH + 24));
