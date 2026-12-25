/**
 * A candle: lit, time lapse of 40 minutes, blown out, lit again through its own smoke, put out with a cap.
 *  - In still air a flame stands calm; only a draught makes it ripple. Its height follows what the wick brings up.
 *  - The clear pool grows from the wick outwards; where the rim is lowest wax runs over, quick at first, then it cools
 *    and stops. The candle loses 11 mm in 41 minutes.
 *  - After blowing out, the smoke is white wax vapour: a smooth thread first, higher up it begins to swing and curls. It
 *    burns: a flame held into it runs down to the wick.
 * Heights in units over the foot of the candle.
 */
export const LOOP = 452;
export const TOP = 78; // height of the fresh candle
export const LIT = 40;
export const LAPSE = [92, 212];
export const GUST = 262;
export const AGAIN = 330;
export const SNUFF = 398;
const RUN = 11; // how long the flame runs down the smoke
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;
/** Draught, 0 = still: the flame leans first. */
export const draughtAt = (time: number) => { const t = wrap(time); return 0.05 + 0.95 * part(t, GUST - 9, GUST + 1) * (1 - part(t, GUST + 8, GUST + 46)); };
const flames = (() => {
  const h: number[] = [];
  const lean: number[] = [];
  let [a, v, x, w] = [0, 0, 0, 0];
  for (let f = 0; f <= LOOP; f++) {
    h.push(Math.max(0, a)); lean.push(x);
    for (let s = 0; s < 10; s++) {
      const t = f + s / 10;
      const isOn = (t > LIT && t < GUST + 3) || (t > AGAIN + RUN && t < SNUFF);
      const since = t > AGAIN ? t - AGAIN - RUN : t - LIT;
      const goal = isOn ? 0.16 + 0.84 * smooth(since / 26) : 0;
      const [k, z] = isOn ? [0.055, 0.42] : [0.16, 0.8];
      v += (k * (goal - a) - z * v) / 10; a += v / 10;
      const push = 52 * draughtAt(t) ** 1.6 + 1.1 * Math.sin(t * 0.061) + 0.7 * Math.sin(t * 0.187 + 1);
      w += (0.13 * (push - x) - 0.46 * w) / 10; x += w / 10;
    }
  }
  return { h, lean };
})();
const read = (list: number[], t: number) => { const f = Math.min(LOOP - 0.001, wrap(t)); const i = Math.floor(f); return list[i] + (list[i + 1] - list[i]) * (f - i); };
export const flameAt = (t: number) => read(flames.h, t);
export const leanAt = (t: number) => read(flames.lean, t);
/** Centre line and half width of the flame at the share s of its height (long = height in units). */
export const flamePoint = (s: number, t: number, long: number) => { const wind = draughtAt(t); const ripple = 2.6 * wind * s * s * Math.sin(((t / 8) - 1.2 * s) * Math.PI * 2); return { x: leanAt(t) * s ** 1.6 + ripple, half: long * 0.243 * s ** 0.5 * (1 - s) ** 0.75 * 1.02 }; };
/** The time lapse, 0 to 1: the clock comes up to speed and slows down again softly. */
export const lapseAt = (t: number) => { const [a, b, e] = [...LAPSE, 24]; const run = (q: number) => (q <= 0 ? 0 : q < e ? (q * q) / (2 * e) : q - e / 2); return Math.min(1, Math.max(0, (run(t - a) - run(t - b + e)) / (b - a - e))); };
/** Height of the candle's edge: it sinks during the time lapse and is pushed up again by the spring in the holder. */
export const edgeAt = (time: number) => { const t = wrap(time); return TOP - 24 * lapseAt(t) + 24 * part(t, SNUFF + 8, LOOP - 4); };
export const poolAt = (time: number) => { const t = wrap(time); const grow = (a: number) => (t < a ? 0 : 1 - Math.exp(-(t - a) / 26)) * smooth((t - a) / 16); return t < GUST + 12 ? grow(LIT + 14) : t < AGAIN + 12 ? 1 - 0.65 * smooth((t - GUST - 12) / 76) : t < SNUFF ? 0.35 + 0.65 * grow(AGAIN + 12) : (0.35 + 0.65 * grow(AGAIN + 12)) * (1 - smooth((t - SNUFF) / 34)); };
/** Tongues of wax: where, when, how far. */
export const DRIPS = [{ x: -19, at: 118, far: 47, w: 5.2 }, { x: 17, at: 146, far: 36, w: 4.6 }, { x: -13.5, at: 176, far: 58, w: 5 }];
export const dripAt = (i: number, time: number) => { const t = wrap(time); const q = t - DRIPS[i].at; return q < 0 ? 0 : (1 - Math.exp(-q / 17)) * smooth(q / 14) * (1 - part(t, SNUFF + 4, LOOP - 6)); };
/** How far a drip has turned from glassy to matt. */
export const mattAt = (i: number, time: number) => part(wrap(time), DRIPS[i].at + 22, DRIPS[i].at + 48);
/** The tip of the wick glows on for a while. */
export const emberAt = (time: number) => { const t = wrap(time); const on = smooth(flameAt(t) / 0.2); const q = t < AGAIN ? t - GUST - 4 : t - SNUFF; return Math.max(on, q > 0 && q < 60 ? 1 - part(q, 6, 54) : 0); };
/** Smoke: the thread of vapour, h units over the wick, a = frames since the flame went. null = not there yet. */
export const smokeAt = (h: number, a: number, t: number) => { if (a <= 0 || h > a * 4.4) return null; const calm = Math.min(13, 0.22 * Math.exp(h / 13.5)); return { x: calm * Math.sin(((h / 23) - t / 15) * Math.PI * 2) + h * 0.05, half: 0.7 + 3.4 * smooth((h - 34) / 60), fade: Math.min(1, (56 - a) / 20 + h / 200) * (1 - smooth((h - 62) / 46)) }; };
/** Arms: a match that swings in from the right (0 = away, 1 = at its place), and the cap on its post. */
export const matchAt = (time: number) => { const t = wrap(time); return part(t, 12, 32) - part(t, 50, 68) + part(t, 302, 324) - part(t, AGAIN + 14, AGAIN + 36); };
export const capAt = (time: number) => { const t = wrap(time); return part(t, 352, SNUFF) - part(t, SNUFF + 9, LOOP - 2); };
/** The bellows, 0 = shut: the spring opens them slowly, then they close in one breath: that is the draught. */
export const bellowsAt = (time: number) => { const t = wrap(time); return part(t, GUST - 52, GUST - 14) - part(t, GUST - 10, GUST + 16); };
/** Fire of the match: struck on the box, out after its work. */
export const matchFireAt = (time: number) => { const t = wrap(time); return part(t, 4, 18) - part(t, 46, 62) + part(t, 290, 304) - part(t, AGAIN + 14, AGAIN + 30); };
/** The little flame that runs down the smoke. */
export const runAt = (time: number) => { const t = wrap(time); const k = (t - AGAIN) / (RUN + 5); return k <= 0 || k >= 1 ? null : 1 - smooth(k); };
