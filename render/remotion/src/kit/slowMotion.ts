import { interpolate } from "remotion";
import { clamp, EASE, swell } from "./motion";
import { ramp, type SceneFx, useFx } from "./vfxTools";

/**
 * Slow-motion film for the effects: their physics is computed in its own time ("story ticks"), which starts from rest and
 * then runs at `tempo` of the real time. `t` = story ticks for what flies, falls and flows; `real` = ticks of the scene
 * for what fades and grows.
 */
export const slowly = (t: number, tempo = 1, wake = 14) => (t <= 0 ? 0 : tempo * (t < wake ? (t * t) / (2 * wake) : t - wake / 2));

/** `useFx` in slow motion. `duration` stays in ticks of the scene; the end fades over `fade` of them without a corner. */
export const useSlowFx = (props: SceneFx, tempo = 1, { wake = 14, fade = 22 }: { wake?: number; fade?: number } = {}) => {
  const fx = useFx(props, fade);
  const { duration, intensity = 1 } = props;
  const seen = Math.min(1, intensity) * (duration === undefined ? 1 : 1 - EASE.camera(ramp(fx.t, duration - fade, duration)));
  return { ...fx, seen, real: fx.t, t: slowly(fx.t, tempo, wake) };
};

/** 0→1 with a soft start and a long landing: for things that grow or are drawn. */
export const grow = (t: number, from: number, len = 26) => EASE.inOut(ramp(t, from, from + len));
/** 0→1 as a plain soft fade. */
export const soft = (t: number, from: number, len = 14) => EASE.camera(ramp(t, from, from + len));
/** A light that swells and dies away between two moments. */
export const swellAt = (t: number, from: number, len: number) => swell((t - from) / len);
/** |v| without the corner at 0: a leaf or a note that turns its edge to us goes through it softly. */
export const softAbs = (v: number, edge = 0.16) => Math.sqrt(v * v + edge * edge) / Math.sqrt(1 + edge * edge);
/** The state between two worked-out frames, value by value. */
export const stateAt = (frames: readonly Float32Array[], t: number): Float32Array => {
  const at = Math.min(frames.length - 1, Math.max(0, t));
  const [a, b, k] = [frames[Math.floor(at)], frames[Math.min(frames.length - 1, Math.floor(at) + 1)], at % 1];
  if (k === 0 || a === b) return a;
  const out = a.slice();
  for (let i = 0; i < out.length; i++) out[i] += (b[i] - out[i]) * k;
  return out;
};
/** Piecewise value with soft starts and landings between the moments. */
export const glide = (t: number, at: number[], to: number[]) => interpolate(t, at, to, { ...clamp, easing: EASE.camera });
