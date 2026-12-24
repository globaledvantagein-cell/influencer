import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";

/**
 * A peacock made of a ring binder, whose train is a fan of folders.
 * - A peacock first lifts the closed train, then the muscles at its root pull the outer feathers down on both sides; skin between
 *   the feathers draws the next ones along. So the fan is a chain of springs, and the opening runs from the rim to the middle.
 * - Open, it rattles: the feathers shake about 25 times a second while the eyes on them seem to stand still (Dakin 2016).
 *   Here eight times slower, 10 frames a beat.
 * - Paper dots from a hole punch have almost no weight: after a moment they sink at one speed, turning over and over.
 */
export const FEATHERS = 13;
const HALF_OPEN = 1.7; // radians from the middle to the outermost feather
export const SHOW = { stop: 62, lift: 70, open: 88, look: 168, answer: 206 };
const REST = 0.035; // what is left between two feathers of the closed fan
const fan = simulate(400, range(FEATHERS * 2).map((i) => (i < FEATHERS ? (i - (FEATHERS - 1) / 2) * REST : 0)), (s, time, dt) => {
  const spread = mix(REST, (2 * HALF_OPEN) / (FEATHERS - 1), ramp(time, SHOW.open, SHOW.open + 4));
  for (let i = 0; i < FEATHERS; i++) {
    const isEnd = i === 0 || i === FEATHERS - 1;
    const target = (i - (FEATHERS - 1) / 2) * spread;
    const [left, right] = [i > 0 ? s[i - 1] + spread : s[i], i < FEATHERS - 1 ? s[i + 1] - spread : s[i]];
    s[FEATHERS + i] += ((isEnd ? 0.05 : 0.004) * (target - s[i]) + 0.09 * (left + right - 2 * s[i]) - 0.16 * s[FEATHERS + i]) * dt;
  }
  for (let i = 0; i < FEATHERS; i++) s[i] += s[FEATHERS + i] * dt;
});
const rattleOf = (t: number) => ramp(t, SHOW.open + 34, SHOW.open + 54) * (1 - 0.75 * ramp(t, SHOW.answer + 30, SHOW.answer + 60));
/** Angle of feather `i` in radians, 0 = upright; `delay` lets the big fan follow the bird. */
export const featherAt = (i: number, t: number, delay = 0) => stateAt(fan, i, t - delay) + Math.sin((t / 10) * 6.283 + i * 1.9) * 0.012 * rattleOf(t - delay);
/** The sheets in the folders shake against the beat while the eyes stand still. */
export const sheetShake = (i: number, t: number, delay = 0) => Math.sin((t / 10) * 6.283 + i * 1.9 + 2.2) * rattleOf(t - delay);
export const openAt = (t: number) => stateAt(fan, FEATHERS - 1, t) / HALF_OPEN;
/** The closed train lies behind the bird like a coat tail and is lifted; radians from upright, with a small swing at the top. */
export const trainAt = (t: number) => mix(-1.86, 0, EASE.inOut(ramp(t, SHOW.lift, SHOW.lift + 20))) + swing(t - SHOW.lift - 20, 0.07, 0.4, 0.14);

