import { EASE, swell } from "../motion";
import { stateAt } from "../slowMotion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Ferrofluid: oil with grains of magnetite so small that it stays a liquid, standing over an electromagnet.
 * - Nothing happens until the field passes a critical strength. Then the flat surface breaks up at once into spikes on a net of
 *   triangles (normal field instability, Rosensweig 1967). Their distance is 2 pi sqrt(sigma / (rho g)) = 9 mm for sigma = 0.025 N/m
 *   and 1200 kg/m³, whatever the size of the dish.
 * - A spike appears with a jump and then grows with sqrt(B² - Bc²): highest where the field is strongest, that is round the
 *   iron core; and it leans along the field lines, away from the core.
 * - Weight and surface tension pull it back: each spike is a damped spring (0.3 rad per frame, well damped), so it
 *   swells up softly and stands.
 * - Iron leads the field: on an iron cone with a spiral edge the fluid climbs against gravity, because the field is
 *   strongest at the edge.
 * After the start the current in the coils goes round in a circle, so a wave of high spikes runs round for ever.
 * Lengths are units of the object's board, time in frames (30 per second).
 */
export const FIELD_ON = 20;
const ROUND = 72; // frames for one turn of the wave
const CRITICAL = 0.42;
const SETTLED = FIELD_ON + 190;
const FRAMES = SETTLED + ROUND;
/** Strength of the field: the current is turned up in two goes. */
export const fieldAt = (t: number) => 0.62 * EASE.inOut(ramp(t, FIELD_ON, FIELD_ON + 26)) + 0.38 * EASE.inOut(ramp(t, FIELD_ON + 46, FIELD_ON + 90));
const waveAt = (t: number, angle: number) => 1 + 0.34 * ramp(t, FIELD_ON + 100, FIELD_ON + 150) * Math.cos(angle - (t / ROUND) * Math.PI * 2);
const riseOf = (strength: number) => 0.28 * EASE.inOut(ramp(strength, CRITICAL - 0.1, CRITICAL + 0.08)) + (strength <= CRITICAL ? 0 : 0.72 * Math.sqrt((strength ** 2 - CRITICAL ** 2) / (1 - CRITICAL ** 2)));

/** `x`, `d` = place in the dish seen from above, `high` = full height, `strong` = share of the field that arrives there. */
export type Spike = { x: number; d: number; high: number; strong: number; angle: number; wide: number };
/** Spikes on a net of triangles in a ring from `inner` to `outer`, strongest at the inside. */
const netOfSpikes = (inner: number, outer: number, apart: number, high: number, weakest: number): Spike[] => {
  const rows = Math.ceil(outer / (apart * 0.866));
  return range(rows * 2 + 1).flatMap((j) => {
    const d = (rows - j) * apart * 0.866;
    return range(Math.ceil((outer * 2) / apart) + 2).flatMap((i) => {
      const seed = j * 100 + i;
      const x = (i - Math.ceil(outer / apart)) * apart + (j % 2) * apart * 0.5 + (pick(seed, "fjx") - 0.5) * apart * 0.12;
      const r = Math.hypot(x, d);
      if (r < inner || r > outer) return [];
      const k = (r - inner) / (outer - inner);
      return [{ x, d: d + (pick(seed, "fjd") - 0.5) * apart * 0.12, high: high * mix(1, 0.4, k ** 0.8) * mix(0.88, 1.1, pick(seed, "fjh")), strong: mix(1, weakest, k), angle: Math.atan2(d, x), wide: apart }];
    });
  });
};
export const POOL = { half: 158, tilt: 0.235, core: 32 };
export const CROWN = { half: 119, tilt: 0.13, core: 77 };
export const poolSpikes = netOfSpikes(POOL.core + 7, POOL.half - 15, 25, 56, 0.66);
export const crownSpikes = netOfSpikes(CROWN.core + 5, CROWN.half - 6, 16, 40, 0.75);

