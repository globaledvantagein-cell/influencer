import { soft } from "./calm";
import { minJerk } from "./objectStyle";
import { simulate, stateAt } from "./physics";
import { cruise } from "./softSteps";

/**
 * A certificate comes out of its tube. Paper that was rolled keeps its bend: it unrolls from its upper edge on, the last turns spring open by
 * themselves and the lower edge stays a little up. Then a ribbon, a gold wafer and the seal. Ticks of the story, lengths in units (A4 = 100 x 141).
 */
export const PAGE = { w: 100, h: 141 };
export const PULL = 8;
export const PLACE = 34;
const UNROLL = 48;
const OPEN = 88;
export const UNROLLED = 104; // flat but for its lower edge
export const RIBBON = 104;
export const WAFER = 122;
const STAMP = 136;
export const TOUCH = 160;
export const AWAY = 176;
export const REST = 200;

/** Roll half out of the tube ... : 0 = inside, 1 = out. */
export const pullAt = (t: number) => soft(t, PULL, PLACE);
/** The free edge of the paper lies on the roll until it starts to run. */
export const edgeAt = (t: number) => 1 - soft(t, UNROLL - 6, UNROLL + 2);
/** Roll and tube go to their places: 0 = where it was pulled out, 1 = at the head of the pad. */
export const placeAt = (t: number) => soft(t, PLACE - 1, UNROLL + 3);

const CORE = 2.8; // radius of the innermost turn
const LAYER = 0.68; // room one turn takes
const LAST = 18; // this much springs open by itself
const radiusOf = (left: number) => Math.sqrt(CORE * CORE + (Math.max(0, left) * LAYER) / Math.PI);
export const ROLL_R = radiusOf(PAGE.h);
const N = 96;
export type Bend = { y: number; z: number; angle: number }[];
/** The page from its upper edge (0) to its lower one: place and slope of N + 1 points; y runs towards us from 0 to -141. */
export const pageAt = (t: number): Bend => {
  const flat = (PAGE.h - LAST) * cruise(t, UNROLL, OPEN + 2, 12);
  const s = Math.max(0, t - OPEN);
  const memory = 0.02 * (1 + 0.16 * Math.sin(t / 21) + 0.08 * Math.sin(t / 13)); // a draught lifts the lower edge a little, for ever
  const bent = memory + (1 - memory) * (1 + 0.42 * s) * Math.exp(-0.42 * s);
  const out: Bend = [{ y: 0, z: 0, angle: 0 }];
  const ds = PAGE.h / N;
  for (let i = 0; i < N; i++) {
    const last = out[i];
    const way = (i + 0.5) * ds;
    const inRoll = Math.min(1, Math.max(0, (way - flat) / ds + 0.5));
    const angle = last.angle + (inRoll * bent * ds) / radiusOf(PAGE.h - way);
    const middle = (last.angle + angle) / 2;
    out.push({ y: last.y - Math.cos(middle) * ds, z: last.z + Math.sin(middle) * ds, angle });
  }
  return out;
};
/** A thing that sinks onto the paper on its own cushion of air: height over it. */
const sink = simulate(50, [20, 0], (s, _time, dt) => { s[1] += (-0.17 - (0.1 + 1.6 / (s[0] + 0.7)) * s[1]) * dt; s[0] = Math.max(0, s[0] + s[1] * dt); });
export const ribbonAt = (t: number) => ({ grown: soft(t, RIBBON, RIBBON + 9), high: stateAt(sink, 0, t - RIBBON) });
export const waferAt = (t: number) => ({ grown: soft(t, WAFER, WAFER + 9), high: 0.8 * stateAt(sink, 0, t - WAFER) });

/** Seal stamp: a hand is a soft spring that leads, the stamp follows with its weight; gold foil and paper push back. */
const HAND: [number, number][] = [[STAMP, 0], [STAMP + 12, 34], [STAMP + 18, 30], [TOUCH + 1, -4], [TOUCH + 11, -4], [AWAY + 6, 30], [AWAY + 12, 32], [REST, 0]];
const through = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * minJerk((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1];
};
const run = simulate(REST + 20 - STAMP, [0, 0], (s, time, dt) => {
  let force = 0.62 * (through(HAND, STAMP + time) - s[0]) - 1.5 * s[1];
  if (s[0] < 0) force += -5 * s[0] - 1.4 * s[1];
  s[1] += force * dt;
  s[0] += s[1] * dt;
});
export const stampAt = (t: number) => ({ high: Math.max(-0.4, stateAt(run, 0, t - STAMP)), over: soft(t, STAMP + 3, STAMP + 18) - soft(t, AWAY + 2, REST - 6) });
/** The relief is there once the stamp has pressed; it stands on it at that moment. */
export const reliefAt = (t: number) => soft(t, TOUCH - 1, TOUCH + 6);
/** Light runs over the gold now and then. */
export const gleamAt = (t: number) => { const s = t - REST - 6; return s < 0 ? -1 : ((s % 150) / 34) * 2 - 1; };
