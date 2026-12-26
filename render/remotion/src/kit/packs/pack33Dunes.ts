import { mix, pick, range } from "../vfxTools";
import { clamp01, n1, open, type P2, type P3, type Page, poly } from "./pack33Page";
import { soften } from "./softMotion";

/**
 * A desert in true perspective whose skin is made of calendar sheets. World: x to the right, z away from us (1 = lower edge of the
 * picture), heights in shares of the height of the eye. Dunes are built as nature does it: a long back on the side of the wind
 * (left, about 15 degrees), a sharp crest, a short steep lee side (34 degrees, where dry sand slides).
 * Wind lifts the days: the edge that faces it goes first, each bit speeds up with the air, rises and sinks again as it crumbles.
 */
export type View = { cx: number; horizon: number; f: number; eye: number; half: number }; // half = half the width of the picture
export const seen = ({ cx, horizon, f, eye }: View, [x, y, z]: P3): P2 => [cx + (f * x) / z, horizon + ((1 - y) * eye) / z];
const PERIOD = 2.15;
export const heightAt = (x: number, z: number) => {
  const at = (x + 0.42 * Math.sin(z * 0.95 + 0.4) + 0.12 * Math.sin(z * 2.3)) / PERIOD + 0.34;
  const ridge = Math.floor(at);
  const u = at - ridge;
  const tall = 0.74 * (0.7 + 0.3 * Math.sin(ridge * 2.4 + z * 0.8)) * (0.4 + 0.6 * soften((z - 0.9) / 1.4));
  return tall * (u < 0.74 ? soften((u / 0.74) * 0.8) / soften(0.8) : 1 - soften((u - 0.74) / 0.26)) + 0.035 * Math.sin(x * 2.6 + z * 1.9);
};

export type Cell = { id: number; x: number; z: number; leaves: number; isWay: boolean; shade: number };
export type Row = { z: number; sand: string[]; ripples: string; cells: Cell[]; crest: string; way: string; first: number; last: number; far: number; share: number };
export type Land = ReturnType<typeof landOf>;
export const TONES = ["#FCE6BC", "#F3CD90", "#DDA869"];
const [WIND_FROM, WIND_LONG] = [34, 92]; // ticks: the wind comes over the land
export const CRUMBLES = 17; // ticks until the last bit of a sheet has gone

