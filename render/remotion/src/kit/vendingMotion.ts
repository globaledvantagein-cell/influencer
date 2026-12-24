/**
 * A village vending machine sells one bottle of juice. Every movement has a cause: a gust takes the leaf away that held a
 * coin in the groove; the coin rolls past three coils that measure it; the points swing only after the last measurement;
 * a motor turns a wire coil exactly once; the wire never travels, only its wave does and carries the row forward. The
 * bottle stops with its middle over the edge, hesitates (an upside-down pendulum starts slowly), topples, turns while it
 * falls and lands nearly on its head. The coin scene is three times slower than life, all the rest is real time.
 * Coin parts in millimetres; the machine in units of 10 mm. y points down.
 */
const G = 9810; // mm/s2
const DEG = Math.PI / 180;
const unit = (k: number) => Math.min(1, Math.max(0, k));
const jerk = (k: number) => { const c = unit(k); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/* ---------------------------------------------------------------- the coins */
export const COIN_R = 11.6;
const SLOW = 90; // film frames per real second in the coin scene
export const TOKEN_IN = 62; // the worn token drops into the funnel
export const COIN_IN = 112;
/** Seconds to fall `h` from speed `v`, and the speed below. */
const fall = (v: number, h: number) => { const s = (-v + Math.sqrt(v * v + 2 * G * h)) / G; return { s, v: v + G * s }; };
/** A disc that rolls without slipping gains only two thirds of the slope's pull. */
const rolls = (deg: number) => (G * Math.sin(deg * DEG) * 2) / 3;
const roll = (v: number, way: number, deg: number) => { const a = rolls(deg); const s = (-v + Math.sqrt(v * v + 2 * a * way)) / a; return { s, v: v + a * s }; };

const CHUTE = fall(0, 40);
const RUN = roll(CHUTE.v * 0.3, 90, 12);
const STEP = fall(0, 25);
const LANE = roll(STEP.v * 0.4, 60, 20);
const DROP = fall(LANE.v, 35);
const frames = (s: number) => s * SLOW;
/** Film frames since the funnel at which each stage ends. */
export const T_CHUTE = frames(CHUTE.s);
export const T_RUN = T_CHUTE + frames(RUN.s);
export const T_STEP = T_RUN + frames(STEP.s);
export const T_LANE = T_STEP + frames(LANE.s);
export const T_PILE = T_LANE + frames(DROP.s);
/** The way back: along the closed points, then down into the cup. */
const SLIDE = roll(STEP.v * 0.4, 41, 54);
const CUP = fall(SLIDE.v * Math.sin(54 * DEG), 57);
export const T_CUP = T_STEP + frames(SLIDE.s + CUP.s);
export const COIN_STAGES = [CHUTE, RUN, STEP, LANE, DROP].map((p) => ({ frames: frames(p.s), end: p.v }));

export const FUNNEL = { x: 62, y: -60 };
const RUN_END = { x: 62 - 90 * Math.cos(12 * DEG), y: -20 + 90 * Math.sin(12 * DEG) };
const LANE_AT = { x: -37, y: RUN_END.y + 25 };
const LANE_END = { x: LANE_AT.x + 60 * Math.cos(20 * DEG), y: LANE_AT.y + 60 * Math.sin(20 * DEG) };
const REST = { x: -66, y: 114.6 };
const GROOVE = 20; // degrees
/** Where the two wait in the groove: distance to the funnel. */
const WAITS = [25, 55];
const leaves = (i: number) => (i ? COIN_IN : TOKEN_IN) - frames(roll(0, WAITS[i], GROOVE).s);
export const GUSTS = [leaves(0) - 1, leaves(1) - 1]; // the leaf goes, the coin follows

export type CoinPose = { x: number; y: number; turn: number; flat: number; isIn: boolean };
/** Pose of the token (0) or the euro (1): centre in millimetres, turn in degrees, flat 0 = face to us, 1 = lying. */
export const coinAt = (i: number, t: number): CoinPose => {
  const q = t - (i ? COIN_IN : TOKEN_IN);
  const s = (n: number) => Math.max(0, q - n) / SLOW;
  const deg = (mm: number) => mm / COIN_R / DEG;
  const lip = { x: FUNNEL.x - 8, y: FUNNEL.y - 1 };
  if (q < 0) { const w = WAITS[i]; const z = Math.max(0, t - leaves(i)) / SLOW; const way = Math.min(w, 0.5 * rolls(GROOVE) * z * z) - w; return { x: lip.x + way * Math.cos(GROOVE * DEG), y: lip.y + way * Math.sin(GROOVE * DEG), turn: deg(way), flat: 0, isIn: false }; }
  if (q < T_CHUTE) { const z = s(0); return { x: mix(lip.x, FUNNEL.x, unit(q / 3.4)), y: FUNNEL.y - (1 - unit(q / 3)) + 0.5 * G * z * z, turn: 26 * unit(q / 4) * (2 - unit(q / 4)) - 20 * unit((q - 4) / 4) ** 2, flat: 0, isIn: true }; }
  const ran = (z: number) => CHUTE.v * 0.3 * z + 0.5 * rolls(12) * z * z;
  if (q < T_RUN) { const way = ran(s(T_CHUTE)); return { x: FUNNEL.x - way * Math.cos(12 * DEG), y: -20 + way * Math.sin(12 * DEG), turn: 6 - deg(way), flat: 0, isIn: true }; }
  const turned = 6 - deg(90);
  const spin = RUN.v / COIN_R / DEG / SLOW; // degrees per film frame when it leaves the track
  if (q < T_STEP) { const k = (q - T_RUN) / (T_STEP - T_RUN); const z = s(T_RUN); return { x: mix(RUN_END.x, i ? LANE_AT.x : -47.4, 1 - (1 - k) ** 2), y: RUN_END.y + 0.5 * G * z * z, turn: turned - spin * (q - T_RUN) * (1 - 0.4 * k), flat: 0, isIn: true }; }
  const spun = turned - spin * (T_STEP - T_RUN) * 0.6;
  if (!i) {
    const a = frames(SLIDE.s);
    if (q < T_STEP + a) { const z = s(T_STEP); const way = STEP.v * 0.4 * z + 0.5 * rolls(54) * z * z; return { x: -47.4 - (way * 26.6) / 41, y: LANE_AT.y + (way * 33.5) / 41, turn: spun - deg(way), flat: 0, isIn: true }; }
    const top = { x: -74, y: LANE_AT.y + 33.5 };
    if (q < T_CUP) { const z = s(T_STEP + a); const k = z / CUP.s; return { x: mix(top.x, REST.x, k), y: top.y + (REST.y - top.y) * ((SLIDE.v * Math.sin(54 * DEG) * z + 0.5 * G * z * z) / 57), turn: spun - deg(41) - 30 * k, flat: 0, isIn: true }; }
    // in the round cup it rocks five times, each swing half as wide as the last
    const r = q - T_CUP; const rock = r < 27 ? 24 * 0.5 ** (r / 5.4) * Math.sin((Math.PI * r) / 5.4) : 0;
    const hop = r < 5 ? 5 * Math.sin((Math.PI * r) / 5) : 0;
    return { x: REST.x - COIN_R * rock * DEG, y: REST.y - hop - Math.abs(rock) * 0.02, turn: spun - deg(41) - 30 - rock, flat: 0, isIn: true };
  }
  const laneWay = (z: number) => STEP.v * 0.4 * z + 0.5 * rolls(20) * z * z;
  if (q < T_LANE) { const way = laneWay(s(T_STEP)); return { x: LANE_AT.x + way * Math.cos(20 * DEG), y: LANE_AT.y + way * Math.sin(20 * DEG), turn: spun + deg(way), flat: 0, isIn: true }; }
  const z = Math.min(DROP.s, s(T_LANE));
  const k = z / DROP.s;
  const lie = unit((q - T_PILE) / 5);
  return { x: LANE_END.x + 17 * k + 6 * lie * (2 - lie), y: LANE_END.y + LANE.v * z + 0.5 * G * z * z + lie * lie * 10.4, turn: spun + deg(60) + 24 * k, flat: lie * lie, isIn: true };
};

/** Three coils along the track: size, metal, thickness. Way on the track in millimetres. */
export const COILS = [16, 45, 74];
const wayOn = (i: number, t: number) => { const z = (t - (i ? COIN_IN : TOKEN_IN) - T_CHUTE) / SLOW; return z < 0 ? -99 : CHUTE.v * 0.3 * z + 0.5 * rolls(12) * z * z; };
/** How strongly coil c feels a coin right now, 0 to 1. */
export const fieldAt = (c: number, t: number) => Math.max(...[0, 1].map((i) => { const w = wayOn(i, t); return w > 118 ? 0 : jerk(1 - Math.abs(w - COILS[c]) / 21); }));
/** The three bars: how far filled, and 1 = good, -1 = wrong. The token fails at its metal. */
const GOOD = [[0.8, 0.44, 0.8], [0.8, 0.8, 0.8]];
export const barsAt = (t: number) => COILS.map((c, k) => { const i = t >= COIN_IN + 2 ? 1 : 0; const w = wayOn(i, t); const wipe = i ? 1 : 1 - part(t, COIN_IN - 8, COIN_IN); return { fill: GOOD[i][k] * jerk((w - c + 12) / 16) * wipe, isGood: GOOD[i][k] > 0.7, mark: jerk((w - c - 4) / 12) * wipe }; });
/** The points: 35.5 degrees from upright = closed, 10.5 = open. They swing after the last coil and spring back later. */
export const pointsAt = (t: number) => {
  const q = t - COIN_IN - T_RUN + 3.4;
  if (q <= 0) return 35.5;
  if (q < 4.6) return 35.5 - 25 * (q / 4.6) ** 2;
  if (q < 8.6) return 10.5 + 3 * Math.sin(((q - 4.6) / 4) * Math.PI);
  return q < 28 ? 10.5 : 10.5 + 25 * part(q, 28, 36);
};
export const PAID = COIN_IN + T_PILE;

/* ---------------------------------------------------------------- the coil and the row */
export const PITCH = 7;
export const EDGE = -24; // front edge of the shelf, depth in units; the glass is at 0
export const SHELF = -115.3; // its height over the ground
export const TURN = [200, 272];
const RAMP = 4;
/** Turn of the coil: one round in 72 frames, four frames to get going and four to stop. */
export const coilAt = (t: number) => { const q = Math.min(72, Math.max(0, t - TURN[0])); const top = 360 / (72 - RAMP); const v = q < RAMP ? (top * q * q) / (2 * RAMP) : q > 72 - RAMP ? 360 - (top * (72 - q) ** 2) / (2 * RAMP) : top * (q - RAMP / 2); return v; };
/** How far the whole row has moved: one gap per turn, with a tiny stick and slip. */
export const rowAt = (t: number) => { const a = coilAt(t); const slip = a > 8 && a < 352 ? 0.015 * Math.sin((t * Math.PI) / 3) : 0; return (PITCH * a) / 360 + slip; };

/* ---------------------------------------------------------------- the bottle that is sold */
export const TIP = TURN[1] + 14;
const [H, R, L] = [190, 30, Math.hypot(95, 30)];
const INERTIA = (H * H) / 12 + (R * R) / 4 + L * L;
const LEAVES = Math.acos((2 * L * L) / INERTIA / (1 + (2 * L * L) / INERTIA));
const FINE = 40; // steps per frame
const FRAME = 1 / 30;
/** Toppling over the edge, solved in small steps: lean in degrees, FINE values per frame. */
const tip = (() => { const list = [0.6]; let [a, w] = [0.6 * DEG, 0]; while (a < LEAVES && list.length < 4000) { w += ((G * L) / INERTIA) * Math.sin(a) * (FRAME / FINE); a += w * (FRAME / FINE); list.push(a / DEG); } return { list, w: (w / DEG) * FRAME, vx: ((w * L * Math.cos(a)) / 10) * FRAME, vy: ((w * L * Math.sin(a)) / 10) * FRAME }; })();
export const TIP_FRAMES = tip.list.length / FINE;
export const LEFT = TIP + TIP_FRAMES; // it leaves the edge
export const RELEASE = { spin: tip.w, vx: tip.vx, vy: tip.vy };
const PULL = (G / 10) * FRAME * FRAME; // units per frame squared

/** Outline of the bottle, half of it: height over the middle (up = negative) and half width. */
export const HALF: [number, number][] = [[9.5, 2.5], [9, 3], [-1.6, 3], [-3.6, 2.6], [-5.6, 1.5], [-6.9, 1.25], [-9.5, 1.35]];
/** How far the bottle reaches from its middle in direction (x, y) when it leans by `lean` degrees. */
const reachOf = (lean: number, x: number, y: number) => { const [c, s] = [Math.cos(lean * DEG), Math.sin(lean * DEG)]; return Math.max(...HALF.flatMap(([h, w]) => [w, -w].map((v) => (v * c - h * s) * x + (v * s + h * c) * y))); };
export const GLASS = -4.6;
/** Height of the sloping rubber mat. */
export const matAt = (z: number) => -24.6 + (z + 4) * 0.2;
export const ANCHOR = 9.5; // half its height
const DROP_LIST = (() => {
  const lean0 = tip.list[tip.list.length - 1]; const s = Math.sin(lean0 * DEG); const c = Math.cos(lean0 * DEG);
  let [z, y, lean, vz, vy] = [EDGE + ANCHOR * s, SHELF - ANCHOR * c, lean0, tip.vx, tip.vy];
  const list = [{ z, y, lean }];
  while (list.length < 900) {
    vy += PULL / FINE; y += vy / FINE; lean += tip.w / FINE; z += vz / FINE;
    const over = z + reachOf(lean, 1, 0) - GLASS;
    if (over > 0) { z -= over; vz = Math.min(vz, 0.25); } // it slides down the glass
    list.push({ z, y, lean });
    if (y + reachOf(lean, 0, 1) >= matAt(z)) break;
  }
  return list;
})();
export const FALL_FRAMES = (DROP_LIST.length - 1) / FINE;
export const LAND = LEFT + FALL_FRAMES;
const HIT = RELEASE.vy + PULL * FALL_FRAMES;
export const HIT_SPEED = HIT;
const BOUNCE = [0.32, 0.32 * 0.32, 0.32 ** 3].map((k) => { const v = HIT * k; return { high: (v * v) / 2 / PULL, len: (2 * v) / PULL }; });
export const BOUNCES = BOUNCE;
const LIES = LAND + BOUNCE[0].len + BOUNCE[1].len;
export const BUMP = LIES + 7; // its foot reaches the flap
export type BottlePose = { z: number; y: number; lean: number; squash: number };
/** The sold bottle: middle (depth, height), lean in degrees; 270 = lying, foot to the front. */
export const bottleAt = (t: number): BottlePose => {
  const stand = (lean: number, z: number) => ({ z: z + ANCHOR * Math.sin(lean * DEG), y: SHELF - ANCHOR * Math.cos(lean * DEG), lean, squash: 0 });
  if (t < TIP) return stand(0.6 * part(t, TURN[1] + 2, TIP), EDGE - PITCH + rowAt(t));
  if (t < LEFT) { const f = Math.min(tip.list.length - 1.001, (t - TIP) * FINE); const i = Math.floor(f); return stand(mix(tip.list[i], tip.list[i + 1], f - i), EDGE); }
  const f = (t - LEFT) * FINE;
  if (f < DROP_LIST.length - 1) { const i = Math.floor(f); const [a, b] = [DROP_LIST[i], DROP_LIST[i + 1]]; const k = f - i; return { z: mix(a.z, b.z, k), y: mix(a.y, b.y, k), lean: mix(a.lean, b.lean, k), squash: 0 }; }
  const hit = DROP_LIST[DROP_LIST.length - 1];
  const q = t - LAND;
  const [one, two, three] = BOUNCE;
  const all = one.len + two.len;
  const k = unit(q / all);
  const wobble = q > all ? 2.2 * Math.sin((q - all) * 0.9) * Math.exp(-(q - all) / 4) : 0;
  const lean = hit.lean + (270 + 11.3 - hit.lean) * (1 - (1 - k) ** 1.5) + wobble; // the mat slopes by 11.3 degrees
  const arc = (from: number, b: { high: number; len: number }) => { const p = (q - from) / b.len; return p > 0 && p < 1 ? 4 * b.high * p * (1 - p) : 0; };
  const high = arc(0, one) + arc(one.len, two) + arc(all, three);
  const home = GLASS + 0.9 - ANCHOR;
  const z = hit.z - 2.6 * (1 - (1 - k) ** 2) + (home - hit.z + 2.6) * unit((t - LIES) / (BUMP - LIES)) ** 2;
  const squash = [0, one.len, all].reduce((v, at, i) => { const r = q - at; return r >= 0 && r < 3 ? v + [0.09, 0.04, 0.02][i] * Math.sin((Math.PI * (r + 0.6)) / 3.6) : v; }, 0);
  return { z, y: matAt(z) - reachOf(lean, 0, 1) - high, lean, squash };
};
/** The juice swings three times in the bottle that has come to rest: tilt of its surface in degrees. */
export const sloshAt = (t: number) => [LAND, BUMP].reduce((v, at, i) => { const q = t - at; return q < 0 ? v : v + [16, 9][i] * Math.sin((q / 9) * Math.PI * 2) * Math.exp(-q / 13); }, 0);
/** 1 while the bottle falls freely: then nothing has weight and the air gathers in the middle of the turn. */
export const floatAt = (t: number) => part(t, LEFT - 1, LEFT + 4) - part(t, LAND - 0.5, LAND + 2.5);

/** The flap: a plate of 160 mm hung at its top edge, pushed once from inside, clacks shut and shivers. Degrees. */
const flapList = (() => {
  const w0 = Math.sqrt((1.5 * G) / 160); let [a, v] = [0, 9 * DEG * w0]; const list = [0]; const dt = FRAME / 100;
  for (let i = 1; i <= 60 * 100; i++) { v += (-w0 * w0 * Math.sin(a) - 2 * 0.18 * w0 * v) * dt; a += v * dt; if (a < 0) { a = 0; v *= -0.3; } if (i % 25 === 0) list.push(a / DEG); }
  return list;
})();
export const flapAt = (t: number) => { const f = (t - BUMP) * 4; if (f <= 0 || f >= flapList.length - 1) return 0; const i = Math.floor(f); return mix(flapList[i], flapList[i + 1], f - i); };

/* ---------------------------------------------------------------- the view */
/** Way of the camera round the machine: 0 = we look at its front, 90 = at its side. */
export const yawAt = (t: number) => 90 * (part(t, 170, 206) - part(t, 340, 380));
/** The lying bottle swings round on the sloping mat until it lies along the flap. Degrees. */
export const swingAt = (t: number) => 90 * part(t, 342, 378) + (t > 376 ? 2 * Math.sin((t - 376) * 0.55) * Math.exp(-(t - 376) / 9) : 0);
export const CHANGE = 388; // the change falls into the cup
export const HUM_ENDS = 424; // the compressor stops
/** Digits on the display: credit in cents. */
export const creditAt = (t: number) => (t < PAID ? 0 : t < LAND - 3 ? 100 : t < CHANGE ? 20 : 0);

/** The machine stands in the middle, makes room for the magnifier, and comes back at the end. */
export const placeAt = (t: number) => 100 - 44 * (part(t, 14, 40) - part(t, 410, 446));

/* ---------------------------------------------------------------- the round magnifier beside the machine */
const mean = (f: (t: number) => { x: number; y: number }, t: number, reach: number) => { let [x, y, n] = [0, 0, 0]; for (let k = -reach; k <= reach; k++) { const p = f(t + k); x += p.x; y += p.y; n++; } return { x: x / n, y: y / n }; };
export const CHECKER = { x: 75.6, y: -96 }; // middle of the coin checker in the front of the machine
/** It looks at a coin, a little calmer than the coin itself: first the token, then the euro. Millimetres. */
const coinInView = (t: number) => { const [a, b] = [coinAt(0, t), coinAt(1, t)]; const k = part(t, 112, 124); return { x: 0.88 * mix(a.x, b.x, k), y: 4 + 0.88 * mix(a.y, b.y, k) }; };
/** Side view: x is the depth plus 86.5. It waits at the edge of the shelf and then goes down with the bottle. */
const bottleInView = (t: number) => { const b = bottleAt(t); const k = part(t, TIP + 8, LEFT + 1); return { x: 86.5 + mix(mix(-41, -31, part(t, TURN[0], TIP - 6)), Math.min(b.z, -13), k), y: mix(SHELF - 7.5, Math.min(b.y, -36), k) }; };
export type Lens = { kind: "coin" | "shelf" | "cup"; size: number; x: number; y: number; zoom: number };
/** What the magnifier shows, `size` 0 to 1 while it opens and closes; null = it is away. */
export const lensAt = (t: number): Lens | null => {
  const size = (a: number, b: number) => part(t, a, a + 14) - part(t, b - 11, b);
  if (t > 28 && t < 176) { const p = mean(coinInView, t, 5); return { kind: "coin", size: size(28, 176), x: CHECKER.x + p.x / 10, y: CHECKER.y + p.y / 10, zoom: 5.5 }; }
  if (t > 200 && t < 342) { const p = mean(bottleInView, t, 1); return { kind: "shelf", size: size(200, 342), x: p.x, y: p.y, zoom: 2.6 }; }
  if (t > 374 && t < 412) return { kind: "cup", size: size(374, 412), x: CHECKER.x - 6.4, y: CHECKER.y + 9.6, zoom: 6.4 };
  return null;
};
