import { EASE, swell } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Hail on an umbrella, in units of the object's board and frames.
 * - A hailstone falls at its end speed: weight against drag, so the speed grows with the root of its size.
 * - Ice jumps off the tight cloth with 45 % of its speed, off other ice with 30 %.
 * - The stones are round bodies that push each other: they roll off the canopy, the draught round it carries them to the edges
 *   of the page, so they fall past the words, and they pile up below.
 * - Melting takes the same thickness from every stone per second, so small ones are gone first.
 */
export type HailRoom = { isShort: boolean; left: number; right: number; foot: number; top: number }; // top = of the open canopy
export const FRAMES = 330;
export const FIELDS = 3; // x, y, turn
const GRAVITY = 0.52;
const STEPS = 7;
const HAIL_FROM = 20;
const HAIL_TO = 128;
export const MELTS = 168;
export const GIANT = { r: 19, born: 92, opens: 152 };

export const CANOPY = { x: 100, top: -27, half: 122, sag: 40 };
/** The canopy goes up behind the object as a closed umbrella, then opens softly before the first stones come. */
export const openedAt = (t: number) => 0.09 + 0.91 * EASE.inOut(ramp(t, 4, 30));
export const canopyDrop = (s: number) => 1 - (1 - Math.min(1, s * s)) ** 0.62;

export const POT = { half: 25, tall: 40 };
/** On a Short the stones land in the empty lower page, on 16:9 on a strip of lawn beside the object: never in the words. */
export const groundOf = ({ foot, isShort }: HailRoom) => (isShort ? { floor: foot - 20, potX: 100, potScale: 1 } : { floor: 191, potX: -196, potScale: 0.72 });
export const LAWN_HALF = 352; // of the strip on 16:9
const WORDS = { half: 158, from: 200, to: 348 }; // the headline of a Short

export type Hit = { t: number; x: number; y: number; hard: number };
type Hail = { at: Float32Array[]; size: number[]; born: number[]; hits: Hit[]; giant: number };
const cache = new Map<string, Hail>();

/** Size of a stone while it melts. */
export const meltedSize = (r: number, t: number) => Math.max(0, r - Math.max(0, t - MELTS) * 0.022);

