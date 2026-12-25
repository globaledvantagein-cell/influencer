import { minJerk, reach } from "./objectStyle";
import { type State, simulate, spring, stateAt } from "./physics";

/**
 * One döner in twelve seconds, in the order of a Berlin shop: the spit turns, the knife runs down the flank twice, the
 * strips fall into the tray, a shovel lifts them into the bread, then herb sauce, cabbage, tomato and chilli sauce.
 * The loop starts with the döner made before, so a finished one is in the picture from the first frame.
 * A strip is a chain of six points: every point holds to the meat until the blade has passed it. So the strip hangs
 * from its lower, still uncut end, curls away from the meat and only then falls. On the shovel the meat slides when the
 * tilt beats its friction (35°). 1 cm = 2 units, so gravity is 2.18 units per frame².
 * Real spits do about 1 turn a minute; this one does 2.5, so that the eye sees it in a short clip.
 */
/** The story is filmed in slow motion: so many of its frames per frame of the picture. */
export const FILM = 0.72;
export const BEGIN = 82; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const LOOP = 360;
export const G = 2.18;
export const SPIT_X = 84;
export const MEAT: [number, number] = [25, 110]; // top and bottom of the cone
export const spin = (t: number) => t * 0.5; // degrees; the surface repeats after half a turn, so the loop closes

/** Half width of the cone at height y: flat dome, widest near the top (0.62 of the height), 0.41 of that at the bottom. */
export const coneAt = (y: number) => {
  const u = Math.min(1, Math.max(0, (y - MEAT[0]) / (MEAT[1] - MEAT[0])));
  const side = 26.6 - 18.3 * Math.max(0, u - 0.13) ** 1.12;
  const dome = u < 0.13 ? (1 - ((0.13 - u) / 0.13) ** 2.4) ** 0.5 : 1;
  const foot = u > 0.95 ? (1 - ((u - 0.95) / 0.05) ** 2 * 0.75) ** 0.5 : 1;
  return side * dome * foot;
};

/* ------------------------------------------------------------------ knife */
export const CUTS: [number, number][] = [[10, 46], [58, 94]];
const [CUT_TOP, CUT_END] = [40, 101];
export const CUT_ANGLE = 62; // where on the cone the blade works, degrees to the right of the front
/** Height the blade has cut down to in pass `i`; the meat above it is loose. */
export const cutAt = (i: number, c: number) => CUT_TOP - 1 + (CUT_END - CUT_TOP + 2) * minJerk(Math.min(1, Math.max(0, (c - CUTS[i][0]) / (CUTS[i][1] - CUTS[i][0]))));
export const flankAt = (y: number) => SPIT_X + coneAt(y) * 0.93;
/** The knife hangs on a magnet rail beside the grill; `x, y` is the spot on the edge that cuts, `turn` leans the blade on the flank. */
export const RAIL: [number, number] = [180, 38];
const AWAY = LOOP - 16;
export const knife = (t: number) => {
  const c = t < 0 ? 0 : t % LOOP;
  const [[a, b], [e, f]] = CUTS;
  const start: [number, number] = [flankAt(CUT_TOP - 1), CUT_TOP - 1];
  const end: [number, number] = [flankAt(CUT_END + 1), CUT_END + 1];
  if ((c >= a && c <= b) || (c >= e && c <= f)) {
    const y = cutAt(c <= b ? 0 : 1, c);
    const since = c - (c <= b ? a : e);
    return { x: flankAt(y), y, turn: 13, saw: Math.sin((since / 18) * Math.PI * 2) * 3.2 * Math.sin((since / (b - a)) * Math.PI) };
  }
  if (c > b && c < e) {
    const k = minJerk((c - b) / (e - b));
    return { x: end[0] + (start[0] - end[0]) * k + Math.sin(k * Math.PI) * 13, y: end[1] + (start[1] - end[1]) * k, turn: 13, saw: 0 };
  }
  // to the rail and back, a little ahead of the next loop
  const k = c > f && c < AWAY ? reach(c, [f, f + 28], [0, 1]) : 1 - reach(c < a ? c + LOOP : c, [AWAY, LOOP + a], [0, 1]);
  const from = c > f && c < AWAY ? end : start;
  return { x: from[0] + (RAIL[0] - from[0]) * k, y: from[1] + (RAIL[1] - from[1]) * k, turn: 13 * (1 - k), saw: 0 };
};

