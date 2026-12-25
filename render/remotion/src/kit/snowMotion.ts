import { curveAt } from "./physics";

/**
 * A snow globe is lifted, turned head over heels in two half turns and put down again. The glass turns, the liquid does
 * not follow at once: seen from the globe it streams, and that is what lifts the snow. It swirls on for seconds after the
 * globe stands still, breaks into eddies and calms down. Flakes are so light that they go where the liquid goes, plus a
 * slow sinking. They come to rest on the ground, on roofs and on the tower.
 * Everything is counted in the frame of the globe: middle of the ball = 0, x right, y towards us, z up, 66 = its radius.
 */
export const LOOP = 360;
export const DOWN = 66; // the globe touches the table again
export const FLAKES = 760;
export const GROUND = -34;
const LIQUID = 63;
const SINK = 0.25;
const SUB = 3;
export type House = { x: number; y: number; w: number; d: number; h: number; roof: number };
/** Half width, half depth, height of wall and roof. */
export const HOUSES: House[] = [{ x: -25, y: -6, w: 9.5, d: 9, h: 20, roof: 13 }, { x: 19, y: -4, w: 8.5, d: 8, h: 18, roof: 12 }, { x: -5, y: 8, w: 9.5, d: 9, h: 23, roof: 14 }, { x: 34, y: 8, w: 7.5, d: 7, h: 14, roof: 10 }];
export const TOWER = { x: 6, y: -16, w: 4.5, h: 44, roof: 26 };
export const TREE = { x: -40, y: 8, r: 8, h: 29 };
export const WELL = { x: 14, y: 24, r: 5, h: 8 };
export const LAMP = { x: -20, y: 23, h: 19 };
const ground = (x: number, y: number) => {
  let h = GROUND;
  for (const b of HOUSES) if (Math.abs(x - b.x) < b.w && Math.abs(y - b.y) < b.d) h = Math.max(h, GROUND + b.h + b.roof * (1 - Math.abs(y - b.y) / b.d));
  const c = Math.max(Math.abs(x - TOWER.x), Math.abs(y - TOWER.y));
  if (c < TOWER.w) h = Math.max(h, GROUND + TOWER.h + TOWER.roof * (1 - c / TOWER.w));
  const f = Math.hypot(x - TREE.x, y - TREE.y);
  if (f < TREE.r) h = Math.max(h, GROUND + TREE.h * (1 - f / TREE.r));
  if (Math.hypot(x - WELL.x, y - WELL.y) < WELL.r) h = Math.max(h, GROUND + WELL.h);
  return h;
};

const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
/** Turn of the globe in radians, clockwise on the screen: over, a rest upside down, and round. */
export const turnAt = (t: number) => Math.PI * (jerk((t - 14) / 20) + jerk((t - 44) / 22));
export const liftAt = (t: number) => 23 * (jerk((t - 3) / 17) - jerk((t - 50) / 17));
/** Slow motion: turning and setting down take their time, then the snow falls a little faster than that. */
export const frameAt = (t: number) => { const s = Math.max(0, t); const slow = 0.66 * s; const q = slow - DOWN; return q <= 0 ? slow : DOWN + q + 0.06 * (q < 60 ? (q * q) / 120 : q - 30); };
const roughAt = (t: number) => (t < 14 ? 0 : t < DOWN ? 3 * Math.min(1, (t - 14) / 10) : 3 / (1 + (t - DOWN) / 26) ** 1.6);
const swirlAt = (t: number) => (t < 30 ? 0 : t < DOWN ? 0.05 * Math.min(1, (t - 30) / 30) : 0.05 / (1 + (t - DOWN) / 60));

