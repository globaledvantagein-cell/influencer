/**
 * Iron filings on a sheet above a bar magnet. Units: the object's 200 x 200 artboard, x right, y down, frames.
 *  - The field is that of a bar magnet: north charge spread over one end face, south charge over the other, seen
 *    GAP below the sheet. So it also points out of the sheet over the poles, and the filings stand up there.
 *  - A filing becomes a small magnet itself (pull grows with the field), so it turns by B^2 sin(2 x angle). For a field
 *    that stands still that has an exact answer, tan(angle) shrinks by e^(-2kBBt); it is used step by step.
 *  - Friction holds it: where the pull is weaker than FRICTION it never turns, and nothing slides over the sheet by
 *    itself. Only when somebody taps the sheet do the filings hop, line up head to tail and gather at the poles.
 */
export const FILINGS = 2700;
export const FRAMES = 330;
export const BAR = { long: 272, wide: 46 };
const GAP = 11;
const REACH = 262; // filings are strewn this far from the middle
const TURN = 0.9;
const FRICTION = 0.024;
/** The sheet is tapped here; every tap lets the filings hop for a few frames. */
export const TAPS = [57, 71, 85, 204, 222];
const cube = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
/** The magnet slides in from the left behind the object (6 to 54), later it is turned and stays. */
export const barAt = (t: number) => ({ x: 100 - 300 * (1 - cube((t - 6) / 48)), y: 100 + 26 * (1 - cube((t - 6) / 48)), a: -13 + 27 * cube((t - 118) / 74) });

type Bar = ReturnType<typeof barAt>;
const FACE = [-0.4, -0.13, 0.13, 0.4];
/** Field on the sheet, scaled so that it is 1 over the middle of a pole; z = out of the sheet. */
export const fieldAt = (px: number, py: number, bar: Bar, out: Float64Array) => {
  const [c, s] = [Math.cos((bar.a * Math.PI) / 180), Math.sin((bar.a * Math.PI) / 180)];
  let [bx, by, bz] = [0, 0, 0];
  for (let i = 0; i < 8; i++) {
    const q = i < 4 ? 40 : -40;
    const l = i < 4 ? -BAR.long / 2 : BAR.long / 2;
    const w = FACE[i % 4] * BAR.wide;
    const dx = px - bar.x - (l * c - w * s);
    const dy = py - bar.y - (l * s + w * c);
    const r2 = dx * dx + dy * dy + GAP * GAP;
    const k = q / (r2 * Math.sqrt(r2));
    bx += dx * k; by += dy * k; bz += GAP * k;
  }
  out[0] = bx; out[1] = by; out[2] = bz;
};
/** How strongly the sheet jumps from the last tap. */
export const hopAt = (t: number) => TAPS.reduce((sum, at) => (t < at ? sum : Math.max(sum, Math.exp(-(t - at) / 4.5))), 0);

