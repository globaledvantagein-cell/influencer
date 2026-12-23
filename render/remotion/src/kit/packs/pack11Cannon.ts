import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A circus cannon fires confetti and a stopwatch stops the world.
 * Everything in the scene is a function of the world's time, `worldAt(frame)`: it runs, stands still, runs backwards, runs
 * again. So the smoke, the recoil, the ball and every scrap of paper stop and turn back exactly, as in a film.
 * - Paper is thrown out in a narrow jet and braked by the air: the way left shrinks by the same share in every frame.
 * - A jet stays narrow while it is fast and opens where it gets slow: beside the words a column, above them a cloud.
 * - While the world stands still we walk round the cloud: its places are turned about the upright axis of the object.
 */
export const FIRE = 40; // world time of the shot
const PEAK = 68; // world time at which it is stopped
export const STOP = { first: 78, back: 146, again: 188, last: 240 };
export const worldAt = (t: number) => {
  const brake = (s: number) => 58 + 20 * (s - (s * s) / 2); // from full speed to nothing in 20 frames
  if (t < 58) return t;
  if (t < STOP.back) return brake(ramp(t, 58, STOP.first));
  if (t < STOP.again) return mix(PEAK, 28, EASE.camera(ramp(t, STOP.back, STOP.again)));
  const s = t - STOP.again - 6;
  const run = 28 + (s < 8 ? Math.max(0, s) ** 2 / 16 : s - 4);
  const end = STOP.last - 20;
  return t < end ? Math.min(run, 58) : brake(ramp(t, end, STOP.last));
};
export type Mode = "play" | "pause" | "back";
export const modeAt = (t: number): Mode => (t < STOP.first - 8 ? "play" : t < STOP.back ? "pause" : t < STOP.again ? "back" : t < STOP.last - 8 ? "play" : "pause");
/** Where we stand on our walk round the cloud (radians). */
export const viewAt = (t: number) => 1.45 * EASE.camera(ramp(t, STOP.first - 6, STOP.back + 4)) + 0.009 * Math.max(0, t - STOP.last) * ramp(t, STOP.last, STOP.last + 40);

/** The fuse: share that is burnt. */
export const fuseAt = (world: number) => ramp(world, 8, FIRE - 1);
/** Recoil of the cannon: thrown back at once, rolls home slowly (critically damped). */
export const recoilAt = (world: number) => { const s = world - FIRE; return s <= 0 ? 0 : (s / 4) * Math.exp(1 - s / 4) * 0.7 + (s / 11) * Math.exp(1 - s / 11) * 0.5; };
/** A ball that jumps on its drum: free fall and a bounce that loses a little each time. Height as a part of the first one. */
export const ballAt = (world: number) => {
  const beat = 27; // frames of the first jump
  let [from, long, high] = [-21, beat, 1]; // so that it hangs in the air when the world stops
  for (let i = 0; i < 6 && world > from + long; i++) { from += long; long *= 0.95; high *= 0.9; }
  const s = (world - from) / long;
  return { high: high * 4 * s * (1 - s), squash: Math.max(0, 1 - Math.min(s, 1 - s) * 16), turn: world * 5 };
};

