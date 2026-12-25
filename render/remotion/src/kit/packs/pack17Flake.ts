import { mix, pick, range } from "../vfxTools";
import { byTone, type Face, pathOf, type Spot, toneOf } from "./pack17Facets";
import type { ScenePage } from "./pack17Page";
import { brake } from "./packTiming";

/**
 * A snow crystal grows on the points of a six-sided plate, and the air it falls through decides its form (Nakaya's
 * diagram): plates just below 0 °C, needles about -6, wide plates about -11, and at -15 °C long arms with branches,
 * where it also grows fastest. All six arms go through the same weather, so they are alike; no other crystal takes the
 * same way, so no other is. The thermometer here sinks from -2 to -15 °C and climbs to -11 °C: plate, star, plates on
 * the tips. The speed of the tips is a bell curve round -15 °C, summed up frame by frame.
 * Side branches start behind the tip at 60° and grow at nearly its speed, which gives the pointed outline of an arm; they
 * stop where they would meet the branches of the next arm, and that is as long as the way from the middle to their root.
 */
export const FRAMES = 420;
export const degreesAt = (t: number) => {
  const soft = (from: number, to: number) => { const s = Math.max(0, Math.min(1, (t - from) / (to - from))); return s * s * (3 - 2 * s); };
  return -2 - 13 * soft(8, 26) + 4 * soft(82, 104);
};
type Growth = { arm: Float32Array; plate: Float32Array };
let growth: Growth | undefined;
/** 0..1 for every frame: how long the arms are and how far the plates on their tips have spread. */
const growthOf = () => (growth ??= (() => {
  const [arm, plate] = [new Float32Array(FRAMES), new Float32Array(FRAMES)];
  const bell = (at: number, middle: number, wide: number) => Math.exp(-(((at - middle) / wide) ** 2));
  let [a, p] = [0, 0];
  for (let t = 0; t < FRAMES; t++) {
    const at = degreesAt(t);
    if (t > 5) { a = Math.min(1, a + 0.021 * bell(at, -15, 3.4) + 0.0022 * bell(at, -2, 2)); if (t > 70) p = Math.min(1, p + 0.021 * bell(at, -11, 1.7)); }
    arm[t] = a; plate[t] = p;
  }
  return { arm, plate };
})());

