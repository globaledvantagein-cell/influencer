import { mix, pick, ramp, range } from "../vfxTools";
import type { Vec } from "./pack11Disc";
import { nudge, rollOn, soft, wave } from "./softMotion";

/**
 * Three party poppers, fired by falling weights that count down.
 * - A weight sinks until its cord is tight; that pulls the friction charge.
 * - Folded paper fans fly like arrows: long and thin, the air keeps them in line with their way and brakes them.
 * - A fan opens slowly to a ring: its two edges meet and it is a rosette.
 * - Light on folded paper: of each fold one side faces round to the right, one to the left, so its light goes with the angle.
 */
export const POPS = [54, 80, 106];
const DROP_TIME = 24;
/** How far the weight has come down, how loose its cord still is and how far its pin is pulled out (0 to 1), and how it swings afterwards. */
export const weightAt = (t: number, pop: number) => ({
  fall: soft(t, pop - DROP_TIME, pop + 4),
  slack: 1 - soft(t, pop - DROP_TIME - 2, pop - 6),
  pulled: soft(t, pop - DROP_TIME - 12, pop - DROP_TIME + 2),
  swing: 6 * wave(t - pop, 84, 46),
});
/** Recoil of the paper cone: pressed down, then it stands up again. */
export const kickAt = (t: number, pop: number) => nudge(t - pop + 2, 11);

/** Rosettes in units of the object's board. `from` = popper, `isFront` = it opens in front of the object. */
export type Fan = { x: number; y: number; r: number; from: 0 | 1 | 2; tone: number; heart: number; folds: number; late: number; isLeft: boolean; isFront?: boolean };
export const FANS: Fan[] = [
  { x: 10, y: 24, r: 45, from: 0, tone: 0, heart: 1, folds: 26, late: 0, isLeft: true },
  { x: -34, y: 92, r: 41, from: 0, tone: 1, heart: 2, folds: 24, late: 2, isLeft: true },
  { x: 0, y: 156, r: 38, from: 0, tone: 2, heart: 4, folds: 22, late: 4, isLeft: true },
  { x: 100, y: 14, r: 41, from: 1, tone: 3, heart: 0, folds: 24, late: 0, isLeft: false },
  { x: 54, y: 2, r: 25, from: 1, tone: 5, heart: 2, folds: 18, late: 2, isLeft: true },
  { x: 147, y: 0, r: 26, from: 1, tone: 4, heart: 1, folds: 18, late: 4, isLeft: false },
  { x: 32, y: 180, r: 21, from: 1, tone: 4, heart: 5, folds: 18, late: 5, isLeft: true, isFront: true },
  { x: 190, y: 24, r: 46, from: 2, tone: 1, heart: 0, folds: 26, late: 0, isLeft: false },
  { x: 235, y: 94, r: 41, from: 2, tone: 0, heart: 5, folds: 24, late: 2, isLeft: false },
  { x: 200, y: 158, r: 37, from: 2, tone: 3, heart: 1, folds: 22, late: 4, isLeft: false },
  { x: 168, y: 183, r: 20, from: 2, tone: 2, heart: 0, folds: 18, late: 5, isLeft: false, isFront: true },
];
export const FLIGHT = 54;
export const startOf = (fan: Fan) => POPS[fan.from] + fan.late * 2;
/** Share of its flight a fan has behind it: soft out of the cone, then even. */
export const flownAt = (age: number) => Math.min(1, rollOn(age, 5) / rollOn(FLIGHT, 5));
export type Track = { x0: number; y0: number; lane: number; near: number; wordsTop: number; x1: number; y1: number };
/** Place of a flying fan: out of the cone, beside the words, to its goal; the air takes its speed away until it stands there. */
export const flightAt = (s: number, w: Track) => {
  const far = 1 - (1 - s) ** 2.5;
  const y = mix(w.y0, w.y1, far);
  const smooth = (q: number) => q * q * (3 - 2 * q);
  const aside = smooth(ramp(w.y0 - y, 0, Math.max(1, w.y0 - w.near)));
  const above = w.wordsTop - w.y1 > 1 ? ramp(w.wordsTop - y, 0, w.wordsTop - w.y1) : 0;
  return { x: mix(mix(w.x0, w.lane, aside), w.x1, above ** 1.3), y };
};
/** How far a fan is open: 0 = a stick, 1 = the whole ring. */
export const openAt = (age: number) => soft(age, -4, 48);