export const landOf = (page: Page) => {
  const { isShort, W, H, low, words, x: ox, k } = page;
  const view: View = isShort ? { cx: W / 2, horizon: low + 118, f: 1080, eye: H - low - 118, half: W / 2 } : { cx: W / 2, horizon: 262, f: 860, eye: words.top - 4 - 262, half: W / 2 };
  const size = isShort ? 0.225 : 0.27;
  const [near, away] = [isShort ? 0.8 : 0.98, isShort ? 5.6 : 5.2];
  const count = Math.round((away - near) / size);
  const tone = (x: number, z: number) => { const slope = (heightAt(x + 0.03, z) - heightAt(x - 0.03, z)) / 0.06; return slope > -0.05 ? (slope > 0.12 ? 0 : 1) : 2; };
  // the flag stands on a crest on the right
  const flagZ = near + size * (Math.round(((isShort ? 2.35 : 2.0) - near) / size) + 0.5);
  const [from, to] = isShort ? [0.6, 0.8] : [0.62, 0.8];
  const flagX = range(60).map((i) => ((mix(from, to, i / 59) * W - view.cx) * flagZ) / view.f).reduce((best, x) => (heightAt(x, flagZ) > heightAt(best, flagZ) ? x : best));
  const startX = isShort ? -0.16 : (ox + 100 * k - view.cx) / view.f + 0.12;
  const wayX = (z: number) => { const p = clamp01((z - near) / (flagZ - near)); return mix(startX, flagX, soften(p) * 0.7 + p * 0.3) - (isShort ? 0.17 : 0.1) * Math.sin(p * Math.PI * 2); };
  const rows: Row[] = [];
  const step = isShort ? 0.055 : 0.07;
  for (let r = count - 1; r >= 0; r--) {
    const [z, zf] = [near + r * size, near + (r + 1) * size];
    const wide = (view.half * zf) / view.f + 0.12;
    const cols = Math.ceil((wide * 2) / step);
    const sand = ["", "", ""];
    let begin = 0;
    const edge = (i: number, q: number) => { const x = -wide + i * step; return seen(view, [x, heightAt(x, q), q]); };
    const toneOf = (i: number) => tone(-wide + (i + 0.5) * step, (z + zf) / 2);
    for (let i = 1; i <= cols; i++) if (i === cols || toneOf(i) !== toneOf(begin)) {
      const parts = range(i - begin + 1).map((j) => begin + j);
      const over = 1.2; // the strips lie a little over each other, so no light comes through
      sand[toneOf(begin)] += poly([...parts.map((j) => edge(j, zf)), ...parts.reverse().map((j) => { const [a, b] = edge(j, z); return [a, b + over] as const; })]);
      begin = i;
    }
    const ripples = [0.3, 0.72].map((q) => range(Math.ceil((wide * 2) / 0.34)).map((i) => { const x0 = -wide + i * 0.34 + 0.2 * pick(i + r * 40, "ripple"); return open(range(6).map((j) => { const x = x0 + j * 0.03; return seen(view, [x, heightAt(x, mix(z, zf, q)), mix(z, zf, q) + 0.012 * Math.sin(j * 1.3)]); })); }).join("")).join("");
    const mid = (z + zf) / 2;
    const tops = (q: number) => range(cols + 1).map((i) => -wide + i * step).filter((x) => heightAt(x, q) > 0.2 && heightAt(x, q) >= heightAt(x - step, q) && heightAt(x, q) > heightAt(x + step, q));
    const farTops = tops(zf);
    const crest = z < 1.2 ? "" : tops(z).map((x) => { const to = farTops.reduce((best, v) => (Math.abs(v - x) < Math.abs(best - x) ? v : best), 99); return Math.abs(to - x) < 0.3 ? open([seen(view, [x, heightAt(x, z), z]), seen(view, [to, heightAt(to, zf), zf])]) : ""; }).join("");
    const isBefore = mid < flagZ + size * 0.6;
    const wayAt = wayX(mid);
    const at = Math.round(wayAt / size);
    const cells: Cell[] = range(2 * Math.ceil(wide / size) + 1).flatMap((n) => {
      const i = n - Math.ceil(wide / size);
      const x = i * size;
      const [sx] = seen(view, [x, 0, mid]);
      const reach = (size * view.f) / mid;
      if (sx < -reach || sx > view.half * 2 + reach) return [];
      const isWay = isBefore && i === at;
      const leaves = WIND_FROM + WIND_LONG * clamp01(sx / (view.half * 2)) * 0.82 + 20 * pick(i + r * 97, "leave") - (isWay ? -1e5 : 0);
      return [{ id: i + r * 200, x, z: mid, leaves, isWay, shade: tone(x, mid) }];
    });
    const wayLine = isBefore ? [0, 0.34, 0.67, 1].map((q) => Math.min(flagZ, mix(z, zf, q))) : [];
    const side = (off: number) => wayLine.map((q) => { const x = wayX(q) + off; return seen(view, [x, heightAt(x, q) + 0.012, q]); });
    const going = cells.filter((c) => !c.isWay);
    rows.push({ z: mid, sand, ripples, cells, crest, way: isBefore ? poly([...side(-0.055), ...side(0.055).reverse()]) : "", first: Math.min(...going.map((c) => c.leaves)), last: Math.max(...going.map((c) => c.leaves)) + CRUMBLES + 2, far: clamp01((mid - 1.4) / 4.2), share: clamp01((mid - near) / (flagZ - near)) });
  }
  return { view, size, rows, flag: { x: flagX, z: flagZ, y: heightAt(flagX, flagZ) }, wayX, near, isShort };
};
/** The corners of a part of a sheet, both from 0 to 1: u to the right, v away from us. */
export const spotOn = (land: Land, cell: Cell, u: number, v: number): P2 => {
  const [x, z] = [cell.x + (u - 0.5) * land.size * 0.88, cell.z + (v - 0.5) * land.size * 0.88];
  return seen(land.view, [x, heightAt(x, z) + 0.012, z]);
};
export const quadOn = (land: Land, cell: Cell, u0: number, v0: number, u1: number, v1: number) => poly([spotOn(land, cell, u0, v0), spotOn(land, cell, u1, v0), spotOn(land, cell, u1, v1), spotOn(land, cell, u0, v1)]);
export const [ACROSS, DEEP] = [4, 3]; // bits of a sheet
/** When a bit goes, after its sheet has begun to: the side of the wind first. */
export const bitAt = (id: number, a: number, b: number) => (a / ACROSS) * 9 + 7 * pick(id * 12 + a * 3 + b, "bit");

