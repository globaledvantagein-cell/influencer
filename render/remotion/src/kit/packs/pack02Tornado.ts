import { EASE } from "../motion";
import { stateAt } from "../slowMotion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A tornado with the object in its calm eye, in units of the object's board and frames.
 * - The air turns like a Burgers vortex: outside the core slower with 1/r, inside like a turning plate, still in the middle.
 *   North of the equator it turns against the clock seen from above, so the side near the eye moves to the right.
 * - Along the ground air is sucked in, round the core it shoots up, under the cloud it spreads.
 * - Everything loose is pulled along by the drag of the air: paper follows it at once, a chair only hops. No path is drawn
 *   by hand, and when the wind dies all of it falls, slides and comes to rest by itself.
 * - It grows from the cloud down and from the ground up, and dies as a rope: thin, winding, pulled back into the cloud.
 */
export const GROUND = 184;
export const TILT = 0.16; // the ground is seen from a little above
const CORE = 74;
const DIES = 122;
export const FRAMES = 330;

export const powerAt = (t: number) => EASE.camera(ramp(t, 18, 58)) * (1 - EASE.camera(ramp(t, DIES, DIES + 34)));
/** Lower end of the funnel as a share of its height: 1 = still in the cloud, 0 = on the ground. */
export const tipAt = (t: number) => (t < DIES ? 1 - EASE.inOut(ramp(t, 12, 50)) : EASE.in(ramp(t, DIES + 4, DIES + 44)));
export const ropeAt = (t: number) => ramp(t, DIES - 4, DIES + 34);
/** Middle and radius of the funnel at height `h` (0 = ground, 1 = cloud, whose base lies at `top`). */
export const funnelAt = (h: number, t: number, top: number) => {
  const rope = ropeAt(t);
  const tip = tipAt(t);
  const wide = mix(70, 128, h ** 1.5) * mix(1, 0.4, rope * (1 - h * 0.6));
  const closed = tip > 0.001 ? Math.min(1, Math.max(0, (h - tip) / 0.42)) ** 0.7 : 1;
  const wind = mix(3, 24, rope) * (1 - h);
  return { x: 100 + Math.sin(h * 4.4 + t * 0.075) * wind + Math.sin(t * 0.05) * 4 * (1 - h), y: GROUND - h * (GROUND - top), r: Math.max(1.5, wide * closed) };
};
/** Angle of the air after `t` frames at height `h`: quick at the narrow foot, slow under the cloud. */
export const turnAt = (h: number, t: number) => -t * mix(0.15, 0.085, h);

export const KINDS = ["sheet", "envelope", "sheet", "leaf", "folder", "tile", "sheet", "leaf", "plank", "cone", "sheet", "sign", "leaf", "envelope", "chair", "bucket"] as const;
export type Kind = (typeof KINDS)[number];
/** How fast each thing takes on the speed of the air, per frame. */
const LIGHTNESS: Record<Kind, number> = { sheet: 0.3, envelope: 0.24, leaf: 0.4, folder: 0.17, tile: 0.13, plank: 0.14, cone: 0.14, sign: 0.115, chair: 0.1, bucket: 0.13 };
const FLAT: Partial<Record<Kind, true>> = { sheet: true, envelope: true, leaf: true, folder: true, plank: true, tile: true };
export type Piece = { kind: Kind; x: number; y: number; deep: number; high: number; turn: number; face: number };
export const PIECES = 34;
const FIELDS = 5; // x, depth, height, turn, tumble
const GRAVITY = 0.42;