/* ------------------------------------------------------------------ strips of meat */
export const STRIPS = 6;
export const POINTS = 6;
const SPANS: [number, number][] = [[40, 59], [60, 80], [81, 100]];
export const FLOOR = 129;
const startY = (k: number, p: number) => SPANS[k % 3][0] + ((SPANS[k % 3][1] - SPANS[k % 3][0]) * p) / (POINTS - 1);
const LINK = (SPANS[0][1] - SPANS[0][0]) / (POINTS - 1);
const REST = 100; // from here on they lie in the tray
const chain = simulate(REST, Array.from({ length: STRIPS }, (_, k) => Array.from({ length: POINTS }, (_, p) => [flankAt(startY(k, p)), startY(k, p), 0, 0]).flat()).flat(), (s, time, dt) => {
  for (let k = 0; k < STRIPS; k++) {
    const pass = k < 3 ? 0 : 1;
    const at = k * POINTS * 4;
    const front = cutAt(pass, time);
    const isOn = time > CUTS[pass][0];
    const isFree = Array.from({ length: POINTS }, (_, p) => isOn && front > startY(k, p) + 0.4);
    if (!isFree[0]) continue;
    const old = s.slice(at, at + POINTS * 4);
    for (let p = 0; p < POINTS; p++) {
      if (!isFree[p]) continue;
      const i = at + p * 4;
      s[i + 3] += G * dt;
      // the roasted outside is shorter: the loose end curls away from the meat, the blade pushes it off
      if (!isFree[POINTS - 1]) s[i + 2] += (POINTS - p) * 0.07 * dt;
      s[i] += s[i + 2] * dt;
      s[i + 1] += s[i + 3] * dt;
    }
    const pull = (a: number, b: number, length: number, k0: number) => {
      const [i, j] = [at + a * 4, at + b * 4];
      const [dx, dy] = [s[j] - s[i], s[j + 1] - s[i + 1]];
      const now = Math.hypot(dx, dy) || 0.001;
      const [wa, wb] = [isFree[a] ? 1 : 0, isFree[b] ? 1 : 0];
      if (wa + wb === 0) return;
      const c = (k0 * (now - length)) / now / (wa + wb);
      s[i] += dx * c * wa; s[i + 1] += dy * c * wa; s[j] -= dx * c * wb; s[j + 1] -= dy * c * wb;
    };
    for (let n = 0; n < 4; n++) {
      for (let p = 0; p < POINTS - 1; p++) pull(p, p + 1, LINK, 1);
      for (let p = 0; p < POINTS - 2; p++) pull(p, p + 2, 2 * LINK * Math.cos((14 * Math.PI) / 180), 0.12);
    }
    for (let p = 0; p < POINTS; p++) {
      if (!isFree[p]) continue;
      const i = at + p * 4;
      const wall = s[i + 1] < MEAT[1] ? flankAt(s[i + 1]) + 1 : SPIT_X + 6;
      if (s[i] < wall) s[i] = wall;
      if (s[i] > 122) s[i] = 122;
      s[i + 2] = ((s[i] - old[p * 4]) / dt) * (1 - 0.03 * dt);
      s[i + 3] = ((s[i + 1] - old[p * 4 + 1]) / dt) * (1 - 0.03 * dt);
      const floor = FLOOR + [1.5, -1, 0.5, -2.5, -4, -3][k] + [0.12, -0.16, 0.05, 0.2, -0.1, -0.24][k] * (s[i] - 104);
      if (s[i + 1] > floor) { s[i + 1] = floor; s[i + 3] = 0; s[i + 2] *= Math.max(0, 1 - 0.7 * dt); } // wet: no bounce
    }
  }
});

