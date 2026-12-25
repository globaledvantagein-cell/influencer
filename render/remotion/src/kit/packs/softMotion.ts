/**
 * Slow and soft movement for the effects of packs 07 to 13. Times are ticks (see clock.tsx); nothing here has a corner, a swing
 * back or a jump, and everything is worked out for fractions of a tick.
 */
const inside = (k: number) => Math.min(1, Math.max(0, k));
/** 0 to 1 with a soft start and a soft end. */
export const soften = (k: number) => { const u = inside(k); return u * u * u * (u * (6 * u - 15) + 10); };
/** Soft way from 0 to 1 between two moments. */
export const soft = (t: number, from: number, to: number) => soften((t - from) / (to - from));
/** There from `from` on, gone at `to`: 0 to 1 to 0, both ways soft. */
export const softWhile = (t: number, from: number, to: number, comes = 14, goes = 20) => Math.min(soft(t, from, from + comes), 1 - soft(t, to - goes, to));
/** What a heavy thing does that is pulled to its place and held back by its own weight: soft start, long landing, no swing. It stands after `lasts`. */
export const settleIn = (age: number, lasts: number) => { if (age <= 0) return 0; const x = (age / lasts) * 6.6; return 1 - (1 + x) * Math.exp(-x); };
/** Speeds up softly from rest to an even speed: how far it got, in ticks of that speed. */
export const rollOn = (age: number, softness: number) => (age <= 0 ? 0 : age - softness * (1 - Math.exp(-age / softness)));
/** One slow wave after a push that dies away; 0 at the start. */
export const wave = (age: number, period: number, dies: number) => (age <= 0 ? 0 : Math.sin((age * Math.PI * 2) / period) * Math.exp(-age / dies));

/** A push that comes softly, is strongest (1) at `peak` and dies away slowly, never swinging back. */
export const nudge = (age: number, peak: number) => { if (age <= 0) return 0; const x = (2 * age) / peak; return ((x * x) / 4) * Math.exp(2 - x); };
/** 0 to 1 to 0 between two moments, soft at both ends and at the top. */
export const bump = (t: number, from: number, to: number) => Math.sin(Math.PI * inside((t - from) / (to - from))) ** 2;

/** Things fall as in a slow-motion film: 40 % of the pull that gives the size of these pictures its true speed. */
export const SLOW_GRAVITY = 0.1;
export const fallTimeOf = (down: number, gravity = SLOW_GRAVITY) => Math.sqrt((2 * Math.max(0, down)) / gravity);

/** A colour on the way from one to another (both "#RRGGBB"): things that cool or heat change their colour without a step. */
export const blend = (from: string, to: string, k: number) => {
  const part = (at: number) => { const [a, b] = [parseInt(from.slice(at, at + 2), 16), parseInt(to.slice(at, at + 2), 16)]; return Math.round(a + (b - a) * inside(k)).toString(16).padStart(2, "0"); };
  return `#${part(1)}${part(3)}${part(5)}`;
};
/** The same through several colours, evenly spaced over 0 to 1. */
export const blendAlong = (tones: readonly string[], k: number) => { const at = inside(k) * (tones.length - 1); const i = Math.min(tones.length - 2, Math.floor(at)); return blend(tones[i], tones[i + 1], at - i); };
