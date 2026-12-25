import { mix, range } from "../vfxTools";
import { type Page, rnd, soft } from "./pack29Page";

/**
 * A website taken apart: every part is a thick plate with its own place in space. A camera looks at them with true perspective; the
 * plates come from far out, turn as they fly and lie down in layers above the page (an exploded view played backwards).
 */
export type V3 = readonly [number, number, number];
export type Kind = "window" | "tablet" | "phone" | "search" | "go" | "chip" | "card" | "map" | "heart" | "bell" | "apply";
export type Piece = { kind: Kind; w: number; h: number; r: number; thick: number; at: V3; n: number };
export type Site = { x: number; y: number; k: number; pieces: Piece[]; press: number; rest: P2; phase: number; floor: number; isTall: boolean };
type P2 = readonly [number, number];

const p = (kind: Kind, w: number, h: number, r: number, at: V3, n = 0, thick = 15): Piece => ({ kind, w, h, r, thick, at, n });
const WINDOW: Piece[] = [
  p("window", 760, 470, 40, [0, 0, 0], 0, 24),
  p("search", 486, 78, 39, [-92, -112, 50]), p("go", 142, 78, 39, [244, -112, 74]),
  p("chip", 156, 50, 25, [-256, -30, 44], 0, 11), p("chip", 116, 50, 25, [-104, -30, 56], 1, 11), p("chip", 136, 50, 25, [38, -30, 44], 2, 11),
  p("card", 211, 146, 22, [-262, 100, 58], 0), p("card", 211, 146, 22, [-30, 116, 78], 1),
  p("map", 230, 250, 0, [250, 92, 88], 0, 13), p("heart", 78, 78, 39, [-398, -48, 96], 0, 12), p("bell", 88, 88, 44, [398, -214, 104], 0, 12),
];
const TABLET: Piece[] = [
  p("tablet", 400, 600, 48, [0, 0, 0], 0, 24),
  p("search", 340, 74, 37, [12, -194, 52]),
  p("chip", 156, 50, 25, [-108, -114, 46], 0, 11), p("chip", 116, 50, 25, [40, -114, 60], 1, 11),
  p("card", 211, 146, 22, [-56, 6, 62], 0), p("card", 211, 146, 22, [62, 172, 84], 1), p("heart", 78, 78, 39, [168, 14, 100], 0, 12),
];
const PHONE: Piece[] = [
  p("phone", 356, 600, 58, [0, 0, 0], 0, 24),
  p("map", 230, 250, 0, [-14, -128, 72], 0, 13), p("chip", 136, 50, 25, [100, -10, 92], 2, 11),
  p("card", 211, 146, 22, [-38, 92, 62], 2), p("apply", 268, 84, 42, [16, 222, 84]), p("bell", 88, 88, 44, [164, -236, 104], 0, 12),
];
/** When the parts leave their places, how long they fly; when the pointer presses, and how often again. */
export const FLY = { from: 34, each: 4, long: 72 } as const;
export const PRESS = 160;
export const AGAIN = 164;

export const sitesOf = (page: Page): Site[] => {
  const { W, H, isShort, isWide, near, wordsTop, wordsLeft, sides } = page;
  if (isShort) { const free = H - near; return [{ x: W / 2 - 4, y: near + free * 0.5, k: Math.min(1.06, free / 610), pieces: WINDOW, press: 2, rest: [150, 150], phase: 0, floor: H - near, isTall: false }]; }
  const [box] = sides;
  const k = isWide ? Math.min(1, wordsLeft / 520) : Math.min(0.86, (wordsTop - 40) / 740, box.right / 520);
  const [x, y] = isWide ? [wordsLeft * 0.48, H * 0.53] : [box.right * 0.47, wordsTop * 0.5 + 6];
  return [{ x, y, k, pieces: TABLET, press: 1, rest: [40, 130], phase: 0, floor: H - y, isTall: true }, { x: W - x, y: y + (isWide ? 0 : 34), k: isWide ? k : k * 0.9, pieces: PHONE, press: 4, rest: [-20, 40], phase: 0.6, floor: H - y, isTall: true }];
};

/** How far the ring of light has run from the pressed button, and what it does to a plate it passes. */
const SPEED = 9;
export const ringsAt = (t: number) => range(3).map((i) => t - PRESS - i * AGAIN).concat(range(12).map((i) => t - PRESS - (i + 3) * AGAIN)).filter((age) => age >= 0 && age < 110).map((age) => ({ age, r: 24 + age * SPEED * (1 - age * 0.0022) }));
const lift = (age: number) => { if (age <= 0) return 0; const x = age / 9; return ((x * x) / 4) * Math.exp(2 - x); };
export const passAt = (site: Site, piece: Piece, t: number) => {
  const [bx, by] = site.pieces[site.press].at;
  const far = Math.hypot(piece.at[0] - bx, piece.at[1] - by);
  return Math.min(1, range(16).reduce((sum, i) => sum + lift(t - PRESS - i * AGAIN - far / SPEED), 0));
};