/** It walks in, eight steps; the head stands still in the air and then jerks forward, as with all birds. */
const STEP = 11;
export const walkAt = (t: number, from: number, to: number) => {
  const q = EASE.inOut(ramp(t, 6, SHOW.stop));
  const x = mix(from, to, q);
  const phase = (x - from) / STEP; // steps
  const beat = phase % 1;
  const isWalking = q > 0 && q < 1;
  const leg = (late: number) => { const p = (phase / 2 + late) % 1; return p < 0.5 ? { x: mix(9, -9, p * 2), up: 0 } : { x: mix(-9, 9, EASE.inOut((p - 0.5) * 2)), up: Math.sin((p - 0.5) * 2 * Math.PI) * 8 }; };
  const still = { x: 0, up: 0 };
  const calm = 1 - ramp(q, 0.94, 1);
  const legs = [leg(0), leg(0.5)].map((l, i) => (isWalking ? { x: l.x * calm + (i ? 5 : -4) * (1 - calm), up: l.up * calm } : { ...still, x: q === 0 ? 0 : i ? 5 : -4 }));
  const nod = isWalking ? (beat < 0.6 ? mix(4, -5, beat / 0.6) : mix(-5, 4, EASE.out((beat - 0.6) / 0.4))) * calm : 0;
  return { x, legs, nod, bob: isWalking ? Math.abs(Math.sin(phase * Math.PI)) * 1.8 * calm : 0 };
};
/** The hen picks up paper dots, does not look, then does, and answers with a small fan of her own. */
export const henAt = (t: number) => {
  const every = 38;
  const age = (t + 12) % every;
  const peck = t < SHOW.look - 8 ? Math.max(0, Math.sin(ramp(age, 4, 14) * Math.PI)) + 0.6 * Math.max(0, Math.sin(ramp(age, 14, 22) * Math.PI)) : 0;
  const look = EASE.outBack(ramp(t, SHOW.look, SHOW.look + 12));
  const answer = Math.max(0, t - SHOW.answer);
  const open = 1 - Math.exp(-answer * 0.13) * (Math.cos(answer * 0.3) + 0.4 * Math.sin(answer * 0.3));
  return { peck, look, open: answer > 0 ? open : 0, hop: answer > 0 ? Math.abs(Math.sin(answer * 0.24)) * 9 * Math.exp(-Math.floor((answer * 0.24) / Math.PI) * 0.6) : 0 };
};

/** The fountain in the park is a hole punch: every stroke of its lever throws up a bunch of dots. */
const STROKE = 26;
export const leverAt = (t: number) => { const age = t % STROKE; return age < 5 ? EASE.in(age / 5) : Math.exp(-(age - 5) / 3.5) - 0.12 * Math.sin((age - 5) * 0.8) * Math.exp(-(age - 5) / 6); };
const SINK = 1.5; // units per frame, the speed at which they fall in the end
const BRAKE = 0.085; // share of the speed that the air takes in every frame
export type Dot = { x: number; y: number; r: number; turn: number; tone: number };
export const dotsAt = (t: number, count: number, high: number): Dot[] => {
  const out: Dot[] = [];
  const life = 84;
  for (let shot = Math.floor(t / STROKE); shot >= 0 && t - shot * STROKE < life; shot--) {
    const age = t - shot * STROKE - 5;
    if (age < 0) continue;
    for (let i = 0; i < count; i++) {
      const key = shot * 100 + i;
      const [vx, vy] = [(pick(key, "dtx") - 0.5) * 5.4, mix(0.72, 1, pick(key, "dty")) * high];
      const gone = (1 - Math.exp(-BRAKE * age)) / BRAKE;
      const y = (vy + SINK) * gone - SINK * age;
      const x = vx * gone + Math.sin(age * 0.18 + key) * 1.6 * Math.min(1, age / 20);
      if (y > -26) out.push({ x, y: -y, r: 1.9, turn: age * 0.4 + key, tone: i % 4 });
    }
  }
  return out;
};
/** Dots thrown up round the object when the big fan snaps open; they come down and lie at its foot. */
export const partyAt = (age: number, count: number, room: number): Dot[] => range(count).flatMap((i) => {
  if (age < 0) return [];
  const angle = mix(-1.5, 1.5, pick(i, "pta"));
  const force = mix(9, 19, pick(i, "ptf"));
  const late = pick(i, "ptl") * 8;
  const a = age - late;
  if (a < 0) return [];
  const gone = (1 - Math.exp(-0.1 * a)) / 0.1;
  const side = Math.sin(angle) * force * gone;
  const from = 100 - Math.cos(angle) * 40;
  const up = Math.min(from + room * 0.5, Math.cos(angle) * force * gone);
  const sink = mix(1.2, 1.9, pick(i, "pts"));
  const y = from - up + sink * Math.max(0, a - 9);
  const floor = mix(188, 203, pick(i, "ptg"));
  const lies = y > floor;
  return [{ x: 100 + Math.sin(angle) * 50 + side + (lies ? 0 : Math.sin(a * 0.17 + i) * 3), y: Math.min(y, floor), r: 2.4, turn: lies ? 1.2 : a * 0.35 + i, tone: i % 4 }];
}).filter((d) => d.x > -78 && d.x < 278);
