import type { TransitionPresentation } from "@remotion/transitions";
import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { blurOf, EASE } from "./motion";
import { DirectionalBlur, edgeAt, type Gap, mix, plain, type Props, ramp, range, Smear, SMEAR_COPIES, smearOf, softSide, STEADY, toSigma, useFrameSize } from "./seamlessTools";
import { COLORS } from "./theme";
import { type MaskShape, maskReveal, SEAMLESS } from "./transitions-seamless";

/**
 * Scene transitions. All are CSS-only (transform / opacity / filter / mask: fast to render).
 * Each one is a single camera move that fills the whole time it gets: the exiting and entering halves share EASE.cine, so
 * their speeds agree. The two scenes are never laid over each other: they are apart in space (push, slide), or a soft gap
 * runs through the picture with the old scene on one side and the new one on the other (lift, zoom, crossDissolve,
 * smashCut). So no frame has two texts in one place, and none is empty.
 *  lift          — camera cranes up: old scene sinks back and away, new one rises from depth (default)
 *  push          — vertical push: old scene is pushed up and back, new one arrives from below (lists, steps)
 *  slide         — sideways slide past a slightly deeper middle (compare: "the other side")
 *  zoom          — dolly through the old scene into the new one (big reveals)
 *  wipe          — a yellow sign with an ink leading edge sweeps across and uncovers the next scene (data)
 *  flap          — a wave of departure-board slats: each turns shut on the old scene and opens on the new one (job lists)
 *  crossDissolve — the old scene melts into the next: it goes out of focus along a wide soft edge, B comes into focus behind it
 *  smashCut      — for a surprise: a short breath, then the camera is pulled back at once and the old scene is only a
 *                  point in the middle of the new one; it feels sudden, but starts and lands softly and has no flash
 * The hidden cuts (matchMorph, zoomThrough, maskReveal, whipPan, lightSweep and more) are in transitions-seamless.tsx.
 */
const INK = "#0C1628";