/* ------------------------------------------------------------------ shovel */
export const MOUTH: [number, number] = [166, 121]; // middle of the bread's opening
const AT = [98, 110, 114, 134, 142, 154, 172];
export const shovel = (t: number) => {
  const c = t % LOOP;
  return {
    x: reach(c, AT, [120, 93, 93, 157, 158, 158, 120]),
    y: reach(c, AT, [131, 132, 132, 98, 106, 106, 131]),
    tilt: reach(c, AT, [10, 3, 3, 6, 47, 47, 10]),
  };
};
const lying = chain[REST];
const LIFT = AT[2];
const base = shovel(LIFT);
const rad = Math.PI / 180;
/** A strip's middle and shape on the blade: s along it from the tip, h above it. */
const onBlade = Array.from({ length: STRIPS }, (_, k) => {
  const points = Array.from({ length: POINTS }, (_, p) => {
    const [dx, dy] = [lying[(k * POINTS + p) * 4] - base.x, lying[(k * POINTS + p) * 4 + 1] - base.y];
    return [dx * Math.cos(base.tilt * rad) - dy * Math.sin(base.tilt * rad), -(dx * Math.sin(base.tilt * rad) + dy * Math.cos(base.tilt * rad))] as [number, number];
  });
  const middle = points.reduce((sum, q) => [sum[0] + q[0] / POINTS, sum[1] + q[1] / POINTS], [0, 0]);
  return { middle, shape: points.map((q) => [q[0] - middle[0], q[1] - middle[1]] as [number, number]) };
});
/** Where each strip comes to rest, seen from the middle of the bread's opening. */
const BED: [number, number, number][] = [[-15, 1, 8], [-4, 2, -10], [9, 1.5, 6], [-9, -4, -14], [4, -5, 12], [15, -2, -4]];
/* s along the blade and its speed, then x, y, vx, vy in the air, frames in the air */
const slide = simulate(60, onBlade.flatMap((b) => [b.middle[0], 0, 0, 0, 0, 0, 0]), (s, time, dt) => {
  const pose = shovel(LIFT + time);
  const [co, si] = [Math.cos(pose.tilt * rad), Math.sin(pose.tilt * rad)];
  for (let k = 0; k < STRIPS; k++) {
    const i = k * 7;
    if (s[i + 6] === 0) {
      const drive = G * (si - Math.tan(35 * rad) * co);
      s[i + 1] = drive > 0 ? s[i + 1] + drive * dt : 0;
      s[i] -= s[i + 1] * dt;
      if (s[i] < -1) {
        s[i + 6] = 0.001;
        s[i + 2] = pose.x + s[i] * co - onBlade[k].middle[1] * si;
        s[i + 3] = pose.y - s[i] * si - onBlade[k].middle[1] * co;
        s[i + 4] = -s[i + 1] * co * 0.4;
        s[i + 5] = s[i + 1] * si;
      }
    } else if (s[i + 6] < 900) {
      s[i + 6] += dt;
      s[i + 5] += G * dt;
      s[i + 2] += s[i + 4] * dt;
      s[i + 3] += s[i + 5] * dt;
      if (s[i + 3] > MOUTH[1] + BED[k][1]) { s[i + 3] = MOUTH[1] + BED[k][1]; s[i + 6] = 1000 + time; }
    }
  }
});
/** The frame of the slide in which strip k leaves the blade, and how long it sinks from there into the bread: one after the other, soft at the end. */
const LEFT = onBlade.map((_, k) => slide.findIndex((s) => s[k * 7 + 6] > 0));
const SINK = onBlade.map((_, k) => 10 + k * 0.7);
export const MEAT_IN = LEFT.map((left, k) => LIFT + left + SINK[k] * 0.8);
/** A strip at rest in the bread, measured from its opening. */
export const bedded = (k: number) => {
  const [x, y, a] = BED[k];
  return onBlade[k].shape.map(([u, v]) => { const [p, q] = [u * 0.9, -v * 0.9]; return [x + p * Math.cos(a * rad) - q * Math.sin(a * rad), y + p * Math.sin(a * rad) + q * Math.cos(a * rad)] as [number, number]; });
};
/** How many points of strip k the blade has already cut loose; the fraction is its way to the next one. */
export const loose = (k: number, c: number) => (c < CUTS[k < 3 ? 0 : 1][0] ? 0 : Math.min(POINTS, Math.max(0, (cutAt(k < 3 ? 0 : 1, c) - startY(k, 0) - 0.4) / LINK)));
export type Place = "meat" | "tray" | "shovel" | "air" | "bread";
/** The six points of strip k in the picture, and where it is. In the bread they are measured from its opening. */
export const strip = (k: number, t: number): { place: Place; points: [number, number][] } => {
  const c = t % LOOP;
  if (c < LIFT) {
    const lie = Math.min(REST, c);
    return { place: loose(k, c) < POINTS ? "meat" : "tray", points: Array.from({ length: POINTS }, (_, p) => [stateAt(chain, (k * POINTS + p) * 4, lie), stateAt(chain, (k * POINTS + p) * 4 + 1, lie)]) };
  }
  const at = (n: number) => stateAt(slide, k * 7 + n, c - LIFT);
  const run = c - LIFT - LEFT[k];
  const pose = shovel(c);
  const [co, si] = [Math.cos(pose.tilt * rad), Math.sin(pose.tilt * rad)];
  if (run <= 0) return { place: "shovel", points: onBlade[k].shape.map(([u, v]) => { const [s, h] = [u + at(0), v + onBlade[k].middle[1]]; return [pose.x + s * co - h * si, pose.y - s * si - h * co]; }) };
  if (run < SINK[k]) {
    // it goes on with the speed it had on the blade and comes to rest in its place
    const p = run / SINK[k];
    const last = p * p * (3 - 2 * p);
    const [x0, y0, vx, vy] = slide[LEFT[k]].slice(k * 7 + 2, k * 7 + 6);
    const glide = (from: number, speed: number, to: number) => from + (to - from) * last + speed * SINK[k] * p * (1 - p) ** 2;
    const [mx, my] = [glide(x0, vx, MOUTH[0] + BED[k][0]), glide(y0, vy, MOUTH[1] + BED[k][1])];
    const final = bedded(k);
    return { place: "air", points: onBlade[k].shape.map(([u, v], i) => { const [x, y] = [u * co - v * si, -u * si - v * co]; const [fx, fy] = [final[i][0] - BED[k][0], final[i][1] - BED[k][1]]; return [mx + x + (fx - x) * last, my + y + (fy - y) * last]; }) };
  }
  return { place: "bread", points: bedded(k) };
};
/* ------------------------------------------------------------------ sauces: thick, they fall as a ribbon */
export type Sauce = { from: number; bowl: [number, number]; at: number; top: number };
const HERB: Sauce = { from: 158, bowl: [34.5, 151], at: 178, top: 115 };
const CHILLI: Sauce = { from: 262, bowl: [14, 151], at: 282, top: 107 };
export const SAUCES = [HERB, CHILLI];
const POUR = 16;
export const ladle = (sauce: Sauce, t: number) => {
  const c = t % LOOP;
  const f = sauce.from;
  const [bx, by] = sauce.bowl;
  const zig = (k: number) => MOUTH[0] - 15 + 30 * k;
  const k = Math.min(1, Math.max(0, (c - sauce.at) / POUR));
  const x = c < sauce.at ? reach(c, [f + 6, sauce.at], [bx, zig(0)]) : c < sauce.at + POUR ? zig(k) : reach(c, [sauce.at + POUR, sauce.at + POUR + 16], [zig(1), bx]);
  const y = reach(c, [f, f + 9, sauce.at, sauce.at + POUR, sauce.at + POUR + 10, sauce.at + POUR + 20], [by, 112, 92, 92, 106, by]);
  return { x, y, tip: reach(c, [sauce.at - 3, sauce.at + 2, sauce.at + POUR - 2, sauce.at + POUR + 4], [0, 24, 24, 0]), isOut: c > f && c < sauce.at + POUR + 20, isPouring: c > sauce.at && c < sauce.at + POUR + 3 };
};
const DROP = 4; // frames from the ladle to the filling
/** The zigzag that already lies on the filling, from the middle of the opening; whole once the pour is over. */
export const drizzle = (sauce: Sauce, c: number) => {
  const end = Math.min(1, Math.max(0, (c - sauce.at - DROP) / POUR));
  const n = Math.ceil(end * 48);
  return n < 1 ? [] : Array.from({ length: n + 1 }, (_, i): [number, number] => { const k = Math.min(end, i / 48); const x = -16 + 32 * k + Math.sin(k * Math.PI * 9) * 2.6; return [x, sauce.top - MOUTH[1] + (x / 16) ** 2 * 3 + Math.cos(k * Math.PI * 9) * 2.7]; });
};

