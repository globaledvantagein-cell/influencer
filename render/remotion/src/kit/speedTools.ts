/**
 * How fast time runs inside a scene (`"speed"` in cues.json): slow motion, speed ramp, bullet time, freeze frame.
 * A speed is written as a list of moments with the rate time has there (1 = normal, 0 = it stands). Between two moments
 * the rate changes along a soft S, so nothing ever changes its speed at once, and the story time is the exact area under
 * that curve: true in-between moments at every frame rate. All times are ticks of 1/30 s.
 */
export const SPEEDS = ["slowMotion", "speedRamp", "bulletTime", "freezeFrame"] as const;
export type SpeedName = (typeof SPEEDS)[number];
export const isSpeedName = (name: unknown): name is SpeedName => SPEEDS.some((known) => known === name);

export type RateKey = readonly [at: number, rate: number];
/** Story time at `t` for a list of rates: before the first moment time runs normally, after the last it keeps its rate. */
export const runAlong = (keys: readonly RateKey[], t: number): number => {
  const [first] = keys;
  if (!first || t <= first[0]) return t;
  let story = first[0];
  for (let i = 1; i < keys.length; i++) {
    const [[a, ra], [b, rb]] = [keys[i - 1], keys[i]];
    if (b <= a) continue;
    const p = Math.min(1, (t - a) / (b - a));
    story += (b - a) * (ra * p + (rb - ra) * (p ** 3 - p ** 4 / 2)); // the area under a smoothstep
    if (t <= b) return story;
  }
  const [end, rate] = keys[keys.length - 1];
  return story + (t - end) * rate;
};
/** The rate itself at `t`. */
export const rateAt = (keys: readonly RateKey[], t: number): number => runAlong(keys, t + 0.05) / 0.1 - runAlong(keys, t - 0.05) / 0.1;

/** 0 to 1 the way a dolly grip pushes: a soft start, an even middle, a longer soft stop. */
const PUSH: RateKey[] = [[0, 0], [0.32, 1], [0.52, 1], [1, 0]];
const PUSHED = runAlong(PUSH, 1);
export const feather = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : runAlong(PUSH, p) / PUSHED);

const SLOW = 0.4; // slow motion: 60 pictures a second played at 24
const RAMP_SLOW = 0.26;
const RAMP_MAX = 1.9; // faster than this the eye loses the object
const ALMOST_STILL = 0.035; // bullet time: smoke and drops still creep
type SpeedScene = { from: number; dur: number; at?: number }; // from = the object has arrived; at = the moment that matters

/** The rates of a named speed for a scene. `at` = where the slow part (or the stop) has its middle, in ticks. */
export const speedKeys = (name: SpeedName, { from, dur, at }: SpeedScene): RateKey[] => {
  const long = Math.max(20, dur - from);
  const soft = Math.min(20, long * 0.16); // a passage between two speeds: 0.67 s
  /** The middle of the slow part; `lead` = the share of the scene that is needed before it, so the way there is soft. */
  const inside = (share: number, lead = 0.3) => Math.min(from + long * 0.7, Math.max(from + long * lead, at ?? from + long * share));
  if (name === "slowMotion") return [[from, 1], [from + soft * 1.6, SLOW]];
  if (name === "freezeFrame") {
    const stop = inside(0.55);
    return [[Math.max(from, stop - soft * 1.8), 1], [stop, 0]];
  }
  if (name === "bulletTime") {
    const middle = inside(0.48, 0.44);
    const half = long * 0.24;
    return [[middle - half - soft, 1], [middle - half, ALMOST_STILL], [middle + half, ALMOST_STILL], [middle + half + soft * 1.4, 1]];
  }
  const middle = inside(0.52, 0.45);
  const half = long * 0.12;
  const lead = middle - half - from;
  const keys = (fast: number): RateKey[] => [
    [from, 1],
    [from + lead * 0.42, fast],
    [middle - half, RAMP_SLOW],
    [middle + half, RAMP_SLOW],
    [middle + half + soft * 1.4, fast],
    [Math.max(middle + half + soft * 1.4 + 1, dur - 2), fast],
  ];
  // the fast parts make up for the slow one, so the story ends where it would have ended anyway
  const [none, one] = [runAlong(keys(0), dur), runAlong(keys(1), dur)];
  return keys(Math.min(RAMP_MAX, Math.max(1, (dur - none) / Math.max(0.01, one - none))));
};

/** When the story reaches a moment: the way back. `undefined` if time stops before. */
export const whenAlong = (keys: readonly RateKey[], story: number, last: number): number | undefined => {
  if (runAlong(keys, last) < story) return undefined;
  let [low, high] = [Math.min(story, 0), last];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (runAlong(keys, middle) < story) low = middle;
    else high = middle;
  }
  return high;
};
