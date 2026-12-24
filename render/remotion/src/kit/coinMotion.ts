/**
 * A coin is thrown up by a knock on the table, lands on its edge, spins, falls over and rolls on its rim, faster and
 * faster, until it stops dead ("Euler's disc"). Everything is slowed down 12 times. 1 mm = 3.96 units, x to the right,
 * y away from us, z up.
 *  - Flight: no force turns it any more, so its axis runs on a cone round the slanting spin the knock gave it. After
 *    four and a half turns a coin that lay flat stands upright; it lands like that.
 *  - Upright it slows down to 9 degrees per frame. Below that a coin can no longer stand.
 *  - Rolling: speed² × sin(tilt) = 4 g / R. The flatter it lies, the faster the point runs on which it stands, while its
 *    face turns only by speed × (1 - cos tilt), so in the end the number stands still and only the rim races.
 *  - The tilt dies as (end - t)^0.62: no slowing down, a stop.
 */
export type V3 = [number, number, number];
export const R = 46;
export const HALF = 4.6; // half the thickness
export const LOOP = 372;
export const KNOCK = 14;
export const LAND = KNOCK + 45;
export const TIP = 112;
export const ROLL = 186;
export const STOP = 316;
const RAD = Math.PI / 180;
const G = (81 * RAD * RAD * R) / 4; // from the rolling law with 9 degrees per frame upright
const FLIGHT = LAND - KNOCK;
const RISE = (R - HALF + (G * FLIGHT * FLIGHT) / 2) / FLIGHT;
const TURNS = 4.5;
const CONE = (TURNS * 360) / FLIGHT; // degrees per frame round the slanting axis
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Turns v about the unit axis k. */
const turn = (v: V3, k: V3, deg: number): V3 => { const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]; const w = cross(k, v); const n = dot(k, v) * (1 - c); return [v[0] * c + w[0] * s + k[0] * n, v[1] * c + w[1] * s + k[1] * n, v[2] * c + w[2] * s + k[2] * n]; };
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;

/** Tilt against the table in degrees: 90 = upright. */
export const tiltAt = (t: number) => {
  if (t < TIP) return 90;
  if (t >= STOP) return 0;
  if (t >= ROLL) return 26 * ((STOP - t) / (STOP - ROLL)) ** 0.62;
  const w = ROLL - TIP;
  const k = (t - TIP) / w;
  const slope = (-26 * 0.62 / (STOP - ROLL)) * w;
  return 90 * (1 + 2 * k) * (1 - k) ** 2 + 26 * k * k * (3 - 2 * k) + slope * k * k * (k - 1);
};
const START = CONE * Math.SQRT1_2; // what is left of the spin after landing: its upright part
/** Degrees per frame by which the standing point runs round the table. */
export const speedAt = (t: number) => (t < LAND || t >= STOP ? 0 : t < TIP ? 9 + (START - 9) * (1 - (t - LAND) / (TIP - LAND)) ** 1.4 : 9 / Math.sqrt(Math.sin(Math.max(0.6, tiltAt(t)) * RAD)));

/** Centre of the coin over the table, before it touches down for good. */
const heightInAir = (t: number) => {
  if (t < KNOCK) return HALF;
  if (t < LAND) { const s = t - KNOCK; return HALF + RISE * s - (G * s * s) / 2; }
  let s = t - LAND; // two small hops on the edge
  let v = (G * FLIGHT - RISE) * 0.27;
  for (let i = 0; i < 2; i++) { const air = (2 * v) / G; if (s < air) return R + v * s - (G * s * s) / 2; s -= air; v *= 0.3; }
  return 0;
};
const SPIN: V3 = (() => { const g = -0.5; return [Math.cos(g) * Math.SQRT1_2, Math.sin(g) * Math.SQRT1_2, Math.SQRT1_2]; })();
const inFlight = (s: number) => {
  const own = -CONE * Math.SQRT1_2 * 0.5 * s; // a flat body also turns back about its own axis
  const face: V3 = [Math.cos(own * RAD), Math.sin(own * RAD), 0];
  return { n: turn([0, 0, 1], SPIN, CONE * s), x: turn(face, SPIN, CONE * s) };
};

const FINE = 24;
type Path = { psi: Float64Array; mark: Float64Array };
let path: Path | null = null;
/** Both angles, added up in small steps. The spin upright is trimmed so that the "1" ends up straight again. */
const pathOf = (): Path => {
  if (path) return path;
  const n = (STOP - LAND) * FINE + 1;
  const end = inFlight(FLIGHT);
  const psi0 = Math.atan2(end.n[1], end.n[0]) / RAD;
  const [cp, sp] = [Math.cos(psi0 * RAD), Math.sin(psi0 * RAD)];
  const mark0 = Math.atan2(-sp * end.x[0] + cp * end.x[1], -end.x[2]) / RAD;
  const run = (trim: number) => {
    const [psi, mark] = [new Float64Array(n), new Float64Array(n)];
    [psi[0], mark[0]] = [psi0, mark0];
    for (let i = 1; i < n; i++) {
      const t = LAND + (i - 0.5) / FINE;
      const w = speedAt(t) + (t < TIP ? trim * Math.sin((Math.PI * (t - LAND)) / (TIP - LAND)) : 0);
      psi[i] = psi[i - 1] + w / FINE;
      mark[i] = mark[i - 1] - (w * Math.cos(tiltAt(t) * RAD)) / FINE;
    }
    return { psi, mark };
  };
  const first = run(0);
  const left = first.psi[n - 1] + first.mark[n - 1];
  const missing = Math.round(left / 360) * 360 - left;
  path = run((missing * Math.PI) / (2 * (TIP - LAND)));
  return path;
};
const read = (a: Float64Array, t: number) => { const f = Math.min(a.length - 1.001, Math.max(0, (t - LAND) * FINE)); const i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };

