import { SHUTTER, useKitConfig } from "./clock";
import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import React, { useId } from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { clamp, EASE } from "./motion";

/** What the seamless transitions share (transitions-seamless.tsx, transitions-world.tsx): sizes, camera moves, blur. */
export type Props<T extends Record<string, unknown> = Record<string, never>> = TransitionPresentationComponentProps<T>;
export type Point = [number, number];

export const INK = "#0C1628";
export const PAPER = "#FFFFFF";
export { SHUTTER };
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ramp = (p: number, from: number, to: number) => interpolate(p, [from, to], [0, 1], clamp);
/** A steady pick from 0 to 1 for thing number `i`. */
export const pick = (i: number, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const toPath = (points: Point[]) => `M${points.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}Z`;
/** Lines are drawn for a 1080 px wide phone frame; `u` keeps them the same on 16:9. */
export const useFrameSize = () => {
  const { width: W, height: H } = useKitConfig();
  return { W, H, u: Math.min(W, H) / 1080, whole: `M0 0H${W}V${H}H0Z` };
};

/** Before and after the move a scene is shown exactly as it is; only in between the transition gets to draw it. */
export const whileMoving = <T extends Record<string, unknown>>(Move: React.FC<Props<T>>): React.FC<Props<T>> => {
  const Presentation: React.FC<Props<T>> = (props) => {
    const p = props.presentationProgress;
    if (p > 0 && p < 1) return <Move {...props} />;
    const isShown = (props.presentationDirection === "exiting") === p <= 0;
    return <AbsoluteFill style={{ opacity: isShown ? 1 : 0 }}>{props.children}</AbsoluteFill>;
  };
  return Presentation;
};

/* ------------------------------------------------------------------ camera helpers */
/**
 * A thrown camera: slow start, very fast middle, a brake that runs 1.4 % too far and comes back. Not EASE.cine: its
 * fastest frame would jump over 40 % of a 16:9 picture, which the eye sees as stutter instead of speed.
 */
export const whip = (p: number) => EASE.inOut(Math.min(1, p / 0.88)) + 0.014 * Math.sin(Math.PI * ramp(p, 0.72, 1)) ** 2;
/** How far `move` travels while the shutter is open around progress `p`. */
export const smearOf = (move: (p: number) => number, p: number, frames: number) => {
  const half = SHUTTER / frames / 2;
  return Math.abs(move(Math.min(1, p + half)) - move(Math.max(0, p - half)));
};
/** An even smear of length L has the spread L / √12: the blur that looks the same. */
export const toSigma = (lengthPx: number) => lengthPx / Math.sqrt(12);

/** Blur along one axis only. The filter area is larger than the frame, so nothing is cut at its edge. */
export const DirectionalBlur: React.FC<{ x?: number; y?: number; children: React.ReactNode }> = ({ x = 0, y = 0, children }) => {
  const id = `pan-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const isOn = Math.max(x, y) > 0.6;
  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} />
        </filter>
      </svg>
      <AbsoluteFill style={{ filter: isOn ? `url(#${id})` : undefined }}>{children}</AbsoluteFill>
    </>
  );
};

/**
 * Real motion blur for turns and zooms: the scene is drawn at several moments while the shutter is open and the
 * pictures are averaged (plus-lighter adds them up exactly). Slow frames are drawn once and stay sharp. `step` is a
 * small blur in px that closes the gaps between the pictures in the fastest frames.
 */
export const SMEAR_COPIES = 8;
export const Smear: React.FC<{ p: number; frames: number; isFast: boolean; step?: number; at: (p: number) => React.CSSProperties; children: React.ReactNode }> = ({ p, frames, isFast, step = 0, at, children }) => {
  if (!isFast) return <AbsoluteFill style={at(p)}>{children}</AbsoluteFill>;
  return (
    <AbsoluteFill style={{ isolation: "isolate", filter: step > 1 ? `blur(${step.toFixed(1)}px)` : undefined }}>
      {range(SMEAR_COPIES).map((i) => (
        <AbsoluteFill key={i} style={{ ...at(p + (SHUTTER / frames) * (i / (SMEAR_COPIES - 1) - 0.5)), opacity: 1 / SMEAR_COPIES, mixBlendMode: "plus-lighter" }}>
          {children}
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ the soft gap between two scenes */
export type Gap = { gap: number; soft: number; unit?: "%" | "px" };
/**
 * A mask with one soft edge at `x` along a gradient (`shape` is its beginning). The scene before the edge has faded out
 * `gap` ahead of it, the one after it only starts to fade in `gap` behind it, so at no point both can be seen.
 */
export const softSide = (side: "before" | "after", x: number, shape: string, { gap, soft, unit = "%" }: Gap) => {
  const s = (v: number) => `${v.toFixed(2)}${unit}`;
  return side === "after" ? `${shape}, transparent ${s(x + gap)}, #000 ${s(x + gap + soft)})` : `${shape}, #000 ${s(x - gap - soft)}, transparent ${s(x - gap)})`;
};
/** Where the edge is when it has come `k` of the way over a picture of length `size`; at 0 and 1 it is quite outside. */
export const edgeAt = (k: number, size: number, { gap, soft }: Gap) => mix(-gap - soft, size + gap + soft, k);

/* ------------------------------------------------------------------ building blocks */
export const COVERED = 0.13; // sheets and doors that carry scene A are solid from here on; before it the next scene stays hidden behind them
/** Torn halves and doors belong in front of the scene they uncover. */
export const inFront = <T extends Record<string, unknown>>(Move: React.FC<Props<T>>): React.FC<Props<T>> => {
  const Front: React.FC<Props<T>> = (props) => <AbsoluteFill style={{ zIndex: props.presentationDirection === "exiting" ? 1 : 0 }}><Move {...props} /></AbsoluteFill>;
  return Front;
};

export const make = <T extends Record<string, unknown>>(component: React.FC<Props<T>>, props: T): TransitionPresentation<T> => ({ component, props });
export type None = Record<string, never>;
export const plain = (component: React.FC<Props>) => make<None>(whileMoving(component), {});
