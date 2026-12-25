import { soft } from "./calm";
import { curveAt } from "./physics";

/**
 * A beam scale weighs salary against costs, in real time. The beam (0.40 kg) turns on a knife edge that lies 40 mm over
 * its centre of mass: so it finds an angle of rest, tan = (right - left) x arm / (beam x 40 mm), 4 degrees for 7.5 g. A
 * pin stops it at 13 degrees, softly. Everything is filmed at half speed and every load is set down gently: its weight
 * comes onto the pan within 18 frames. An oil damper in the box lets the beam swing over once and no more. The pans
 * always hang straight down, as pendulums of 160 mm.
 */
export const END = 470;
export type Load = { at: number; side: -1 | 1; kg: number; what: "salary" | "house" | "bag" | "ticket" | "coin" | "jar"; x: number; w: number; h: number; fall: number };
export const LOADS: Load[] = [
  { at: 30, side: -1, kg: 0.2, what: "salary", x: -3, w: 26, h: 13, fall: 0.06 }, { at: 78, side: 1, kg: 0.06, what: "house", x: -13.5, w: 15, h: 17, fall: 0.05 }, { at: 112, side: 1, kg: 0.06, what: "bag", x: 2, w: 13, h: 16, fall: 0.05 }, { at: 146, side: 1, kg: 0.045, what: "ticket", x: 14.6, w: 11, h: 12, fall: 0.05 },
  { at: 196, side: -1, kg: 0.0075, what: "coin", x: 15, w: 10, h: 2.8, fall: 0.12 }, { at: 206, side: -1, kg: 0.0075, what: "coin", x: 14.4, w: 10, h: 2.8, fall: 0.12 }, { at: 216, side: -1, kg: 0.0075, what: "coin", x: 15.4, w: 10, h: 2.8, fall: 0.12 }, { at: 262, side: 1, kg: 0.0575, what: "jar", x: -6, w: 14, h: 15, fall: 0.03 },
];
export const DROP = 26; // frames in which a load comes down
const EASED = 18; // frames in which its weight passes from the hand to the pan
const SLOW = 0.5; // the film runs at half speed
const [G, ARM, BEAM, DEEP, STOP] = [9.81, 0.15, 0.4, 0.04, (13 * Math.PI) / 180];
const PAN = 0.05; // kg
const run = (() => {
  const beam: number[] = [];
  const pans: [number, number][] = [];

  let [a, w] = [0, 0];
  const p = [0, 0];
  const v = [0, 0];
  const dt = (SLOW * 1) / 30 / 40;
  for (let f = 0; f <= END; f++) {
    beam.push(a); pans.push([p[0], p[1]]);
    for (let s = 0; s < 40; s++) {
      const [L, R] = [-1, 1].map((side) => LOADS.reduce((m, q) => (q.side === side ? m + q.kg * soft(f + s / 40, q.at - 2, q.at + EASED) : m), PAN));
      const I = 0.005 + (L + R) * ARM * ARM;
      const near = Math.max(0, Math.abs(a) / STOP - 0.45) / 0.55; // felt on the pins: it brakes before they touch
      const acc = ((R - L) * G * ARM * Math.cos(a) - BEAM * DEEP * G * Math.sin(a) - (0.07 + (a * w > 0 ? 1.2 * near * near : 0)) * w) / I;
      w += acc * dt; a += w * dt;
      if (Math.abs(a) > STOP) { a = Math.sign(a) * STOP; w = 0; }
      // the ends of the beam move sideways a little and push the pans
      for (const i of [0, 1]) { const push = -(i ? 1 : -1) * ARM * (Math.cos(a) * w * w + Math.sin(a) * acc); v[i] += (-(G / 0.16) * Math.sin(p[i]) - 1.2 * v[i] - push / 0.16) * dt; p[i] += v[i] * dt; }
    }
  }
  return { beam, pans };
})();
/** Angle of the beam in degrees, positive = right side down; it never lies quite still. */
export const beamAt = (t: number) => (curveAt((i) => run.beam[i], END + 1, t) * 180) / Math.PI + 0.22 * Math.sin(t / 16) * (1 - soft(t, 12, 28) + soft(t, 380, 410));
export const panAt = (side: 0 | 1, t: number) => (curveAt((i) => run.pans[i][side], END + 1, t) * 180) / Math.PI;
/** How high a load still is over its pan, and how much of it is there; null before it comes. */
export const loadAt = (l: Load, t: number) => { const q = t - l.at; return q <= -DROP ? null : { high: 40 * (1 - soft(q, -DROP, 0)), shown: soft(q, -DROP, 14 - DROP) }; };
export const isLevel = (t: number) => t > 392;
