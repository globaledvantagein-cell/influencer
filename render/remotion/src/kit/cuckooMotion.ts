import { cruise, soften } from "./softSteps";

/**
 * A Black Forest clock strikes three, in real time. The pendulum is 191 mm long, so it takes 0.88 s to and fro. With
 * every tick the escape wheel turns on by half a tooth and is held. When the minute hand is
 * at twelve, a rack falls on a snail: that is how the clock knows it is three. For every call the strike wheel lifts the
 * lids of two bellows, first the high pipe on the left, then the low one on the right; they sink by their own weight and
 * blow. The bird's arm hangs on the first lid, so the bird bows with the first note. A small fan keeps the pace.
 */
export const LOOP = 360;
export const BEGIN = 20; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const BEAT = 360 / 28; // frames per tick
export const STRUCK = 80; // full hour
export const CALLS = [96, 144, 192];
export const DONE = 240;
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;

/** Degrees, to and fro. */
export const pendulumAt = (t: number) => 7 * Math.cos((wrap(t) / BEAT) * Math.PI);
/** Escape wheel, 30 teeth, half a tooth per tick. */
export const escapeAt = (t: number) => { const f = wrap(t) / BEAT + 0.5; const n = Math.floor(f); const k = (f - n) * BEAT; const step = jerk(k / (BEAT - 1)); return (n + step) * 6; };
/** The anchor follows the pendulum with a little play in the wire loop. */
export const anchorAt = (t: number) => { const p = pendulumAt(t); return Math.sign(p) * Math.max(0, Math.abs(p) - 0.4) * 1.2; };

/** How far the lid of a bellows is lifted, 0 to 1: up by a pin, down slowly while it blows. */
const lid = (s: number) => soften(s, 0, 13) * (1 - soften(s, 12, 34));
export const bellowsAt = (t: number): [number, number] => { const s = wrap(t); let [a, b] = [0, 0]; for (const c of CALLS) { a = Math.max(a, lid(s - c)); b = Math.max(b, lid(s - c - 13)); } return [a, b]; };
export const NOTE = 38; // ticks a note is seen
/** Notes that sound: frames since each began. */
export const notesAt = (t: number) => { const s = wrap(t); return CALLS.flatMap((c) => [{ side: 0, age: s - c - 10 }, { side: 1, age: s - c - 23 }]).filter((n) => n.age >= 0 && n.age < NOTE); };

/** Speed-limited strike train: runs from the hour until the rack is home; a short warning half a minute before. */
export const strikeAt = (t: number) => { const s = wrap(t); return 120 * cruise(s, 86, DONE + 6, 20); };
const fan = (() => { const out = [0]; let w = 0; for (let f = 0; f < LOOP; f++) { const want = (f > 40 && f < 46) || (f > 82 && f < DONE) ? 11 : 0; w += (want - w) * 0.12; out.push(out[f] + w); } return out; })();
export const fanAt = (t: number) => { const s = wrap(t); const i = Math.floor(s); return fan[i] + (fan[i + 1] - fan[i]) * (s - i); };
/** Teeth of the rack that still have to be gathered: falls to three, one less per call. */
export const rackAt = (t: number) => { const s = wrap(t); if (s < STRUCK) return 0; let n = 3 * soften(s, STRUCK, STRUCK + 16); for (const c of CALLS) n -= part(s, c + 28, c + 42); return Math.max(0, n); };

/* bird, arm and door */
const arm = (() => { const out: number[] = []; let [a, w] = [0, 0]; for (let f = 0; f <= LOOP; f++) { out.push(a); const goal = f > 86 && f < 241 ? 1 : 0; for (let s = 0; s < 8; s++) { w += (0.06 * (goal - a) - 0.5 * w) / 8; a += w / 8; } } return out; })();
export const armAt = (t: number) => { const s = wrap(t); const i = Math.floor(s); return arm[i] + (arm[Math.min(LOOP, i + 1)] - arm[i]) * (s - i); };
export const bowAt = (t: number) => bellowsAt(t)[0];
/** Door: pulled open by the arm's wire a little earlier, is let shut again. */
export const SHUT = 264;
export const doorAt = (t: number) => { const s = wrap(t); return part(s, 78, 98) - part(s, 243, SHUT); };
/** Minute hand, degrees before twelve; put back behind a passing glint at the end. */
export const minuteAt = (t: number) => { const s = wrap(t); return -6 * (1 - cruise(s, 34, STRUCK, 10)) * (s < 332 ? 1 : 0) - (s >= 332 ? 6 * part(s, 332, 350) : 0); };
/** The weight of the strike train goes down with every call and is pulled up again at the end. */
export const weightAt = (t: number) => { const s = wrap(t); let d = 0; for (const c of CALLS) d += 1.7 * (part(s, c - 2, c + 9) * 0.6 + part(s, c + 13, c + 22) * 0.4); return d * (1 - part(s, 262, 304)); };
/** The front is cut open while the clock strikes. */
export const openAt = (t: number) => { const s = wrap(t); return part(s, 52, 74) - part(s, 262, 286); };
