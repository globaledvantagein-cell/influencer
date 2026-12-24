import { mix, pick, ramp, range } from "../vfxTools";
import { springAt } from "./pack15Page";

/**
 * A mixing desk whose motor faders move by themselves, two loudspeakers and an equalizer as high as the page.
 *  - Every channel is one instrument with its own place in the spectrum, so a fader that goes up wakes up its own columns.
 *  - Band meters as in studios: up almost at once, down slowly (a tenth of the way per frame). The cap on top stays for a third of
 *    a second and then falls freely, faster and faster.
 *  - The needles are real VU meters: they need 300 ms to follow and swing over by one per cent or two.
 *  - 100 beats a minute: one in 18 frames, so nothing blinks quickly.
 */
export const BEAT = 18;
export const BANDS = 24;
export const CHANNELS = [
  { name: "ENGLISH", at: 34, to: 0.84, band: 1, wide: 3.2 },
  { name: "CV", at: 62, to: 0.72, band: 6, wide: 2.8 },
  { name: "SKILLS", at: 90, to: 0.92, band: 11, wide: 3 },
  { name: "GERMAN", at: 118, to: 0.62, band: 16, wide: 2.8 },
  { name: "COURAGE", at: 146, to: 0.88, band: 21, wide: 3.2 },
] as const;
export const MASTER_AT = 176;
/** A motor drives the fader: quick start, a small overshoot. */
export const faderAt = (i: number, t: number) => mix(0.06, CHANNELS[i].to, springAt(t - CHANNELS[i].at, 0.2, 0.17));
export const masterAt = (t: number) => mix(0.42, 0.95, springAt(t - MASTER_AT, 0.075, 0.075));

const hit = (t: number, every: number, late: number, decay: number) => { const age = (((t - late) % every) + every) % every; return Math.exp(-age / decay); };
/** Loudness of the five instruments: drum, bass line, chords, melody, cymbals. */
const playedAt = (i: number, t: number) => [
  0.34 + 0.66 * hit(t, BEAT, 0, 6),
  0.5 + 0.34 * hit(t, BEAT, BEAT / 2, 7) + 0.16 * Math.sin(t / 23),
  0.6 + 0.3 * hit(t, BEAT * 2, BEAT, 11) + 0.1 * Math.sin(t / 15),
  0.52 + 0.42 * hit(t, BEAT * 1.5, 4, 9),
  0.4 + 0.5 * hit(t, BEAT, BEAT / 2, 4),
][i];
const rawAt = (band: number, t: number) => {
  const sound = CHANNELS.reduce((sum, { band: middle, wide }, i) => sum + faderAt(i, t) * playedAt(i, t) * Math.exp(-(((band - middle) / wide) ** 2)), 0);
  const own = 0.86 + 0.2 * Math.sin(t / (5 + 6 * pick(band, "band")) + band * 2.1) * pick(band, "band-own");
  return Math.min(1, 0.05 + sound * own * (0.36 + 1.05 * masterAt(t)));
};
const LONGEST = 1500;
type Table = { level: Float32Array; peak: Float32Array; needle: Float32Array };
let table: Table | undefined;
const build = (): Table => {
  const made: Table = { level: new Float32Array(BANDS * LONGEST), peak: new Float32Array(BANDS * LONGEST), needle: new Float32Array(LONGEST) };
  const [held, fall] = [new Array<number>(BANDS).fill(0), new Array<number>(BANDS).fill(0)];
  let [needle, speed] = [0, 0];
  for (let t = 0; t < LONGEST; t++) {
    let sum = 0;
    for (let b = 0; b < BANDS; b++) {
      const [at, now, before] = [t * BANDS + b, rawAt(b, t), t ? made.level[(t - 1) * BANDS + b] : 0];
      const level = now > before ? mix(before, now, 0.6) : mix(before, now, 0.1);
      made.level[at] = level;
      sum += level / BANDS;
      const last = t ? made.peak[at - BANDS] : 0;
      if (level >= last) { made.peak[at] = level; held[b] = 0; fall[b] = 0; }
      else { held[b]++; if (held[b] > 10) fall[b] += 0.0011; made.peak[at] = Math.max(level, last - fall[b]); }
    }
    // needle: a spring with a natural frequency of 2.1 Hz, damped to 0.81
    speed += (0.194 * (Math.min(1.08, sum * 1.55) - needle) - 0.71 * speed); needle += speed;
    made.needle[t] = needle;
  }
  return made;
};
const tableAt = () => (table ??= build());
const row = (t: number) => Math.min(LONGEST - 1, Math.max(0, Math.round(t)));
export const levelsAt = (t: number) => range(BANDS).map((b) => ({ level: tableAt().level[row(t) * BANDS + b], peak: tableAt().peak[row(t) * BANDS + b] }));
export const needleAt = (t: number) => tableAt().needle[row(t)];
/** Way of the loudspeaker's cone, 1 = far out: it swings back past its middle after every beat of the drum. */
export const coneAt = (t: number) => { const age = (((t % BEAT) + BEAT) % BEAT); return faderAt(0, t) * masterAt(t) * 1.15 * Math.exp(-age / 5) * Math.cos(age * 0.75); };
/** Height of a thing that hops on the loudspeaker: thrown up by the beat, free fall, one small hop after it. */
export const hopAt = (t: number, seed: number) => {
  const age = ((t % BEAT) + BEAT) % BEAT;
  const up = 1.9 * faderAt(0, t) * masterAt(t) * mix(0.8, 1.1, pick(seed, "hop"));
  if (up < 0.6) return 0;
  const first = (2 * up) / 0.34;
  if (age < first) return up * age - 0.17 * age * age;
  const next = age - first;
  return Math.max(0, up * 0.38 * next - 0.17 * next * next);
};
/** The display: what the master is set to, in decibels. */
export const decibelsAt = (t: number) => Math.round(mix(-20, 6, ramp(masterAt(t), 0.42, 0.95)));