export type Pose = { at: V3; turn: V3; there: number; home: number };
/** Place and turn of a plate at one moment. */
export const poseOf = (site: Site, i: number, t: number): Pose => {
  const { at: [x, y, z] } = site.pieces[i];
  const seed = i + site.pieces.length * 31;
  const from = FLY.from + i * FLY.each;
  const home = soft(t, from, from + FLY.long);
  const out = 1 - home;
  const a = i ? Math.atan2(y * 1.3 + (rnd(seed, "sy") - 0.5) * 160, x + (rnd(seed, "sx") - 0.5) * 120) : 0;
  const far = i ? (170 + rnd(seed, "sf") * 150) * (site.isTall ? 0.62 : 1) : 0;
  const high = i ? 90 + i * (site.isTall ? 20 : 30) : -260;
  const rise = Math.sin(a) * far * (Math.sin(a) < 0 ? 0.08 : site.isTall ? 0.2 : 0.4) + high * 0.6; // near plates stand higher on the screen: lowered by as much
  const drift = Math.sin(t * 0.03 + i * 1.7) * 9 * out;
  const breathe = i ? Math.sin(t * 0.042 - i * 0.55) * 5 * home : 0;
  return {
    at: [x + Math.cos(a) * far * out, y + (i ? rise : 0) * out + drift, z + high * out + breathe + 30 * passAt(site, site.pieces[i], t) * home * (i ? 1 : 0.25)],
    turn: [(rnd(seed, "ta") - 0.5) * 1.3 * out, (rnd(seed, "tb") - 0.5) * 1.2 * out, (rnd(seed, "tc") - 0.5) * 0.9 * out],
    there: soft(t, i * 1.5, i * 1.5 + 22), home,
  };
};

export type Seen = { m: readonly [number, number, number, number, number, number]; size: number };
/** The camera turns round the page (yaw), looks down on it (pitch) and draws near things bigger. */
export const cameraOf = (site: Site, t: number) => {
  const come = soft(t, 0, 130);
  const yaw = mix(0.62, -0.2, come) + 0.085 * Math.sin(Math.max(0, t - 90) * 0.0205) * soft(t, 90, 170) + site.phase * 0.62;
  const pitch = mix(0.62, 0.36, come) + 0.03 * Math.sin(t * 0.017);
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const FAR = 1700;
  const turned = ([x, y, z]: V3): V3 => { const [x1, z1] = [x * cy + z * sy, -x * sy + z * cy]; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; };
  const point = (v: V3): readonly [number, number, number] => { const [x, y, z] = turned(v); const s = (site.k * FAR) / (FAR - z); return [site.x + x * s, site.y + y * s, s]; };
  /** The matrix that lays a flat drawing on a plate: exact in its middle, as good as exact over its width. */
  const lay = (at: V3, [ax, ay, az]: V3): Seen => {
    const spin = ([x, y, z]: V3): V3 => {
      let v: V3 = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az), z];
      v = [v[0] * Math.cos(ay) + v[2] * Math.sin(ay), v[1], -v[0] * Math.sin(ay) + v[2] * Math.cos(ay)];
      return [v[0], v[1] * Math.cos(ax) - v[2] * Math.sin(ax), v[1] * Math.sin(ax) + v[2] * Math.cos(ax)];
    };
    const c = turned(at);
    const s = (site.k * FAR) / (FAR - c[2]);
    const along = (e: V3): P2 => { const [x, y, z] = turned(spin(e)); const slope = z / (FAR - c[2]); return [s * (x + c[0] * slope), s * (y + c[1] * slope)]; };
    const [ex, ey] = [along([1, 0, 0]), along([0, 1, 0])];
    return { m: [ex[0], ex[1], ey[0], ey[1], site.x + c[0] * s, site.y + c[1] * s], size: s };
  };
  /** Which way "down into the plate" goes on the screen, per unit of thickness. */
  const inwards = (at: V3, turn: V3): P2 => {
    const [ax, ay] = turn;
    const [x, y] = point(at);
    const q = point([at[0] - Math.sin(ay), at[1] + Math.cos(ay) * Math.sin(ax), at[2] - Math.cos(ay) * Math.cos(ax)]);
    return [q[0] - x, q[1] - y];
  };
  return { point, lay, inwards };
};
export type Camera = ReturnType<typeof cameraOf>;

/** The pointer: it glides in, presses, wanders to a card and comes back in time for the next press. Units of the page. */
export const pointerAt = (site: Site, t: number) => {
  const [bx, by, bz] = site.pieces[site.press].at;
  const goal: V3 = [bx + 22, by + 14, bz + 20];
  const rest: V3 = [site.rest[0], site.rest[1], 130];
  const start: V3 = [bx + 330, by + 420, 260];
  const to = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k) + 50 * Math.sin(Math.PI * k)];
  const first = t < PRESS + AGAIN * 0.34;
  const own = (((t - PRESS) % AGAIN) + AGAIN) % AGAIN;
  const at = first ? to(start, goal, soft(t, PRESS - 74, PRESS - 10)) : own < AGAIN * 0.34 ? goal : own < AGAIN * 0.62 ? to(goal, rest, soft(own, AGAIN * 0.34, AGAIN * 0.62)) : to(rest, goal, soft(own, AGAIN * 0.64, AGAIN - 10));
  const near = own > AGAIN / 2 ? own - AGAIN : own;
  const down = t < PRESS - 20 ? 0 : soft(near, -10, 0) * (1 - soft(near, 3, 20));
  return { at: [at[0], at[1], at[2] - 16 * down] as V3, down, there: soft(t, PRESS - 78, PRESS - 50) };
};