/* ------------------------------------------------------------------ lift */
const LIFT_GAP: Gap = { gap: 3, soft: 16 };
const Lift: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { H } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const e = EASE.cine(p);
  // the new scene travels further than the old one: parallax between the two layers
  const way = H * (isExiting ? 0.1 : 0.14);
  const sigma = toSigma(smearOf(EASE.cine, p, frames) * way);
  return (
    <AbsoluteFill style={{ maskImage: softSide(isExiting ? "after" : "before", edgeAt(EASE.camera(p), 100, LIFT_GAP), "linear-gradient(to top", LIFT_GAP) }}>
      <AbsoluteFill style={{ scale: String(isExiting ? 1 - 0.08 * e : 0.94 + 0.06 * e), translate: `0px ${((isExiting ? -e : 1 - e) * way).toFixed(1)}px` }}>
        <DirectionalBlur y={sigma}>{children}</DirectionalBlur>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ push, slide */
/** Two pages next to each other pass by; in the middle of the way the camera stands a little further back. */
const DEEP = 0.07;
const BLUR_SHARE = 0.7; // text is all edges: the full smear of a page would look like fog
const PUSH_WAY = 0.6; // of the height: the pages are only as far apart as their content is high, so the middle is never empty
const Push: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const e = EASE.cine(p);
  const way = H * (W > H ? 0.76 : PUSH_WAY);
  const sigma = toSigma(smearOf(EASE.cine, p, frames) * way) * BLUR_SHARE;
  // what goes up fades out below the site name, which stands there
  const top = mix(-0.2, W > H ? 0.1 : 0.14, ramp(e, 0, 0.1)) * H;
  return (
    <AbsoluteFill style={{ opacity: isExiting ? 1 - ramp(e, 0.74, 0.99) : ramp(e, 0, 0.16), maskImage: isExiting ? `linear-gradient(transparent ${top.toFixed(1)}px, #000 ${(top + H * 0.09).toFixed(1)}px)` : undefined }}>
      <AbsoluteFill style={{ scale: String(1 - DEEP * (isExiting ? e : 1 - e)), translate: `0px ${((isExiting ? -e : 1 - e) * way).toFixed(1)}px` }}>
        <DirectionalBlur y={sigma}>{children}</DirectionalBlur>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Slide: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const e = EASE.cine(p);
  const sigma = toSigma(smearOf(EASE.cine, p, frames) * W) * BLUR_SHARE;
  return (
    <AbsoluteFill style={{ opacity: isExiting ? 1 - ramp(e, 0.6, 0.98) : 1, scale: String(1 - DEEP * (isExiting ? e : 1 - e)), translate: `${((isExiting ? -e : 1 - e) * W).toFixed(1)}px 0px` }}>
      <DirectionalBlur x={sigma}>{children}</DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ zoom, smashCut */
const MIDDLE = "50% 44%"; // the middle of what a scene shows, in both formats
type DollyProps = { factor: number; ease: (p: number) => number; open: (p: number) => number };
/**
 * The camera moves along its own axis: both scenes grow (or shrink) by the same factor every moment, and a round soft gap
 * parts them. Going in (`factor` over 1) B comes out of the middle of A; pulled back, A becomes a point in the middle of B.
 */
const dolly = ({ factor, ease, open }: DollyProps): React.FC<Props> => {
  const Dolly: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
    const { W, H, u } = useFrameSize();
    const isExiting = presentationDirection === "exiting";
    const zoom = (q: number) => factor ** (ease(Math.min(1, Math.max(0, q))) - (isExiting ? 0 : 1));
    const smear = smearOf((q) => Math.log(zoom(q)), p, frames) * Math.min(W, H) * 0.45;
    const isInMiddle = isExiting === factor < 1;
    const gap: Gap = { gap: 26 * u, soft: 200 * u, unit: "px" };
    const edge = edgeAt(open(p), Math.hypot(W / 2, H * 0.56), gap);
    return (
      <AbsoluteFill style={{ maskImage: softSide(isInMiddle ? "before" : "after", edge, `radial-gradient(circle at ${MIDDLE}`, gap) }}>
        <Smear p={p} frames={frames} isFast={smear > 3} step={smear / SMEAR_COPIES / 2.4} at={(q) => ({ transform: `scale(${zoom(q).toFixed(4)})`, transformOrigin: MIDDLE })}>
          {children}
        </Smear>
      </AbsoluteFill>
    );
  };
  return Dolly;
};
const Zoom = dolly({ factor: 2.4, ease: EASE.cine, open: (p) => EASE.camera(p) ** 1.2 });
const SMASH = Easing.bezier(0.7, 0, 0.14, 1); // a breath, one very fast stretch, a long landing
const SmashCut = dolly({ factor: 0.34, ease: SMASH, open: (p) => (1 - SMASH(p)) ** 1.2 });

/* ------------------------------------------------------------------ crossDissolve */
const MELT_GAP: Gap = { gap: 1, soft: 30 };
const MELT_BLUR = 13; // px at 1080: enough that no word can be read while it melts
const CrossDissolve: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const e = EASE.camera(p);
  // out of focus first, then away; the next one is there first, then in focus. Both drift the same way
  const off = isExiting ? EASE.camera(ramp(e, 0, 0.62)) : 1 - EASE.camera(ramp(e, 0.42, 1));
  return (
    <AbsoluteFill style={{ maskImage: softSide(isExiting ? "after" : "before", edgeAt(e, 100, MELT_GAP), "linear-gradient(115deg", MELT_GAP) }}>
      <AbsoluteFill style={{ scale: String(isExiting ? 1 + 0.05 * e : 0.95 + 0.05 * e), transform: STEADY, transformOrigin: MIDDLE, filter: blurOf(off * MELT_BLUR * u) }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ wipe */
const WIPE_PANEL = 0.42; // sign width, part of the frame: narrower than the frame, so it never fills it
const WIPE_PARALLAX_PX = 36;
const Wipe: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, u } = useFrameSize();
  const e = EASE.cine(p);
  const wide = W * WIPE_PANEL;
  const trail = mix(-wide - 20 * u, W + 20 * u, e); // the sign's trailing (left) edge
  const under = 40 * u; // both scenes end under the sign, so its smeared edge shows the background only
  if (presentationDirection === "exiting") {
    // the old scene stays visible right of the sign
    return (
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${Math.min(W, Math.max(0, trail + wide - under)).toFixed(1)}px)` }}>
        <AbsoluteFill style={{ translate: `${WIPE_PARALLAX_PX * e}px 0px` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {/* the new scene is uncovered left of the sign */}
      <AbsoluteFill style={{ clipPath: `inset(0 ${Math.min(W, Math.max(0, W - trail - under)).toFixed(1)}px 0 0)` }}>
        <AbsoluteFill style={{ translate: `${-WIPE_PARALLAX_PX * (1 - e)}px 0px` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      <DirectionalBlur x={toSigma(smearOf(EASE.cine, p, frames) * (W + wide))}>
        {/* yellow, not navy: the logo and site name stay readable while the sign passes behind them */}
        <div style={{ position: "absolute", top: -20, bottom: -20, left: trail, width: wide, background: COLORS.yellow, borderLeft: `6px solid ${INK}`, borderRight: `18px solid ${INK}`, boxSizing: "border-box" }} />
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ flap */
const SLAT_TIME = 0.56; // part of the whole time one slat takes to turn shut and open again
const SLAT_NAVY = "linear-gradient(180deg, #2B3D66 0%, #243458 12%, #101A30 70%, #0C1628 100%)";
const SLAT_HEAD = `linear-gradient(180deg, #FFDF8A 0%, ${COLORS.yellow} 14%, ${COLORS.yellow} 78%, #E9AE1C 100%)`;
/** The top slat is the yellow head of the board, as high as the site name needs: the name stands readable in front of it. */
const Flap: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H } = useFrameSize();
  const slats = W > H ? 8 : 7;
  const isExiting = presentationDirection === "exiting";
  const high = H / slats;
  // a wave from top to bottom: above it the new scene, below it the old one, never the whole board at once
  const state = range(slats).map((i) => {
    const from = (i / (slats - 1)) * (1 - SLAT_TIME);
    const t = ramp(p, from, from + SLAT_TIME);
    return { isNew: t >= 0.5, closed: t < 0.5 ? EASE.camera(t * 2) : 1 - EASE.camera(t * 2 - 1) }; // 0 = edge-on (open), 1 = flat (covering)
  });
  const turned = state.filter((slat) => slat.isNew).length * high;
  // the scene behind the board breathes a little, so the board is not a flat cut
  const depth = EASE.camera(p);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: isExiting ? `inset(${turned.toFixed(1)}px 0 0 0)` : `inset(0 0 ${(H - turned).toFixed(1)}px 0)` }}>
        <AbsoluteFill style={{ scale: String(isExiting ? 1 - 0.03 * depth : 1.03 - 0.03 * depth) }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {!isExiting && state.map(({ closed }, i) => {
        if (closed <= 0.001) return null;
        const sheen = Math.sin(Math.PI * closed); // light catches the flap while it turns
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: i * high,
              height: high + 2,
              background: i ? SLAT_NAVY : SLAT_HEAD,
              // each slat is a flap: a light top edge, a dark hinge at the bottom, a pin at each end
              boxShadow: `inset 0 3px 0 rgba(255,255,255,${0.16 + 0.3 * sheen}), inset 0 -5px 0 rgba(0,0,0,0.45)`,
              transformOrigin: "50% 0%",
              // hinged at the top edge: 90deg is edge-on to the viewer, 0deg lies flat on the board
              transform: `perspective(1400px) rotateX(${(-90 * (1 - closed)).toFixed(2)}deg)`,
              opacity: ramp(closed, 0, 0.06), // edge-on it is a line across the picture, which fades in and out
            }}
          >
            {[2, 98].map((x) => (
              <div key={x} style={{ position: "absolute", left: `${x}%`, bottom: 6, width: 14, height: 14, marginLeft: -7, borderRadius: 7, background: "radial-gradient(circle at 35% 30%, #8795B3, #3A4763 60%, #1C2538)" }} />
            ))}
            {i > 0 && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(170,205,255,${(0.42 * sheen).toFixed(3)}) 0%, rgba(170,205,255,0) 65%)` }} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const PRESENTATIONS = {
  lift: plain(Lift),
  push: plain(Push),
  slide: plain(Slide),
  zoom: plain(Zoom),
  wipe: plain(Wipe),
  flap: plain(Flap),
  crossDissolve: plain(CrossDissolve),
  smashCut: plain(SmashCut),
  ...SEAMLESS,
} as const;

export type TransitionName = keyof typeof PRESENTATIONS;
export const isTransitionName = (name: unknown): name is TransitionName => typeof name === "string" && name in PRESENTATIONS;

/** The presentation for a scene; `shape` is the opening of `maskReveal` and ignored by the others. */
export const getPresentation = (name: TransitionName, shape?: MaskShape): TransitionPresentation<Record<string, unknown>> =>
  (name === "maskReveal" && shape ? maskReveal({ shape }) : PRESENTATIONS[name]) as TransitionPresentation<Record<string, unknown>>;
