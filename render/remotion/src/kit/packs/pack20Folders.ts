import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";
import { hump, soft, softStart } from "./packTiming";

/**
 * A peacock made of a ring binder, whose train is a fan of folders.
 * - A peacock first lifts the closed train, then the muscles at its root pull the outer feathers down on both sides; skin between
 *   the feathers draws the next ones along. So the fan is a chain of springs, and the opening runs from the rim to the middle.
 * - Open, it rattles: the feathers shake about 25 times a second while the eyes on them seem to stand still (Dakin 2016).
 *   Here it is film in slow motion: one long wave that wanders through the fan.
 * - Paper dots from a hole punch have almost no weight: after a moment they sink at one speed, turning over and over.
 */
export const FEATHERS = 13;
const HALF_OPEN = 1.7; // radians from the middle to the outermost feather
/** The whole show in slow motion. */
export const PACE = 0.9;
export const SHOW = { stop: 62, lift: 64, open: 92, look: 168, answer: 206 };
const REST = 0.035; // what is left between two feathers of the closed fan
const fan = simulate(400, range(FEATHERS * 2).map((i) => (i < FEATHERS ? (i - (FEATHERS - 1) / 2) * REST : 0)), (s, time, dt) => {
  const spread = mix(REST, (2 * HALF_OPEN) / (FEATHERS - 1), soft(time, SHOW.open - 4, SHOW.open + 26));
  for (let i = 0; i < FEATHERS; i++) {
    const isEnd = i === 0 || i === FEATHERS - 1;
    const target = (i - (FEATHERS - 1) / 2) * spread;
    const [left, right] = [i > 0 ? s[i - 1] + spread : s[i], i < FEATHERS - 1 ? s[i + 1] - spread : s[i]];
    s[FEATHERS + i] += ((isEnd ? 0.05 : 0.004) * (target - s[i]) + 0.09 * (left + right - 2 * s[i]) - 0.3 * s[FEATHERS + i]) * dt;
  }
  for (let i = 0; i < FEATHERS; i++) s[i] += s[FEATHERS + i] * dt;
});
const rattleOf = (t: number) => soft(t, SHOW.open + 34, SHOW.open + 64) * (1 - 0.6 * soft(t, SHOW.answer + 30, SHOW.answer + 60));
const waveOf = (i: number, t: number) => t * 0.14 - i * 0.55;
/** Angle of feather `i` in radians, 0 = upright; `delay` lets the big fan follow the bird. */
export const featherAt = (i: number, t: number, delay = 0) => stateAt(fan, i, t - delay) + Math.sin(waveOf(i, t)) * 0.013 * rattleOf(t - delay);
/** The sheets in the folders shake against the beat while the eyes stand still. */
export const sheetShake = (i: number, t: number, delay = 0) => Math.sin(waveOf(i, t) + 2.2) * rattleOf(t - delay);
export const openAt = (t: number) => stateAt(fan, FEATHERS - 1, t) / HALF_OPEN;
/** The closed train lies behind the bird like a coat tail and is lifted; radians from upright, with a small swing at the top. */
export const trainAt = (t: number) => mix(-1.86, 0, EASE.inOut(ramp(t, SHOW.lift, SHOW.lift + 34))) + swing(t - SHOW.lift - 30, 0.03, 0.16, 0.3);

/** It walks in with slow steps, a foot stands still on the ground; the head stays behind and then moves forward, as with all birds. */
const STEP = 18;
export const walkAt = (t: number, from: number, to: number) => {
  const q = EASE.inOut(ramp(t, 6, SHOW.stop));
  const x = mix(from, to, q);
  const phase = (x - from) / STEP; // steps
  const beat = phase % 1;
  const isWalking = q > 0 && q < 1;
  const leg = (late: number) => { const p = (phase / 2 + late) % 1; return p < 0.5 ? { x: mix(9, -9, p * 2), up: 0 } : { x: mix(-9, 9, EASE.inOut((p - 0.5) * 2)), up: Math.sin((p - 0.5) * 2 * Math.PI) * 8 }; };

  const calm = 1 - ramp(q, 0.94, 1);
  const legs = [leg(0), leg(0.5)].map((l, i) => (isWalking ? { x: l.x * calm + (i ? 5 : -4) * (1 - calm), up: l.up * calm } : { up: 0, x: q === 0 ? (i ? -9 : 9) : i ? 5 : -4 }));
  const nod = isWalking ? 3 * Math.cos((beat + 0.12 * Math.sin(beat * 2 * Math.PI)) * 2 * Math.PI) * calm * soft(q, 0, 0.1) : 0;
  return { x, legs, nod, bob: isWalking ? Math.sin(phase * Math.PI) ** 2 * 1.8 * calm : 0 };
};
/** The hen picks up paper dots, does not look, then does, and answers with a small fan of her own. */
export const henAt = (t: number) => {
  const every = 54;
  const age = (t + 16) % every;
  const peck = (hump(age - 4, 24) + 0.6 * hump(age - 26, 20)) * (1 - soft(t, SHOW.look - 16, SHOW.look));
  const look = soft(t, SHOW.look, SHOW.look + 26);
  const answer = Math.max(0, t - SHOW.answer);
  return { peck, look, open: 1 - Math.exp(-answer * 0.12) * (1 + answer * 0.12), hop: 8 * hump(answer - 4, 32) };
};

