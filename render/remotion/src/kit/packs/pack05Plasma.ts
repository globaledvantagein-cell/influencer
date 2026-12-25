import { EASE } from "../motion";
import { simulate, spring, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A plasma dome: thin gas in a glass bell round an electrode with some thousand volts at 30 kHz.
 * - The gas in a discharge is hot, so it rises: a filament climbs with its foot along the glass, slowly at the very bottom
 *   (there it stands on its head) and at the very top, faster in between: d(a)/dt = -k sin(a), a = angle from the top, which
 *   has the exact solution tan(a/2) = tan(a0/2) e^(-kt). At the top it goes out and starts again low down.
 * - Between electrode and foot the hot channel bends upwards like an arch.
 * - A piece of earthed metal on the glass is a much bigger capacitor than the air: nearly all current goes there, the
 *   filaments run together into a thick one and the others get weak.
 * - The field outside the glass still lights gas in tubes that have no wire at all, the nearest first.
 * One frame = 1/30 s, 200 units = 0.6 m, so gravity is 3.6 units per frame².
 */
export const DOME = { x: 100, half: 114, top: -26, foot: 190, round: 104 };
export const POWER_ON = 16;
const SIDE = DOME.foot - DOME.top - DOME.round; // straight part of the wall
const ARC = (Math.PI / 4) * (3 * (DOME.half + DOME.round) - Math.sqrt((3 * DOME.half + DOME.round) * (DOME.half + 3 * DOME.round)));
/** Point on the glass: `up` = 0 at the foot of the wall, 1 in the middle of the top. */
export const onGlass = (up: number, side: number, grow = 1) => {
  const way = up * (SIDE + ARC);
  if (way < SIDE) return { x: DOME.x + side * DOME.half * grow, y: DOME.foot - way };
  const a = ((way - SIDE) / ARC) * (Math.PI / 2);
  return { x: DOME.x + side * Math.cos(a) * DOME.half * grow, y: DOME.top + DOME.round - Math.sin(a) * DOME.round * grow };
};
export const TOUCH = { up: 0.41, from: 96, to: 176 };
const RISE = 0.021; // k of the law above, per frame

/** Throwing the switch, the needle of the meter (a well damped spring) and the voltage. */
export const leverAt = (t: number) => EASE.camera(ramp(t, POWER_ON - 13, POWER_ON + 5));
const needle = simulate(400, [0, 0], (s, time, dt) => {
  const load = time > TOUCH.from && time < TOUCH.to ? 0.62 : 0.86; // a big current pulls the voltage down
  s[1] += spring(s[0], s[1], 0.16, 1, 0.16 * 0.16 * (time > POWER_ON ? load : 0)) * dt;
  s[0] += s[1] * dt;
});
export const needleAt = (t: number) => stateAt(needle, 0, t);
export const voltsAt = (t: number) => EASE.inOut(ramp(t, POWER_ON, POWER_ON + 34));

/** The earthed brass ball: let down from above, then a pendulum on a pivot that is moved up to the glass and away again. */
export const BALL = { r: 10, long: 230 };
const reach = onGlass(TOUCH.up, 1);
const BALL_AT = { x: reach.x + BALL.r + 2.5, y: reach.y };
const FAR = 52;
const pivotAt = (t: number) => BALL_AT.x - 3 + FAR * (1 - EASE.inOut(ramp(t, 72, 100)) + EASE.inOut(ramp(t, 176, 208)));
const ball = simulate(300, [FAR, 0], (s, time, dt) => {
  // s[0] = how far the ball hangs away from its place on the glass
  const lean = s[0] + BALL_AT.x - pivotAt(time);
  s[1] += (-(3.6 / BALL.long) * lean - 0.07 * s[1]) * dt; // the eddy currents in the brass brake it
  s[0] += s[1] * dt;
  if (s[0] < 0) { s[0] = 0; s[1] = 0; }
});
export const ballAt = (t: number) => ({ x: BALL_AT.x + stateAt(ball, 0, t), y: BALL_AT.y - 300 * (1 - EASE.inOut(ramp(t, 24, 72)) + EASE.inOut(ramp(t, 222, 268))), pivotX: pivotAt(Math.min(t, 300)) });
/** 0-1: how much of the current goes to the ball. It jumps the last few millimetres of air as well. */
export const pullAt = (t: number) => range(8).reduce((sum, i) => sum + 1 - ramp(stateAt(ball, 0, t - i), 1, 15), 0) / 8; // it takes a moment to build up

type Point = readonly [number, number];
export type Filament = { trunk: Point[]; twigs: Point[][]; foot: Point; seen: number; split: number; depth: number; grip: number };
const SLOTS = 13;
const POINTS = 26;
/** Sideways wander of a channel: five waves, each finer one smaller and quicker, all still at both ends. */
const wander = (s: number, t: number, seed: number, size: number) => {
  let sum = 0;
  for (let k = 1; k <= 5; k++) sum += (Math.sin(s * k * 4.1 + pick(seed, `pw${k}`) * 6.28 + t * (0.036 + k * 0.014) * (k % 2 ? 1 : -1)) * size) / k ** 1.15;
  return sum * Math.sin(Math.PI * Math.min(1, s * 0.96 + 0.02)) ** 0.7;
};
const channel = (from: Point, to: Point, t: number, seed: number, size: number, bow: number, points = POINTS): Point[] => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy) || 1;
  return range(points + 1).map((i) => {
    const s = i / points;
    const off = wander(s, t, seed, size);
    return [from[0] + dx * s - (dy / long) * off, from[1] + dy * s + (dx / long) * off - Math.sin(Math.PI * s) * bow] as const;
  });
};
/** All filaments at one moment: trunk from the electrode, twigs near the glass, and how bright they are. */
export const filamentsAt = (t: number, share = 1): Filament[] => {
  const volts = voltsAt(t);
  if (volts <= 0) return [];
  const pull = pullAt(t);
  const pulled = onGlass(TOUCH.up, 1, 0.985);
  return range(Math.round(SLOTS * share)).map((slot) => {
    const life = mix(92, 150, pick(slot, "pl"));
    const clock = t + pick(slot, "pp") * life + 400;
    const turn = Math.floor(clock / life);
    const age = clock - turn * life;
    const seed = slot + turn * SLOTS;
    const side = (slot + turn) % 2 ? 1 : -1;
    const start = mix(2.0, 2.85, pick(seed, "pa"));
    const angle = 2 * Math.atan(Math.tan(start / 2) * Math.exp(-RISE * age));
    const up = 1 - angle / Math.PI;
    const depth = mix(-1, 1, pick(seed, "pd")); // -1 = at the back of the dome, 1 = in front
    const close = side > 0 ? 1 - Math.min(1, Math.abs(up - TOUCH.up) / 0.75) : 0;
    const grip = pull * (side > 0 ? 0.55 + 0.45 * close : 0);
    const glass = onGlass(mix(up, TOUCH.up + (pick(seed, "ps") - 0.5) * 0.07, grip), side, 0.985);
    const flat = Math.sqrt(1 - depth * depth * 0.55 * (1 - grip));
    const foot: Point = [DOME.x + (glass.x - DOME.x) * flat, glass.y];
    // a channel that starts grows from the electrode outwards
    const grown = EASE.inOut(ramp(age, 0, 26)) * ramp(volts, slot * 0.045, slot * 0.045 + 0.4);
    const from: Point = [DOME.x + side * mix(8, 36, pick(seed, "pe")), mix(62, 128, mix(1 - up, 0.2, ramp(up, 0.4, 0.62)))];
    const bow = 10 + 16 * Math.sin(angle);
    const tip: Point = [mix(from[0], foot[0], grown), mix(from[1], foot[1], grown)];
    const trunk = channel(from, tip, t, seed, mix(6.5, 4, grip), bow * grown * (1 - grip * 0.6));
    const split = ramp(grown, 0.86, 1); // then its end splits
    const twigs = split > 0 ? range(3).map((q) => {
      const leaves = trunk[Math.round(POINTS * mix(0.52, 0.82, pick(seed * 3 + q, "pt")))];
      const g = onGlass(Math.min(0.99, Math.max(0.03, up + (q - 1) * 0.055 + 0.02 * Math.sin(t * 0.045 + q * 2 + slot))), side, 0.985);
      const wish = [mix(DOME.x + (g.x - DOME.x) * flat, pulled.x, grip), mix(g.y, pulled.y + (q - 1) * 4, grip)];
      const end = [mix(leaves[0], wish[0], split), mix(leaves[1], wish[1], split)];
      return channel(leaves, [end[0], end[1]], t * 1.2, seed * 7 + q, 2.6, 2, 10);
    }) : [];
    const weak = side < 0 || close < 0.05 ? 1 - 0.5 * pull : 1;
    return { trunk, twigs, foot, split, depth, grip, seen: Math.min(1, grown * 1.4) * (1 - EASE.inOut(ramp(age, life - 30, life))) * weak * mix(0.55, 1, volts) * mix(0.62, 1, (depth + 1) / 2) };
  });
};
/** The thick arc to the earthed ball: strands that twist round each other. */
export const arcStrands = (t: number): Point[][] => {
  const glass = onGlass(TOUCH.up, 1, 0.99);
  return range(4).map((i) => channel([DOME.x + 24, glass.y + 26 + i * 4], [glass.x, glass.y + (i - 1.5) * 1.6], t, 900 + i, 4.6, 13));
};

export type Tube = { gas: string; color: string; core: string; shape: "pearls" | "coil" | "capillary" | "zigzag" | "flasks" };
/** Glow of real gases in a Geissler tube. */
export const TUBES: Tube[] = [
  { gas: "He", color: "#FF7F6B", core: "#FFE3C9", shape: "flasks" },
  { gas: "Ne", color: "#F23C14", core: "#FFC59A", shape: "coil" },
  { gas: "Ar", color: "#7E48F2", core: "#E2D2FF", shape: "capillary" },
  { gas: "Kr", color: "#19A974", core: "#D4FFE6", shape: "zigzag" },
  { gas: "Hg", color: "#1F7BF2", core: "#D3EEFF", shape: "pearls" },
];
/** A tube comes up softly, then burns, breathing a little with the field; a strong arc takes field away. */
export const tubeAt = (i: number, t: number) => {
  const lit = t - (POWER_ON + 30 + (TUBES.length - 1 - i) * 10);
  if (lit < 0) return 0;
  return EASE.inOut(ramp(lit, 0, 32)) * (0.92 + 0.08 * Math.sin(t * 0.09 + i * 1.7)) * (1 - 0.3 * pullAt(t));
};
