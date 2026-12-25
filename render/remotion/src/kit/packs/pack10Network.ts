import { EASE } from "../motion";
import { mix, pick, ramp } from "../vfxTools";
import type { Page } from "./pack10Page";
import { settleIn, soft, wave } from "./softMotion";

/**
 * A telegraph line, in the units of pack10Page.ts.
 * - A wire of even weight hangs in a catenary; for a flat one the parabola 4 * sag * k * (1 - k) is the same curve. Freshly
 *   hung it is taut and sinks slowly into its curve.
 * - A bird that lands pulls its place down by a triangle (a load on a string), one that leaves lets it rise.
 * - The message is real Morse code: J .--- O --- B -... ; a dash is as long as three dots, the pause between signs one
 *   dot, between letters three.
 * - A pole is let down slowly and leans once, very little, before it stands.
 */
export type Spot = readonly [x: number, y: number];
export type Span = { from: Spot; to: Spot; sag: number; born: number; seed: number };
export type Pole = { x: number; foot: number; tall: number; born: number };
export type Bird = { span: number; k: number; lands: number; faces: 1 | -1; size: number };
export type Leg = { start: number; long: number }; // in frames of the message

export const START = 100; // the first sign leaves the village
const SPEED = { short: 10.5, long: 16.5 }; // units per tick: the message needs the same time on both pages
const EVERY = 168; // ticks from one message to the next
const DOT = 0.35; // ticks: slower signs would be longer than the way between two poles
const JOB = [[1, 3, 3, 3], [3, 3, 3], [3, 1, 1, 1]];
/** Dashes and gaps from the last sign to the first, as the line shows them behind one another; the rest of the way is empty. */
const signs = JOB.flatMap((letter, l) => letter.flatMap((sign, i) => [sign, i < letter.length - 1 ? 1 : l < JOB.length - 1 ? 3 : 0])).slice(0, -1).reverse().map((n) => n * DOT);
const TRAIN = signs.reduce((a, b) => a + b, 0);
/** The dash pattern of the message, and where it stands on a stretch of the line that begins `start` frames after the village. */
export const morseOf = (speed: number) => [...signs, EVERY - TRAIN].map((n) => (n * speed).toFixed(2)).join(" ");
export const offsetAt = (t: number, start: number, speed: number) => (start + TRAIN - (t - START)) * speed;
/** Places on the line are counted in frames the message needs to get there. This: frames since its head came by, negative = none has come yet. */
export const sincePassed = (t: number, at: number) => { const age = t - START - at; return age < 0 ? age : age % EVERY; };
/** How much of the message is just passing: 0..1. */
export const humAt = (t: number, at: number) => { const age = sincePassed(t, at); return age < 0 ? 0 : soft(age, 0, 14) * (1 - soft(age, TRAIN, TRAIN + 40)); };

export type Scene = {
  far: Pole[]; near: Pole[]; spans: Span[]; main: Span[]; birds: Bird[];
  legs: { spans: Leg[]; climb: Leg; main: Leg; down: Leg };
  speed: number; arm: number; low: number; box: Spot; village: Spot; horizon: number; ground: number;
};
const reach = (a: Spot, b: Spot, sag: number) => { const wide = Math.hypot(b[0] - a[0], b[1] - a[1]); return wide + (8 * sag * sag) / (3 * wide); };
const scenes: Record<string, Scene> = {};
export const sceneOf = (page: Page): Scene => (scenes[`${page.isShort}${page.k}${page.top}`] ??= build(page));
const build = (page: Page): Scene => {
  const { isShort } = page;
  const far: Pole[] = (isShort ? [[150, 372, 17], [104, 380, 28], [50, 395, 46], [-10, 422, 74]] : [[170, 322, 13], [76, 330, 21], [-60, 346, 36], [-196, 372, 60]]).map(([x, foot, tall], i) => ({ x, foot, tall, born: 10 + i * 7 }));
  const [left, right] = isShort ? [-65, 266] : [-306, 508];
  const arm = isShort ? Math.max(-22, page.y(-6)) : -26;
  const low = isShort ? 352 : 306;
  const foot = isShort ? 506 : 398;
  const near: Pole[] = [{ x: left, foot, tall: foot - arm + 14, born: 28 }, { x: right, foot: foot - 6, tall: foot - arm + 8, born: 38 }];
  const village: Spot = isShort ? [186, 369] : [262, 320];
  const tops: Spot[] = [[village[0] - 6, village[1] - 12], ...far.map((p): Spot => [p.x, p.foot - p.tall + 2]), [left + 12, low - 4]];
  const spans: Span[] = tops.slice(1).map((to, i) => ({ from: tops[i], to, sag: mix(2.5, isShort ? 11 : 9, i / 4), born: 38 + i * 6, seed: i }));
  // four wires from pole to pole behind the object; the lowest in the middle carries the message
  const sags = isShort ? [30, 38, 46, 54] : [44, 54, 64, 74];
  const main: Span[] = sags.map((sag, i) => ({ from: [left + [-13, -5, 9, 17][i], arm - 6], to: [right + [-17, -9, 5, 13][i], arm - 6], sag, born: 66 + i * 4, seed: 8 + i }));
  const birds: Bird[] = (isShort
    ? [[3, 0.085, 70], [3, 0.2, 77], [1, 0.36, 74], [2, 0.76, 72], [3, 0.88, 80], [0, 0.64, 83]]
    : [[3, 0.12, 70], [3, 0.16, 75], [3, 0.27, 72], [1, 0.33, 79], [0, 0.39, 82], [2, 0.63, 71], [3, 0.72, 77], [3, 0.76, 81], [1, 0.86, 74]]
  ).map(([span, k, lands], i) => ({ span, k, lands: lands + 18, faces: pick(i, "nwFace") > 0.45 ? 1 : -1, size: mix(0.92, 1.12, pick(i, "nwSize")) }));
  const box: Spot = isShort ? [212, 500] : [446, 392];
  let start = 0;
  const speed = isShort ? SPEED.short : SPEED.long;
  const leg = (way: number): Leg => { const long = way / speed; const l = { start, long }; start += long; return l; };
  const legs = {
    spans: spans.map((s) => leg(reach(s.from, s.to, s.sag))),
    climb: leg(low - arm + 2),
    main: leg(reach(main[2].from, main[2].to, main[2].sag)),
    down: leg(foot - 34 - arm + (right - box[0] - 20)),
  };
  return { far, near, spans, main, birds, legs, speed, arm, low, box, village, horizon: isShort ? 373 : 322, ground: foot };
};

