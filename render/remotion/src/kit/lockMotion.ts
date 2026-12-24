/**
 * A door is unlocked. The lock is a German profile cylinder with five pins; the leg with the springs points down, so the
 * teeth of the key look down, too. A pin rides on the key: it stands where its cone touches the profile first, so it goes
 * down and up over every tooth. Only when the key is all the way in do the five gaps lie in one line and the plug can
 * turn: the short pins go round with it, the long ones stay behind. On the inner end a nose turns; for 70 of 360 degrees
 * it is in the notch of the bolt and pulls it. Sizes in millimetres; the cuts of the key are made up.
 */
export const LOOP = 350;
export const BLADE = 26;
export const PINS = 5;
export const FIRST = 4.5;
export const PITCH = 4;
export const LINE = 10.55; // from the back of the key to the edge of the plug
export const IN = 82; // the shoulder touches
export const TURN = [100, 172];
export const OPEN = 184;
export const NOSE = 25;
const CUTS = [2, 5, 3, 6, 1];
const REST = 2.2;
const DEG = Math.PI / 180;
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;

/** Height of the blade, s millimetres from the shoulder. */
export const profile = (s: number) => {
  if (s > BLADE) return 0;
  let h = 8;
  CUTS.forEach((c, i) => { h = Math.min(h, 7.7 - c * 0.45 + Math.max(0, Math.abs(s - FIRST - PITCH * i) - 0.45) * Math.tan(48 * DEG)); });
  return Math.min(h, 2.2 + (BLADE - s));
};
/** Where the cone of pin p rests when the key is `depth` in: the first touch between cone and profile. */
const ride = (p: number, depth: number) => { let best = REST; for (let u = -1.5; u <= 1.501; u += 0.05) { const s = FIRST + PITCH * p + (BLADE - depth) + u; if (s >= 0 && s <= BLADE) best = Math.max(best, profile(s) - Math.max(0, Math.abs(u) - 0.3) * Math.tan(42 * DEG)); } return best; };
export const HOME = CUTS.map((_, p) => ride(p, BLADE));
/** Length of the key pins: each one fills exactly what its cut leaves up to the edge of the plug. */
export const LENGTH = HOME.map((h) => LINE - h);
const STEP = 0.05;
const rides = HOME.map((_, p) => Array.from({ length: Math.round(BLADE / STEP) + 1 }, (_, i) => ride(p, i * STEP)));
const heightAt = (p: number, depth: number) => { const f = Math.min(rides[p].length - 1.001, Math.max(0, depth / STEP)); const i = Math.floor(f); return rides[p][i] + (rides[p][i + 1] - rides[p][i]) * (f - i); };

/** The key goes in slower where it has to push several pins at once. */
const push = (() => { const work: number[] = [0]; for (let i = 1; i < rides[0].length; i++) work.push(work[i - 1] + 1 + 7 * rides.reduce((v, r) => v + Math.max(0, r[i] - r[i - 1]), 0)); const all = work[work.length - 1]; return work.map((w) => w / all); })();
const depthOf = (k: number) => { let i = push.findIndex((w) => w >= k); if (i < 1) i = 1; const [a, b] = [push[i - 1], push[i]]; return (i - 1 + (k - a) / (b - a || 1)) * STEP; };
const ease = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c < 0.12 ? (c * c) / 0.24 / 0.94 : (c - 0.06) / 0.94; };
/** Depth of the key; negative = still on its way to the lock. */
export const depthAt = (time: number) => { const t = wrap(time); if (t < 18) return -9 * (1 - part(t, 0, 18)); if (t < IN) return depthOf(ease((t - 18) / (IN - 18))); if (t < 300) return BLADE; const k = (t - 300) / 40; return k < 1 ? BLADE * (1 - jerk(k * 0.98 + 0.01)) : -9 * part(t, 340, LOOP); };
/** Gap between the two pins of a chamber, below (+) or above (-) the edge of the plug. */
export const gapAt = (p: number, time: number) => heightAt(p, depthAt(time)) - HOME[p];
/** Turn of the plug in degrees: a little free play, then round, and back again later. */
export const plugAt = (time: number) => { const t = wrap(time); return 2.5 * part(t, 94, 98) + 357.5 * part(t, TURN[0], TURN[1]) - 360 * part(t, 246, 292); };
/** How far the bolt is drawn back, 0 to 1. */
export const boltAt = (time: number) => { const a = plugAt(time); const q = Math.min(35, Math.max(-35, a - 180)); const t = wrap(time); const click = (at: number) => (t > at && t < at + 8 ? 0.02 * Math.sin((t - at) * 1.6) * (1 - (t - at) / 8) : 0); return 0.5 + (0.5 * Math.sin(q * DEG)) / Math.sin(35 * DEG) + click(141); };
/** The door gives way and light falls through the gap. */
export const doorAt = (time: number) => { const t = wrap(time); return part(t, OPEN, OPEN + 24) - part(t, 224, 242); };
