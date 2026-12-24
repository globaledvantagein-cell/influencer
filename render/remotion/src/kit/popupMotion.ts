/**
 * A pop-up book, stiff paper only: nothing is stretched, every part turns about folds and follows from one number, the
 * opening angle of the book. Each piece is a V-fold: two plates glued to the two pages along lines that start on the
 * gutter at the angle `al`; their common fold stays in the middle plane at the angle
 *   g = 90 degrees + atan2(sin al x cos h, cos al),   h = half the opening angle.
 * So up to 90 degrees of opening a tower hardly turns, and in the last 30 degrees everything stands up at once: that is
 * the magic of these books, therefore the end is slow. x = to the right, y = along the gutter away from us, z = up.
 */
export const LOOP = 380;
export type V3 = [number, number, number];
const RAD = Math.PI / 180;
export const PAGE = { w: 84, front: -58, back: 58 };
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;
/** Opening angle in degrees: quick to 140, slow to 180 with a tiny spring back, shut again at the end. */
export const openAt = (time: number) => { const t = wrap(time); if (t < 304) { const q = t - 158; return 138 * part(t, 22, 88) + 42 * part(t, 78, 158) - (q > 0 ? 0.9 * Math.exp(-q / 7) * Math.sin(q * 0.8) : 0); } return 180 * (1 - part(t, 304, 362)); };
/** We walk round the book while it opens: first we see its cover, at the end we stand before it. */
export const yawAt = (time: number) => { const t = wrap(time); return 52 * (1 - part(t, 26, 128)) + 52 * part(t, 300, 364); };
/** Direction of the fold of a V over the gutter, and of its glue line on the page (side 1 = right, -1 = left). */
export const foldOf = (al: number, open: number): V3 => { const h = (open / 2) * RAD; const g = Math.PI / 2 + Math.atan2(Math.sin(al * RAD) * Math.cos(h), Math.cos(al * RAD)); return [0, Math.cos(g), Math.sin(g)]; };
export const glueOf = (al: number, open: number, side: number): V3 => { const h = (open / 2) * RAD; return [side * Math.sin(al * RAD) * Math.sin(h), Math.cos(al * RAD), Math.sin(al * RAD) * Math.cos(h)]; };
/** Direction of a page away from the gutter. */
export const pageOf = (open: number, side: number): V3 => { const h = (open / 2) * RAD; return [side * Math.sin(h), 0, Math.cos(h)]; };
/** Free tips lag behind the fold and flutter a little (degrees). */
const lag = (() => { const out: number[] = []; let [b, v] = [0, 0]; const g = (t: number) => { const c = foldOf(60, openAt(t)); return Math.atan2(c[2], c[1]) / RAD; }; for (let f = 0; f <= LOOP; f++) { out.push(b); for (let s = 0; s < 6; s++) { const t = f + s / 6; const acc = g(t + 1) - 2 * g(t) + g(t - 1); v += (-0.3 * b - 0.16 * v - 1.6 * acc) / 6; b += v / 6; } } return out; })();
export const lagAt = (time: number) => { const f = Math.min(LOOP - 0.001, wrap(time)); const i = Math.floor(f); return Math.max(-5, Math.min(5, lag[i] + (lag[i + 1] - lag[i]) * (f - i))); };
/** The lid flap of the tram and what a pull strip moves: only from 166 degrees on. */
export const pullAt = (open: number) => Math.max(0, Math.min(1, (open - 166) / 14));
