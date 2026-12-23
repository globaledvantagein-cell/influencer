/**
 * A small steam engine starts with a train, in real time. The outside gear (Heusinger / Walschaerts) is a chain of rods
 * that is solved exactly for every angle of the wheel: main crank, connecting rod, crosshead, return crank a quarter turn
 * behind, swinging link, die block, radius bar, combination lever, valve. Steam leaves the cylinders at 150 and 330
 * degrees on this side and at 60 and 240 on the other one: four beats per turn, and every puff of the chimney is one of
 * them. On the wet rail friction is not enough: the wheels race for a whole turn while the engine moves 30 cm; steam is
 * shut, they grip, sand is given, and then it runs. Gear in its own units: wheel radius 15, y up, axle at (0, 0).
 */
type P2 = [number, number];
export const GEAR = { crank: 7.5, rod: 46, eccentric: 3.3, eccRod: 25.32, pivot: [25, 13] as P2, tail: 9, radius: 34, up: 2.2, down: 17.5, union: 9, valve: 13 };
const RAD = Math.PI / 180;
/** Where two circles meet: the point on the lower side. */
const meet = (a: P2, r: number, b: P2, s: number): P2 => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const d = Math.hypot(dx, dy); const k = (r * r - s * s + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, r * r - k * k)); const [mx, my] = [a[0] + (dx * k) / d, a[1] + (dy * k) / d]; const p: P2 = [mx + (dy * h) / d, my - (dx * h) / d]; const q: P2 = [mx - (dy * h) / d, my + (dx * h) / d]; return p[1] < q[1] ? p : q; };
export type Gear = { pin: P2; cross: number; ecc: P2; tail: P2; block: P2; valve: number; top: P2; foot: P2; arm: P2 };
/** All joints for the crank angle `deg` (clockwise from the front) and the place of the die block (6 = full forward). */
export const gearAt = (deg: number, notch: number): Gear => {
  const g = GEAR;
  const c = deg * RAD;
  const pin: P2 = [g.crank * Math.cos(c), -g.crank * Math.sin(c)];
  const cross = pin[0] + Math.sqrt(g.rod ** 2 - pin[1] ** 2);
  const e = (deg - 90) * RAD;
  const ecc: P2 = [g.eccentric * Math.cos(e), -g.eccentric * Math.sin(e)];
  const tail = meet(ecc, g.eccRod, g.pivot, g.tail);
  const block: P2 = [g.pivot[0] + ((tail[0] - g.pivot[0]) * notch) / g.tail, g.pivot[1] + ((tail[1] - g.pivot[1]) * notch) / g.tail];
  const arm: P2 = [cross + 1.5, -2.2];
  let [x, lean] = [57.8, 0];
  const miss = (vx: number, a: number): P2 => [Math.hypot(vx + g.up * Math.sin(a) - block[0], g.valve + g.up * Math.cos(a) - block[1]) - g.radius, Math.hypot(vx - g.down * Math.sin(a) - arm[0], g.valve - g.down * Math.cos(a) - arm[1]) - g.union];
  // the lever hangs in two joints: found in a few Newton steps; the union link lies in front of the crosshead
  x = block[0] + 33.5; lean = -Math.asin(Math.max(-0.9, Math.min(0.9, (arm[0] + 8.7 - x) / g.down)));
  for (let i = 0; i < 12; i++) { const [f, h] = miss(x, lean); const q = 1e-5; const [fx, hx] = miss(x + q, lean); const [fa, ha] = miss(x, lean + q); const [a, b, d, k] = [(fx - f) / q, (fa - f) / q, (hx - h) / q, (ha - h) / q]; const det = a * k - b * d; x -= (f * k - b * h) / det; lean -= (a * h - f * d) / det; }
  return { pin, cross, ecc, tail, block, valve: x, top: [x + g.up * Math.sin(lean), g.valve + g.up * Math.cos(lean)], foot: [x - g.down * Math.sin(lean), g.valve - g.down * Math.cos(lean)], arm };
};

const curve = (points: P2[]) => { const n = points.length; const s = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0])); const m = points.map((_, i) => (i === 0 ? 0 : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]))); return (x: number) => { if (x <= points[0][0]) return points[0][1]; if (x >= points[n - 1][0]) return points[n - 1][1] + m[n - 1] * (x - points[n - 1][0]); let i = 0; while (x > points[i + 1][0]) i++; const h = points[i + 1][0] - points[i][0]; const k = (x - points[i][0]) / h; return points[i][1] * (1 + 2 * k) * (1 - k) ** 2 + m[i] * h * k * (1 - k) ** 2 + points[i + 1][1] * k * k * (3 - 2 * k) + m[i + 1] * h * k * k * (k - 1); }; };
/** From the separate simulation of pull, friction and slip (30 t train): turns of the wheels and way in metres. */
export const turnsAt = curve([[0, 0], [32, 0], [40, 0.06], [50, 0.13], [62, 0.39], [70, 0.66], [76, 0.88], [92, 1.19], [120, 1.49], [200, 2.78], [260, 4.3], [320, 6.2], [400, 9.4], [440, 11.3]]);
export const wayAt = curve([[0, 0], [32, 0], [40, 0.01], [50, 0.04], [62, 0.14], [70, 0.23], [76, 0.32], [92, 0.59], [120, 1.15], [200, 3.6], [260, 6.4], [320, 10], [400, 16], [440, 19.5]]);
/** Slipping speed at the rim in metres per frame. */
export const slipAt = (t: number) => Math.max(0, (turnsAt(t + 0.5) - turnsAt(t - 0.5)) * 1.885 - (wayAt(t + 0.5) - wayAt(t - 0.5)));
const part = (t: number, a: number, b: number) => { const c = Math.min(1, Math.max(0, (t - a) / (b - a))); return c * c * (3 - 2 * c); };
export const steamAt = (t: number) => part(t, 32, 48) - 0.85 * part(t, 73, 78) + 0.38 * part(t, 100, 190) - 0.1 * part(t, 300, 330);
export const notchAt = (t: number) => 6 - 2.5 * part(t, 298, 322);
export const sandAt = (t: number) => part(t, 100, 106) * (1 - part(t, 150, 172));
export const cocksAt = (t: number) => part(t, 28, 36) * (1 - part(t, 130, 152));
/** Frames in which a beat leaves the chimney. */
export const BEATS: number[] = (() => { const out: number[] = []; let before = 0; for (let f = 1; f <= 1400; f += 0.5) { const q = Math.floor((turnsAt(f) * 360 - 60) / 90 + 1); if (q > before) { out.push(f); before = q; } } return out; })();
/** The couplings of the wagons are pulled tight one after the other; each gives the engine a little jerk back. */
export const JERKS = [96, 101, 106, 111];
export const jerkAt = (t: number) => JERKS.reduce((v, a) => { const q = t - a; return q > 0 && q < 12 ? v - 0.7 * Math.exp(-q / 3) * Math.sin(q * 1.1) : v; }, 0);