/** The fountain in the park is a hole punch: every stroke of its lever throws up a bunch of dots. */
const STROKE = 36;
const DOWN = 10; // the lever is down, the dots fly up
export const leverAt = (t: number) => { const age = t % STROKE; return soft(age, 0, DOWN) * (1 - soft(age, DOWN, 32)); };
const SINK = 1.5; // units per frame, the speed at which they fall in the end
const BRAKE = 0.085; // share of the speed that the air takes in every frame
export type Dot = { x: number; y: number; r: number; turn: number; tone: number };
export const dotsAt = (t: number, count: number, high: number): Dot[] => {
  const out: Dot[] = [];
  const life = 128;
  for (let shot = Math.floor(t / STROKE); shot >= 0 && t - shot * STROKE < life; shot--) {
    const age = t - shot * STROKE - DOWN * 0.8;
    if (age < 0) continue;
    for (let i = 0; i < count; i++) {
      const key = shot * 100 + i;
      const [vx, vy] = [(pick(key, "dtx") - 0.5) * 5.4, mix(0.72, 1, pick(key, "dty")) * high];
      const gone = (1 - Math.exp(-BRAKE * age)) / BRAKE;
      const y = (vy + SINK) * gone - SINK * age;
      const x = vx * gone + Math.sin(age * 0.18 + key) * 1.6 * Math.min(1, age / 20);
      if (y > -26) out.push({ x, y: -y, r: 1.9 * soft(age, 0, 5) * ramp(y, -26, -16) * (1 - ramp(age, life - DOWN - 12, life - DOWN)), turn: age * 0.26 + key, tone: i % 4 });
    }
  }
  return out;
};
/** Dots thrown up round the object when the big fan snaps open; they come down and lie at its foot. */
export const partyAt = (age: number, count: number, room: number): Dot[] => range(count).flatMap((i) => {
  if (age < 0) return [];
  const angle = mix(-1.5, 1.5, pick(i, "pta"));
  const reach = mix(90, 190, pick(i, "ptf"));
  const late = pick(i, "ptl") * 14;
  const a = age - late;
  if (a < 0) return [];
  const goneAt = (at: number) => reach * (1 - Math.exp(-0.062 * softStart(at, 6)));
  const from = 100 - Math.cos(angle) * 40;
  const sink = mix(1.1, 1.7, pick(i, "pts"));
  const high = from + room * 0.5; // it comes softly to the upper edge of the page and no further
  const heightAt = (at: number) => { const up = Math.cos(angle) * goneAt(at); return from - (up * high) / Math.hypot(up, high) + sink * softStart(at - 2, 18); };
  const floor = mix(188, 203, pick(i, "ptg"));
  // when it will be down: until then its turning and swaying come to rest
  let [air, down] = [18, 400];
  for (let n = 0; n < 12; n++) { const m = (air + down) / 2; if (heightAt(m) < floor) air = m; else down = m; }
  const rest = Math.max(0, down - a);
  return [{ x: 100 + Math.sin(angle) * (50 + goneAt(a)) + Math.sin(a * 0.13 + i) * 3 * soft(rest, 0, 18), y: Math.min(heightAt(a), floor), r: 2.4 * soft(a, 0, 7), turn: 1.2 + 0.24 * softStart(rest, 18), tone: i % 4 }];
}).filter((d) => d.x > -78 && d.x < 278);
