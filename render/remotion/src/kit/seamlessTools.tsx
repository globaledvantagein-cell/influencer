import { SHUTTER, useKitConfig } from "./clock";
import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import React, { useId } from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { clamp, EASE } from "./motion";
import { softBlur, blurSteps } from "./softBlur";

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

/**
 * Chrome puts text on whole pixels while it only moves or scales flat, so slow moves shiver line by line. This turn in space,
 * far too small to see, makes it draw the layer first and move the finished picture by parts of a pixel.
 */
export const STEADY = "perspective(100000px) rotateX(0.01deg)";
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
/** A thrown camera: it takes a breath, is very fast in the middle and lands long and softly, without running too far. */
export const whip = Easing.bezier(0.62, 0, 0.22, 1);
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
  const [low, high, part] = blurSteps(Math.max(x, y));
  const spread = (width: number) =>
    x >= y ? `${width.toFixed(4)} ${((width * y) / Math.max(0.01, x)).toFixed(4)}` : `${((width * x) / Math.max(0.01, y)).toFixed(4)} ${width.toFixed(4)}`;
  const isOn = Math.max(x, y) > 0.05; // it grows from nothing, so there is no moment where it switches on
  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          {low > 0 ? <feGaussianBlur in="SourceGraphic" stdDeviation={spread(low)} result="low" /> : <feOffset in="SourceGraphic" result="low" />}
          <feGaussianBlur in="SourceGraphic" stdDeviation={spread(high)} result="high" />
          <feComposite in="low" in2="high" operator="arithmetic" k1="0" k2={(1 - part).toFixed(4)} k3={part.toFixed(4)} k4="0" />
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
    <AbsoluteFill style={{ isolation: "isolate", filter: softBlur(step) }}>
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
export const COVERED = 0.18; // sheets and doors that carry scene A are solid from here on; before it the next scene stays hidden behind them
/** How solid such a sheet is at progress `p`. */
export const solidAt = (p: number) => EASE.camera(ramp(p, 0, COVERED));

const TOW = 0.2; // the scenes go along with the thing by this part of the width: it is nearer, so it is faster
/**
 * The two scenes behind a thing that drives, rolls or slides through the picture. They change along a soft gap that travels
 * with the middle of the thing (`x`), so A is still ahead of it and B is already behind it, and the thing itself can be seen
 * whole. `way` = -1 to the left, 1 to the right.
 */
export const ChangeBehind: React.FC<{ isExiting: boolean; p: number; frames: number; x: number; way: -1 | 1; children: React.ReactNode }> = ({ isExiting, p, frames, x, way, children }) => {
  const { W, u } = useFrameSize();
  const gap: Gap = { gap: 24 * u, soft: 230 * u, unit: "px" };
  const tow = W * TOW * way * (EASE.camera(p) - (isExiting ? 0 : 1));
  return (
    <AbsoluteFill style={{ maskImage: softSide(isExiting === way < 0 ? "before" : "after", x, "linear-gradient(to right", gap) }}>
      <AbsoluteFill style={{ translate: `${tow.toFixed(1)}px 0px` }}>
        <DirectionalBlur x={toSigma(smearOf(EASE.camera, p, frames) * W * TOW)}>{children}</DirectionalBlur>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
/** The soft shadow a thing throws on the ground below it, in frame pixels. */
export const GroundShade: React.FC<{ x: number; y: number; wide: number; high: number; dark?: number }> = ({ x, y, wide, high, dark = 0.34 }) => {
  const id = `shade-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <>
      <radialGradient id={id}><stop offset="0.3" stopColor={INK} stopOpacity={dark} /><stop offset="1" stopColor={INK} stopOpacity="0" /></radialGradient>
      <ellipse cx={x} cy={y} rx={wide / 2} ry={high / 2} fill={`url(#${id})`} />
    </>
  );
};
/** Torn halves and doors belong in front of the scene they uncover. */
export const inFront = <T extends Record<string, unknown>>(Move: React.FC<Props<T>>): React.FC<Props<T>> => {
  const Front: React.FC<Props<T>> = (props) => <AbsoluteFill style={{ zIndex: props.presentationDirection === "exiting" ? 1 : 0 }}><Move {...props} /></AbsoluteFill>;
  return Front;
};

export const make = <T extends Record<string, unknown>>(component: React.FC<Props<T>>, props: T): TransitionPresentation<T> => ({ component, props });
export type None = Record<string, never>;
export const plain = (component: React.FC<Props>) => make<None>(whileMoving(component), {});