/** Where the coin is: centre, axis (towards the side with the number), the directions right and up of its face. */
export type CoinPose = { centre: V3; n: V3; x: V3; y: V3; tilt: number; speed: number; psi: number; foot: V3; isDown: boolean };
export const coinAt = (time: number): CoinPose => {
  const t = wrap(time);
  let [n, x]: [V3, V3] = [[0, 0, 1], [1, 0, 0]];
  let [tilt, psi] = [0, 0];
  if (t >= KNOCK && t < LAND) { ({ n, x } = inFlight(t - KNOCK)); tilt = Math.acos(Math.min(1, Math.abs(n[2]))) / RAD; }
  else if (t >= LAND && t < STOP) {
    const { psi: ps, mark: ms } = pathOf();
    psi = read(ps, t);
    const mark = read(ms, t) * RAD;
    // a spinning coin nods a little until it falls for good
    const nod = 3.4 * Math.sin((t - LAND) * 0.23) * Math.min(1, (t - LAND) / 8) * Math.max(0, 1 - Math.max(0, t - TIP) / 24);
    tilt = tiltAt(t) + nod;
    const [ca, sa, cp, sp] = [Math.cos(tilt * RAD), Math.sin(tilt * RAD), Math.cos(psi * RAD), Math.sin(psi * RAD)];
    n = [sa * cp, sa * sp, ca];
    x = add([ca * cp * Math.cos(mark), ca * sp * Math.cos(mark), -sa * Math.cos(mark)], [-sp, cp, 0], Math.sin(mark));
  }
  const drift = t > LAND && t < ROLL ? 6 * Math.sin((Math.PI * (t - LAND)) / (ROLL - LAND)) ** 2 : 0;
  const where = (t - LAND) * 0.045;
  const lean = Math.sqrt(Math.max(0, 1 - n[2] * n[2]));
  const rest = R * lean + HALF * Math.abs(n[2]);
  const z = t < TIP ? Math.max(rest, heightInAir(t)) : rest;
  const centre: V3 = [Math.cos(where) * drift, Math.sin(where) * drift, z];
  const down: V3 = lean > 0.01 ? [(n[0] * n[2]) / lean, (n[1] * n[2]) / lean, -lean] : [0, 0, 0];
  return { centre, n, x, y: cross(n, x), tilt, speed: speedAt(t), psi, foot: add(centre, down, R), isDown: t < KNOCK || z - rest < 0.3 };
};

/** How hard the table is shaken: by the hits, and by the rim that beats on it more and more often. */
export const shakeAt = (time: number) => { const t = wrap(time); const hit = (at: number, k: number) => (t < at ? 0 : k * Math.exp(-(t - at) / 5)); return hit(KNOCK, 1) + hit(LAND, 0.5) + hit(STOP, 0.35) + (t > TIP && t < STOP ? 0.22 * (speedAt(t) / 60) ** 0.8 + 0.05 : 0); };
/** The table top itself: jerked up by the knock, then a spring that dies away. */
export const tableAt = (time: number) => { const t = wrap(time); const ring = (at: number, a: number, w: number, len: number) => (t < at ? 0 : a * Math.sin((t - at) * w) * Math.exp(-(t - at) / len)); return ring(KNOCK - 2, 8, 0.8, 4.5) - ring(LAND, 1.6, 1.3, 4) - ring(STOP, 0.8, 2.2, 3); };

/* crumbs: thrown up again whenever they land while the table shakes; the next knock sends them back to their places */
export const CRUMBS: { home: [number, number]; size: number }[] = [[-62, -28, 3], [-68, 2, 2], [-52, -46, 2.4], [58, -42, 3.2], [68, -20, 2.2], [-40, -58, 1.8], [36, -62, 2.4], [-74, 20, 2.2], [8, -72, 2]].map(([x, y, size]) => ({ home: [x, y], size }));
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 9.2) * 43758.5453; return v - Math.floor(v); };
let hops: V3[][] | null = null;
const hopsOf = () => (hops ??= CRUMBS.map(({ home }, i) => {
  const simulate = (from: [number, number]) => {
    const out: V3[] = [];
    let [x, y, z, vx, vy, vz] = [from[0], from[1], 0, 0, 0, 0];
    for (let f = 0; f <= LOOP; f++) {
      out.push([x, y, z]);
      if (f === KNOCK) { vz = 3.4 + rnd(i, 1) * 1.6; const air = (2 * vz) / G; vx = (home[0] - x) / air; vy = (home[1] - y) / air; }
      else if (z <= 0) { const k = f > KNOCK ? shakeAt(f) : 0; if (k > 0.07 && rnd(i, f) > 0.35) { vz = k * (2.6 + 3.4 * rnd(i, f + 500)); const g = rnd(i, f + 900) * Math.PI * 2; vx = Math.cos(g) * k * 0.7; vy = Math.sin(g) * k * 0.7; } else [vx, vy, vz] = [0, 0, 0]; }
      if (vz !== 0 || z > 0) { x += vx; y += vy; z += vz - G / 2; vz -= G; if (z <= 0) { z = 0; if (f > KNOCK + 3 && f < KNOCK + 45 && Math.hypot(x - home[0], y - home[1]) < 4) [x, y] = home; } }
    }
    return out;
  };
  const [x, y] = simulate(home)[LOOP];
  return simulate([x, y]);
}));
export const crumbAt = (i: number, time: number): V3 => { const t = wrap(time); const f = Math.floor(t); const [a, b] = [hopsOf()[i][f], hopsOf()[i][Math.min(LOOP, f + 1)]]; return add(a, add(b, a, -1), t - f); };
