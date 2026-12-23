/**
 * A Black Forest clock strikes three, in real time. The pendulum is 191 mm long, so it takes 0.88 s to and fro. Every
 * tick the escape wheel jumps, is held, and is pushed back a little (recoil of the hook anchor). When the minute hand is
 * at twelve, a rack falls on a snail: that is how the clock knows it is three. For every call the strike wheel lifts the
 * lids of two bellows, first the high pipe on the left, then the low one on the right; they sink by their own weight and
 * blow. The bird's arm hangs on the first lid, so the bird bows with the first note. A small fan keeps the pace.
 */
export const LOOP = 360;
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
export const escapeAt = (t: number) => { const f = wrap(t) / BEAT + 0.5; const n = Math.floor(f); const k = (f - n) * BEAT; const step = k < 1.5 ? 0.4 * (k / 1.5) : k < BEAT - 3 ? 0.4 + 0.68 * jerk((k - 1.5) / (BEAT - 4.5)) : 1.08 - 0.08 * jerk((k - BEAT + 3) / 3); return (n + step) * 6; };
/** The anchor follows the pendulum with a little play in the wire loop. */
export const anchorAt = (t: number) => { const p = pendulumAt(t); return Math.sign(p) * Math.max(0, Math.abs(p) - 0.4) * 1.2; };

/** How far the lid of a bellows is lifted, 0 to 1: up quickly by a pin, down slowly while it blows. */
const lid = (s: number) => (s < 0 || s > 22 ? 0 : s < 9 ? jerk(s / 9) : 1 - Math.min(1, (s - 9) / 11.6));
export const bellowsAt = (t: number): [number, number] => { const s = wrap(t); let [a, b] = [0, 0]; for (const c of CALLS) { a = Math.max(a, lid(s - c)); b = Math.max(b, lid(s - c - 13)); } return [a, b]; };
/** Notes that sound: frames since each began. */
export const notesAt = (t: number) => { const s = wrap(t); return CALLS.flatMap((c) => [{ side: 0, age: s - c - 9 }, { side: 1, age: s - c - 22 }]).filter((n) => n.age >= 0 && n.age < 26); };

/** Speed-limited strike train: runs from the hour until the rack is home; a short warning half a minute before. */
export const strikeAt = (t: number) => { const s = wrap(t); return s < 88 ? 0 : s > DONE ? 120 : 120 * ((s - 88) / (DONE - 88)); };
const fan = (() => { const out = [0]; let w = 0; for (let f = 0; f < LOOP; f++) { const want = (f > 40 && f < 46) || (f > 82 && f < DONE) ? 26 : 0; w += (want - w) * (want ? 0.35 : 0.16); out.push(out[f] + w); } return out; })();
export const fanAt = (t: number) => { const s = wrap(t); const i = Math.floor(s); return fan[i] + (fan[i + 1] - fan[i]) * (s - i); };
/** Teeth of the rack that still have to be gathered: falls to three, one less per call. */
export const rackAt = (t: number) => { const s = wrap(t); if (s < STRUCK) return 0; let n = 3 * Math.min(1, ((s - STRUCK) / 6) ** 2); for (const c of CALLS) n -= part(s, c + 30, c + 36); return Math.max(0, n); };

/* bird, arm and door */
const arm = (() => { const out: number[] = []; let [a, w] = [0, 0]; for (let f = 0; f <= LOOP; f++) { out.push(a); const goal = f > 86 && f < 241 ? 1 : 0; for (let s = 0; s < 8; s++) { w += (0.13 * (goal - a) - 0.4 * w) / 8; a += w / 8; if (a < 0) { a = 0; w = -0.2 * w; } } } return out; })();
export const armAt = (t: number) => { const s = wrap(t); const i = Math.floor(s); return arm[i] + (arm[Math.min(LOOP, i + 1)] - arm[i]) * (s - i); };
export const bowAt = (t: number) => bellowsAt(t)[0];
/** Door: pulled open by the arm's wire a little earlier, falls shut with a knock. */
export const SHUT = 254;
export const doorAt = (t: number) => { const s = wrap(t); const open = part(s, 82, 92) - part(s, 243, SHUT); const q = s - SHUT; return Math.max(0, open) + (q > 0 && q < 9 ? 0.06 * Math.abs(Math.sin((q / 4.5) * Math.PI)) * (1 - q / 9) : 0); };
/** Minute hand, degrees before twelve; put back behind a passing glint at the end. */
export const minuteAt = (t: number) => { const s = wrap(t); return -6 * (1 - Math.min(1, Math.max(0, (Math.floor(s / 4) * 4 - 38) / 40))) * (s < 332 ? 1 : 0) - (s >= 332 ? 6 * part(s, 332, 344) : 0); };
/** The weight of the strike train goes down with every call and is pulled up again at the end. */
export const weightAt = (t: number) => { const s = wrap(t); let d = 0; for (const c of CALLS) d += 1.7 * (part(s, c - 2, c + 9) * 0.6 + part(s, c + 13, c + 22) * 0.4); return d * (1 - part(s, 262, 298)); };
/** The front is cut open while the clock strikes. */
export const openAt = (t: number) => { const s = wrap(t); return part(s, 52, 74) - part(s, 262, 286); };
export const knockAt = (t: number) => { const q = wrap(t) - SHUT; return q < 0 ? 0 : 0.8 * Math.sin(q * 1.9) * Math.exp(-q / 3.4); };
