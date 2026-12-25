import { mix, pick, ramp, range } from "../vfxTools";
import { springAt } from "./pack15Page";
import { hump, soft } from "./packTiming";

/**
 * A mixing desk whose motor faders move by themselves, two loudspeakers and an equalizer as high as the page.
 *  - Every channel is one instrument with its own place in the spectrum, so a fader that goes up wakes up its own columns.
 *  - Band meters as in studios, but calmer: up in a few ticks, down slowly. The cap on top stays for a moment and then sinks.
 *  - The needles are real VU meters: they need 300 ms to follow.
 *  - 64 beats a minute: one in 28 ticks, so everything swells and nothing blinks.
 */
export const BEAT = 28;
export const BANDS = 24;
export const CHANNELS = [
  { name: "ENGLISH", at: 34, to: 0.84, band: 1, wide: 3.2 },
  { name: "CV", at: 62, to: 0.72, band: 6, wide: 2.8 },
  { name: "SKILLS", at: 90, to: 0.92, band: 11, wide: 3 },
  { name: "GERMAN", at: 118, to: 0.62, band: 16, wide: 2.8 },
  { name: "COURAGE", at: 146, to: 0.88, band: 21, wide: 3.2 },
] as const;
export const MASTER_AT = 176;
/** A motor drives the fader. */
export const faderAt = (i: number, t: number) => mix(0.06, CHANNELS[i].to, springAt(t - CHANNELS[i].at, 0.13));
export const masterAt = (t: number) => mix(0.42, 0.95, springAt(t - MASTER_AT, 0.08));

const hit = (t: number, every: number, late: number, decay: number) => { const age = (((t - late) % every) + every) % every; return soft(age, 0, 7) * Math.exp(-Math.max(0, age - 4) / decay) + (1 - soft(age, 0, 7)) * Math.exp(-(every - 4) / decay); };
/** Loudness of the five instruments: drum, bass line, chords, melody, cymbals. */
const playedAt = (i: number, t: number) => [
  0.34 + 0.66 * hit(t, BEAT, 0, 10),
  0.5 + 0.34 * hit(t, BEAT, BEAT / 2, 11) + 0.16 * Math.sin(t / 30),
  0.6 + 0.3 * hit(t, BEAT * 2, BEAT, 17) + 0.1 * Math.sin(t / 24),
  0.52 + 0.42 * hit(t, BEAT * 1.5, 4, 14),
  0.4 + 0.5 * hit(t, BEAT, BEAT / 2, 9),
][i];
const rawAt = (band: number, t: number) => {
  const sound = CHANNELS.reduce((sum, { band: middle, wide }, i) => sum + faderAt(i, t) * playedAt(i, t) * Math.exp(-(((band - middle) / wide) ** 2)), 0);
  const own = 0.86 + 0.2 * Math.sin(t / (11 + 10 * pick(band, "band")) + band * 2.1) * pick(band, "band-own");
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
      const level = now > before ? mix(before, now, 0.22) : mix(before, now, 0.08);
      made.level[at] = level;
      sum += level / BANDS;
      const last = t ? made.peak[at - BANDS] : 0;
      if (level >= last) { made.peak[at] = level; held[b] = 0; fall[b] = 0; }
      else { held[b]++; if (held[b] > 10) fall[b] += 0.0005; made.peak[at] = Math.max(level, last - fall[b]); }
    }
    // needle: a spring in oil
    speed += (0.05 * (Math.min(1.08, sum * 1.55) - needle) - 0.42 * speed); needle += speed;
    made.needle[t] = needle;
  }
  return made;
};
const tableAt = () => (table ??= build());
/** The tables have one entry for each tick; between two of them the value is in between, too. */
const lookUp = (list: Float32Array, t: number, wide: number, b: number) => { const at = Math.min(LONGEST - 1.001, Math.max(0, t)); const n = Math.floor(at); return mix(list[n * wide + b], list[(n + 1) * wide + b], at - n); };
export const levelsAt = (t: number) => range(BANDS).map((b) => ({ level: lookUp(tableAt().level, t, BANDS, b), peak: lookUp(tableAt().peak, t, BANDS, b) }));
export const needleAt = (t: number) => lookUp(tableAt().needle, t, 1, 0);
/** How far a beat has come, 0 to 1, quicker at its start. */
const beatAt = (t: number) => ((((t % BEAT) + BEAT) % BEAT) / BEAT) ** 0.75;
/** Way of the loudspeaker's cone, 1 = far out: it swells with every beat of the drum. */
export const coneAt = (t: number) => faderAt(0, t) * masterAt(t) * 1.15 * hump(beatAt(t), 1);
/** Height of a thing that is lifted by the loudspeaker with every beat and set down again. */
export const hopAt = (t: number, seed: number) => 4.4 * faderAt(0, t) * masterAt(t) * mix(0.8, 1.1, pick(seed, "hop")) * hump(beatAt(t - 1.5), 1);
/** The display: what the master is set to, in decibels. */
export const decibelsAt = (t: number) => Math.round(mix(-20, 6, ramp(masterAt(t), 0.42, 0.95)));
