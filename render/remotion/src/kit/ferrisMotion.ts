/**
 * A fairground wheel of 21 m radius starts softly, turns at 3.5 m/s, brakes, and stands again. Every gondola is a
 * pendulum of 1.5 m on a hook that moves on a circle, so each place on the wheel swings in its own way: when it starts,
 * the top one swings back and the bottom one forward, the ones at the sides stay calm; the brake lets all of them
 * swing on a little after the wheel has stopped. Angles from the top, clockwise. Eighteen gondolas in three colours and a
 * turn of 60 degrees: the picture at the end is the one at the beginning.
 */
export const LOOP = 420;
export const BEGIN = 76; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const SEATS = 18;
export const BRAKE = 222;
const FAST = 0.332; // degrees per frame
const UP = [20, 110];
const TURN = 60;
const DOWN = 52;
const STOP_FROM = UP[1] + (TURN - (FAST * (UP[1] - UP[0])) / 2 - (FAST * DOWN) / 2) / FAST;
const [R, L, G, DAMP] = [21, 1.5, 9.81, 0.14];
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
export const smoothAt = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** Degrees per frame. */
export const speedAt = (t: number) => FAST * (smooth((t - UP[0]) / (UP[1] - UP[0])) - smooth((t - STOP_FROM) / DOWN));
export const STOPPED = STOP_FROM + DOWN;
type Ride = { wheel: Float64Array; swing: Float32Array[] };
let ride: Ride | null = null;
const rideOf = (): Ride => {
  if (ride) return ride;
  const RAD = Math.PI / 180;
  const sub = 20;
  const h = 1 / 30 / sub;
  const w0 = Math.sqrt(G / L);
  const wheel = new Float64Array(LOOP + 1);
  const swing: Float32Array[] = [];
  const [a, v] = [new Float64Array(SEATS), new Float64Array(SEATS)];
  let turn = 0;
  for (let f = 0; f <= LOOP; f++) {
    wheel[f] = turn / RAD;
    swing.push(Float32Array.from(a, (q) => q / RAD));
    for (let s = 0; s < sub; s++) {
      const t = f + s / sub;
      const o = speedAt(t) * RAD * 30;
      const al = (speedAt(t + 0.5) - speedAt(t - 0.5)) * RAD * 900;
      for (let i = 0; i < SEATS; i++) {
        const place = (i / SEATS) * Math.PI * 2 + turn;
        const [ax, ay] = [R * (al * Math.cos(place) - o * o * Math.sin(place)), R * (-al * Math.sin(place) - o * o * Math.cos(place))];
        v[i] += (-(ax * Math.cos(a[i]) + (G + ay) * Math.sin(a[i])) / L - 2 * DAMP * w0 * v[i]) * h;
        a[i] += v[i] * h;
      }
      turn += o * h;
    }
  }
  return (ride = { wheel, swing });
};
const between = (t: number) => { const f = Math.min(LOOP - 0.001, Math.max(0, t)); const i = Math.floor(f); return [i, f - i] as const; };
export const wheelAt = (t: number) => { const { wheel } = rideOf(); const [i, k] = between(t); return wheel[i] + (wheel[i + 1] - wheel[i]) * k; };
/** Swing of gondola n in degrees, positive = to the right. The rest of it fades in the last second of the loop. */
export const swingAt = (n: number, t: number) => { const { swing } = rideOf(); const [i, k] = between(t); return (swing[i][n] + (swing[i + 1][n] - swing[i][n]) * k) * (1 - smooth((t - 392) / 26)); };
/** 0 = golden evening, 1 = night. */
export const nightAt = (t: number) => smooth((t - 96) / 120) - smooth((t - 384) / 34);
/** Brightness of the lights of spoke n at the distance q (0 hub, 1 rim): they come on one after the other, then a slow wave. */
export const lightAt = (n: number, q: number, t: number) => { const on = smooth((t - 58 - n * 5 - q * 8) / 16) * (1 - smooth((t - 380 - (1 - q) * 14) / 22)); return on * (0.72 + 0.28 * Math.sin((t / 70 - q * 1.2 - n / 6) * Math.PI * 2)); };
