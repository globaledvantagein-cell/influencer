import { mix, pick, range } from "../vfxTools";
import type { Point } from "./pack03Neon";

/**
 * A mirror ball. Lengths in ball radii, middle = 0, y up, z towards the eye; the page is a wall `WALL` behind the ball.
 *  - Every little mirror is flat: light from a lamp leaves it as d = 2 (n.l) n - l and falls on the wall as the mirror's own shape,
 *    drawn out where it lands at a slant. So spots far away are longer and run faster.
 *  - A mirror that turns by 1 degree turns its beam by 2.
 *  - The mirrors are glued by hand: each one is tilted by up to 3 degrees, that makes the ball glitter.
 *  - The motor needs about 2 seconds to bring the heavy ball to its speed.
 */
type Vec = [number, number, number];
const WALL = 3.3;
const ROWS = 14;
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec): Vec => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
export const BALL_LAMPS: { from: Vec; color: string; dark: string; litAt: number }[] = [
  { from: unit([-0.86, -0.3, 0.55]), color: "#FF3D8B", dark: "#C2185B", litAt: 30 },
  { from: unit([0.86, -0.3, 0.55]), color: "#2A86FF", dark: "#1554C0", litAt: 44 },
  { from: unit([0.12, 0.72, 0.72]), color: "#FFB21F", dark: "#C97F0A", litAt: 58 },
];
type Mirror = { lat0: number; lat1: number; lon0: number; lon1: number; tilt: [number, number]; tone: number };
const MIRRORS: Mirror[] = range(ROWS).flatMap((row) => {
  const [lat0, lat1] = [row, row + 1].map((r) => (-84 + (168 * r) / ROWS) * (Math.PI / 180));
  const n = Math.max(6, Math.round(28 * Math.cos((lat0 + lat1) / 2)));
  return range(n).map((i) => { const seed = row * 40 + i; return { lat0, lat1, lon0: (i / n) * 2 * Math.PI, lon1: ((i + 1) / n) * 2 * Math.PI, tilt: [(pick(seed, "ta") - 0.5) * 0.1, (pick(seed, "tb") - 0.5) * 0.1] as [number, number], tone: pick(seed, "tm") }; });
});
const onBall = (lat: number, lon: number): Vec => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
export const TURN_AT = 40;
/** Angle of the ball: speeds up to 0.0072 a frame (one turn in 29 s) with a time constant of 26 frames. */
export const turnAt = (t: number) => { const age = Math.max(0, t - TURN_AT); return 0.3 + 0.0072 * (age - 26 * (1 - Math.exp(-age / 26))); };

export type Facet = { shape: Point[]; grey: number; lamp: number; shine: number; mid: Point };
export type Spot = { shape: Point[]; mid: Point };
/** All mirrors that can be seen, and per lamp the spots of light on the wall (all in ball radii, y down as on the page). */
export const ballAt = (turn: number, power: number[]) => {
  const facets: Facet[] = [];
  const spots: Spot[][] = BALL_LAMPS.map(() => []);
  for (const m of MIRRORS) {
    const [a0, a1] = [m.lon0 + turn, m.lon1 + turn];
    const mid = onBall((m.lat0 + m.lat1) / 2, (a0 + a1) / 2);
    const corners = [onBall(m.lat0, a0), onBall(m.lat0, a1), onBall(m.lat1, a1), onBall(m.lat1, a0)];
    const n = onBall((m.lat0 + m.lat1) / 2 + m.tilt[0], (a0 + a1) / 2 + m.tilt[1]);
    if (mid[2] > 0.02) {
      const back: Vec = [2 * n[2] * n[0], 2 * n[2] * n[1], 2 * n[2] * n[2] - 1]; // what the eye sees in this mirror
      let [lamp, shine] = [-1, 0];
      BALL_LAMPS.forEach(({ from }, i) => { const s = Math.max(0, dot(back, from)) ** 9 * power[i]; if (s > shine) { shine = s; lamp = i; } });
      const room = 0.44 + 0.3 * back[1] + 0.16 * Math.sin(back[0] * 7 + back[1] * 4) + (m.tone - 0.5) * 0.42;
      facets.push({ shape: corners.map(([x, y]): Point => [mix(mid[0], x, 0.93), -mix(mid[1], y, 0.93)]), grey: Math.min(1, Math.max(0, room)), lamp, shine, mid: [mid[0], -mid[1]] });
    }
    BALL_LAMPS.forEach(({ from }, i) => {
      const facing = dot(n, from);
      if (power[i] <= 0 || facing < 0.06) return;
      const d: Vec = [2 * facing * n[0] - from[0], 2 * facing * n[1] - from[1], 2 * facing * n[2] - from[2]];
      if (d[2] > -0.24) return; // goes past the page
      const lands = (p: Vec): Point => { const far = (p[2] + WALL) / -d[2]; return [p[0] + d[0] * far, -(p[1] + d[1] * far)]; };
      const at = lands(mid);
      if (Math.abs(at[0]) > 9 || Math.abs(at[1]) > 9) return;
      spots[i].push({ mid: at, shape: corners.map((c) => { const [x, y] = lands(c); return [at[0] + (x - at[0]) * 1.12, at[1] + (y - at[1]) * 1.12]; }) });
    });
  }
  return { facets, spots };
};