const fly = () => {
  const x = new Float64Array(PIECES); const z = new Float64Array(PIECES); const h = new Float64Array(PIECES);
  const vx = new Float64Array(PIECES); const vz = new Float64Array(PIECES); const vh = new Float64Array(PIECES);
  const turn = new Float64Array(PIECES); const spin = new Float64Array(PIECES); const face = new Float64Array(PIECES); const roll = new Float64Array(PIECES);
  range(PIECES).forEach((i) => {
    const a = (i / PIECES) * Math.PI * 2 + pick(i, "tpa");
    const r = mix(96, 158, pick(i, "tpr"));
    x[i] = Math.cos(a) * r; z[i] = Math.sin(a) * r * 0.34;
    turn[i] = (pick(i, "tpt") - 0.5) * 60;
  });
  const STEPS = 4;
  const dt = 1 / STEPS;
  return range(FRAMES).map((t) => {
    const power = powerAt(t);
    for (let s = 0; s < STEPS; s++) for (let i = 0; i < PIECES; i++) {
      const kind = KINDS[i % KINDS.length];
      const r = Math.hypot(x[i], z[i]) || 1;
      const round = (11.5 * power * (1 - Math.exp(-((r / CORE) ** 2))) * CORE) / r;
      const up = power * 5.6 * Math.exp(-(((r - 92) / 44) ** 2)) * Math.max(-0.2, 1 - h[i] / 178) * (0.78 + 0.5 * Math.sin(t * 0.09 + i * 1.7));
      const inward = power * (h[i] < 34 ? -2.1 : h[i] > 130 ? 1.3 : -0.35) + (r > 150 ? -(r - 150) * 0.12 * power : 0) + (r < 96 ? (96 - r) * 0.2 * Math.min(1, power * 3) : 0);
      // seen from above against the clock; depth counts towards the eye
      const [wx, wz] = [(z[i] / r) * round + (x[i] / r) * inward, (-x[i] / r) * round + (z[i] / r) * inward];
      const light = LIGHTNESS[kind];
      const flutter = kind === "sheet" || kind === "leaf" ? Math.sin(t * 0.21 + i * 2.3) * 0.5 * Math.min(1, h[i] / 14) : 0;
      vx[i] += ((wx - vx[i]) * light + flutter) * dt;
      vz[i] += (wz - vz[i]) * light * dt;
      vh[i] += ((up - vh[i]) * light - GRAVITY) * dt;
      x[i] += vx[i] * dt; z[i] += vz[i] * dt; h[i] += vh[i] * dt;
      if (Math.abs(x[i]) > 168) { x[i] = Math.sign(x[i]) * 168; vx[i] *= -0.3; }
      spin[i] += ((vx[i] * 1.9 + flutter * 14) * Math.min(1, h[i] / 10) - spin[i]) * 0.07 * dt;
      roll[i] += (Math.hypot(vx[i], vz[i], vh[i]) * 0.03 * Math.min(1, h[i] / 12) - roll[i]) * 0.1 * dt;
      if (h[i] < 26) {
        // near the ground everything stays over the patch of earth
        const over = Math.hypot(x[i] / 158, z[i] / 58);
        if (over > 1) { x[i] *= 1 + (1 / over - 1) * 0.12 * dt * 4; z[i] *= 1 + (1 / over - 1) * 0.12 * dt * 4; }
      }
      if (h[i] < 0) {
        h[i] = 0;
        vh[i] = vh[i] < -0.8 ? vh[i] * -(FLAT[kind] ? 0.12 : 0.42) : 0;
        vx[i] *= 0.82; vz[i] *= 0.82; spin[i] *= 0.6;
      }
      if (h[i] < 1) {
        // comes to rest on its flat side or on its feet
        vx[i] *= 1 - 0.12 * dt; vz[i] *= 1 - 0.12 * dt;
        const rest = Math.round(turn[i] / 360) * 360 + (FLAT[kind] ? (i % 2 ? 9 : -7) : 0);
        turn[i] += (rest - turn[i]) * 0.16 * dt; face[i] += (Math.round(face[i] / Math.PI) * Math.PI - face[i]) * 0.2 * dt;
      }
      turn[i] += spin[i] * dt; face[i] += roll[i] * dt;
    }
    const out = new Float32Array(PIECES * FIELDS);
    for (let i = 0; i < PIECES; i++) out.set([x[i], z[i], h[i], turn[i], face[i]], i * FIELDS);
    return out;
  });
};
let flights: Float32Array[] | undefined;
export const piecesAt = (t: number): Piece[] => {
  flights ??= fly();
  const f = stateAt(flights, t);
  return range(PIECES).map((i) => { const o = i * FIELDS; return { kind: KINDS[i % KINDS.length], x: 100 + f[o], deep: f[o + 1], high: f[o + 2], y: GROUND + 3 + f[o + 1] * TILT - f[o + 2], turn: f[o + 3], face: f[o + 4] }; });
};

