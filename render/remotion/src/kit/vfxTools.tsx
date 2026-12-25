import { useKitConfig, useKitFrame } from "./clock";
import React from "react";
import { AbsoluteFill, interpolate, random } from "remotion";
import { clamp } from "./motion";
import type { SceneZone } from "./textZone";
import { useLite, type VfxProps } from "./VFX";

/** What the effect files share (VFXMore.tsx, VFXScenery.tsx, VFXMarks.tsx): timing, strength and drawing boards. */
export const INK = "#0C1628";
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ramp = (t: number, from: number, to: number) => interpolate(t, [from, to], [0, 1], clamp);
export const pick = (i: number, what: string) => random(`vfx-${what}-${i}`);

/** Points as the inside of a path, every `every`-th of them. */
export const line = (points: readonly (readonly [number, number])[], every = 1) => points.filter((_, i) => i % every === 0).map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L");

/** `zone`: where the scene has its words and its object (pixels), for effects that must keep away from them. */
export type SceneFx = VfxProps & { duration?: number; zone?: SceneZone };
export type ObjectFx = VfxProps & { size: number; duration?: number; room?: number; zone?: SceneZone }; // room = free units above the object, up to the brand mark; zone = where words and object are on the page

/** Time since `start`, the strength for drawing, and nothing before the start or after the end. */
export const useFx = ({ start = 0, intensity = 1, lite, duration }: SceneFx, fade = 12) => {
  const frame = useKitFrame();
  const { width: W, height: H } = useKitConfig();
  const isLite = useLite(lite);
  const t = frame - start;
  const isOn = t >= 0 && intensity > 0 && (duration === undefined || t < duration);
  const seen = Math.min(1, intensity) * (duration === undefined ? 1 : 1 - ramp(t, duration - fade, duration));
  return { t, W, H, u: Math.min(W, H) / 1080, isLite, isOn, seen, power: Math.min(2, intensity) };
};
/** Drawing over the whole frame, behind the scene's content. */
export const Full: React.FC<{ opacity?: number; children: React.ReactNode }> = ({ opacity, children }) => {
  const { width, height } = useKitConfig();
  return <AbsoluteFill style={{ pointerEvents: "none", opacity }}><svg width={width} height={height} style={{ position: "absolute", overflow: "visible" }} strokeLinejoin="round" strokeLinecap="round">{children}</svg></AbsoluteFill>;
};
/** Drawing on the object's own 200 × 200 artboard; `isBehind` = under the object. */
export const OnObject: React.FC<{ size: number; opacity?: number; isBehind?: boolean; children: React.ReactNode }> = ({ size, opacity, isBehind, children }) => (
  <svg width={size} height={size} viewBox="0 0 200 200" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity, zIndex: isBehind ? -1 : undefined, pointerEvents: "none" }} strokeLinejoin="round" strokeLinecap="round">{children}</svg>
);
