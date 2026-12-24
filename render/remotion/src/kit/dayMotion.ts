/**
 * One day over a small town at 51.5 degrees north, end of April, full moon: 360 frames = 24 hours, 1 degree of sky per
 * frame. Nothing is animated by hand; height and direction of sun and moon come from the formulas of astronomy, the
 * shadows from height / tan(sun height), the light on every wall from the angle between wall and sun. North is straight
 * up in the picture: walls that look to the right get the morning sun, walls to the left the evening sun.
 * a = direction south-east (right-down on the screen), b = south-west (left-down), z = up.
 */
export const LOOP = 360;
const RAD = Math.PI / 180;
const LAT = 51.5 * RAD;
export type V3 = [number, number, number];
export const hourAt = (t: number) => (4 + t / 15) % 24;
/** Height and direction (from north, clockwise) of a body with the given declination, `shift` degrees behind the sun. */
export const bodyAt = (t: number, declination = 12, shift = 0) => {
  const H = (15 * (4 + t / 15 - 12) + shift) * RAD;
  const d = declination * RAD;
  const el = Math.asin(Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(LAT) - Math.cos(d) * Math.cos(H) * Math.sin(LAT));
  return { el: el / RAD, az: ((az / RAD) + 360) % 360 };
};
export const sunAt = (t: number) => bodyAt(t);
export const moonAt = (t: number) => bodyAt(t, -8, 180);
/** Unit vector towards the body in the axes of the picture. */
export const towards = ({ el, az }: { el: number; az: number }): V3 => [Math.cos(el * RAD) * Math.cos((az - 135) * RAD), Math.cos(el * RAD) * Math.cos((az - 225) * RAD), Math.sin(el * RAD)];
/** How far the shadow of a point 1 high falls; never longer than 8. */
export const castAt = (v: V3): [number, number] => { const flat = Math.hypot(v[0], v[1]); const long = Math.min(8, flat / Math.max(0.001, v[2])); return [(-v[0] / flat) * long, (-v[1] / flat) * long]; };

type RGB = [number, number, number];
const hex = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, k: number): RGB => a.map((v, i) => v + (b[i] - v) * k) as RGB;
/** Colours by the height of the sun: top of the sky, lower sky, sunlight, light in the shade. */
const LIGHT: [number, RGB, RGB, RGB, RGB][] = ([
  [-18, "#101A3C", "#1F2D5A", "#000000", "#56689F"], [-8, "#243A78", "#5F639F", "#000000", "#6676AC"], [-4, "#3F5AA0", "#CB8DA0", "#000000", "#8089C8"], [0, "#6C88C4", "#FF9A66", "#8A4522", "#B2AED0"],
  [4, "#7FA6D8", "#FFC580", "#8C5C30", "#CFC6DA"], [15, "#6FB2EC", "#E8E6D2", "#74623F", "#C4C6D4"], [50, "#5AA9EE", "#C4E3FB", "#5C584E", "#C2C8D8"],
] as [number, string, string, string, string][]).map((r) => [r[0], hex(r[1]), hex(r[2]), hex(r[3]), hex(r[4])]);
export const lightAt = (el: number) => { let i = 0; while (i < LIGHT.length - 2 && el > LIGHT[i + 1][0]) i++; const [p, q] = [LIGHT[i], LIGHT[i + 1]]; const k = Math.min(1, Math.max(0, (el - p[0]) / (q[0] - p[0]))); return { top: mix(p[1], q[1], k), low: mix(p[2], q[2], k), sun: mix(p[3], q[3], k), shade: mix(p[4], q[4], k) }; };
export const css = (c: RGB) => `rgb(${c.map((v) => Math.round(Math.min(255, Math.max(0, v)))).join(" ")})`;
/** Colour of a surface: its paint in the light of the shade plus what the sun adds at this angle. */
export const paint = (colour: string, light: ReturnType<typeof lightAt>, facing: number, moon = 0) => { const c = hex(colour); return css(c.map((v, i) => (v / 255) * (light.shade[i] + light.sun[i] * 1.12 * Math.max(0, facing) + [46, 52, 70][i] * moon)) as RGB); };

const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 6.1) * 43758.5453; return v - Math.floor(v); };
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** Street lamps come on one by one when it gets darker than 15 lux, and need a moment to get bright. */
export const lampAt = (n: number, t: number) => { const on = 230 + rnd(n, 1) * 7; const off = 5 + rnd(n, 2) * 6; return t > 180 ? ramp(t, on, on + 9) : 1 - ramp(t, off, off + 7); };
/** Every window has its own evening, some their own morning. */
export const windowAt = (n: number, t: number) => { const kind = rnd(n, 3); if (kind < 0.22) return 0; const on = 218 + rnd(n, 4) * 40; const off = 282 + rnd(n, 5) * 50; const late = kind > 0.95; const evening = ramp(t, on, on + 5) * (late ? 1 : 1 - ramp(t, off, off + 5)); const early = kind > 0.66 ? ramp(t, 346 + rnd(n, 6) * 10, 356) + (t < 60 ? 1 - ramp(t, 4 + rnd(n, 7) * 16, 26) : 0) : 0; return Math.min(1, evening + early + (late && t < 60 ? 1 - ramp(t, 6, 12) : 0)); };
export const STARS = Array.from({ length: 84 }, (_, i) => ({ r: 6 + 128 * Math.sqrt(rnd(i, 11)), a: rnd(i, 12) * 360, size: 0.45 + rnd(i, 13) ** 2 * 0.9, limit: 4 + rnd(i, 14) * 9 }));