/* ------------------------------------------------------------------ tongs and salad */
/** The tongs hang on a hook at the left wing. They wait in the cabbage until the ladle has gone by, and go home above the next ladle. */
export const tongs = (t: number) => {
  const c = t % LOOP;
  return {
    x: reach(c, [170, 191, 203, 215, 222, 232, 236, 251, 259, 292], [15, 104, 104, 166, 166, 76, 76, 166, 166, 15]),
    y: reach(c, [170, 191, 200, 208, 215, 222, 232, 236, 251, 258, 270, 278, 294], [94, 143, 143, 112, 90, 90, 143, 143, 90, 90, 56, 56, 94]),
    open: reach(c, [172, 188, 194, 214, 217, 230, 236, 251, 254, 264, 284], [0.1, 0.8, 0.12, 0.12, 1, 1, 0.16, 0.16, 1, 1, 0.1]),
    load: c > 193 && c < 215 ? "cabbage" : c > 235 && c < 252 ? "tomato" : null,
  };
};
export type Bit = { kind: "white" | "red" | "tomato" | "cucumber"; x: number; y: number; a: number; at: number };
const bits = (kind: Bit["kind"], at: number, list: [number, number, number][]): Bit[] => list.map(([x, y, a], i) => ({ kind, x, y, a, at: at + i * 0.7 }));
/** Salad: where every piece ends up in the bread, and the frame it leaves the tongs. */
export const SALAD: Bit[] = [
  ...bits("white", 215, [[-17, -3, 20], [-8, -8, -30], [3, -8, 10], [13, -6, -18], [18, -2, 40]]),
  ...bits("red", 216, [[-13, -6, -22], [-2, -10, 28], [8, -9, -36], [16, -5, 14], [-19, 0, 50]]),
  ...bits("cucumber", 252, [[-18, -5, -14], [12, -11, 18]]),
  ...bits("tomato", 253, [[-9, -11, -10], [2, -13, 8], [18, -7, 24]]),
];
const isLight = (kind: Bit["kind"]) => kind === "white" || kind === "red";
export const fallTime = (b: Bit) => Math.sqrt((2 * (MOUTH[1] + b.y - 94)) / G) * (isLight(b.kind) ? 1.45 : 1); // cabbage strips are slowed by the air
/** Place of a salad piece from the middle of the opening; null while it is still in its box. */
export const saladAt = (b: Bit, c: number): { x: number; y: number; a: number } | null => {
  if (c < b.at) return null;
  const k = Math.min(1, (c - b.at) / fallTime(b));
  return { x: b.x * (0.35 + 0.65 * k), y: 94 - MOUTH[1] + (b.y - 94 + MOUTH[1]) * k * k, a: b.a + (1 - k) * (b.x > 0 ? 80 : -80) };
};

