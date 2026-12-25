import { mix, pick, ramp, range } from "../vfxTools";
import { type Page, springAt } from "./pack15Page";
import { inOut, soft } from "./packTiming";

/**
 * A pipe organ that plays by itself.
 *  - Lengths: a pipe an octave higher is half as long. Widths: Toepfer's normal scale, half as wide only 17 semitones higher,
 *    so width ~ length^(12/17).
 *  - C side and C sharp side: whole tones to the left, the ones between to the right, as in most organs.
 *  - In an open pipe the air swings most at both ends and stands still in the middle (`waveOf`); slowed down to 2.5 per second.
 *  - Wind: two wedge bellows take turns, one sinks under its weights at an even speed while the other is lifted.
 *  - Music: "Nun danket alle Gott" (Johann Crueger, 1647), four voices. The pedal has the bass.
 */
export const STOPS = [
  { name: ["Prinzipal", "8'"], at: 46 },
  { name: ["Mixtur", "4 f."], at: 80 },
  { name: ["Trompete", "8'"], at: 114 },
  { name: ["Zimbel-", "stern"], at: 148 },
  { name: ["Tremu-", "lant"], at: 182 },
  { name: ["Gedackt", "16'"], at: Infinity },
] as const;
/** How far a knob is out: it slides on felt. */
export const pulledAt = (i: number, t: number) => springAt(t - STOPS[i].at, 0.2);

/* ---------------------------------------------------------------- pipes */
export type Pipe = { x: number; w: number; foot: number; long: number; rank: 0 | 1; late: number; midi: number };
const LOWEST = 43;
const widthOf = (long: number) => 17 * (long / 175) ** (12 / 17);
export const BASE = 189; // the pipes stand here, on the board of the object
export const CROWN = 17; // room for the carved crowns over the towers
/** All pipes for a page: a tower at each edge, and a field between them that is highest in the middle, behind the object. */
export const pipesOf = ({ board }: Page): Pipe[] => {
  const half = (board.right - board.left) / 2;
  const top = Math.max(board.top + CROWN, -46 + CROWN);
  const sides = [-1, 1].flatMap((side) => {
    const pipes: Omit<Pipe, "midi">[] = [];
    // tower of five, the longest in its middle
    const longs = [128, 152, 175, 152, 128].map((v) => v * ((BASE - 27 - top) / 175));
    const wide = longs.reduce((sum, v) => sum + widthOf(v) + 0.8, 0);
    let at = half - wide - 1;
    longs.forEach((long, i) => { const w = widthOf(long); pipes.push({ x: 100 + side * (at + w / 2), w, foot: 23 + 4.5 * Math.abs(i - 2), long, rank: 0, late: Math.abs(i - 2) * 3 }); at += w + 0.8; });
    // the field, from the tower to the middle
    let far = half - wide - 5;
    for (let i = 0; far > 5 && i < 40; i++) {
      const s = far / Math.max(60, half - wide);
      const long = mix(BASE - 20 - Math.max(top - 6, -18), 78, Math.sin(Math.min(1, s) * Math.PI * 0.5) ** 1.4);
      const w = widthOf(long) * 0.94;
      pipes.push({ x: 100 + side * (far - w / 2), w, foot: 20 + 9 * s, long, rank: 1, late: 12 * (1 - s) });
      far -= w + 0.8;
    }
    return pipes.sort((a, b) => b.long - a.long).map((pipe, i) => ({ ...pipe, midi: LOWEST + 2 * i + (side > 0 ? 1 : 0) }));
  });
  return sides;
};
/** The case round a tower: where its two posts and its crown are. */
export const towerOf = ({ board }: Page) => {
  const top = Math.max(board.top + CROWN, -46 + CROWN);
  const wide = [128, 152, 175, 152, 128].reduce((sum, v) => sum + widthOf(v * ((BASE - 27 - top) / 175)) + 0.8, 0);
  const half = (board.right - board.left) / 2;
  return { top, inner: half - wide - 3, outer: half };
};
/** Share of its length a pipe has: they grow up out of the wind chest, the long ones slower. */
export const risenAt = ({ rank, late, long }: Pipe, t: number) => springAt(t - STOPS[rank].at - 4 - late, 0.18 - long * 0.0003);

