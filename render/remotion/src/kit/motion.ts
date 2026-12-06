/**
 * The motion language. Every animation in the kit uses these curves, so the whole video moves the same way.
 *
 * - EASE.out     fast start, long soft landing (most entrances)
 * - EASE.outBack one small overshoot, then settles (pops)
 * - EASE.inOut   morphs and moves that start and stop inside the frame
 * - EASE.in      exits (short, get out of the way)
 * - EASE.cine    scene transitions: slow out, fast middle, soft landing (both halves share it)
 * - EASE.camera  the per-scene push-in: a gentle sine, never a linear creep
 * - SPRING.*     physical pops: snappy (UI), bouncy (icons, badges), soft (big panels)
 */
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  // 1.36 instead of 1.56: about 5 % overshoot, enough to feel alive without a visible wobble
  outBack: Easing.bezier(0.34, 1.36, 0.64, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  cine: Easing.bezier(0.76, 0, 0.24, 1),
  camera: Easing.bezier(0.37, 0, 0.63, 1),
} as const;

// Damping ratio = damping / (2 * sqrt(stiffness * mass)). 1 = critically damped (no overshoot).
export const SPRING = {
  snappy: { damping: 24, stiffness: 220, mass: 0.7 }, // ratio 0.97: lands without overshoot
  bouncy: { damping: 13, stiffness: 180, mass: 0.6 }, // ratio 0.63: one overshoot of about 8 %, then still
  soft: { damping: 200, stiffness: 120, mass: 1 }, // overdamped: a slow, heavy settle for big panels
} as const;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 spring that starts at `delay` frames. */
export const useSpring = (delay = 0, config: keyof typeof SPRING = "snappy", durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: SPRING[config], durationInFrames });
};

/** 0→1 eased progress between two frames. */
export const useProgress = (from: number, to: number, easing = EASE.out) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [from, to], [0, 1], { ...clamp, easing });
};

/** Exit progress 0→1 over the last `len` frames before `end`. */
export const useExit = (end: number, len = 8) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [end - len, end], [0, 1], { ...clamp, easing: EASE.in });
};

/** Frames from seconds. */
export const useSec = () => {
  const { fps } = useVideoConfig();
  return (s: number) => Math.round(s * fps);
};

/** Small deterministic wobble for idle motion (things never sit perfectly still). */
export const float = (frame: number, seed = 0, amp = 6, speed = 0.035) =>
  Math.sin(frame * speed + seed * 1.7) * amp;