const simulate = (room: HailRoom): Hail => {
  const { isShort, left, right } = room;
  const count = isShort ? 168 : 220;
  const { floor, potX, potScale } = groundOf(room);
  const pot = { half: POT.half * potScale, tall: POT.tall * potScale };
  const canopyTop = room.top;
  const wind = 0.35;
  const giant = count;
  const size = [...range(count).map((i) => (isShort ? 3.9 : 3.1) + 4.6 * pick(i, "hsr") ** 2), GIANT.r];
  // the shower swells and fades: most stones fall in the middle of it
  const born = [...range(count).map((i) => { const k = (i + pick(i, "hsb")) / count; return HAIL_FROM + (HAIL_TO - HAIL_FROM) * (k + 0.1 * Math.sin(2 * Math.PI * k)); }), GIANT.born];
  const top = isShort ? -132 : -96;
  const x = new Float64Array(count + 1);
  const y = new Float64Array(count + 1);
  const vx = new Float64Array(count + 1);
  const vy = new Float64Array(count + 1);
  const turn = new Float64Array(count + 1);
  for (let i = 0; i <= count; i++) {
    const k = pick(i, "hsx");
    // on a Short the brand mark stands at the top in the middle: the hail falls from the two clouds beside it
    x[i] = isShort ? (i % 2 ? mix(left + 4, 6, k) : mix(194, right - 4, k)) : mix(-196, 306, k);
    if (i === giant) x[i] = isShort ? 214 : 214;
    y[i] = top - 12;
    vy[i] = 11;
    vx[i] = wind + (pick(i, "hsv") - 0.5) * 0.5;
  }
  const hits: Hit[] = [];
  const at: Float32Array[] = [];
  const cell = 14;
  const h = 1 / STEPS;
  for (let f = 0; f < FRAMES; f++) {
    for (let s = 0; s < STEPS; s++) {
      const now = f + s * h;
      const r = size.map((v) => meltedSize(v, now));
      const canopyOpen = openedAt(now);
      const grid = new Map<number, number[]>();
      for (let i = 0; i <= count; i++) {
        if (now < born[i] || r[i] <= 0.4) continue;
        const speed = Math.hypot(vx[i], vy[i]);
        const end = 5.6 * Math.sqrt(size[i]);
        const drag = (GRAVITY * speed) / (end * end);
        vx[i] -= vx[i] * drag * h;
        vy[i] += (GRAVITY - vy[i] * drag) * h;
        x[i] += vx[i] * h;
        y[i] += vy[i] * h;
        // friction in the heap: slow stones come to rest
        if (y[i] > floor - 95 && Math.hypot(vx[i], vy[i]) < 0.7) { vx[i] *= 0.7; vy[i] *= 0.7; }
        turn[i] += (vx[i] / r[i]) * h;
        // canopy
        const across = (x[i] - CANOPY.x) / (CANOPY.half * canopyOpen);
        if (Math.abs(across) < 1 && y[i] < canopyTop + CANOPY.sag + 8) {
          const slope = (canopyDrop(Math.abs(across) + 0.02) - canopyDrop(Math.max(0, Math.abs(across) - 0.02))) / 0.04;
          const steep = Math.min(2.2, (slope * CANOPY.sag) / CANOPY.half) * Math.sign(across);
          const long = Math.hypot(1, steep);
          const [nx, ny] = [steep / long, -1 / long];
          const deep = (y[i] + r[i] * 0.9 - (canopyTop + CANOPY.sag * canopyDrop(Math.abs(across)))) / long;
          if (deep > 0) {
            x[i] += nx * deep;
            y[i] += ny * deep;
            const into = vx[i] * nx + vy[i] * ny;
            if (into < 0) {
              if (into < -3) hits.push({ t: now, x: x[i], y: y[i] + r[i], hard: Math.min(3.2, (-into / 11) * (size[i] / 4.5) ** 1.5) });
              const jump = into < -1 ? 0.45 : 0;
              vx[i] -= (1 + jump) * into * nx;
              vy[i] -= (1 + jump) * into * ny;
              if (into < -3) vx[i] += (pick(i * 7 + hits.length, "hsj") - 0.5) * 2.4 + Math.sign(across) * 0.7;
            }
          }
        }
        if (isShort && y[i] > 12 && y[i] < WORDS.to) {
          const lane = 100 + Math.sign(x[i] - 100) * (WORDS.half + r[i] + 3 + 9 * pick(i, "hsl"));
          vx[i] += ((lane - x[i]) * 0.1 - vx[i] * 0.46) * h;
        }
        const contact = (nx: number, ny: number, deep: number, bounce: number, grip: number) => {
          if (deep <= 0) return;
          x[i] += nx * deep;
          y[i] += ny * deep;
          const into = vx[i] * nx + vy[i] * ny;
          if (into >= 0) return;
          const jump = into < -1.2 ? bounce : 0;
          const [tx, ty] = [-ny, nx];
          const along = (vx[i] * tx + vy[i] * ty) * (1 - Math.min(1, grip * (into < -1.2 ? 1 : h * 1.6)));
          vx[i] = along * tx - jump * into * nx;
          vy[i] = along * ty - jump * into * ny;
        };
        contact(0, -1, y[i] + r[i] - floor, 0.32, 0.25);
        if (y[i] > floor - 100) {
          const [from, to] = isShort ? [left + 2, right - 2] : [100 - LAWN_HALF + 14, 100 + LAWN_HALF - 14];
          contact(1, 0, from + r[i] - x[i], 0.3, 0.1);
          contact(-1, 0, x[i] + r[i] - to, 0.3, 0.1);
          // the dry stone under the object
          if (!isShort) contact(Math.sign(x[i] - 100), 0, 116 + r[i] - Math.abs(x[i] - 100), 0.3, 0.1);
        }
        // the flower pot
        if (y[i] > floor - pot.tall - r[i] && Math.abs(x[i] - potX) < pot.half + r[i]) {
          if (y[i] < floor - pot.tall + 4) contact(0, -1, y[i] + r[i] - floor + pot.tall, 0.3, 0.1);
          else contact(Math.sign(x[i] - potX) || 1, 0, pot.half + r[i] - Math.abs(x[i] - potX), 0.3, 0.1);
        }
        if (y[i] > 40) { const key = Math.floor(x[i] / cell) * 4096 + Math.floor(y[i] / cell); const list = grid.get(key); if (list) list.push(i); else grid.set(key, [i]); }
      }
      const collide = (i: number, j: number) => {
        const [dx, dy] = [x[j] - x[i], y[j] - y[i]];
        const reach = r[i] + r[j];
        const d2 = dx * dx + dy * dy;
        if (d2 >= reach * reach || d2 === 0) return;
        const d = Math.sqrt(d2);
        const [nx, ny] = [dx / d, dy / d];
        const [mi, mj] = [1 / size[i] ** 3, 1 / size[j] ** 3];
        const all = mi + mj;
        const push = ((reach - d) * 0.6) / all;
        x[i] -= nx * push * mi; y[i] -= ny * push * mi;
        x[j] += nx * push * mj; y[j] += ny * push * mj;
        const into = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
        if (into >= 0) return;
        const hit = (-(1 + (into < -1.2 ? 0.3 : 0)) * into) / all;
        const slide = (vx[j] - vx[i]) * -ny + (vy[j] - vy[i]) * nx;
        const rub = Math.max(-0.35 * hit, Math.min(0.35 * hit, (-slide / all) * 0.3));
        vx[i] -= (hit * nx - rub * ny) * mi; vy[i] -= (hit * ny + rub * nx) * mi;
        vx[j] += (hit * nx - rub * ny) * mj; vy[j] += (hit * ny + rub * nx) * mj;
      };
      for (const [key, list] of grid) {
        for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) collide(list[a], list[b]);
        for (const next of [1, 4095, 4096, 4097]) { const other = grid.get(key + next); if (other) for (const i of list) for (const j of other) collide(i, j); }
      }
      if (now > GIANT.born) for (let j = 0; j < count; j++) if (now > born[j] && Math.abs(x[j] - x[giant]) < 30 && Math.abs(y[j] - y[giant]) < 30) collide(giant, j);
    }
    const out = new Float32Array((count + 1) * FIELDS);
    for (let i = 0; i <= count; i++) { out[i * 3] = x[i]; out[i * 3 + 1] = y[i]; out[i * 3 + 2] = turn[i]; }
    at.push(out);
  }
  return { at, size, born, hits, giant };
};
export const hailOf = (room: HailRoom): Hail => {
  const key = `${room.isShort}-${Math.round(room.foot)}-${Math.round(room.right)}-${Math.round(room.top)}`;
  let hail = cache.get(key);
  if (!hail) cache.set(key, (hail = simulate(room)));
  return hail;
};

/** How far the cloth is pushed in at x: every hit makes a dent that fills again slowly. */
const soften = (k: number) => k * Math.exp(1 - k); // up softly, then a long way back, without a swing
export const dentAt = (hits: Hit[], x: number, t: number) => {
  let sum = 0;
  for (const hit of hits) { const age = t - hit.t; sum += hit.hard * 3.6 * Math.exp(-(((x - hit.x) / 13) ** 2)) * soften(age / 3); }
  return Math.max(-5, Math.min(11, sum));
};
/** The whole umbrella gives way under the hits and comes back slowly. */
export const kickAt = (hits: Hit[], t: number) => {
  let [down, lean] = [0, 0];
  for (const hit of hits) { const age = t - hit.t; const swing = hit.hard * 0.62 * soften(age / 7); down += swing * 0.8; lean += swing * ((hit.x - CANOPY.x) / CANOPY.half) * 0.9; }
  const shakes = 3 * swell((t - MELTS - 4) / 52); // it is tipped to let the water run off at the end
  return { down: Math.max(-4, Math.min(8, down)), lean: Math.max(-4, Math.min(4, lean)) + shakes };
};
export const sunAfterHail = (t: number) => ramp(t, HAIL_TO + 6, MELTS + 6);