export type Bit = { x: number; y: number; s: number; turn: number; flat: number; isSand: boolean; isFar: boolean };
/** Every bit of paper that is in the air, on the page. */
export const bitsOf = (land: Land, t: number, floor: number): Bit[] => {
  const out: Bit[] = [];
  for (const row of land.rows) {
    if (t < row.first || t > row.last + 70) continue;
    const isFar = row.z > 2.5;
    for (const cell of row.cells) {
      if (cell.isWay || t < cell.leaves || t > cell.leaves + CRUMBLES + 68) continue;
      for (let a = 0; a < ACROSS; a++) for (let b = 0; b < DEEP; b++) {
        if (isFar && (a + b * 2) % 3) continue;
        const own = cell.id * 12 + a * 3 + b;
        const age = t - cell.leaves - bitAt(cell.id, a, b);
        const life = 34 + 32 * pick(own, "life");
        if (age <= 0 || age >= life) continue;
        const [r1, r2] = [pick(own, "r1"), pick(own, "r2")];
        const p = age / life;
        const run = age - 16 * (1 - Math.exp(-age / 16));
        const x = cell.x + ((a + 0.5) / ACROSS - 0.5) * land.size * 0.88 + run * (0.018 + 0.014 * r1);
        const z = cell.z + ((b + 0.5) / DEEP - 0.5) * land.size * 0.88 - run * 0.004 * (r2 - 0.3);
        const y = heightAt(x, z) * 0.6 + heightAt(cell.x, cell.z) * 0.4 + (0.1 + 0.4 * r2 * r2) * Math.sin(Math.PI * Math.min(1, p * 0.82)) + 0.02 * Math.sin(age / 5 + r1 * 9);
        const [sx, sy] = seen(land.view, [x, y, z]);
        out.push({ x: sx, y: sy, s: ((land.size * land.view.f) / z) * (isFar ? 0.2 : 0.125) * (1 - soften((p - 0.25) / 0.75) * 0.94) * soften(age / 4 + 0.5) * (1 - soften((sy - floor) / 40)), turn: r1 * 6 + age * (0.05 + 0.09 * r2), flat: 0.35 + 0.65 * Math.abs(Math.cos(age * 0.11 + r2 * 6)), isSand: p > 0.4 + 0.2 * r1, isFar });
      }
    }
  }
  return out;
};
export const drawBits = (bits: readonly Bit[], isSand: boolean, isFar?: boolean) => bits.filter((q) => q.isSand === isSand && (isFar === undefined || q.isFar === isFar) && q.s > 0.5).map(({ x, y, s, turn, flat }) => {
  const [c, d] = [Math.cos(turn) * s * 0.7, Math.sin(turn) * s * 0.7];
  return `M${n1(x + c)} ${n1(y + d * flat)}L${n1(x - d)} ${n1(y + c * flat)}L${n1(x - c)} ${n1(y - d * flat)}L${n1(x + d)} ${n1(y - c * flat)}Z`;
}).join("");

/** Sand that the wind takes off the crests, for ever. `x`, `y` on the page, `s` = size, `see` = 0 to 1. */
export const crestsOf = (land: Land) => land.rows.filter((r) => r.z > 1.15 && r.z < 4).flatMap(({ z }) => {
  const wide = (land.view.half * z) / land.view.f;
  return range(Math.ceil((wide * 2) / 0.05)).flatMap((i): P3[] => { const x = -wide + i * 0.05; const h = heightAt(x, z); return h > 0.16 && h >= heightAt(x - 0.05, z) && h > heightAt(x + 0.05, z) ? [[x, h, z]] : []; });
});
export const sprayAt = (land: Land, crests: readonly P3[], t: number, i: number) => {
  const life = 40 + 34 * pick(i, "sl");
  const age = t + life * 3 * pick(i, "sa");
  const round = Math.floor(age / life);
  const p = age / life - round;
  const [x, y, z] = crests[Math.floor(pick(i + round * 311, "sc") * crests.length)];
  const [r1, r2] = [pick(i + round * 71, "s1"), pick(i + round * 53, "s2")];
  const [sx, sy] = seen(land.view, [x + 0.62 * p * (0.6 + 0.4 * p) * (0.5 + r1 * 0.6), y + 0.09 * r2 * Math.sin(Math.PI * Math.min(1, p * 1.25)) - 0.1 * p * p, z]);
  return { x: sx, y: sy, s: ((3.4 + 3.2 * r1) / Math.sqrt(z)) * Math.sin(Math.PI * p) ** 0.7 };
};
