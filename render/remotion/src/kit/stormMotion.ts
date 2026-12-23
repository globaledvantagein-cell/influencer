/**
 * A summer storm over a street, 45 minutes in 12 seconds, in the order in which it really happens: warm air boils up to a
 * tower, its top spreads flat under the stable layer and covers the sun; then it is still; cold air that the rain drags
 * down runs ahead along the ground: the gust comes BEFORE the rain; first single fat drops, then the downpour; then the
 * light comes back low from the side and a rainbow stands opposite the sun. Trees, washing, vane, leaves and the slant of
 * the rain all follow the same wind.
 */
export const LOOP = 380;
export const GUST = 104;
export const FIRST = 132;
export const BOLTS = [184, 236];
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 8.8) * 43758.5453; return v - Math.floor(v); };
const wave = (t: number, f: number, p: number) => Math.sin(t * f + p);
/** Wind along the street towards the left, units per frame. */
export const windAt = (t: number) => {
  if (t < 98) return 0.1 * (1 - part(t, 70, 96));
  const q = t - GUST;
  const base = q < 0 ? 0 : 2.5 * Math.min(1, q / 6) * Math.exp(-Math.max(0, q - 6) / 62);
  const gusts = q < 0 ? 0 : (0.34 * wave(q, 0.05, 0.4) + 0.3 * wave(q, 0.13, 1) + 0.16 * wave(q, 0.31, 2)) * base;
  return Math.max(0, base + gusts) * (1 - part(t, 330, 372)) + 0.1 * part(t, 350, LOOP);
};
/** Rain, 0 to 1: single drops, then all at once, then thinner. */
export const rainAt = (t: number) => 0.05 * part(t, FIRST - 2, FIRST + 4) + 0.95 * part(t, 152, 168) - part(t, 246, 292);
/** Darkness of the storm. */
export const darkAt = (t: number) => part(t, 74, 128) * (1 - part(t, 252, 306));
/** Low golden light from the left under the edge of the cloud. */
export const goldAt = (t: number) => part(t, 258, 296) * (1 - part(t, 330, LOOP - 6));
export const bowAt = (t: number) => part(t, 270, 290) * (1 - part(t, 312, 336));
export const lampAt = (t: number) => part(t, 160, 168) * (1 - part(t, 288, 296));
/** Share of the ground that is wet: every drop makes a spot, so it follows 1 - e^(-drops). */
const wetness = (() => { const out: number[] = []; let w = 0; for (let f = 0; f <= LOOP; f++) { out.push(w); w += (1 - w) * 0.085 * rainAt(f); if (f > 296) w -= 0.014 + 0.004 * ((f - 296) / 20); w = Math.max(0, w); } return out; })();
const read = (list: number[], t: number) => { const f = Math.min(LOOP - 0.001, Math.max(0, t)); const i = Math.floor(f); return list[i] + (list[i + 1] - list[i]) * (f - i); };
export const wetAt = (t: number) => read(wetness, t);
export const puddleAt = (t: number) => part(t, 160, 244) * (1 - part(t, 322, LOOP - 8));

/* what the wind moves: damped springs */
const spring = (w: number, z: number, push: (t: number) => number) => { const out: number[] = []; let [a, v] = [0, 0]; for (let f = 0; f <= LOOP; f++) { out.push(a); for (let s = 0; s < 8; s++) { v += (w * w * (push(f + s / 8) - a) - 2 * z * w * v) / 8; a += v / 8; } } return out; };
const crown = spring(0.16, 0.13, (t) => 2.7 * windAt(t) ** 2 + 0.9 * windAt(t) * wave(t, 0.42, 0));
const leaves = spring(0.42, 0.14, (t) => 3.4 * windAt(t) ** 2 + 3.2 * windAt(t) * wave(t, 0.8, 1));
const vane = spring(0.13, 0.22, (t) => (t > GUST && t < 344 ? 180 : 0));
const lamp = spring(0.2, 0.05, (t) => 1.9 * windAt(t) ** 2);
/** Degrees. */
export const crownAt = (t: number) => read(crown, t);
export const leafAt = (t: number) => read(leaves, t);
export const vaneAt = (t: number) => read(vane, t);
export const lampSwingAt = (t: number) => read(lamp, t);
/** A towel on the line: lifted by the pressure of the wind, fluttering. */
export const towelAt = (i: number, t: number) => { const w = windAt(t); return (Math.atan(0.5 * w * w) * 180) / Math.PI + 7 * w * Math.sin(t * 0.9 + i * 2.1); };

/* the tower: puffs that rise slower and slower to the stable layer, grow and are pushed outwards */
export const PUFFS = Array.from({ length: 92 }, (_, i) => ({ born: 8 + (i / 92) * 92, x: (rnd(i, 1) - 0.5) * 34, side: rnd(i, 2) * 2 - 1, high: 60 + rnd(i, 3) ** 0.7 * 28 }));
export const puffAt = (i: number, t: number) => { const p = PUFFS[i]; const age = t - p.born; if (age < 0) return null; const rise = p.high * (1 - Math.exp(-age / 30)); const flat = Math.max(0, rise - 66) / 22; return { x: p.x * (1 + 0.006 * rise) + p.side * (0.13 * rise + flat * 0.95 * Math.max(0, age - 24)), y: rise, r: (3.4 + 0.125 * rise) * Math.min(1, age / 7), flat }; };

/* lightning: a thick channel with a few thin branches that point down and end in the air */
export type Bolt = { main: [number, number][]; twigs: [number, number][][] };
const makeBolt = (seed: number, x0: number, y0: number, y1: number, lean: number): Bolt => {
  let n = seed * 100;
  const tilt = () => { n++; return (rnd(n, 5) - 0.5) * 1.15; };
  const walk = (x: number, y: number, dir: number, long: number, level: number, twigs: [number, number][][]) => {
    const p: [number, number][] = [[x, y]];
    for (let gone = 0; gone < long; gone += 2.6) {
      const a = dir + tilt();
      const [px, py] = p[p.length - 1];
      p.push([px + Math.sin(a) * 2.6, Math.min(y1, py + Math.cos(a) * 2.6)]);
      if (level < 2 && gone > 6 && rnd(n, 6) < 0.13) twigs.push(walk(px, py, dir + (rnd(n, 7) > 0.5 ? 1 : -1) * (0.5 + rnd(n, 8) * 0.35), (level ? 7 : 16) + rnd(n, 9) * 14, level + 1, twigs));
      if (p[p.length - 1][1] >= y1) break;
    }
    return p;
  };
  const twigs: [number, number][][] = [];
  return { main: walk(x0, y0, lean, 400, 0, twigs), twigs };
};
export const BOLT = [makeBolt(3, 46, 46, 106, 0.05), makeBolt(8, 124, 44, 140, 0.02)];
/** Brightness: a faint leader grows down, one stroke, then it fades; no flicker. */
export const strokeAt = (i: number, t: number) => { const q = t - BOLTS[i]; if (q < -3 || q > 16) return { light: 0, grown: 0 }; return q < 0 ? { light: 0.22, grown: (q + 3) / 3 } : { light: Math.max(0, Math.exp(-q / 3.6) - 0.012), grown: 1 }; };
/** Thunder arrives later: panes and puddle tremble. */
export const rumbleAt = (t: number) => BOLTS.reduce((v, b, i) => { const q = t - b - (i ? 24 : 34); return q > 0 && q < 26 ? v + 0.35 * Math.sin(q * 2.3) * Math.sin((q / 26) * Math.PI) : v; }, 0);
