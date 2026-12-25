/**
 * The motion language: slow, soft and smooth. Every animation in the kit uses these curves, so the whole video moves the
 * same way. Nothing bounces, shakes, flashes or stops at once; everything starts softly and lands softly.
 *
 * - EASE.out     entrances: a soft start and a long landing
 * - EASE.outBack the same for things that used to pop: they arrive without running too far
 * - EASE.inOut   morphs and moves that start and stop inside the frame
 * - EASE.in      exits: they leave slowly first
 * - EASE.cine    scene transitions: slow out, a calm middle, a long landing (both halves share it)
 * - EASE.camera  the per-scene push-in: a gentle sine, never a linear creep
 * - EASE.glide   a thing that crosses the whole picture: hardly slower at both ends
 * - SPRING.*     physical arrivals without a swing back: snappy (UI), bouncy (objects, badges), soft (big panels)
 *
 * All times are ticks of 1/30 second (see clock.tsx).
 */
import { Easing, interpolate, spring } from "remotion";
import { useKitConfig, useKitFrame } from "./clock";

export const EASE = {
  out: Easing.bezier(0.3, 0.2, 0.15, 1),
  outBack: Easing.bezier(0.32, 0.1, 0.2, 1),
  inOut: Easing.bezier(0.5, 0, 0.3, 1),
  in: Easing.bezier(0.55, 0, 0.85, 0.5),
  cine: Easing.bezier(0.5, 0, 0.2, 1),
  camera: Easing.bezier(0.37, 0, 0.63, 1),
  glide: Easing.bezier(0.35, 0.15, 0.65, 0.85),
} as const;

/** How long things take, in ticks. */
export const TIME = {
  text: 20, // one word or line: 0.67 s
  spread: 7, // all words of a headline together start within this, so it stands still after 0.9 s
  object: 24, // 0.8 s
  piece: 18, // a chip, a row, a tag: 0.6 s
  fxMin: 45, // the shortest effect: 1.5 s
} as const;

// Damping ratio = damping / (2 * sqrt(stiffness * mass)). All are 1 or more: nothing swings back.
export const SPRING = {
  snappy: { damping: 21, stiffness: 110, mass: 1 }, // stands after 0.6 s
  bouncy: { damping: 17.6, stiffness: 77, mass: 1 }, // stands after 0.75 s
  soft: { damping: 15, stiffness: 52, mass: 1 }, // stands after 0.9 s
} as const;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 spring that starts at `delay`. */
export const useSpring = (delay = 0, config: keyof typeof SPRING = "snappy", durationInFrames?: number) => {
  const frame = useKitFrame();
  const { fps } = useKitConfig();
  return spring({ frame: frame - delay, fps, config: SPRING[config], durationInFrames });
};

/** 0→1 eased progress between two moments. */
export const useProgress = (from: number, to: number, easing = EASE.out) => {
  const frame = useKitFrame();
  return interpolate(frame, [from, to], [0, 1], { ...clamp, easing });
};

/** Exit progress 0→1 over the last `len` ticks before `end`. */
export const useExit = (end: number, len = 18) => {
  const frame = useKitFrame();
  return interpolate(frame, [end - len, end], [0, 1], { ...clamp, easing: EASE.in });
};

/** Ticks from seconds. */
export const useSec = () => {
  const { fps } = useKitConfig();
  return (s: number) => s * fps;
};

/** A blur in px as a filter; below a quarter of a pixel there is none, so whatever stands still is sharp. */
export const blurOf = (px: number): string | undefined => (px > 0.25 ? `blur(${px.toFixed(2)}px)` : undefined);

/** Up and down again without a corner: 0 at both ends, 1 in the middle. For glows, nods, passing light. */
export const swell = (p: number) => (p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p) ** 2);

/** Small deterministic wobble for idle motion (things never sit perfectly still). */
export const float = (frame: number, seed = 0, amp = 6, speed = 0.035) =>
  Math.sin(frame * speed + seed * 1.7) * amp;