/** The iron cone with its spiral edge; `up` 0 = foot, 1 = tip. */
export const CONE = { high: 122, foot: 27, tip: 3.5, turns: 5 };
const EDGE_COUNT = 62;
export const coneAt = (up: number) => ({ r: mix(CONE.foot, CONE.tip, up ** 0.85), angle: up * CONE.turns * Math.PI * 2 + 0.6, y: -CONE.high * up });
export const edgeSpikes = range(EDGE_COUNT).map((i) => { const up = 0.02 + 0.96 * (i / (EDGE_COUNT - 1)) ** 0.86; return { up, ...coneAt(up), high: mix(23, 10, up) }; });

const W0 = 0.3;
const DAMPING = 0.95;
type Heights = { pool: Float32Array; crown: Float32Array; edge: Float32Array };
let film: Heights[] | undefined;
/** Heights of all spikes for every frame, worked out once. */
const filmOf = () => {
  if (film) return film;
  const targets: ((t: number) => number)[] = [
    ...poolSpikes.map((s) => (t: number) => s.high * riseOf(fieldAt(t) * s.strong * waveAt(t, s.angle))),
    ...crownSpikes.map((s) => (t: number) => s.high * riseOf(fieldAt(t - 8) * s.strong * waveAt(t, s.angle))),
    // the fluid climbs the edge of the cone as the field gets stronger
    ...edgeSpikes.map((s) => (t: number) => s.high * EASE.inOut(ramp(t, FIELD_ON + 24 + s.up * 80, FIELD_ON + 38 + s.up * 80)) * (1 + 0.3 * ramp(t, FIELD_ON + 130, FIELD_ON + 160) * Math.cos(s.up * 9.5 - (t / ROUND) * Math.PI * 2))),
  ];
  const now = new Float32Array(targets.length);
  const speed = new Float32Array(targets.length);
  const PARTS = 3;
  const out: Heights[] = [];
  for (let f = 0; f <= FRAMES; f++) {
    out.push({ pool: now.slice(0, poolSpikes.length), crown: now.slice(poolSpikes.length, poolSpikes.length + crownSpikes.length), edge: now.slice(poolSpikes.length + crownSpikes.length) });
    for (let p = 0; p < PARTS; p++) for (let i = 0; i < now.length; i++) {
      speed[i] += (W0 * W0 * (targets[i](f + p / PARTS) - now[i]) - 2 * DAMPING * W0 * speed[i]) / PARTS;
      now[i] = Math.max(0, now[i] + speed[i] / PARTS);
    }
  }
  return (film = out);
};
/** After the calculated time the last turn of the wave is played again and again. */
export const heightsAt = (t: number) => { const f = t <= FRAMES ? Math.max(0, t) : SETTLED + ((t - SETTLED) % ROUND); const all = filmOf(); return (["pool", "crown", "edge"] as const).reduce((out, part) => ({ ...out, [part]: stateAt(all.map((h) => h[part]), f) }), {} as Heights); };

/**
 * Small steel parts that lie outside are pulled in. A part starts slowly, flies over and is
 * braked by the oil: it settles on the cone and tips over once.
 */
export const PARTS = ([["nut", -1, 0.8, 0], ["clip", 1, 0.64, 13], ["key", -1, 0.5, 30], ["screw", 1, 0.24, 44], ["washer", -1, 0.24, 60], ["nut", 1, 0.43, 74]] as const).map(([kind, side, up, late], i) => ({ kind, side, up, from: FIELD_ON + 14 + late, i }));
const FALL = 50;
export const partAt = ({ side, up, from, i }: (typeof PARTS)[number], t: number) => {
  const s = ramp(t, from, from + FALL);
  if (s <= 0) return null;
  const { r, y } = coneAt(up);
  const way = 1 - EASE.camera(s);
  const after = Math.max(0, t - from - FALL);
  const tip = 24 * EASE.inOut(ramp(t, from + FALL - 16, from + FALL + 14));
  return { x: side * (r + 5 + way * 168), y: y + way * mix(-16, 34, pick(i, "fpy")), turn: side * 20 + way * mix(-320, 320, pick(i, "fpt")) + tip, seen: EASE.camera(ramp(t, from, from + 14)), hit: swell((after - 0) / 22) };
};
