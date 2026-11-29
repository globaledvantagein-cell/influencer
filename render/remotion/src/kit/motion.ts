/**
 * The motion language. Every animation in the kit uses these curves, so the whole video moves the same way.
 *
 * - EASE.out    fast start, long soft landing (most entrances)
 * - EASE.inOut  camera moves and morphs
 * - EASE.in     exits (short, get out of the way)
 * - SPRING.*    physical pops: snappy (UI), bouncy (icons, badges), soft (big panels)
 */
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const EASE = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  outBack: Easing.bezier(0.34, 1.56, 0.64, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
} as const;

export const SPRING = {
  snappy: { damping: 22, stiffness: 220, mass: 0.7 },
  bouncy: { damping: 11, stiffness: 180, mass: 0.6 },
  soft: { damping: 200, stiffness: 120, mass: 1 },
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