/** Pixels of the page: `from` = x of the mouth, `col` = where the jet climbs beside the words, `opens` = above this height it spreads, `x`, `y` = middle of the cloud and its half sizes. */
export type Field = { from: number; col: number; mouth: number; opens: number; x: number; y: number; wide: number; up: number; down: number };
type Vec = [number, number, number];
type Kind = "strip" | "dot" | "star" | "wedge" | "curl";
const KINDS: Kind[] = ["strip", "dot", "strip", "star", "curl", "strip", "wedge", "dot"];
export const TONES = [["#FF6B5E", "#DD1F26", "#9E1218"], ["#FFE27A", "#FFC53D", "#D48A0C"], ["#7FB0FF", "#1F6FEB", "#134A9E"], ["#7FDDA0", "#22A05A", "#13693A"], ["#FFA5CB", "#E8559A", "#A92D69"], ["#FFFFFF", "#E3E9F5", "#A9B6CE"]] as const;
const COUNT = 165;
const PIECES = range(COUNT).map((i) => {
  // places spread evenly in a ball round the object, with a gap in the middle
  const up = 1 - (2 * (i + 0.5)) / COUNT;
  const round = i * 2.39996;
  const r = 0.62 + 0.38 * Math.sqrt(pick(i, "cnr"));
  const flat = Math.sqrt(1 - up * up);
  return {
    x: Math.cos(round) * flat * r, y: -up * r, z: Math.sin(round) * flat * r,
    late: pick(i, "cnl") * 6, side: (pick(i, "cns") - 0.5) * 2, size: mix(15, 33, pick(i, "cnz") ** 1.4), tone: i % TONES.length, kind: KINDS[(i * 5) % KINDS.length],
    spin: (pick(i, "cna") - 0.5) * 0.7, tumble: 0.25 + pick(i, "cnb") * 0.5, a0: pick(i, "cnc") * 6.28, b0: pick(i, "cnd") * 6.28,
  };
});
export type Scrap = { d: string; tone: number; shade: 0 | 1 | 2; isNear: boolean; isInJet: boolean; isCurl: boolean };
const turnY = ([x, y, z]: Vec, a: number): Vec => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const STAR = range(10).map((i) => { const a = (i / 10) * Math.PI * 2; const r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
const ROUND = range(12).map((i) => [Math.cos((i / 12) * Math.PI * 2) * 0.72, Math.sin((i / 12) * Math.PI * 2) * 0.72] as const);
const WEDGE = [[-0.9, -0.7], [0.95, -0.6], [0, 0.95]] as const;
/** Every scrap as a flat shape in space, seen in perspective, in page pixels. */
export const scrapsAt = (world: number, view: number, field: Field, share = 1): Scrap[] => {
  const cloud: Scrap[] = [];
  for (const p of PIECES.slice(0, Math.round(COUNT * share))) {
    const age = world - FIRE - p.late * 0.7;
    if (age <= 0) continue;
    const far = (1 - Math.exp(-0.115 * age)) / (1 - Math.exp(-0.115 * (PEAK - FIRE)));
    const goal: Vec = turnY([p.x * field.wide, 0, p.z * field.wide], view);
    const depth = 2100 / (2100 + goal[2]);
    const endY = field.y + (p.y < 0 ? p.y * field.up : p.y * field.down) * Math.min(1, depth);
    const y = mix(field.mouth, endY, far);
    const open = Math.max(0, Math.min(1, (field.opens - y) / Math.max(1, field.opens - endY))) ** 1.4;
    const climb = Math.min(1, (field.mouth - y) / 190);
    const x = mix(mix(field.from, field.col, climb) + p.side * mix(14, 15, climb), field.x + goal[0] * depth, open);
    const k = p.size * mix(0.5, depth, open);
    // its own frame: two axes in the paper
    const spin = p.a0 + p.spin * age + view * 0.2;
    const roll = p.b0 + p.tumble * age * 0.75;
    const a: Vec = turnY([Math.cos(spin), Math.sin(spin) * 0.8, Math.sin(spin) * 0.6], view * open);
    const b0: Vec = [-Math.sin(spin) * Math.cos(roll), Math.cos(spin) * Math.cos(roll), Math.sin(roll)];
    const b = turnY(b0, view * open);
    const dot = (u: number, v: number, w = 0): string => `${(x + (a[0] * u + b[0] * v) * k).toFixed(1)} ${(y + (a[1] * u + b[1] * v + w) * k).toFixed(1)}`;
    const facing = a[0] * b[1] - a[1] * b[0];
    const lit = 0.55 * facing + 0.45 * (a[1] * b[2] - a[2] * b[1]);
    const shade = lit > 0.28 ? 0 : lit > -0.2 ? 1 : 2;
    const base = { tone: p.tone, isNear: goal[2] < 0, isInJet: open < 0.12 };
    if (p.kind === "curl") { cloud.push({ ...base, d: `M${range(19).map((i) => dot(Math.cos(i * 0.85) * 0.55, Math.sin(i * 0.85) * 0.3, (i - 9) * 0.17)).join("L")}`, shade: 1, isCurl: true }); continue; }
    if (p.kind === "strip") {
      // a strip that is bent in the middle: one half lies in another light
      const bend = 0.35 + 0.25 * Math.sin(roll);
      cloud.push({ ...base, d: `M${[dot(-1.25, -0.42, bend), dot(0, -0.42), dot(0, 0.42), dot(-1.25, 0.42, bend)].join("L")}Z`, shade: Math.min(2, shade + 1) as 0 | 1 | 2, isCurl: false });
      cloud.push({ ...base, d: `M${[dot(0, -0.42), dot(1.25, -0.42, bend), dot(1.25, 0.42, bend), dot(0, 0.42)].join("L")}Z`, shade, isCurl: false });
      continue;
    }
    cloud.push({ ...base, d: `M${(p.kind === "star" ? STAR : p.kind === "dot" ? ROUND : WEDGE).map(([u, v]) => dot(u, v)).join("L")}Z`, shade, isCurl: false });
  }
  return cloud;
};

/** Smoke of the shot: balls of smoke that shoot out, stop in the air and swell. Radius 1 = the mouth of the barrel. */
const SMOKE = range(20).map((i) => ({ long: mix(0.3, 2.2, pick(i, "csl")), side: (pick(i, "css") - 0.5) * 2, r: mix(0.35, 0.72, pick(i, "csr")), late: pick(i, "cst") * 2.5 }));
export const smokeAt = (world: number) => SMOKE.map((s) => {
  const age = world - FIRE - s.late;
  if (age <= 0) return null;
  const far = 1 - Math.exp(-age / 5);
  return { x: s.side * (0.4 + 0.9 * far), y: -s.long * far, r: s.r * (0.35 + 0.9 * (1 - Math.exp(-age / 9))) * (1 - ramp(age, 30, 60)) };
}).filter((s) => s !== null);
