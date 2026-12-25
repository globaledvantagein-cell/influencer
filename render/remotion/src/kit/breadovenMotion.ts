/**
 * A tunnel oven, calculated: place is time. Every piece on the belt is the same dough at another age, and one frame in the
 * oven is 3 seconds of baking. Heat goes into a 64 mm roll shell by shell (230 degree oven, water boils at 100), the gas
 * in it swells until the crust is hard after about 6 minutes, and the skin browns by a rate that grows with its heat.
 * Machines before and after the oven run in real time. Lengths in drawing units, 1.5 per centimetre.
 */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (t: number, a: number, b: number) => { const p = clamp01((t - a) / (b - a)); return p * p * p * (10 - 15 * p + 6 * p * p); };
export const mod = (a: number, b: number) => ((a % b) + b) % b;

type Row = { skin: number; volume: number; brown: number };
/** One row for every frame in the oven (3 s): skin temperature, volume (1 = raw) and browning (0 to 1). */
const bake = (): Row[] => {
  const [n, radius, spread, conduct, film, oven, dt] = [30, 0.032, 1.6e-7, 0.25, 22 * 2.2, 230, 0.5];
  const dr = radius / n;
  const heat = new Array<number>(n).fill(28);
  const rows: Row[] = [];
  let [volume, brown] = [1, 0];
  for (let i = 0; rows.length <= 330; i++) {
    const skin = (film * oven + (conduct / (dr / 2)) * heat[n - 1]) / (film + conduct / (dr / 2));
    if (i % 6 === 0) rows.push({ skin: i ? skin : 28, volume, brown: Math.min(1, brown) });
    const flow = heat.map((v, j) => (j === 0 ? 0 : (conduct * (v - heat[j - 1])) / dr)).concat((conduct * (skin - heat[n - 1])) / (dr / 2));
    for (let j = 0; j < n; j++) { const mid = (j + 0.5) * dr; heat[j] += (((flow[j + 1] * ((j + 1) * dr) ** 2 - flow[j] * (j * dr) ** 2) / (mid * mid * dr)) * spread * dt) / conduct; if (j < n - 2) heat[j] = Math.min(heat[j], 99); }
    if (skin > 105) brown += (Math.exp(-9500 * (1 / (skin + 273) - 1 / 433)) / 420) * dt;
    const mean = heat.reduce((a, b) => a + b, 0) / n;
    if (mean < 62) volume = Math.max(volume, ((mean + 273) / 301) * (1 + 0.55 * clamp01((mean - 28) / 32)));
  }
  return rows;
};
let table: Row[] | null = null;
export const bakeAt = (age: number): Row => {
  table ??= bake();
  const a = Math.min(BAKE, Math.max(0, age));
  const i = Math.min(table.length - 2, Math.floor(a));
  const k = a - i;
  const mix = (key: keyof Row) => table![i][key] + (table![i + 1][key] - table![i][key]) * k;
  return { skin: mix("skin"), volume: mix("volume"), brown: mix("brown") };
};

export const LOOP = 420;
export const BEGIN = 104; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const SPEED = 0.5;
export const PITCH = 30;
export const OVEN = { from: 30, to: 180 };
export const BAKE = (OVEN.to - OVEN.from) / SPEED; // 300 frames = 15 minutes
export type Kind = "pretzel" | "roll" | "seed";
/** Seven pieces go by in one loop; piece j is 30 units ahead of piece j - 1. */
const KINDS: Kind[] = ["pretzel", "roll", "pretzel", "roll", "seed", "pretzel", "roll"];
export const kindOf = (j: number) => KINDS[mod(j, 7)];
/** Middle of piece j along the belt; piece 0 is the one the view follows. */
export const placeOf = (j: number, t: number) => SPEED * t + PITCH * j - 35;

export const DROP = -43;
export const LYE = -22;
export const KNIFE = -4;
export const SHAKER = 16;
export const END = 192; // axis of the drum at the exit
const GRAVITY = 0.4; // units per frame2: half as fast as life, so that the eye can follow
const FALL = 12;
const FALL_TIME = Math.sqrt((2 * FALL) / GRAVITY);
/** A piece of dough falls 12 units, gives way by 9 % and settles softly. */
export const dropAt = (x: number) => {
  const q = (x - DROP) / SPEED;
  if (q < 0) return { up: q < -FALL_TIME ? FALL : FALL - 0.5 * GRAVITY * (q + FALL_TIME) ** 2, squash: 1, isOnBelt: false };
  const keys = [[0, 1], [6, 0.91], [30, 1]];
  const i = keys.findIndex(([f]) => q < f);
  if (i < 1) return { up: 0, squash: 1, isOnBelt: true };
  const [[f0, a], [f1, b]] = [keys[i - 1], keys[i]];
  return { up: 0, squash: a + (b - a) * (0.5 - 0.5 * Math.cos((Math.PI * (q - f0)) / (f1 - f0))), isOnBelt: true };
};
/** The knife hangs on two cranks and stays upright. Its arm is chosen so that at the lowest point it moves with the belt. */
export const KNIFE_ARM = SPEED / ((2 * Math.PI) / 60);
export const knifeAt = (t: number) => { const a = ((placeOf(0, t) - KNIFE) / PITCH) * 2 * Math.PI; return { x: KNIFE + KNIFE_ARM * Math.sin(a), up: KNIFE_ARM * (1 - Math.cos(a)), angle: a }; };

/** What a piece looks like at place x: how far it has grown, how brown it is, how wide the cut stands open. */
export const lookAt = (x: number, kind: Kind) => {
  const age = (x - OVEN.from) / SPEED;
  const b = bakeAt(age);
  const grown = (b.volume - 1) / 0.73;
  const lye = kind === "pretzel";
  return { age, tall: 1 + 0.45 * grown, wide: 1 + 0.09 * grown, brown: Math.min(1, b.brown * 0.7 * (lye ? 1.6 : 1)), split: x < KNIFE ? 0 : 0.12 + 0.88 * smooth(age, 25, 100), shine: lye ? (x < LYE ? 0 : 0.35 + 0.65 * smooth(age, 60, 130)) : 0 };
};

/* ---------------------------------------------------------------- behind the oven: short chute, basket on a scale, hopper under the oven */
export const SLIDE = { x: 198, y: 124, length: 20, slope: (50 * Math.PI) / 180 };
const PULL = GRAVITY * (Math.sin(SLIDE.slope) - 0.45 * Math.cos(SLIDE.slope)); // weight minus friction
export const slideWay = (q: number) => SPEED * q + 0.5 * PULL * q * q;
export const SLIDE_TIME = (Math.sqrt(SPEED * SPEED + 2 * PULL * SLIDE.length) - SPEED) / PULL;
export const LEAVE = SLIDE.x - 3; // the middle of a piece is over the edge
export const LAND = 10; // frames from the end of the chute into the basket
/** Loop frame at which piece j has arrived in the basket. */
export const arriveAt = (j: number) => mod((LEAVE + 35 - PITCH * j) / SPEED + SLIDE_TIME + LAND, LOOP);
export const TIP = 310;
/** Which place in the basket piece j gets: they are counted from the last tipping. */
export const orderOf = (j: number) => Math.round((mod(arriveAt(j) - TIP, LOOP) - mod(arriveAt(2) - TIP, LOOP)) / 60);
/** The motor turns the basket over its left edge, 122 degrees, and back. */
export const tipAt = (s: number) => -122 * (smooth(s, TIP, TIP + 24) - smooth(s, TIP + 27, TIP + 51));