/* ---------------------------------------------------------------- music */
const BEAT = 26;
const FIRST = 62;
/** Bass, tenor, alto, soprano, and how many beats. */
const SONG: [number[], number][] = [
  [[48, 55, 64, 67], 1], [[48, 60, 64, 67], 1], [[53, 60, 65, 69], 1], [[53, 57, 65, 69], 1], [[48, 55, 64, 67], 2],
  [[45, 57, 60, 64], 1], [[53, 57, 60, 65], 1], [[52, 55, 60, 64], 1], [[43, 55, 59, 62], 1], [[45, 57, 60, 64], 1], [[43, 55, 59, 62], 1], [[48, 55, 60, 64], 2],
];
const ROUND = SONG.reduce((sum, [, beats]) => sum + beats, 0) * BEAT;
/** Sound of one note, 0 ... 1: the pipe needs a moment to speak, and to stop. `step` counts the chords. */
export const chordsAt = (t: number) => {
  if (t < FIRST) return [];
  const round = Math.floor((t - FIRST) / ROUND);
  let at = FIRST + round * ROUND;
  return [...SONG.map(([notes, beats]) => { const from = at; at += beats * BEAT; return { notes, from, to: at - 3 }; }), { notes: SONG[0][0], from: at, to: at + BEAT - 3 }].filter(({ from, to }) => t >= from && t < to + 16).map((chord) => ({ ...chord, loud: soft(t, chord.from, chord.from + 11) * (1 - soft(t, chord.to, chord.to + 16)) }));
};
/** Which keys are down, 0 ... 1. */
export const keysAt = (t: number) => {
  const down = new Map<number, number>();
  for (const { notes, from, to } of chordsAt(t)) for (const note of notes) down.set(note, Math.max(down.get(note) ?? 0, soft(t, from - 1, from + 7) * (1 - soft(t, to - 2, to + 7))));
  return down;
};
/** How loud every pipe is. The mixture adds the octave and the twelfth, a real mixture does the same with small pipes. */
export const loudAt = (pipes: Pipe[], t: number) => {
  const voices = new Map<number, number>();
  const mixture = soft(t, STOPS[1].at + 12, STOPS[1].at + 40);
  for (const { notes, loud } of chordsAt(t)) for (const note of notes) for (const add of mixture > 0 ? [0, 12, 19] : [0]) voices.set(note + add, Math.max(voices.get(note + add) ?? 0, add ? loud * mixture : loud));
  const shake = 1 - 0.28 * soft(t, STOPS[4].at, STOPS[4].at + 40) * (0.5 + 0.5 * Math.sin(t * 0.24)); // the tremulant, slowed down for the eye
  return pipes.map((pipe) => (voices.get(pipe.midi) ?? 0) * ramp(risenAt(pipe, t), 0.92, 0.99) * shake);
};

/* ---------------------------------------------------------------- wind */
const STROKE = 90;
/** Opening of the two bellows, 0 ... 1: both are filled first, then they take turns. */
export const bellowsAt = (t: number, i: 0 | 1) => {
  const from = 62 + (i ? STROKE / 2 : 0);
  if (t < from) return soft(t, 10 + i * 9, 60 + i * 9);
  // down for two thirds of the time (the weights), up again in one third (a rope pulls)
  const phase = ((t - from) / STROKE) % 1;
  return 1 - 0.8 * soft(phase, 0, 0.62) * (1 - soft(phase, 0.62, 1));
};
/** Turn of the star with its bells: the wind wheel starts slowly against its friction. Degrees. */
export const starTurnAt = (t: number) => { const age = Math.max(0, t - STOPS[3].at - 10); return 3 * (age - 26 * (1 - Math.exp(-age / 26))); };
/** Old dust that the first wind blows out of the pipes; it sinks slowly. */
export const dustAt = (pipes: Pipe[], t: number) => pipes.flatMap((pipe, n) => range(2).flatMap((i) => {
  const age = t - STOPS[pipe.rank].at - 12 - pipe.late - 5 * pick(n * 2 + i, "dust-late");
  if (age < 0 || age > 90) return [];
  const out = 1 - Math.exp(-age / 13);
  return [{ x: pipe.x + (pick(n * 2 + i, "dust-x") - 0.5) * 22 * out + 1.4 * Math.sin(age / 13 + n), y: BASE - pipe.foot - pipe.long - 9 * out * pick(n + i * 50, "dust-up") + 0.2 * age, r: mix(0.7, 1.7, pick(n * 2 + i, "dust-r")) * inOut(age, 90, 14, 50) }];
}));
