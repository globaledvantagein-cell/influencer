import { EASE } from "../motion";
import { mix, ramp, range } from "../vfxTools";
import { springTo } from "./pack04Ribbon";

/**
 * Two halves of a stage curtain are drawn open on their rail and tied back. Units: the object's board (1 unit ≈ 2 cm), 30 fps.
 *
 *  - The cloth hangs: its front edge is a heavy chain. The pull at height s above the hem is the weight below it, so
 *    x_tt = g·∂/∂s(s·x_s) − c·x_t. Only the top is moved by the rail; the hem comes later and swings on after the stop.
 *    g = 9.81 m/s² = 0.545 units/frame² at this scale; the 4.5 m of cloth swing once in about 3.5 s.
 *  - The cloth does not stretch: pushed together from width w0 to w its folds get deeper. For round folds the length along the cloth is
 *    w·(1 + (π·d/λ)²/4), so the depth is d = (2λ/π)·√(c0·w0/w − 1), with 1.6 times as much cloth as width when closed.
 *  - The tie-back is a cord that pulls one point of the edge outwards, a well damped spring.
 */
export const CURTAIN = { open: 24, opened: 74, tie: 70, frames: 330 };
export const NODES = 20; // points of the hanging edge, 0 = at the rail
const GRAVITY = 0.545;
const DRAG = 0.1;
const FULLNESS = 1.6;
const STEPS = 16; // small steps per frame, needed by the stiff top of the chain

/** Where the runner on the rail is, 0 = closed, 1 = open: two pulls of the rope, each speeding up and braking. */
const pullAt = (t: number) => {
  const soft = (k: number) => k * k * k * (10 - 15 * k + 6 * k * k);
  return 0.24 * soft(ramp(t, CURTAIN.open, CURTAIN.open + 20)) + 0.76 * soft(ramp(t, CURTAIN.open + 15, CURTAIN.opened));
};

let edges: Float32Array | undefined;
/** Edge of the cloth for every frame, as shares of the opening way: [frame][node], 0 = closed, 1 = open. */
export const edgeOf = (t: number): Float32Array => {
  if (!edges) {
    edges = new Float32Array(CURTAIN.frames * NODES);
    const x = new Float64Array(NODES);
    const v = new Float64Array(NODES);
    const long = 225; // height of the cloth
    const ds = long / (NODES - 1);
    const dt = 1 / STEPS;
    for (let f = 0; f < CURTAIN.frames; f++) {
      edges.set(x, f * NODES);
      for (let q = 0; q < STEPS; q++) {
        x[0] = pullAt(f + q * dt);
        for (let i = 1; i < NODES; i++) {
          const below = (NODES - 1 - i) * ds;
          const up = (below + ds / 2) * (x[i - 1] - x[i]);
          const down = i < NODES - 1 ? (below - ds / 2) * (x[i + 1] - x[i]) : 0;
          const mass = i < NODES - 1 ? 1 : 0.5;
          v[i] += ((GRAVITY * (up + down)) / (ds * ds * mass) - DRAG * v[i]) * dt;
        }
        for (let i = 1; i < NODES; i++) x[i] += v[i] * dt;
      }
    }
  }
  const f = Math.max(0, Math.min(CURTAIN.frames - 1, t));
  const [a, b] = [Math.floor(f) * NODES, Math.min(CURTAIN.frames - 1, Math.floor(f) + 1) * NODES];
  const all = edges;
  return Float32Array.from({ length: NODES }, (_, i) => all[a + i] + (all[b + i] - all[a + i]) * (f % 1));
};

/** Depth of a fold when cloth that hung `closed` wide is pushed together to `wide`, in `folds` folds. */
export const foldDepth = (closed: number, wide: number, folds: number) => ((2 * (wide / folds)) / Math.PI) * Math.sqrt(Math.max(0, (FULLNESS * closed) / wide - 1));

/** How far the cord has drawn the cloth in, 0 … 1 softly. */
export const tieAt = (t: number) => {
  return springTo(t - CURTAIN.tie, 34);
};
/** Tassel on the cord: a pendulum pushed by the pull, one swing in 66 frames. */
export const tasselAt = (t: number) => {
  const age = t - CURTAIN.tie - 5;
  return (age <= 0 ? 0 : 15 * Math.exp(-age / 34) * Math.sin((age * 2 * Math.PI) / 66)) + 1.6 * Math.sin(t * 0.055);
};
/** The lamps: glow threads need a moment, so the light comes up softly, one lamp after the other. */
export const lampAt = (t: number, i: number) => EASE.camera(ramp(t, i * 3, i * 3 + 28));

/** Dust in the beam: slow fall and drift, always the same specks, [x 0…1, y 0…1, size 0…1]. */
export const dustAt = (t: number, count: number, seedOf: (i: number, what: string) => number) =>
  range(count).map((i) => {
    const y = (seedOf(i, "cdy") + t * mix(0.0007, 0.0018, seedOf(i, "cdv"))) % 1;
    return [seedOf(i, "cdx") + Math.sin(t * 0.02 + i * 2.4) * 0.03, y, Math.sin(Math.PI * y) * mix(0.5, 1, seedOf(i, "cds"))] as const;
  });