/* ------------------------------------------------------------------ bread */
export const TAKEN = 98;
export const NEW = 113;
export const CLOSE = 306;
const landings = [...MEAT_IN.map((at) => [at, 0.75]), ...SALAD.map((b) => [b.at + fallTime(b), isLight(b.kind) ? 0.12 : 0.35])];
const FALL = 6;
/* y offset, speed, lid opening, its speed: a springy pocket on the paper */
const bread = simulate(LOOP, [0, 0, 0, 0], (s: State, time, dt) => {
  s[1] += spring(s[0], s[1], (2 * Math.PI * 1.7) / 30, 0.75) * dt;
  s[0] += s[1] * dt;
  const wanted = time > NEW - 3 && time < CLOSE ? 1 : 0;
  if (time > NEW - 3 && time < NEW) { s[2] = 1; s[3] = 0; }
  s[3] += spring(s[2] - wanted, s[3], (2 * Math.PI * 1.1) / 30, 0.85) * dt;
  s[2] += s[3] * dt;
  if (time <= NEW + FALL && time + dt > NEW + FALL) s[1] += 0.7;
  for (const [at, hit] of landings) if (time <= at && time + dt > at) { s[1] += hit * 0.45; s[3] += hit * 0.02; }
});
export const breadAt = (t: number) => {
  const c = t % LOOP;
  const isNew = c >= NEW - 2;
  return {
    y: stateAt(bread, 0, c),
    open: stateAt(bread, 2, c),
    size: isNew ? minJerk(Math.min(1, (c - NEW + 2) / 13)) : 1 - minJerk(Math.min(1, Math.max(0, (c - TAKEN) / 13))), // the old one goes down into its holder, the new one comes up out of it: solid, never see-through
    isNew,
  };
};
