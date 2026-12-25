import { soft } from "./calm";

/**
 * A small music box movement. The tune ("Alle meine Entchen", an old children's song, free of rights) is stored as pins
 * on a cylinder that turns once in 420 frames. Each pin slides under the tip of its steel tooth for 18 frames, lifts it
 * slowly and lets it go: only then the note sounds. A spring drum drives it, a fan in the air keeps the speed even.
 */
export const TURN = 420; // frames for one turn = one tune of 40 beats
export const PLAY = 34; // frame at which the wire frees the fan
const BEAT = TURN / 40;
const TOUCH = 18; // frames a pin is under the tip before it lets go
const DOWN = 7; // frames in which the tip comes down again
export const LIFT = 1.7; // how far a tip is lifted
export const LANES = 18;

export type Pin = { lane: number; at: number; tune: boolean };

const buildPins = (): Pin[] => {
  // lane of each melody note: c''' = 10 … a''' = 15; [lane, length in beats]
  const tune: [number, number][] = [[10, 1], [11, 1], [12, 1], [13, 1], [14, 2], [14, 2], [15, 1], [15, 1], [15, 1], [15, 1], [14, 4], [15, 1], [15, 1], [15, 1], [15, 1], [14, 4], [13, 1], [13, 1], [13, 1], [13, 1], [12, 2], [12, 2], [11, 1], [11, 1], [11, 1], [11, 1], [10, 4]];
  const pins: Pin[] = [];
  let beat = 0;
  for (const [lane, len] of tune) { pins.push({ lane, at: beat * BEAT, tune: true }); beat += len; }
  pins[8].at += 1; // one pin is a little bent: its note comes a frame late, every turn
  // second voice: root on the first beat of a bar, third and fifth on the third (C C F C F C G C G C)
  const chords: Record<string, [number, number, number]> = { C: [3, 5, 7], F: [0, 6, 8], G: [1, 4, 9] };
  [..."CCFCFCGCGC"].forEach((name, bar) => { const [root, third, fifth] = chords[name]; pins.push({ lane: root, at: bar * 4 * BEAT, tune: false }, { lane: third, at: (bar * 4 + 2) * BEAT, tune: false }, { lane: fifth, at: (bar * 4 + 2) * BEAT, tune: false }); });
  return pins;
};
export const PINS = buildPins();

/** Tune time: the works speed up against the air brake with a time constant of 7 frames. */
export const tuneAt = (t: number) => { const q = Math.max(0, t - PLAY); return q - 7 * (1 - Math.exp(-q / 7)); };
const wrap = (v: number) => ((v % TURN) + TURN) % TURN;

/** Angle of a pin in degrees: 0 = where it lets the tip go, growing over the top to the back. */
export const pinAngle = (pin: Pin, s: number) => { const a = (wrap(s - pin.at) / TURN) * 360; return a > 300 ? a - 360 : a; };

/** One tooth: how far its tip is up, and how strongly it still rings (0 as soon as the next pin touches it). */
export const toothAt = (lane: number, s: number) => {
  let lift = 0;
  let ring = 0;
  for (const pin of PINS) {
    if (pin.lane !== lane) continue;
    const before = wrap(pin.at - s);
    if (before > 0 && before <= TOUCH) { const x = 1 - before / TOUCH; lift = Math.max(lift, LIFT * soft(x, 0, 1)); }
    const after = wrap(s - pin.at);
    if (s < pin.at) continue;
    if (after < DOWN) lift = Math.max(lift, LIFT * (1 - soft(after, 0, DOWN)));
    if (after < 44) ring = Math.max(ring, soft(after, 1, 9) * (1 - soft(after, 9, 44)));
  }
  return { lift, ring: ring * (1 - lift / LIFT) };
};

/** Melody notes in the air: lane and age in frames. */
export const notesAt = (s: number, life: number) => PINS.filter((p) => p.tune && s >= p.at && wrap(s - p.at) < life).map((p) => ({ lane: p.lane, age: wrap(s - p.at), key: p.at }));