/** Sides of the folds, sorted into `steps` by how much light they get (0 = most); as paths of radius 1 from `inner` to `outer`. */
export const foldsOf = (folds: number, open: number, turn: number, inner: number, outer: number, notch = 0.05, steps = 4) => {
  const whole = Math.max(0.22, open * Math.PI * 2);
  const paths = Array<string>(steps).fill("");
  const at = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
  for (let i = 0; i < folds * 2; i++) {
    const [a, b] = [turn - whole / 2 + (i / (folds * 2)) * whole, turn - whole / 2 + ((i + 1) / (folds * 2)) * whole];
    const side = i % 2 ? 1 : -1;
    const light = 0.5 + 0.42 * side * Math.cos((a + b) / 2 + Math.PI / 2 + 2.3) - side * 0.12; // the lamp is up on the left
    const [ra, rb] = i % 2 ? [outer, outer - notch] : [outer - notch, outer];
    paths[Math.min(steps - 1, Math.max(0, Math.floor((1 - light) * steps)))] += `M${at(a, inner)}L${at(a, ra)}L${at(b, rb)}L${at(b, inner)}Z`;
  }
  return paths;
};
export const rimOf = (folds: number, open: number, turn: number, outer: number, notch = 0.05) => {
  const whole = Math.max(0.22, open * Math.PI * 2);
  const points = range(folds * 2 + 1).map((i) => { const a = turn - whole / 2 + (i / (folds * 2)) * whole; const r = i % 2 ? outer : outer - notch; return `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`; }).join("L");
  return open >= 1 ? `M${points}Z` : `M0 0L${points}Z`;
};

const LID_LANDS = { tilt: 0.737, towards: 0.38 }; // how a lid stands when it touches the table, radians
export const LID = 64; // ticks it is in the air
/** The lid of a cone: thrown up, turns over in the air, comes down on the table, rolls round on its rim and lies still. */
export const lidAt = (t: number, n: number, from: { x: number; y: number }, to: { x: number; y: number }, high: number): { x: number; y: number; normal: Vec } => {
  const s = Math.max(0, t - POPS[n]);
  if (s < LID) {
    const q = s / LID;
    const rise = Math.sqrt(high) / (Math.sqrt(high) + Math.sqrt(high + to.y - from.y));
    const a = q * (Math.PI * 2 * (1 + (n % 2)) + 0.7);
    const whole = Math.hypot(Math.sin(a), Math.cos(a), 0.4 * Math.sin(a));
    return { x: mix(from.x, to.x, q), y: from.y - high + high * ((q - rise) / rise) ** 2, normal: [Math.sin(a) / whole, Math.cos(a) / whole, (0.4 * Math.sin(a)) / whole] };
  }
  const left = 1 - ramp(s, LID, LID + 62);
  const tilt = (LID_LANDS.tilt * (1 - soft(s, LID - 14, LID + 62))) / (1 - soft(LID, LID - 14, LID + 62));
  const turned = LID_LANDS.towards + 6.5 * (1 - left ** 1.6);
  return { ...to, normal: [Math.sin(tilt) * Math.cos(turned), Math.cos(tilt), Math.sin(tilt) * Math.sin(turned)] };
};
/** Smoke out of a cone. Radius 1 = its mouth. */
export const puffsAt = (age: number, n: number) => (age <= 0 || age > 100 ? [] : range(11).map((i) => {
  const far = 1 - Math.exp(-rollOn(age, 3) / 13);
  const life = mix(58, 100, pick(i + n * 20, "ppl"));
  const a = -Math.PI / 2 + (pick(i + n * 20, "ppa") - 0.5) * 1.7;
  const reach = mix(0.5, 2.5, pick(i + n * 20, "ppr")) * far;
  return { x: Math.cos(a) * reach, y: Math.sin(a) * reach - age * 0.012, r: mix(0.3, 0.6, pick(i + n * 20, "pps")) * soft(age, 0, 9) * (0.4 + far * 0.8) * (1 - soft(age / life, 0.25, 1)) };
}));