/** The way one crystal has taken: all lengths in parts of its radius. */
export type Weather = { core: number; arms: 6 | 12; wide: number; sides: { at: number; long: number }[]; twigs: boolean; tip: number; sideTip: number };
export type FlakeDrawing = { arms: string; sides: string; twigs: string; plates: string[]; outline: string; ridges: string };
const TURN = Math.PI / 3;
/** `grown` 0..1 = arms, `spread` 0..1 = plates on the tips, `r` = radius when full grown. */
export const drawFlake = ({ core, arms, sides, twigs, tip, sideTip }: Weather, r: number, grown: number, spread: number, turn = 0): FlakeDrawing => {
  const out = { arms: "", sides: "", twigs: "", outline: "", ridges: "" };
  const faces: Face[] = [];
  const reach = mix(core * 0.8, 1 - tip * 0.86, grown) * r;
  for (let k = 0; k < arms; k++) {
    // two crystals that froze together have twelve arms, every second one a little shorter
    const a = turn + (k * TURN * 6) / arms;
    const size = arms === 12 && k % 2 ? 0.86 : 1;
    const [c, s] = [Math.cos(a) * size, Math.sin(a) * size];
    const at = (x: number, y: number): Spot => [c * x - s * y, s * x + c * y];
    const line = (from: Spot, to: Spot) => { const [p, q] = [at(...from), at(...to)]; return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; };
    const plate = (x: number, y: number, size6: number) => {
      if (size6 < 0.6) return;
      const middle = at(x, y);
      const corners = range(6).map((i) => at(x + Math.cos(i * TURN) * size6, y + Math.sin(i * TURN) * size6));
      const inner = corners.map((q): Spot => [mix(middle[0], q[0], 0.56), mix(middle[1], q[1], 0.56)]);
      corners.forEach((q, i) => {
        const j = (i + 1) % 6;
        const [nx, ny] = [(q[0] + corners[j][0]) / 2 - middle[0], (q[1] + corners[j][1]) / 2 - middle[1]];
        faces.push({ points: [inner[i], q, corners[j], inner[j]], tone: toneOf(nx, ny, size6 * 0.8) }, { points: [middle, inner[i], inner[j]], tone: toneOf(-nx, -ny, size6 * 0.9, 0.08) });
      });
      out.outline += pathOf(corners);
      out.ridges += corners.map((q) => `M${mix(middle[0], q[0], 0.15).toFixed(1)} ${mix(middle[1], q[1], 0.15).toFixed(1)}L${mix(middle[0], q[0], 0.92).toFixed(1)} ${mix(middle[1], q[1], 0.92).toFixed(1)}`).join("");
    };
    out.arms += line([core * r * 0.5, 0], [reach, 0]);
    for (const { at: root, long } of sides) {
      const start = root * r;
      const full = Math.min(long, root * 0.84) * r;
      const grows = Math.max(0, Math.min(1, ((reach - start) * 0.98) / full));
      if (grows <= 0.02) continue;
      for (const way of [1, -1]) {
        const [ux, uy] = [0.5, 0.866 * way];
        const end: Spot = [start + ux * full * grows, uy * full * grows];
        out.sides += line([start, 0], end);
        if (twigs) for (let n = 1; n * 0.125 * r < full * grows * 0.9; n++) {
          const from: Spot = [start + ux * n * 0.125 * r, uy * n * 0.125 * r];
          const l = Math.min(0.085 * r, (full * grows - n * 0.125 * r) * 0.62);
          out.twigs += line(from, [from[0] + l, from[1]]) + line(from, [from[0] - l * 0.5, from[1] + 0.866 * way * l]);
        }
        plate(end[0], end[1], sideTip * r * spread * grows);
      }
    }
    plate(reach, 0, tip * r * (0.12 + 0.88 * spread));
  }
  // the plate in the middle, where it all began
  const hub = range(6).map((i): Spot => [Math.cos(turn + i * TURN) * core * r * Math.min(1, 0.3 + grown * 3), Math.sin(turn + i * TURN) * core * r * Math.min(1, 0.3 + grown * 3)]);
  hub.forEach((q, i) => {
    const j = (i + 1) % 6;
    const half = (p: Spot): Spot => [p[0] * 0.5, p[1] * 0.5];
    const [nx, ny] = [q[0] + hub[j][0], q[1] + hub[j][1]];
    faces.push({ points: [half(q), q, hub[j], half(hub[j])], tone: toneOf(nx, ny, core * r * 1.5) }, { points: [[0, 0], half(q), half(hub[j])], tone: toneOf(-nx, -ny, core * r * 1.7, 0.08) });
  });
  out.outline += pathOf(hub);
  return { ...out, plates: byTone(faces) };
};
export const RADIUS = 126; // units of the object's board
const STAR: Weather = {
  core: 0.17, arms: 6, wide: 1, twigs: true, tip: 0.135, sideTip: 0.062,
  sides: [{ at: 0.27, long: 0.22 }, { at: 0.42, long: 0.36 }, { at: 0.57, long: 0.42 }, { at: 0.7, long: 0.27 }, { at: 0.81, long: 0.14 }],
};
const drawn = new Map<string, FlakeDrawing>();
/** Between two steps of the table the crystal goes on growing. */
const readAt = (list: Float32Array, t: number) => { const c = Math.max(0, Math.min(FRAMES - 1.001, t)); const i = Math.floor(c); return mix(list[i], list[i + 1], c - i); };
export const giantAt = (t: number): FlakeDrawing => {
  const { arm, plate } = growthOf();
  const [grown, spread] = [readAt(arm, t), readAt(plate, t)];
  const key = `${grown.toFixed(5)}|${spread.toFixed(5)}`;
  const known = drawn.get(key) ?? drawFlake(STAR, RADIUS, grown, spread);
  if (drawn.size > 300) drawn.clear();
  drawn.set(key, known);
  return known;
};
/** The flake hangs on nothing: a breath of wind turns it a little to and fro. */
export const swayOf = (t: number) => 2.2 * Math.sin(t / 34) + 1.1 * Math.sin(t / 19 + 1);
export const shownFrom = (t: number) => readAt(growthOf().arm, t);