/** Per frame and filing: x, y, and half of what one sees of it as a vector: long when it lies flat, short when it stands on its end. */
export type Filings = { at: Float32Array[]; born: Float32Array };
let run: Filings | null = null;
export const filingsOf = (): Filings => {
  if (run) return run;
  let seed = 77;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const n = FILINGS;
  const [x, y, ax, ay, long] = [0, 0, 0, 0, 0].map(() => new Float64Array(n));
  const size = new Float32Array(n);
  const born = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // strewn by hand: evenly, thinner towards the edge
    const r = REACH * Math.sqrt(rnd()) * (0.82 + 0.18 * rnd());
    const w = rnd() * Math.PI * 2;
    x[i] = 100 + Math.cos(w) * r; y[i] = 100 + Math.sin(w) * r * 0.94; const turned = rnd() * Math.PI; ax[i] = Math.cos(turned); ay[i] = Math.sin(turned); size[i] = 3.8 * (0.7 + 0.6 * rnd() ** 2); long[i] = 1;
    born[i] = 1 + rnd() * 13;
  }
  const at: Float32Array[] = [];
  const b = new Float64Array(3);
  const strength = new Float64Array(n);
  const all = new Float64Array(n);
  const lengthAt = (px: number, py: number, bar: Bar) => { fieldAt(px, py, bar, b); return Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]); };
  const CELL = 13;
  const SIDE = 50;
  const head = new Int32Array(SIDE * SIDE);
  const next = new Int32Array(n);
  const cellOf = (v: number) => Math.min(SIDE - 2, Math.max(1, Math.floor((v + 224) / CELL)));
  let was = "";
  for (let t = 0; t < FRAMES; t++) {
    const bar = barAt(t);
    const hop = hopAt(t);
    const now = `${bar.x} ${bar.a}`;
    if (hop <= 0.05 && was === now) { at.push(at[t - 1]); continue; } // nothing pulls anew: friction holds every filing
    was = now;
    for (let i = 0; i < n; i++) {
      fieldAt(x[i], y[i], bar, b);
      const flat = Math.sqrt(b[0] * b[0] + b[1] * b[1]) + 1e-12;
      all[i] = Math.sqrt(flat * flat + b[2] * b[2]);
      const [ux, uy] = [b[0] / flat, b[1] / flat];
      strength[i] = Math.min(1.4, all[i] * 14);
      // cosine and sine of the angle between filing and field; a filing has no front, only its axis counts
      const along = ax[i] * ux + ay[i] * uy;
      const across = ay[i] * ux - ax[i] * uy;
      const pull = strength[i] * Math.sqrt(strength[i]);
      if (2 * pull * Math.abs(along * across) > FRICTION * (1 - hop * 0.8)) {
        const left = across * Math.exp(-2 * TURN * pull);
        const m = 1 / Math.sqrt(along * along + left * left);
        ax[i] = (along * ux - left * uy) * m; ay[i] = (along * uy + left * ux) * m;
      }
      long[i] = flat / (all[i] + 1e-9);
    }
    if (hop > 0.05) {
      head.fill(-1);
      for (let i = 0; i < n; i++) { const c = cellOf(y[i]) * SIDE + cellOf(x[i]); next[i] = head[c]; head[c] = i; }
      for (let i = 0; i < n; i++) {
        const [ci, si] = [ax[i], ay[i]];
        const [cx, cy] = [cellOf(x[i]), cellOf(y[i])];
        let [fx, fy] = [0, 0];
        for (let gy = -1; gy <= 1; gy++) for (let gx = -1; gx <= 1; gx++) for (let j = head[(cy + gy) * SIDE + cx + gx]; j >= 0; j = next[j]) {
          if (j === i) continue;
          const dx = x[j] - x[i];
          const dy = y[j] - y[i];
          const along = dx * ci + dy * si;
          const side = -dx * si + dy * ci;
          const r2 = dx * dx + dy * dy;
          if (r2 > 169 || r2 < 1e-6) continue;
          // two small magnets side by side push each other away, one behind the other they snap together
          const near = 1 - Math.sqrt(r2) / 13;
          const pullSide = Math.abs(along) > Math.abs(side) * 0.9 ? side * 0.3 : -Math.sign(side || 1) * 0.42;
          const pullAlong = Math.abs(along) < 4.6 ? -Math.sign(along) * 0.3 : 0.05 * along;
          fx += (pullAlong * ci - pullSide * si) * near; fy += (pullAlong * si + pullSide * ci) * near;
        }
        // towards the stronger field
        const gx = lengthAt(x[i] + 2, y[i], bar) - all[i];
        const gy = lengthAt(x[i], y[i] + 2, bar) - all[i];
        const far = Math.min(1, strength[i] * 5);
        const g = Math.sqrt(gx * gx + gy * gy) + 1e-9;
        const go = Math.min(1.5, 730 * strength[i] * g);
        const m = Math.sqrt(fx * fx + fy * fy);
        const cap = m > 1.1 ? 1.1 / m : 1;
        x[i] += hop * (far * fx * cap + (go * gx) / g + (rnd() - 0.5) * 0.5);
        y[i] += hop * (far * fy * cap + (go * gy) / g + (rnd() - 0.5) * 0.5);
      }
    }
    const f = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { f[i * 4] = x[i]; f[i * 4 + 1] = y[i]; const half = size[i] * (0.3 + 0.7 * long[i]); f[i * 4 + 2] = ax[i] * half; f[i * 4 + 3] = ay[i] * half; }
    at.push(f);
  }
  run = { at, born };
  return run;
};
