import data from "./waveBreakData.json";

/**
 * A sea wave runs up a beach and breaks over the foot of the object. Nobody drew its shape: water was computed as
 * 9 000 to 40 000 particles that cannot be pressed together (FLIP method, gravity, a sloping bed), started as one steep
 * swell with a trough behind it. On the gentle slope (1 : 11) the crest overtakes its foot, throws a jet that closes
 * round a tube of air, the jet digs in and throws up a second one, the water runs up the sand, stops and pours back.
 * That takes many minutes to compute, so the outlines of all frames are stored: waveBreakData.json. Also stored: 
 * where foam is made (where fast water meets slow) and how it drifts, and how the object floats up on the water.
 * Artboard units, y down; one frame = one frame.
 */
type P2 = [number, number];
const SET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const CODE = new Map([...SET].map((c, i) => [c, i]));
const ORIGIN = { line: [-420, -70], foam: [-420, -120] } as const;
const LINE_STEP = 0.25; // units per count
const FOAM_EVERY = 2; // frames between two stored places of a fleck of foam
export const FRAMES = data.frames.length;
const at = (s: string, i: number) => CODE.get(s[i]) ?? 0;

/** Points of one stored track: the first in full, then steps from each to the next. */
const read = (s: string, from: number, [x0, y0]: readonly [number, number], step: number): P2[] => {
  let [x, y] = [at(s, from) * 64 + at(s, from + 1), at(s, from + 2) * 64 + at(s, from + 3)];
  const out: P2[] = [[x0 + x * step, y0 + y * step]];
  for (let i = from + 4; i + 1 < s.length; i += 2) { x += at(s, i) - 32; y += at(s, i + 1) - 32; out.push([x0 + x * step, y0 + y * step]); }
  return out;
};
/** Outlines of the water in frame t; an outline inside another one is a tube of air. */
export const waterAt = (t: number) => { const s = data.frames[Math.min(FRAMES - 1, Math.max(0, Math.floor(t)))]; return s ? s.split(" ").map((loop) => read(loop, 0, ORIGIN.line, LINE_STEP)) : []; };

export type Fleck = { x: number; y: number; vx: number; age: number; id: number };
let tracks: { born: number; way: P2[] }[] | null = null;
/** All flecks of foam that float in frame t. */
export const foamAt = (t: number): Fleck[] => {
  tracks ??= data.foam.map((s) => ({ born: at(s, 0) * 64 + at(s, 1), way: read(s, 2, ORIGIN.foam, 1) }));
  const out: Fleck[] = [];
  tracks.forEach(({ born, way }, id) => {
    const age = Math.min(t, FRAMES - 1) - born;
    const k = age / FOAM_EVERY;
    if (age < 0 || k >= way.length - 1) return;
    const i = Math.floor(k);
    const [a, b] = [way[i], way[i + 1]];
    out.push({ x: a[0] + (b[0] - a[0]) * (k - i), y: a[1] + (b[1] - a[1]) * (k - i), vx: (b[0] - a[0]) / FOAM_EVERY, age: t - born, id });
  });
  return out;
};
/** How far the water lifts the object, and how it tips. */
export const floatAt = (t: number) => { const i = Math.min(FRAMES - 1, Math.max(0, Math.floor(t))); return { lift: data.lift[i], tilt: data.tilt[i] }; };

/** Height of the sand: under water 1 : 11, level under the object, then a dune. */
export const FOOT = 190;
export const sandAt = (x: number) => (x < 10 ? FOOT + (10 - x) * 0.09 : x < 175 ? FOOT : Math.max(118, FOOT - (x - 175) * 0.2));
