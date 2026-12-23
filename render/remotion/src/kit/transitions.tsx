import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { clamp, EASE } from "./motion";
import { COLORS } from "./theme";
import { type MaskShape, maskReveal, SEAMLESS } from "./transitions-seamless";

/**
 * Scene transitions. All are CSS-only (transform / opacity / filter / clip-path: fast to render).
 * Each one is a single camera move: the exiting and entering halves share EASE.cine, so their speeds agree.
 *  lift  — camera cranes up: old scene sinks back and away, new one rises from depth (default)
 *  push  — vertical push: old scene is pushed up and back, new one arrives from below (lists, steps)
 *  slide — sideways parallax slide (compare: "the other side")
 *  zoom  — dolly through the old scene into the new one (big reveals)
 *  wipe  — a yellow sign with an ink leading edge sweeps across and uncovers the next scene (data)
 *  flap  — departure-board slats turn shut and open again (job lists)
 * The hidden cuts (matchMorph, zoomThrough, maskReveal, whipPan, lightSweep and more) are in transitions-seamless.tsx.
 */
type P = Record<string, never>;
type Props = TransitionPresentationComponentProps<P>;

const BLUR_OFF_PX = 0.3; // below this the filter is dropped, so nothing is ever blurred at rest
const INK = "#0C1628";
const SIGN_YELLOW = COLORS.yellow;

/** Fake motion blur: peaks in the fast middle of the move, exactly zero at both ends. */
const getMotionBlur = (p: number, peakPx: number): string | undefined => {
  const px = Math.sin(Math.PI * p) ** 2 * peakPx;
  return px > BLUR_OFF_PX ? `blur(${px.toFixed(2)}px)` : undefined;
};

// The new scene's own content only starts to appear half-way through, so the old scene has to carry the frame
// until then: it stays solid for the first third and is gone just before the end.
const getExitOpacity = (p: number) => interpolate(p, [0.3, 0.85], [1, 0], clamp);
const getEnterOpacity = (p: number) => interpolate(p, [0.3, 0.8], [0, 1], clamp);

const Lift: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.cine(p);
  const filter = getMotionBlur(p, 5);
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill style={{ opacity: getExitOpacity(p), scale: String(1 - 0.07 * e), translate: `0px ${-140 * e}px`, filter }}>
        {children}
      </AbsoluteFill>
    );
  }
  // the new scene travels further than the old one: parallax between the two layers
  return (
    <AbsoluteFill style={{ opacity: getEnterOpacity(p), scale: String(0.93 + 0.07 * e), translate: `0px ${200 * (1 - e)}px`, filter }}>
      {children}
    </AbsoluteFill>
  );
};

const Push: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.cine(p);
  const filter = getMotionBlur(p, 7);
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill style={{ opacity: getExitOpacity(p), scale: String(1 - 0.08 * e), translate: `0px ${-55 * e}%`, filter }}>
        {children}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: getEnterOpacity(p), scale: String(0.95 + 0.05 * e), translate: `0px ${70 * (1 - e)}%`, filter }}>
      {children}
    </AbsoluteFill>
  );
};

const Slide: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.cine(p);
  const filter = getMotionBlur(p, 7);
  if (presentationDirection === "exiting") {
    return (
      <AbsoluteFill style={{ opacity: getExitOpacity(p), scale: String(1 - 0.06 * e), translate: `${-45 * e}% 0px`, filter }}>
        {children}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: getEnterOpacity(p), scale: String(0.96 + 0.04 * e), translate: `${70 * (1 - e)}% 0px`, filter }}>
      {children}
    </AbsoluteFill>
  );
};

const Zoom: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.cine(p);
  const filter = getMotionBlur(p, 8);
  if (presentationDirection === "exiting") {
    // the old scene passes through the lens
    return (
      <AbsoluteFill style={{ opacity: getExitOpacity(p), scale: String(1 + 0.7 * e), filter }}>{children}</AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: getEnterOpacity(p), scale: String(0.72 + 0.28 * e), filter }}>{children}</AbsoluteFill>
  );
};