/**
 * The wind over the fields in the lower page, and what stands in it. A tree and a windsock are springs that lean with the
 * pressure of the wind (it grows with the square of its speed) and swing back; a bale of straw rolls until the grass stops it.
 */
export type Field = { wind: number; tree: number; bale: number; vane: number; litter: { x: number; high: number; turn: number; face: number }[] };
export const LITTER = 13;
export const gustAt = (t: number) => powerAt(t) * (0.8 + 0.16 * Math.sin(t * 0.17) + 0.06 * Math.sin(t * 0.29 + 1));
const blow = (): Field[] => {
  let [tree, treeSpeed, bale, baleSpeed, vane, vaneSpeed] = [0, 0, 0, 0, 0.5, 0];
  const litter = range(LITTER).map((i) => ({ x: mix(-0.55, 0.45, pick(i, "tlx")), high: 0, turn: (pick(i, "tlt") - 0.5) * 30, face: 0, vx: 0, vh: 0 }));
  return range(FRAMES).map((t) => {
    const wind = gustAt(t);
    const push = wind * wind;
    treeSpeed += (0.62 * push - tree) * 0.045 - treeSpeed * 0.15;
    tree += treeSpeed;
    baleSpeed += push * 0.0013 - 0.00055 * Math.sign(baleSpeed) - baleSpeed * 0.035;
    if (Math.abs(baleSpeed) < 0.0006 && push < 0.2) baleSpeed = 0;
    bale += baleSpeed;
    // the vane is thrown round by the turning wind, then its tail brings it back into the last breeze
    vaneSpeed += wind * 0.034 * (0.6 + 0.6 * Math.sin(t * 0.11)) - Math.sin(vane - 0.5) * 0.02 - vaneSpeed * 0.05;
    vane += vaneSpeed;
    litter.forEach((p, i) => {
      const lift = push * (0.9 + 0.9 * Math.sin(t * 0.13 + i * 2.1)) * 3.4;
      p.vx += (wind * 0.021 * mix(0.7, 1.3, pick(i, "tlv")) - p.vx) * 0.12;
      p.vh += (lift - p.vh) * 0.2 - 0.3;
      if (p.high > 0 || lift > 1.4) { p.x += p.vx; p.high += p.vh; p.turn += p.vx * 420 + Math.sin(t * 0.2 + i) * 2; p.face += 0.05 + p.vx * 5; }
      if (p.high <= 0) { p.high = 0; p.vh = Math.max(0, p.vh); p.vx *= 0.7; p.turn += (Math.round(p.turn / 180) * 180 - p.turn) * 0.2; p.face += (Math.round(p.face / Math.PI) * Math.PI - p.face) * 0.25; }
      if (p.x > 1.15) p.x = -1.15;
    });
    return { wind, tree, bale, vane, litter: litter.map(({ x, high, turn, face }) => ({ x, high, turn, face })) };
  });
};
let field: Field[] | undefined;
export const fieldAt = (t: number): Field => {
  field ??= blow();
  const at = Math.min(FRAMES - 1, Math.max(0, t));
  const [a, b, k] = [field[Math.floor(at)], field[Math.min(FRAMES - 1, Math.floor(at) + 1)], at % 1];
  // what has left on the right comes in again on the left: it does not fly back through the picture
  const litter = a.litter.map((p, i) => { const q = b.litter[i]; return { x: Math.abs(q.x - p.x) > 1 ? (k < 0.5 ? p.x : q.x) : mix(p.x, q.x, k), high: mix(p.high, q.high, k), turn: mix(p.turn, q.turn, k), face: mix(p.face, q.face, k) }; });
  return { wind: mix(a.wind, b.wind, k), tree: mix(a.tree, b.tree, k), bale: mix(a.bale, b.bale, k), vane: mix(a.vane, b.vane, k), litter };
};
