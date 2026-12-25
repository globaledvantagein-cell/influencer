import { range } from "../vfxTools";
import { pick } from "../vfxTools";
import { soften } from "./softMotion";
import { hold, isInside, keptFree, type Rect, type Spot } from "./pack28Tools";

/**
 * A street that rolls up. The street is a strip that is only bent, never stretched: its direction at every place is worked out
 * for the finished drum, and while it rolls each place has turned by the same part of its way. The places follow from adding up
 * the directions. Things stand on the strip at a depth `z` behind the picture; a camera at the distance `D` draws them.
 */
export type Town = { L: number; N: number; turn: Float64Array; foot: Spot; vp: Spot; houses: House[]; back: House[]; edge: Float64Array };
export type Kind = "timber" | "old" | "steps" | "tree" | "tower";
export type House = { s: number; w: number; h: number; kind: Kind; seed: number };
export const NEAREST = 1250; // the camera at its closest: here the rows of the town stand furthest apart
export const ROW = { front: 0, back: 230, end: 300 } as const;

export const planTown = (W: number, H: number, zone: Parameters<typeof keptFree>[0]): Town => {
  const free = keptFree(zone, W, H);
  const { isShort } = free;
  // the drum in the front plane: a rounded box just outside the picture
  const top = isShort ? -6 : -150;
  const bottom = isShort ? 1800 : 1046;
  const [cx, cy, a, b] = [W / 2, (top + bottom) / 2, W / 2 + (isShort ? 125 : 60), (bottom - top) / 2];
  const n = isShort ? 2.7 : 4.4;
  const many = 2400;
  const p = range(many + 1).map((i): Spot => { const u = (i / many) * Math.PI * 2; const [c, s] = [Math.sin(u), Math.cos(u)]; return [cx + a * Math.sign(c) * Math.abs(c) ** (2 / n), cy + b * Math.sign(s) * Math.abs(s) ** (2 / n)]; });
  const way = [0];
  for (let i = 1; i <= many; i++) way.push(way[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = way[many];
  const N = 240;
  const at = (s: number): Spot => { const v = ((s % L) + L) % L; let i = 1; let j = many; while (i < j) { const m = (i + j) >> 1; if (way[m] < v) i = m + 1; else j = m; } const k = (v - way[i - 1]) / Math.max(1e-6, way[i] - way[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
  // direction half-way between two samples, without jumps
  const turn = new Float64Array(N);
  let last = 0;
  for (let i = 0; i < N; i++) {
    const s0 = -L / 2 + (i * L) / N;
    const [q, r] = [at(s0), at(s0 + L / N)];
    const v = Math.atan2(-(r[1] - q[1]), r[0] - q[0]);
    last = i ? last + Math.atan2(Math.sin(v - last), Math.cos(v - last)) : v;
    turn[i] = last;
  }
  const middle = Math.round(turn[N / 2] / (Math.PI * 2)) * Math.PI * 2;
  for (let i = 0; i < N; i++) turn[i] -= middle;

  const vp: Spot = [W / 2, free.object[1] + (free.object[3] - free.object[1]) * (isShort ? 0.8 : 0.6)];
  const [l, t, r, d] = free.object;
  const kept: Rect[] = [free.text, free.site, [l + 34, t - 10, r - 34, d + 10]];
  const [l0, t0, r0, b0] = free.text;
  const words: Rect = [l0 - 6, t0 - 6, r0 + 6, b0 + 14];
  /** How high something may be at `s` in a row that is drawn `f` times as big: until it would touch what must stay free. */
  const freeAt = (s: number, w: number, f: number, sway: number, most = 470) => {
    const g = 6;
    const [q, o1, o2] = [at(s), at(s - g), at(s + g)];
    const long = Math.hypot(o2[0] - o1[0], o2[1] - o1[1]);
    const [tx, ty] = [(o2[0] - o1[0]) / long, (o2[1] - o1[1]) / long];
    const [nx, ny] = [ty, -tx];
    for (let h = 0; h <= most; h += 8) for (const side of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const [x, y] = [q[0] + (tx * w * side + nx * h), q[1] + (ty * w * side + ny * h)];
      const [sx, sy] = [vp[0] + (x - vp[0]) * f, vp[1] + (y - vp[1]) * f];
      // the back of a house lies nearer to the middle of the picture than its front
      const [bx, by] = [vp[0] + (sx - vp[0]) * 0.92, vp[1] + (sy - vp[1]) * 0.92];
      if (kept.some((k, i) => { const r = i === 0 ? words : k; return isInside(r, sx - sway, sy) || isInside(r, sx + sway, sy) || (i < 2 && isInside(r, bx, by)); })) return h - 8;
    }
    return most;
  };
  const bendAt = (s: number) => { const i = hold(Math.round(((s + L / 2) / L) * N), 2, N - 3); return Math.abs(turn[i + 2] - turn[i - 2]) / ((4 * L) / N); };
  const row = (z: number, name: string, gap: number): House[] => {
    const f = NEAREST / (NEAREST + z);
    const sway = z ? 26 : 0;
    const out: House[] = [];
    for (const side of [1, -1]) {
      let s = z ? 70 : side > 0 ? 0 : 0;
      let i = 0;
      while (s < L / 2 - 60) {
        const seed = i * 2 + (side > 0 ? 0 : 1);
        const pickOf = (what: string) => pick(seed, `${name}${what}`);
        let w = 168 + pickOf("w") * 74;
        const room = freeAt(side * (s + w / 2), w, f, sway);
        let kind: Kind = (["timber", "old", "steps", "timber", "old"] as const)[Math.floor(pickOf("k") * 5)];
        if (z && pickOf("t") > 0.86 && room > 250) kind = "tower";
        const like = z ? 250 + pickOf("h") * 130 : (kind === "old" ? 300 : 270) + pickOf("h") * 110;
        let h = Math.min(like, room - (z ? 8 : 6));
        if (h < 150) w = Math.min(w, (h < 96 ? 92 : 120) + pickOf("w") * 40);
        if (h < (isShort ? 96 : 66) || (i % 4 === 3 && !z)) { kind = "tree"; w = 92; h = Math.min(room - 6, 120 + pickOf("h") * 50); }
        if (kind === "tower") w = 92;
        if (kind !== "tree" && h / w > 2) h = w * 2;
        const wide = w / Math.max(0.42, 1 - 0.62 * Math.max(60, h) * bendAt(s + w / 2));
        if (h > 44) out.push({ s: side * (s + wide / 2), w, h, kind, seed });
        s += wide + gap * (0.5 + pickOf("g"));
        i++;
      }
    }
    return out;
  };
  // the far edge of the ground, kept off the words: how deep it is at every place
  const edge = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const s = -L / 2 + (i * L) / N;
    let z = 10;
    while (z < ROW.end && freeAt(s, 60, NEAREST / (NEAREST + z), 26, 40) > 34) z += 10;
    edge[i] = z;
  }
  const smooth = edge.map((_, i) => { let sum = 0; let c = 0; for (let j = -6; j <= 6; j++) { const q = edge[hold(i + j, 0, N)]; sum += q; c++; } return Math.min(edge[i], sum / c); });
  return { L, N, turn, foot: at(0), vp, houses: row(ROW.front, "front", 12), back: row(ROW.back, "back", 26), edge: smooth };
};

/** The strip bent by the part `k` of the way: place and direction for every sample, seen from the camera. */
export type Bent = { at: (s: number, z?: number) => { x: number; y: number; turn: number; f: number }; D: number; vp: Spot };
export const bend = (town: Town, k: number, D: number, sway: Spot): Bent => {
  const { L, N, turn, foot } = town;
  const [X, Y] = [new Float64Array(N + 1), new Float64Array(N + 1)];
  const m = N / 2;
  const d = L / N;
  [X[m], Y[m]] = foot;
  for (let i = m; i < N; i++) { const a = turn[i] * k; X[i + 1] = X[i] + Math.cos(a) * d; Y[i + 1] = Y[i] - Math.sin(a) * d; }
  for (let i = m - 1; i >= 0; i--) { const a = turn[i] * k; X[i] = X[i + 1] - Math.cos(a) * d; Y[i] = Y[i + 1] + Math.sin(a) * d; }
  const vp: Spot = [town.vp[0] + sway[0], town.vp[1] + sway[1]];
  return {
    D, vp,
    at: (s, z = 0) => {
      const u = ((s + L / 2) / L) * N;
      const i = hold(Math.floor(u), 0, N - 1);
      const e = u - i;
      const f = D / (D + z);
      const [x, y] = [X[i] + (X[i + 1] - X[i]) * e, Y[i] + (Y[i + 1] - Y[i]) * e];
      // the direction runs on softly from one sample to the next
      const q = hold(u - 0.5, 0, N - 1.001);
      const j = Math.floor(q);
      const a = (turn[j] + (turn[j + 1] - turn[j]) * (q - j)) * k;
      return { x: vp[0] + (x - vp[0]) * f, y: vp[1] + (y - vp[1]) * f, turn: a, f };
    },
  };
};

/** The story in ticks of the scene. */
export const CITY = { rises: [0, 34], rolls: [8, 92], opens: [176, 256], dusk: [120, 230] } as const;
export const rollAt = (t: number) => soften((t - CITY.rolls[0]) / (CITY.rolls[1] - CITY.rolls[0]));