/** Lean of a pole in degrees when it touches the ground, how far it still has to come down, and how much of it is seen. */
export const plantedAt = (age: number, tall: number) => ({ lift: (1 - soft(age, 0, 32)) * Math.min(40, tall * 0.8), lean: (120 / (tall + 40)) * 0.9 * wave(age - 24, 46, 16), seen: soft(age, 0, 16) });
/** The message makes a bird hop: up for more than a second with calm wing beats, then it sits again. */
const HOP = 42;
export const hopAt = (age: number) => (age <= 0 || age >= HOP ? 0 : Math.sin((Math.PI * age) / HOP) ** 2);

export const placeOn = (scene: Scene, bird: Bird) => scene.legs.main.start + bird.k * scene.legs.main.long;
/** Height of a wire below the straight line between its ends. */
export const dropAt = (span: Span, k: number, t: number, loads: { k: number; pull: number }[] = []) => {
  const age = t - span.born;
  const swing = 0.45 + 0.55 * settleIn(age, 74);
  const wind = 1 + 0.045 * Math.sin(t * 0.055 + span.seed * 0.7);
  return 4 * span.sag * k * (1 - k) * swing * wind + loads.reduce((sum, l) => sum + l.pull * Math.min(k / l.k, (1 - k) / (1 - l.k)), 0);
};
export const pointOn = (span: Span, k: number, t: number, loads?: { k: number; pull: number }[]): Spot => [mix(span.from[0], span.to[0], k) + Math.sin(t * 0.055 + span.seed) * 0.6 * Math.sin(Math.PI * k), mix(span.from[1], span.to[1], k) + dropAt(span, k, t, loads)];
/** What the birds of one wire weigh on it. */
export const loadsOf = (scene: Scene, wire: number, t: number) => scene.birds.filter((b) => b.span === wire).map((b) => {
  const hop = sincePassed(t, placeOn(scene, b));
  const isUp = soft(hop, 2, 18) * (1 - soft(hop, HOP - 8, HOP + 26));
  return { k: b.k, pull: 2.2 * settleIn(t - b.lands + 4, 48) * (1 - isUp) };
});
export const FLIES = 60; // ticks from the edge of the page to the wire
/** Way of a bird from outside the page to its place: a glide that levels out, and brakes with spread wings. */
export const flightAt = (bird: Bird, i: number, t: number) => {
  const age = t - bird.lands;
  const left = 1 - EASE.out(ramp(age, -FLIES, 0));
  const side = bird.k < 0.5 ? -1 : 1;
  // `open` = wings and body as in flight, 0 = it sits
  return { open: 1 - soft(age, -14, 8), dx: side * left * mix(150, 240, pick(i, "nwFar")), dy: -left * mix(26, 70, pick(i, "nwHigh")) + Math.sin(left * Math.PI) * 26, beat: Math.sin(age * mix(0.42, 0.52, pick(i, "nwBeat"))) };
};