/* the collection: no two of them took the same way through the clouds */
const KINDS: Weather[] = [
  { core: 0.2, arms: 6, wide: 1, twigs: false, tip: 0.3, sideTip: 0, sides: [] },
  { core: 0.18, arms: 6, wide: 0.8, twigs: true, tip: 0.06, sideTip: 0, sides: [{ at: 0.3, long: 0.26 }, { at: 0.46, long: 0.38 }, { at: 0.62, long: 0.3 }, { at: 0.78, long: 0.18 }] },
  { core: 0.62, arms: 6, wide: 1, twigs: false, tip: 0.2, sideTip: 0, sides: [] },
  { core: 0.16, arms: 12, wide: 0.7, twigs: false, tip: 0.07, sideTip: 0, sides: [{ at: 0.62, long: 0.16 }, { at: 0.8, long: 0.1 }] },
  { core: 0.26, arms: 6, wide: 0.9, twigs: false, tip: 0.17, sideTip: 0.12, sides: [{ at: 0.55, long: 0.34 }] },
];
export type Flake = { kind: number; r: number; lane: number; leaves: number; to: Spot; flat: number };
const kindDrawings = new Map<string, FlakeDrawing>();
export const kindOf = (kind: number, r: number, turn: number) => {
  const key = `${kind}|${r}|${turn}`;
  const known = kindDrawings.get(key) ?? drawFlake(KINDS[kind % KINDS.length], r, 1, 1, turn);
  kindDrawings.set(key, known);
  return known;
};
export const wideOf = (kind: number) => KINDS[kind % KINDS.length].wide;
export const SPEED = 3.9; // units per frame: a snow crystal weighs so little that it falls at one steady speed
export type Drifting = { x: number; y: number; tilt: number; turn: number; isDown: boolean };
/** It sinks beside the words, swinging like a leaf, then glides to its place and lies down flat. */
export const driftAt = (flake: Flake, t: number, page: ScenePage): Drifting => {
  const age = t - flake.leaves;
  const start = -128;
  const glideFrom = page.isShort ? page.words.bottom + 4 : 40;
  const fall = start + age * SPEED;
  const swing = Math.sin(age / 17 + flake.kind * 2);
  const lean = mix(1, 0.55, Math.cos(age / 17 + flake.kind * 2) ** 2);
  if (fall < glideFrom) return { x: flake.lane + swing * 5, y: fall, tilt: lean, turn: age * 0.7 + flake.kind * 20, isDown: false };
  const far = Math.hypot(flake.to[0] - flake.lane, flake.to[1] - glideFrom);
  const gone = brake(fall - glideFrom, far, far * 0.6); // it slows down before it lies
  const s = gone / far;
  const soft = s * s * (3 - 2 * s);
  return { x: mix(flake.lane + swing * 5 * (1 - s), flake.to[0], soft), y: mix(glideFrom, flake.to[1], s), tilt: mix(lean, flake.flat, soft), turn: flake.kind * 20 + ((glideFrom - start + gone) / SPEED) * 0.7, isDown: s >= 1 };
};
/** The five that are caught on the velvet, from both sides in turns. */
export const caughtOf = (page: ScenePage): Flake[] => range(5).map((i) => {
  const side = i % 2 ? 1 : -1;
  const slot = [0, 4, 1, 3, 2][i];
  if (page.isShort) return { kind: i, r: 14.5, lane: side < 0 ? Math.min(-58, page.words.left - 18) : Math.max(258, page.words.right + 18), leaves: 4 + i * 13, to: [mix(38, 162, slot / 4), 477 + (slot % 2 ? 7 : -5)], flat: 0.66 };
  return { kind: i, r: 14, lane: -314 + slot * 37, leaves: 6 + i * 17, to: [-306 + slot * 36, 172 + (slot % 2 ? 3 : -3)], flat: 0.5 };
});
/** The many small ones in the air: they keep to the free lanes and never end. */
export const crowdAt = (page: ScenePage, t: number, count: number): { x: number; y: number; r: number; turn: number }[] => range(count).map((i) => {
  const near = pick(i, "fcn");
  // on a wide page the brand mark is at the top on the right: there they start under it
  const [from, to] = page.isShort ? [-120, 470] : [i % 2 ? -100 : -20, 190];
  const y = from + ((pick(i, "fcy") * (to - from) + t * mix(0.8, 1.7, near)) % (to - from));
  const free = page.isShort ? [page.words.left + 4 - page.left, page.right - page.words.right + 4] : [-30 - page.left, page.right - 230];
  const s = pick(i, "fcx");
  const x = i % 2 ? page.left + s * free[0] : page.right - s * free[1];
  return { x: x + Math.sin(t / 17 + i * 2) * 4, y, r: mix(2.2, 4.6, near) * Math.min(1, (y - from) / 24) * Math.min(1, (to - y) / 24), turn: t / 40 + i };
});