const lag = (() => { const out = new Float64Array(LOOP * SUB + 2); let w = 0; for (let i = 1; i < out.length; i++) { const t = i / SUB; const globe = (turnAt(t) - turnAt(t - 1 / SUB)) * SUB; w += (globe - w) / (t < DOWN ? 30 : 22) / SUB; out[i] = w - globe; } return out; })();
/** How fast the liquid turns against the glass, in radians per frame. */
export const lagAt = (t: number) => curveAt((i) => lag[i], lag.length, t * SUB);

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(rnd() * Math.PI * 2);
export type Snow = { at: Float32Array[]; isResting: Uint8Array[]; size: Float32Array; phase: Float32Array };
let snow: Snow | null = null;
/** Two rounds: the first one only spreads the snow the way a globe leaves it, the second is the film. */
export const snowOf = (): Snow => {
  if (snow) return snow;
  seed = 11;
  const n = FLAKES;
  const eddies = Array.from({ length: 10 }, () => {
    const k = [normal(), normal(), normal()];
    const l = Math.hypot(...k);
    const wave = (Math.PI * 2) / (55 + 95 * rnd());
    const [a, b, c] = k.map((v) => (v / l) * wave);
    const e = [normal(), normal(), normal()];
    const d = [b * e[2] - c * e[1], c * e[0] - a * e[2], a * e[1] - b * e[0]];
    const m = Math.hypot(...d);
    return { a, b, c, x: d[0] / m, y: d[1] / m, z: d[2] / m, phase: rnd() * 6.28, speed: 0.02 + 0.05 * rnd() };
  });
  const [x, y, z, v] = [new Float64Array(n), new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  const own = new Float64Array(n * 3); // eddies too small to be drawn: each flake is shaken in its own way
  const rest = new Uint8Array(n).fill(1);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    do { x[i] = rnd() * 100 - 50; y[i] = rnd() * 100 - 50; } while (Math.hypot(x[i], y[i]) > 50);
    z[i] = ground(x[i], y[i]);
    const big = Math.exp(0.28 * normal());
    v[i] = SINK * big;
    size[i] = Math.min(3.1, Math.max(1.4, 2 * big));
    phase[i] = rnd() * 6.28;
  }
  const at: Float32Array[] = [];
  const isResting: Uint8Array[] = [];
  for (let round = 0; round < 2; round++) for (let f = 0; f <= LOOP; f++) {
    if (round) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = x[i]; p[i * 3 + 1] = y[i]; p[i * 3 + 2] = z[i]; } at.push(p); isResting.push(rest.slice()); }
    for (let j = 0; j < own.length; j++) own[j] += -own[j] / 9 + (rnd() - 0.5) * 0.5 * roughAt(f);
    for (let s = 0; s < SUB; s++) {
      const t = f + s / SUB;
      const [q, w, rough, turned] = [lagAt(t), swirlAt(t), roughAt(t), turnAt(t)];
      const [gx, gz] = [Math.sin(turned), -Math.cos(turned)];
      for (let i = 0; i < n; i++) {
        if (rest[i]) { if (rough > 1 && rnd() < 0.12) { rest[i] = 0; z[i] += 3; } else continue; }
        const r = Math.hypot(x[i], y[i], z[i]);
        const fade = Math.max(0, 1 - (r / LIQUID) ** 8);
        let [ux, uy, uz] = [(-w * y[i] + q * z[i]) * fade, w * x[i] * fade, -q * x[i] * fade];
        if (rough > 0.02) for (const e of eddies) { const c = Math.cos(e.a * x[i] + e.b * y[i] + e.c * z[i] + e.phase + e.speed * t) * rough * 0.45 * fade; ux += c * e.x; uy += c * e.y; uz += c * e.z; }
        ux += own[i * 3] * fade; uy += own[i * 3 + 1] * fade; uz += own[i * 3 + 2] * fade;
        // at the glass the stream bends along it
        const out = Math.max(0, (ux * x[i] + uy * y[i] + uz * z[i]) / (r * r + 1)) * Math.min(1, (r / 58) ** 5);
        ux -= out * x[i]; uy -= out * y[i]; uz -= out * z[i];
        if (uz < 0) uz *= Math.min(1, Math.max(0, (z[i] - GROUND) / 10));
        x[i] += (ux + v[i] * gx) / SUB; y[i] += uy / SUB; z[i] += (uz + v[i] * gz) / SUB;
        const far = Math.hypot(x[i], y[i], z[i]);
        if (far > LIQUID - 1) { const k = (LIQUID - 1) / far; x[i] *= k; y[i] *= k; z[i] *= k; }
        const g = ground(x[i], y[i]);
        if (z[i] <= g) {
          if (g - z[i] > 4) { x[i] -= Math.sign(ux) * 1.2; y[i] -= Math.sign(uy) * 1.2; if (z[i] < GROUND) z[i] = GROUND; } // against a wall: down beside it
          else { z[i] = g; if (t > DOWN && rough < 0.55 && Math.hypot(ux, uy, uz) < 1.1) rest[i] = 1; }
        }
      }
    }
  }
  return (snow = { at, isResting, size, phase });
};

/** The air bubble always climbs to the highest point; it follows late and is pulled long while it runs. */
const bubble = (() => { const out: { angle: number; long: number }[] = []; let [a, w] = [0, 0]; for (let f = 0; f <= LOOP; f++) { out.push({ angle: a, long: Math.min(1.5, 1 + Math.abs(w) * 3) }); for (let s = 0; s < 8; s++) { w += (0.1225 * (turnAt(f + s / 8) - a) - 0.175 * w) / 8; a += w / 8; } } return out; })();
export const bubbleAt = (t: number) => { const f = Math.min(LOOP - 0.001, Math.max(0, t)); const i = Math.floor(f); const [p, q] = [bubble[i], bubble[i + 1]]; return { angle: p.angle + (q.angle - p.angle) * (f - i), long: p.long + (q.long - p.long) * (f - i) }; };