const WIPE_PANEL_PCT = 42; // sign width in % of the frame: narrower than the frame, so it never fills it
const WIPE_PARALLAX_PX = 36;
const Wipe: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const e = EASE.cine(p);
  const lead = e * (100 + WIPE_PANEL_PCT); // the sign's leading (right) edge, % of width
  const trail = lead - WIPE_PANEL_PCT; // its trailing (left) edge
  const isMoving = p > 0 && p < 1; // no clip-path at rest: nothing may be sliced
  if (presentationDirection === "exiting") {
    // the old scene stays visible right of the sign
    return (
      <AbsoluteFill style={{ clipPath: isMoving ? `inset(0 0 0 ${Math.min(100, lead)}%)` : undefined, opacity: p >= 1 ? 0 : 1 }}>
        <AbsoluteFill style={{ translate: `${WIPE_PARALLAX_PX * e}px 0px` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {/* the new scene is uncovered left of the sign */}
      <AbsoluteFill style={{ clipPath: isMoving ? `inset(0 ${100 - Math.max(0, trail)}% 0 0)` : undefined }}>
        <AbsoluteFill style={{ translate: `${-WIPE_PARALLAX_PX * (1 - e)}px 0px` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {isMoving && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${trail}%`,
            width: `${WIPE_PANEL_PCT}%`,
            // yellow, not navy: the logo and site name stay readable while the sign passes behind them
            background: SIGN_YELLOW,
            borderLeft: `6px solid ${INK}`,
            borderRight: `18px solid ${INK}`,
            boxSizing: "border-box",
            filter: getMotionBlur(p, 3),
          }}
        />
      )}
    </AbsoluteFill>
  );
};

const SLATS = 8;
const SLAT_STAGGER = 0.5; // the last slat starts half a move after the first
const Flap: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  // first half: slats turn shut over the old scene; second half: they turn open on the new one
  const isClosing = presentationDirection === "exiting";
  const local = isClosing ? Math.min(1, p * 2) : Math.max(0, p * 2 - 1);
  const isVisible = isClosing ? p < 0.5 : p >= 0.5;
  const depth = EASE.inOut(local);
  // the scene behind the board breathes a little, so the board is not a flat cut
  const sceneScale = isClosing ? 1 - 0.03 * depth : 1.03 - 0.03 * depth;
  return (
    <AbsoluteFill style={{ opacity: isVisible ? 1 : 0 }}>
      <AbsoluteFill style={{ scale: String(sceneScale) }}>{children}</AbsoluteFill>
      {Array.from({ length: SLATS }).map((_, i) => {
        const t = Math.min(1, Math.max(0, local * (1 + SLAT_STAGGER) - (i / (SLATS - 1)) * SLAT_STAGGER));
        const turn = EASE.inOut(t);
        const closed = isClosing ? turn : 1 - turn; // 0 = edge-on (open), 1 = flat (covering)
        if (closed <= 0.001) return null;
        const sheen = Math.sin(Math.PI * closed); // light catches the flap while it turns
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${(i * 100) / SLATS}%`,
              height: `${100 / SLATS + 0.2}%`,
              background: "linear-gradient(180deg, #2B3D66 0%, #243458 12%, #101A30 70%, #0C1628 100%)",
              // each slat is a flap: a light top edge, a dark hinge at the bottom, a pin at each end
              boxShadow: `inset 0 3px 0 rgba(255,255,255,${0.16 + 0.3 * sheen}), inset 0 -5px 0 rgba(0,0,0,0.45)`,
              transformOrigin: "50% 0%",
              // hinged at the top edge: 90deg is edge-on to the viewer, 0deg lies flat on the board
              transform: `perspective(1400px) rotateX(${(-90 * (1 - closed)).toFixed(2)}deg)`,
            }}
          >
            {[2, 98].map((x) => (
              <div key={x} style={{ position: "absolute", left: `${x}%`, bottom: 6, width: 14, height: 14, marginLeft: -7, borderRadius: 7, background: "radial-gradient(circle at 35% 30%, #8795B3, #3A4763 60%, #1C2538)" }} />
            ))}
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(170,205,255,${(0.42 * sheen).toFixed(3)}) 0%, rgba(170,205,255,0) 65%)` }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const make = (component: React.FC<Props>): TransitionPresentation<P> => ({ component, props: {} });

export const PRESENTATIONS = {
  lift: make(Lift),
  push: make(Push),
  slide: make(Slide),
  zoom: make(Zoom),
  wipe: make(Wipe),
  flap: make(Flap),
  ...SEAMLESS,
} as const;

export type TransitionName = keyof typeof PRESENTATIONS;
export const isTransitionName = (name: unknown): name is TransitionName => typeof name === "string" && name in PRESENTATIONS;

/** The presentation for a scene; `shape` is the opening of `maskReveal` and ignored by the others. */
export const getPresentation = (name: TransitionName, shape?: MaskShape): TransitionPresentation<Record<string, unknown>> =>
  (name === "maskReveal" && shape ? maskReveal({ shape }) : PRESENTATIONS[name]) as TransitionPresentation<Record<string, unknown>>;
