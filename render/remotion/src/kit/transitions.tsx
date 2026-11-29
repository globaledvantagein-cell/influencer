import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { EASE } from "./motion";

/**
 * Scene transitions. All are CSS-only (fast to render, no WebGL needed) and use the kit's curves.
 *  lift  — old scene sinks back and blurs, new one rises from slightly larger and sharpens (default)
 *  push  — new scene pushes up from below, old one slides up and fades (good for lists → next point)
 *  zoom  — old scene zooms through the viewer, new one settles in (good for big reveals)
 *  flap  — horizontal blinds close and reopen, a nod to the split-flap board (good into job lists)
 */
type P = Record<string, never>;
type Props = TransitionPresentationComponentProps<P>;

const Lift: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.inOut(p);
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill style={{ opacity: 1 - e, scale: String(1 - 0.06 * e), filter: `blur(${e * 14}px)`, translate: `0px ${-40 * e}px` }}>{children}</AbsoluteFill>
    );
  }
  return <AbsoluteFill style={{ opacity: e, scale: String(1.06 - 0.06 * e), filter: `blur(${(1 - e) * 14}px)`, translate: `0px ${40 * (1 - e)}px` }}>{children}</AbsoluteFill>;
};

const Push: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.inOut(p);
  if (presentationDirection === "exiting") {
    return <AbsoluteFill style={{ translate: `0px ${-35 * e}%`, opacity: 1 - e * 0.9, filter: `blur(${e * 6}px)` }}>{children}</AbsoluteFill>;
  }
  return <AbsoluteFill style={{ translate: `0px ${(1 - e) * 100}%`, filter: `blur(${(1 - e) * 6}px)` }}>{children}</AbsoluteFill>;
};

const Zoom: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  if (presentationDirection === "exiting") {
    const e = EASE.in(p);
    return <AbsoluteFill style={{ scale: String(1 + 0.5 * e), opacity: 1 - e, filter: `blur(${e * 20}px)` }}>{children}</AbsoluteFill>;
  }
  const e = EASE.out(p);
  return <AbsoluteFill style={{ scale: String(0.82 + 0.18 * e), opacity: interpolate(e, [0, 0.5], [0, 1], { extrapolateRight: "clamp" }), filter: `blur(${(1 - e) * 12}px)` }}>{children}</AbsoluteFill>;
};

const BLINDS = 8;
const Flap: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  // first half: blinds close over the old scene; second half: they open on the new one
  const isClosing = presentationDirection === "exiting";
  const local = isClosing ? Math.min(1, p * 2) : Math.max(0, p * 2 - 1);
  const isVisible = isClosing ? p < 0.5 : p >= 0.5;
  const e = EASE.inOut(local);
  const cover = isClosing ? e : 1 - e; // 0 = open, 1 = fully covered
  return (
    <AbsoluteFill style={{ opacity: isVisible ? 1 : 0 }}>
      {children}
      {Array.from({ length: BLINDS }).map((_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: `${(i * 100) / BLINDS}%`,
            height: `${100 / BLINDS + 0.2}%`,
            background: "linear-gradient(180deg, #243458, #0C1628)",
            transformOrigin: "50% 0%",
            scale: `1 ${Math.min(1, Math.max(0, cover * 1.15 - (i / BLINDS) * 0.15))}`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const make = (component: React.FC<Props>): TransitionPresentation<P> => ({ component, props: {} });

export const PRESENTATIONS = {
  lift: make(Lift),
  push: make(Push),
  zoom: make(Zoom),
  flap: make(Flap),
} as const;

export type TransitionName = keyof typeof PRESENTATIONS;
