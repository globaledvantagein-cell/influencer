import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AbsoluteFill, continueRender, delayRender, interpolate, useVideoConfig } from "remotion";
import { fontsReady } from "./fonts";
import { clamp, EASE } from "./motion";
import { COLORS } from "./theme";

/**
 * Seamless transitions: the cuts film editors hide. The eye follows one movement and does not see where scene A ends.
 *  matchMorph   — the hero object of A flies into the place of B's hero object and becomes it
 *  zoomThrough  — the camera dives into the middle of A and comes out in B
 *  maskReveal   — B opens inside a shape (circle, stamp, pin, house, keyhole)
 *  whipPan      — the camera is thrown sideways; whipTilt: the same upwards
 *  lightSweep   — a soft diagonal glow passes, the scenes swap under it
 *  cameraRoll   — the camera rolls a quarter turn
 *  tramPass     — a tram drives past close to the camera, the cut is behind it
 *  paperStorm   — forms, letters and tickets blow past the camera, the cut is behind them
 *  pagePeel     — A is the top sheet of a pad and is peeled off
 *  ticketTear   — A is torn in two along a ragged edge
 *  doorsOpen    — A is on two tram doors: they come out a little, then slide apart
 *  cubeTurn     — the scenes sit on two sides of a box that turns
 *  mapFold      — A folds up like a road map while B unfolds
 *  rackFocus    — the lens lets go of A and finds B
 *  inkSpread    — a drop of ink runs over the paper, B is inside it
 *  rollerPaint  — a paint roller rolls B onto the wall
 *  routeGrow    — a tram line draws itself across the picture and widens until it is the next scene
 *  mapHop       — A shrinks into a map pin, a route runs to the next pin, that one opens as B
 *  sheetToss    — A turns out to be a sheet of paper and is thrown away
 *
 * Rules they all keep: scenes are transparent, so the background and the brand mark never move; every pixel shows A, B
 * or something solid between them, so no frame is empty; at progress 0 and 1 the scene is untouched (no filter, clip or
 * transform). Motion blur follows the camera rule of a 180° shutter: a point smears over half the way it moves in
 * one frame. Made for 8 to 15 frames.
 */
type Props<T extends Record<string, unknown> = Record<string, never>> = TransitionPresentationComponentProps<T>;
type Point = [number, number];

const INK = "#0C1628";
const PAPER = "#FFFFFF";
const SHUTTER = 0.5; // 180°: the shutter is open for half of every frame
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (p: number, from: number, to: number) => interpolate(p, [from, to], [0, 1], clamp);
/** A steady pick from 0 to 1 for thing number `i`. */
const pick = (i: number, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const toPath = (points: Point[]) => `M${points.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}Z`;
/** Lines are drawn for a 1080 px wide phone frame; `u` keeps them the same on 16:9. */
const useFrameSize = () => {
  const { width: W, height: H } = useVideoConfig();
  return { W, H, u: Math.min(W, H) / 1080, whole: `M0 0H${W}V${H}H0Z` };
};

/** Before and after the move a scene is shown exactly as it is; only in between the transition gets to draw it. */
const whileMoving = <T extends Record<string, unknown>>(Move: React.FC<Props<T>>): React.FC<Props<T>> => {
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
const whip = (p: number) => EASE.inOut(Math.min(1, p / 0.88)) + 0.014 * Math.sin(Math.PI * ramp(p, 0.72, 1)) ** 2;
/** How far `move` travels while the shutter is open around progress `p`. */
const smearOf = (move: (p: number) => number, p: number, frames: number) => {
  const half = SHUTTER / frames / 2;
  return Math.abs(move(Math.min(1, p + half)) - move(Math.max(0, p - half)));
};
/** An even smear of length L has the spread L / √12: the blur that looks the same. */
const toSigma = (lengthPx: number) => lengthPx / Math.sqrt(12);

/** Blur along one axis only. The filter area is larger than the frame, so nothing is cut at its edge. */
const DirectionalBlur: React.FC<{ x?: number; y?: number; children: React.ReactNode }> = ({ x = 0, y = 0, children }) => {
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
const SMEAR_COPIES = 8;
const Smear: React.FC<{ p: number; frames: number; isFast: boolean; step?: number; at: (p: number) => React.CSSProperties; children: React.ReactNode }> = ({ p, frames, isFast, step = 0, at, children }) => {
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

/* ------------------------------------------------------------------ matchMorph */
type Box = { x: number; y: number; size: number };
const HERO = "[data-scene-object]";
/** Shows the hero object alone, or everything but it. Clip shapes stay visible, or the drawings would lose them. */
const HERO_CSS = `
.ej-hero-only *{visibility:hidden}
.ej-hero-only ${HERO},.ej-hero-only ${HERO} *{visibility:visible}
.ej-hero-off ${HERO},.ej-hero-off ${HERO} *{visibility:hidden}
.ej-hero-only clipPath *,.ej-hero-off clipPath *,.ej-hero-only mask *,.ej-hero-off mask *{visibility:visible!important}`;

/** Middle and size of the hero object of both scenes, in frame pixels; null = that scene has none. */
const useHeroBoxes = (root: React.RefObject<HTMLDivElement | null>) => {
  const { width } = useVideoConfig();
  const [boxes, setBoxes] = useState<{ from: Box | null; to: Box | null }>({ from: null, to: null });
  const [handle] = useState(() => delayRender("matchMorph: finding the hero objects"));
  const measure = useCallback(() => {
    const mine = root.current;
    // the two scenes are neighbours in the page: walk up until both are inside
    let around: HTMLElement | null = mine;
    while (around && !(around.querySelector('[data-match="exiting"]') && around.querySelector('[data-match="entering"]'))) around = around.parentElement;
    const find = (side: string): Box | null => {
      const stage = around?.querySelector(`[data-match="${side}"]`);
      const hero = stage?.querySelector(HERO);
      if (!stage || !hero) return null;
      const frame = stage.getBoundingClientRect();
      const r = hero.getBoundingClientRect();
      const k = width / Math.max(1, frame.width); // the Studio and scaled renders show the frame smaller
      return { x: (r.left + r.width / 2 - frame.left) * k, y: (r.top + r.height / 2 - frame.top) * k, size: r.width * k };
    };
    const next = { from: find("exiting"), to: find("entering") };
    const isSame = (a: Box | null, b: Box | null) => (a && b ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.size - b.size) < 0.05 : a === b);
    setBoxes((old) => (isSame(old.from, next.from) && isSame(old.to, next.to) ? old : next));
  }, [root, width]);
  useLayoutEffect(measure);
  useEffect(() => {
    let isLive = true;
    // one step after every FitBox has taken its final size (they wait for the same promise)
    fontsReady.then(() => undefined).then(() => {
      if (isLive) flushSync(measure);
      continueRender(handle);
    });
    return () => {
      isLive = false;
    };
  }, [handle, measure]);
  return boxes;
};

const MatchMorph: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H } = useFrameSize();
  const root = useRef<HTMLDivElement>(null);
  const found = useHeroBoxes(root);
  const isExiting = presentationDirection === "exiting";
  // a scene without a hero object: the other one's object grows out of, or shrinks into, the middle of the picture
  const middle: Box = { x: W / 2, y: H * 0.42, size: Math.min(W, H) * 0.12 };
  const from = found.from ?? middle;
  const to = found.to ?? middle;
  const own = isExiting ? from : to;
  const e = EASE.inOut(p);
  const size = from.size * (to.size / from.size) ** e;
  const now = { x: mix(from.x, to.x, e), y: mix(from.y, to.y, e) - Math.sin(Math.PI * e) * H * 0.02 };
  const k = size / own.size;
  // same place, same size: the drawings change over in four frames around the fastest moment
  const seen = isExiting ? 1 - ramp(p, 0.46, 0.66) : ramp(p, 0.3, 0.5);
  const rest = isExiting ? 1 - ramp(p, 0.12, 0.5) : ramp(p, 0.42, 0.85);
  return (
    <AbsoluteFill ref={root}>
      <style>{HERO_CSS}</style>
      <AbsoluteFill data-match={presentationDirection} className="ej-hero-off" style={{ opacity: rest }}>
        {children}
      </AbsoluteFill>
      <AbsoluteFill className="ej-hero-only" style={{ opacity: seen, transformOrigin: "0 0", transform: `translate(${(now.x - own.x * k).toFixed(2)}px, ${(now.y - own.y * k).toFixed(2)}px) scale(${k.toFixed(4)})` }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ zoomThrough */
/**
 * Moving at a steady speed towards something multiplies its size by the same factor every moment, so the zoom runs on
 * a power curve. A rushes past the edges of the frame while B, already moving at the same speed, comes out of the middle.
 */
const DIVE = 7; // the whole dive makes things 7 times larger
const DIVE_AT = "50% 44%"; // the middle of the safe area on both formats
const ZoomThrough: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const zoom = (q: number) => DIVE ** (EASE.camera(Math.min(1, Math.max(0, q))) - (isExiting ? 0 : 1));
  // the hole in A that B comes through grows with the same zoom
  const radius = Math.hypot(W, H) * 0.075 * DIVE ** (EASE.camera(p) * 1.25) * ramp(p, 0.1, 0.42);
  const soft = radius * 0.45;
  const hole = isExiting
    ? `radial-gradient(circle at ${DIVE_AT}, transparent ${(radius - soft).toFixed(1)}px, #000 ${(radius + soft).toFixed(1)}px)`
    : `radial-gradient(circle at ${DIVE_AT}, #000 ${(radius - soft).toFixed(1)}px, transparent ${(radius + soft).toFixed(1)}px)`;
  const smear = smearOf(zoom, p, frames) * W * 0.4;
  return (
    <AbsoluteFill style={{ maskImage: hole }}>
      <Smear p={p} frames={frames} isFast={smear > 4} step={smear / SMEAR_COPIES / 2.4} at={(q) => ({ transform: `scale(${zoom(q).toFixed(4)})`, transformOrigin: DIVE_AT })}>
        {children}
      </Smear>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ maskReveal */
export type MaskShape = "circle" | "stamp" | "pin" | "house" | "keyhole";
/** Edge of a postage stamp, half width w and half height h. */
const perforated = (w: number, h: number): Point[] => {
  const side = (from: Point, to: Point, bites: number, inward: Point): Point[] =>
    range(bites).flatMap((b) =>
      range(7).map((k): Point => {
        const a = (k / 6) * Math.PI;
        const at = (b + 0.5 - Math.cos(a) * 0.3) / bites;
        const deep = (Math.sin(a) * 0.3 * Math.hypot(to[0] - from[0], to[1] - from[1])) / bites;
        return [mix(from[0], to[0], at) + inward[0] * deep, mix(from[1], to[1], at) + inward[1] * deep];
      }),
    );
  return [...side([-w, -h], [w, -h], 9, [0, 1]), ...side([w, -h], [w, h], 11, [-1, 0]), ...side([w, h], [-w, h], 9, [0, -1]), ...side([-w, h], [-w, -h], 11, [1, 0])];
};
const ring = (r: number): Point[] => range(96).map((i) => [Math.cos((i / 48) * Math.PI) * r, Math.sin((i / 48) * Math.PI) * r]);
const HOUSE: Point[] = [[0, -1.75], [0.72, -1.12], [0.72, -1.5], [1.06, -1.5], [1.06, -0.82], [1.62, -0.33], [1.25, -0.33], [1.25, 1.2], [-1.25, 1.2], [-1.25, -0.33], [-1.62, -0.33]];
const KEYHOLE: Point[] = [...range(53).map((i): Point => { const a = ((128 + i * 5.46) / 180) * Math.PI; return [Math.cos(a) * 1.04, Math.sin(a) * 1.04]; }), [1.05, 2.5], [-1.05, 2.5]];
/**
 * `window` is the opening B is seen through, `body` the solid thing around it; without a body the window gets a sign
 * border. Around (0, 0); the circle of radius 1 always fits into the window, so it can grow over the whole frame.
 */
const SHAPES: Record<MaskShape, { window: Point[]; body?: Point[]; fill?: string; tilt?: number }> = {
  circle: { window: ring(1.02) },
  // a postage stamp: white border with half round bites along all four sides
  stamp: { window: [[-1.02, -1.3], [1.02, -1.3], [1.02, 1.3], [-1.02, 1.3]], body: perforated(1.36, 1.64), fill: PAPER, tilt: -9 },
  // a map pin: a red head whose sides run down to the point, the window is the hole in the head
  pin: {
    window: ring(1.02),
    body: [
      ...range(61).map((i): Point => { const a = ((150 + i * 4) / 180) * Math.PI; return [Math.cos(a) * 1.5, Math.sin(a) * 1.5]; }),
      ...range(12).map((i): Point => { const k = (i + 1) / 12; return [1.3 * (1 - k) ** 1.15, 0.75 + 2.5 * k]; }),
      ...range(11).map((i): Point => { const k = 1 - (i + 1) / 12; return [-1.3 * (1 - k) ** 1.15, 0.75 + 2.5 * k]; }),
    ],
    fill: COLORS.flagRed,
  },
  house: { window: HOUSE },
  keyhole: { window: KEYHOLE },
};

type MaskProps = { shape?: MaskShape };
const MaskReveal: React.FC<Props<MaskProps>> = ({ children, presentationDirection, presentationProgress: p, passedProps }) => {
  const { W, H, u, whole } = useFrameSize();
  const { window: hole, body, fill, tilt = 0 } = SHAPES[passedProps.shape ?? "circle"];
  // first the shape pops up as a window you can read, then it opens over the whole frame at a steady zoom
  const small = Math.min(W, H) * 0.19;
  const full = Math.hypot(W, H) * 0.6;
  const open = ramp(p, 0.24, 1) ** 1.35;
  const r = Math.max(0.5, small * EASE.outBack(ramp(p, 0, 0.3)) * (full / small) ** open);
  const turn = ((tilt * (1 - open)) / 180) * Math.PI;
  const [cx, cy] = [W / 2, H * 0.44];
  const place = (points: Point[]) => toPath(points.map(([x, y]) => [cx + (x * Math.cos(turn) - y * Math.sin(turn)) * r, cy + (x * Math.sin(turn) + y * Math.cos(turn)) * r]));
  const outline = place(hole);
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: `path(evenodd, "${whole}${outline}")` }}>{children}</AbsoluteFill>;
  // inside the window B is a little nearer and settles back
  const near = 1 + 0.1 * (1 - EASE.out(ramp(p, 0.1, 1)));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `path("${outline}")` }}>
        <AbsoluteFill style={{ scale: String(near), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }} strokeLinejoin="round">
        {body ? (
          <path d={`${place(body)}${outline}`} fillRule="evenodd" fill={fill} stroke={INK} strokeWidth={10 * u} />
        ) : (
          <>
            <path d={outline} fill="none" stroke={INK} strokeWidth={42 * u} />
            <path d={outline} fill="none" stroke={COLORS.yellow} strokeWidth={26 * u} />
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ whipPan, whipTilt */
type WhipProps = { axis?: "x" | "y" };
const WHIP_GAP = 1.12; // the scenes stand this many frame widths apart
const WhipPan: React.FC<Props<WhipProps>> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames, passedProps }) => {
  const { W, H } = useFrameSize();
  const isSideways = passedProps.axis !== "y";
  const way = (isSideways ? W : H) * WHIP_GAP;
  const at = (presentationDirection === "exiting" ? 0 : way) - whip(p) * way;
  const sigma = toSigma(smearOf(whip, p, frames) * way) * 1.5; // a hand-held whip is shot with a slower shutter
  return (
    <AbsoluteFill style={{ translate: isSideways ? `${at.toFixed(1)}px 0px` : `0px ${at.toFixed(1)}px` }}>
      <DirectionalBlur x={isSideways ? sigma : 0} y={isSideways ? 0 : sigma}>
        {children}
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ lightSweep */
const LIGHT_ANGLE = 112;
const LightSweepSwap: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const x = mix(-36, 136, mix(p, EASE.inOut(p), 0.5));
  const isExiting = presentationDirection === "exiting";
  const edge = `linear-gradient(${LIGHT_ANGLE}deg, ${isExiting ? "transparent" : "#000"} ${(x - 9).toFixed(2)}%, ${isExiting ? "#000" : "transparent"} ${(x + 9).toFixed(2)}%)`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ maskImage: edge }}>{children}</AbsoluteFill>
      {!isExiting && (
        // warm, not white: on a light picture it reads as sunlight and the brightness of the frame hardly changes
        <AbsoluteFill
          style={{
            background: `linear-gradient(${LIGHT_ANGLE}deg, rgba(255,206,90,0) ${x - 34}%, rgba(255,206,90,0.34) ${x - 17}%, rgba(255,238,190,0.94) ${x - 6}%, rgba(255,252,240,1) ${x}%, rgba(255,238,190,0.94) ${x + 6}%, rgba(255,206,90,0.34) ${x + 17}%, rgba(255,206,90,0) ${x + 34}%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cameraRoll */
const ROLL = 90;
const CameraRoll: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const turn = (q: number) => (whip(Math.min(1, Math.max(0, q))) - (isExiting ? 0 : 1)) * ROLL;
  const smear = ((smearOf(turn, p, frames) * Math.PI) / 180) * Math.hypot(W, H) * 0.3;
  const seen = isExiting ? 1 - ramp(p, 0.44, 0.56) : ramp(p, 0.4, 0.52);
  // the camera leans in while it rolls, so the corners stay filled
  const lean = (q: number) => 1 + 0.22 * Math.sin(Math.PI * Math.min(1, Math.max(0, q)));
  return (
    <AbsoluteFill style={{ opacity: seen }}>
      <Smear p={p} frames={frames} isFast={smear > 4} step={smear / SMEAR_COPIES / 2.4} at={(q) => ({ transform: `rotate(${turn(q).toFixed(3)}deg) scale(${lean(q).toFixed(4)})`, transformOrigin: "50% 44%" })}>
        {children}
      </Smear>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ tramPass */
/**
 * The side of a tram so close that its roof and wheels are out of the picture. Drawn 1000 high, as long as needed.
 * One long band of windows: many separate ones would pass as a flicker.
 */
const TramSide: React.FC<{ length: number }> = ({ length }) => {
  const line = { stroke: INK, strokeWidth: 9, strokeLinejoin: "round" as const };
  const body = `M70 -20 H${length - 70} Q${length} -20 ${length} 60 V1020 H0 V330 Q0 40 70 -20 Z`;
  const units = Math.max(1, Math.round((length - 300) / 900));
  const pitch = (length - 300) / units;
  return (
    <>
      <path d={body} fill={COLORS.blue} {...line} strokeWidth={12} />
      {/* light roof: the brand mark stands in front of it and has to stay readable */}
      <path d={`M16 158 H${length - 5} V60 Q${length - 5} -14 ${length - 70} -14 H70 Q30 40 16 158 Z`} fill="#FFF4D6" />
      <path d={`M14 160 H${length}`} {...line} />
      <path d={`M0 700 H${length} V830 H0 Z`} fill={PAPER} {...line} />
      <path d={`M0 752 H${length} V782 H0 Z`} fill={COLORS.flagRed} />
      <path d={`M0 900 H${length} V1020 H0 Z`} fill="#33405C" {...line} />
      {/* driver's window and lamp */}
      <path d="M34 360 Q34 200 96 190 H230 V560 H34 Z" fill="#CFE0FB" {...line} />
      <path d="M150 206 L66 450 M200 206 L110 500" stroke={PAPER} strokeWidth="16" strokeLinecap="round" opacity="0.8" />
      <rect x="22" y="612" width="70" height="46" rx="20" fill={COLORS.flagGold} {...line} />
      {range(units).map((i) => (
        <g key={i} transform={`translate(${244 + i * pitch} 0)`}>
          <rect x="0" y="190" width={pitch - 254} height="370" rx="26" fill="#CFE0FB" {...line} />
          <path d="M60 216 L20 440 M120 216 L50 530" stroke={PAPER} strokeWidth="16" strokeLinecap="round" opacity="0.8" />
          <path d={`M12 296 H${pitch - 266}`} stroke={INK} strokeWidth="7" />
          {/* door with two leaves */}
          <rect x={pitch - 240} y="180" width="200" height="710" rx="10" fill={COLORS.yellow} {...line} />
          <path d={`M${pitch - 140} 180 V890`} stroke={INK} strokeWidth="12" />
          <rect x={pitch - 222} y="208" width="64" height="462" rx="18" fill="#CFE0FB" {...line} strokeWidth={7} />
          <rect x={pitch - 122} y="208" width="64" height="462" rx="18" fill="#CFE0FB" {...line} strokeWidth={7} />
          <circle cx={pitch - 16} cy="640" r="15" fill={COLORS.green} {...line} strokeWidth={6} />
        </g>
      ))}
    </>
  );
};
const TramPass: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H } = useFrameSize();
  const long = W * 1.12 + H * 0.16;
  const start = W + H * 0.03;
  // a tram does not ease: it passes at one speed
  const nose = start - p * (start + long + H * 0.03);
  const speed = (start + long) / frames;
  const cutA = nose + H * 0.09;
  const cutB = nose + long - H * 0.09;
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: `inset(0 ${Math.max(0, W - cutA).toFixed(1)}px 0 0)` }}>{children}</AbsoluteFill>;
  // the air behind it pulls the new scene along a little
  const pull = 46 * (1 - EASE.out(ramp(p, 0.45, 1)));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${Math.min(W, Math.max(0, cutB)).toFixed(1)}px)` }}>
        <AbsoluteFill style={{ translate: `${-pull}px 0px` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      <DirectionalBlur x={toSigma(speed * SHUTTER) * 0.55}>
        <svg width={long} height={H} viewBox={`0 0 ${(long / H) * 1000} 1000`} style={{ position: "absolute", left: nose, top: 0, overflow: "visible" }}>
          <TramSide length={(long / H) * 1000} />
        </svg>
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ paperStorm */
/** Papers of a new life in Germany, 300 × 400, neutral: form with stamp, letter, ticket, certificate. */
const Sheet: React.FC<{ kind: number }> = ({ kind }) => {
  const line = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round" as const };
  const rows = (from: number, n: number, wide = 210) => range(n).map((i) => <path key={i} d={`M42 ${from + i * 30} H${42 + wide * (i % 3 === 2 ? 0.6 : 1)}`} stroke="#B9C3D6" strokeWidth="9" strokeLinecap="round" />);
  if (kind === 1) return (
    <>
      <rect x="0" y="80" width="300" height="210" rx="8" fill="#FFF4D6" {...line} />
      <path d="M4 86 L150 200 L296 86" fill="none" {...line} />
      <rect x="226" y="100" width="54" height="64" fill={COLORS.blueLight} {...line} strokeWidth={4} />
      <path d="M40 240 H140 M40 262 H110" stroke="#C9B27A" strokeWidth="8" strokeLinecap="round" />
    </>
  );
  if (kind === 2) return (
    <>
      <path d="M0 120 H300 V175 A22 22 0 0 0 300 219 V280 H0 V219 A22 22 0 0 0 0 175 Z" fill={COLORS.yellow} {...line} />
      <path d="M214 126 V276" stroke={INK} strokeWidth="5" strokeDasharray="12 12" />
      <path d="M36 168 H180 M36 200 H150 M36 232 H120" stroke={INK} strokeWidth="11" strokeLinecap="round" />
      <path d="M240 160 V240 M254 160 V240 M268 160 V240" stroke={INK} strokeWidth="7" />
    </>
  );
  return (
    <>
      <path d="M0 6 Q0 0 6 0 H236 L300 64 V394 Q300 400 294 400 H6 Q0 400 0 394 Z" fill={PAPER} {...line} />
      <path d="M236 0 V64 H300 Z" fill="#DDE3EE" {...line} />
      <path d="M42 56 H190" stroke={kind === 0 ? COLORS.blue : COLORS.flagRed} strokeWidth="18" strokeLinecap="round" />
      {rows(110, kind === 0 ? 6 : 8)}
      {kind === 0 && <g transform="translate(206 322) rotate(-14)"><circle r="46" fill="none" stroke={COLORS.green} strokeWidth="8" /><path d="M-20 2 L-6 18 L22 -16" fill="none" stroke={COLORS.green} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /></g>}
      {kind === 3 && <path d="M60 356 q14 -34 26 0 t26 -6 t30 2" fill="none" stroke={COLORS.blue} strokeWidth="7" strokeLinecap="round" />}
    </>
  );
};
const PaperStorm: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const isSeen = isExiting ? p < 0.5 : p >= 0.5; // the cut: in the middle the sheets cover everything
  const tall = Math.max(W / 2.1, H / 3.1) * 1.3;
  const [cols, rows] = [Math.ceil(W / (tall * 0.5)) + 1, Math.ceil(H / (tall * 0.62)) + 1];
  const speed = W * 1.3 + tall; // way before and after the middle, in px per half
  // the gust: fastest when the camera is covered
  const blow = (p - 0.5) * 2 * mix(1, 0.86, Math.sin(Math.PI * p));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: isSeen ? 1 : 0, translate: `${((isExiting ? -1 : 1) * 40 * (isExiting ? EASE.in(Math.min(1, p * 2)) : 1 - EASE.out(Math.max(0, p * 2 - 1)))).toFixed(1)}px 0px` }}>{children}</AbsoluteFill>
      {!isExiting && (
        <DirectionalBlur x={toSigma((speed * 2 * SHUTTER) / frames) * 0.4}>
          <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }}>
            {range(cols * rows).map((n) => {
              const i = (n * 7) % (cols * rows); // so neighbours don't lie on each other in order
              const [c, r] = [i % cols, Math.floor(i / cols)];
              const own = 0.94 + pick(i, 1) * 0.5; // nearer sheets are larger and pass faster
              const x = (W * (c + 0.5 * (r % 2))) / (cols - 0.5) - blow * speed * own + (pick(i, 2) - 0.5) * tall * 0.1;
              const y = (H * r) / (rows - 1) + blow * -H * 0.16 * own + (pick(i, 3) - 0.5) * tall * 0.1;
              const kind = [0, 3, 1, 0, 2, 3][i % 6];
              const spin = (pick(i, 4) - 0.5) * 34 + blow * (pick(i, 5) - 0.5) * 150;
              const k = (tall / 400) * (kind === 1 || kind === 2 ? 1.35 : 1.06) * mix(1, own, 0.35);
              return <g key={n} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${spin.toFixed(1)}) scale(${k.toFixed(3)}) translate(-150 -200)`}><Sheet kind={kind} /></g>;
            })}
          </svg>
        </DirectionalBlur>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ pagePeel */
/** The part of a shape on one side of the line n·P = d. */
const slice = (shape: Point[], n: Point, d: number, keepsAbove: boolean): Point[] => {
  const out: Point[] = [];
  const over = (q: Point) => (q[0] * n[0] + q[1] * n[1] - d) * (keepsAbove ? 1 : -1);
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    const [ha, hb] = [over(a), over(b)];
    if (ha >= 0) out.push(a);
    if (ha >= 0 !== hb >= 0) { const k = ha / (ha - hb); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); }
  });
  return out;
};
const NOTHING = "M-9 -9h1v1Z";
const PagePeel: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const id = `peel-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const g = (W > H ? 24 : 40) * (Math.PI / 180);
  const n: Point = [-Math.cos(g), -Math.sin(g)]; // the fold runs from the lower right corner to the upper left one
  const first = W * n[0] + H * n[1];
  const d = mix(first, 0, mix(EASE.inOut(p), p, 0.45)) + (p > 0 ? 0.5 : 0);
  const page: Point[] = [[0, 0], [W, 0], [W, H], [0, H]];
  const lying = slice(page, n, d, true);
  const lifted = slice(page, n, d, false);
  const back = lifted.map(([x, y]): Point => { const over = 2 * (d - (x * n[0] + y * n[1])); return [x + n[0] * over, y + n[1] * over]; });
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: `path("${lying.length > 2 ? toPath(lying) : NOTHING}")` }}>{children}</AbsoluteFill>;
  const curl = Math.min(W, H) * 0.34;
  const foot: Point = [n[0] * d, n[1] * d];
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `path("${lifted.length > 2 ? toPath(lifted) : NOTHING}")` }}>
        {children}
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={foot[0]} y1={foot[1]} x2={foot[0] + n[0] * curl} y2={foot[1] + n[1] * curl}>
          <stop offset="0" stopColor="#B9C4D8" />
          <stop offset="0.16" stopColor="#E9EDF5" />
          <stop offset="0.34" stopColor={PAPER} />
          <stop offset="0.7" stopColor="#F3F5FA" />
          <stop offset="1" stopColor="#E3E8F2" />
        </linearGradient>
        {back.length > 2 && (
          <>
            {/* shadow of the curling sheet on the page below it and on the one still lying */}
            <path d={toPath(back)} fill={INK} opacity="0.13" transform={`translate(${n[0] * 34 * u} ${n[1] * 34 * u + 22 * u})`} />
            <path d={toPath(back)} fill={`url(#${id})`} stroke={INK} strokeWidth={9 * u} strokeLinejoin="round" />
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ ticketTear */
const TEETH = 26;
const COVERED = 0.13; // sheet and doors are solid from here on; before it the next scene stays hidden behind them
const TicketTear: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.out(ramp(p, 0.1, 1));
    return <AbsoluteFill style={{ opacity: p < COVERED ? 0 : 1, scale: String(0.94 + 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  // the rip runs down the sheet, slightly slanted; paper fibres stick out on one side
  const rip = range(TEETH + 1).map((i): Point => [W * (0.55 - 0.1 * (i / TEETH)) + (pick(i, 8) - 0.5) * 46 * u, (H * 1.02 * i) / TEETH - H * 0.01]);
  const fibre = rip.map(([x, y], i): Point => [x + (10 + pick(i, 9) * 22) * u, y]);
  // paper colour comes in under the scene before anything moves, so B stays hidden until the sheet opens
  const paper = ramp(p, 0, COVERED);
  const opened = ramp(p, 0.08, 1);
  const angle = 3.5 * EASE.out(ramp(p, 0.08, 0.4)) + 26 * opened ** 2.4; // pulled open, then both halves are thrown aside
  const away = W * 0.86 * opened ** 2.1;
  const fall = H * 0.2 * opened ** 2;
  const half = (side: -1 | 1) => {
    const edge = side < 0 ? fibre : rip;
    const shape: Point[] = side < 0 ? [[-40, -40], ...edge, [-40, H + 40]] : [[W + 40, -40], ...edge, [W + 40, H + 40]];
    return (
      <AbsoluteFill key={side} style={{ transformOrigin: `${rip[TEETH][0]}px ${H}px`, transform: `translate(${(side * away).toFixed(1)}px, ${fall.toFixed(1)}px) rotate(${(side * angle).toFixed(2)}deg)` }}>
        <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity: paper }}>
          <path d={toPath(shape)} fill={INK} opacity="0.12" transform={`translate(0 ${26 * u})`} />
          <path d={toPath(shape)} fill="#FBFAF7" stroke={INK} strokeWidth={7 * u} strokeLinejoin="round" />
          {side < 0 && <path d={toPath([...rip, ...fibre.slice().reverse()])} fill="#E3E6EE" />}
        </svg>
        <AbsoluteFill style={{ clipPath: `path("${toPath(shape)}")` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  };
  return <AbsoluteFill>{([-1, 1] as const).map(half)}</AbsoluteFill>;
};
/** Torn halves and doors belong in front of the scene they uncover. */
const inFront = <T extends Record<string, unknown>>(Move: React.FC<Props<T>>): React.FC<Props<T>> => {
  const Front: React.FC<Props<T>> = (props) => <AbsoluteFill style={{ zIndex: props.presentationDirection === "exiting" ? 1 : 0 }}><Move {...props} /></AbsoluteFill>;
  return Front;
};

/* ------------------------------------------------------------------ doorsOpen */
const DoorsOpen: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.out(ramp(p, 0.15, 1));
    return <AbsoluteFill style={{ opacity: p < COVERED ? 0 : 1, scale: String(0.9 + 0.1 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  const out = EASE.inOut(ramp(p, 0, 0.24)); // plug doors first come out towards us
  const open = EASE.inOut(ramp(p, 0.16, 1));
  const seal = 20 * u;
  return (
    <AbsoluteFill>
      {([-1, 1] as const).map((side) => (
        <AbsoluteFill key={side} style={{ transform: `translate(${(side * open * (W / 2 + 60 * u)).toFixed(1)}px, 0px) scale(${1 + 0.025 * out})`, transformOrigin: "50% 50%" }}>
          <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity: ramp(p, 0, COVERED) }}>
            <g transform={side > 0 ? `translate(${W} 0) scale(-1 1)` : undefined}>
              <path d={`M${-40 * u} ${-40 * u} H${W / 2} V${H + 40 * u} H${-40 * u} Z`} fill="#F4F6FA" stroke={INK} strokeWidth={9 * u} />
              <path d={`M${W / 2 - seal} ${-40 * u} H${W / 2} V${H + 40 * u} H${W / 2 - seal} Z`} fill="#33405C" />
              <path d={`M${W / 2 - seal * 2.1} ${-40 * u} V${H + 40 * u}`} stroke={COLORS.yellow} strokeWidth={14 * u} />
              <path d={`M${W / 2 - seal * 2.7} ${-40 * u} V${H + 40 * u}`} stroke={INK} strokeWidth={5 * u} />
            </g>
          </svg>
          <AbsoluteFill style={{ clipPath: side < 0 ? `inset(0 ${W / 2}px 0 0)` : `inset(0 0 0 ${W / 2}px)` }}>{children}</AbsoluteFill>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cubeTurn */
const CubeTurn: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const e = EASE.cine(p);
  const turn = (presentationDirection === "exiting" ? 0 : 90) - 90 * e;
  const back = Math.sin(Math.PI * e) * 0.34 * W; // the camera steps back, so the edge of the box stays in the picture
  const side = Math.min(1, Math.sin(Math.PI * p) * 1.5);
  return (
    <AbsoluteFill style={{ perspective: `${2.2 * Math.max(W, H)}px`, perspectiveOrigin: "50% 44%" }}>
      <AbsoluteFill style={{ transform: `translateZ(${(-W / 2 - back).toFixed(1)}px) rotateY(${turn.toFixed(3)}deg) translateZ(${W / 2}px)`, backfaceVisibility: "hidden" }}>
        <AbsoluteFill style={{ background: `linear-gradient(90deg, ${PAPER}, #EEF2FA)`, border: `${9 * u}px solid ${INK}`, boxSizing: "border-box", opacity: side }} />
        <AbsoluteFill style={{ background: INK, opacity: 0.16 * Math.abs(Math.sin((turn * Math.PI) / 180)) }} />
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ mapFold */
const PANELS = 4;
const MapFold: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const e = EASE.inOut(p);
  const flatness = isExiting ? 1 - e : e; // 1 = flat; a panel turned by θ looks cos θ wide
  if (flatness < 0.004) return null;
  const w = W / PANELS;
  const steep = Math.sqrt(1 - flatness * flatness);
  const lean = (steep * w * 0.32) / Math.max(1, w * flatness); // the far edges of the zigzag stand higher
  const from = isExiting ? 0 : W * (1 - flatness);
  const paper = Math.min(1, steep * 3);
  return (
    <AbsoluteFill>
      {range(PANELS).map((i) => {
        const isFar = i % 2 === 1;
        const skew = Math.atan(lean) * (isFar ? 1 : -1);
        // neighbours meet: a panel that leans down starts where the one before it ended
        const drop = isFar ? -steep * w * 0.32 : 0;
        return (
          <AbsoluteFill key={i} style={{ width: w + 1, left: 0, overflow: "hidden", transformOrigin: "0 0", transform: `translate(${(from + i * w * flatness).toFixed(2)}px, ${drop.toFixed(2)}px) skewY(${skew.toFixed(5)}rad) scaleX(${flatness.toFixed(5)})` }}>
            <AbsoluteFill style={{ background: isFar ? "#E9EEF7" : "#FBFCFE", opacity: paper }} />
            <div style={{ position: "absolute", left: -i * w, top: 0, width: W, height: H }}>{children}</div>
            <AbsoluteFill style={{ background: INK, opacity: (isFar ? 0.2 : 0.05) * steep }} />
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 7 * u, background: INK, opacity: 0.75 * paper }} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ rackFocus */
const DEFOCUS = 30; // px at 1080
const RackFocus: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  // the focus ring turns once: A is sharp at the start, B at the end; a lens also zooms a touch while it refocuses
  const off = isExiting ? EASE.inOut(ramp(p, 0, 0.72)) : 1 - EASE.inOut(ramp(p, 0.28, 1));
  const blur = off * DEFOCUS * u;
  return (
    <AbsoluteFill style={{ opacity: isExiting ? 1 - ramp(p, 0.38, 0.68) : ramp(p, 0.32, 0.62), scale: String(isExiting ? 1 + 0.05 * off : 1 - 0.04 * off), filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
      {children}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ inkSpread */
/** Outline of a pool of ink: fingers run ahead along the fibres of the paper. */
const pool = (cx: number, cy: number, r: number, seed: number): string => {
  const n = 40;
  const at = range(n).map((i): Point => {
    const a = (i / n) * Math.PI * 2;
    const rough = 1 + 0.07 * Math.sin(3 * a + seed) + 0.055 * Math.sin(5 * a + seed * 2.3) + 0.05 * Math.sin(9 * a + seed * 4.1) + 0.05 * (pick(i, seed) - 0.5);
    return [cx + Math.cos(a) * r * rough, cy + Math.sin(a) * r * rough];
  });
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = mid(at[n - 1], at[0]);
  return `M${s[0].toFixed(1)} ${s[1].toFixed(1)}${at.map((q, i) => { const m = mid(q, at[(i + 1) % n]); return `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; }).join("")}Z`;
};
const DROPS: [number, number, number, number][] = [[0.5, 0.42, 0, 1], [0.2, 0.2, 0.14, 0.55], [0.82, 0.3, 0.2, 0.5], [0.24, 0.72, 0.18, 0.55], [0.78, 0.78, 0.12, 0.6], [0.5, 0.95, 0.26, 0.4], [0.55, 0.06, 0.28, 0.4]];
const InkSpread: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const id = `ink-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const far = Math.hypot(W, H) * 0.66;
  const pools = (extra: number) => DROPS.map(([x, y, late, big], i) => {
    // a drop spreads fast at first and slows down; the wet edge runs ahead of the picture
    const k = ramp(p, late, 1);
    const r = far * big * (k ** 1.9 * 0.86 + EASE.out(k) * 0.14) + (k > 0 ? extra * (1 - 0.3 * k) : 0);
    return r > 1 ? <path key={i} d={pool(x * W, y * H, r, i + 1)} /> : null;
  });
  const area = { x: 0, y: 0, width: W, height: H, maskUnits: "userSpaceOnUse" as const };
  if (presentationDirection === "exiting") return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: "absolute" }}><mask id={id} {...area}><rect width={W} height={H} fill="#fff" /><g fill="#000">{pools(20 * u)}</g></mask></svg>
      <AbsoluteFill style={{ mask: `url(#${id})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <mask id={`${id}in`} {...area}><g fill="#fff">{pools(0)}</g></mask>
        <mask id={`${id}rim`} {...area}><g fill="#fff">{pools(58 * u)}</g><g fill="#000">{pools(0)}</g></mask>
        <rect width={W} height={H} fill={COLORS.blue} mask={`url(#${id}rim)`} />
        <mask id={`${id}wet`} {...area}><g fill="#fff">{pools(24 * u)}</g><g fill="#000">{pools(0)}</g></mask>
        <rect width={W} height={H} fill={COLORS.blueDeep} mask={`url(#${id}wet)`} />
      </svg>
      <AbsoluteFill style={{ mask: `url(#${id}in)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ rollerPaint */
const RollerPaint: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const id = `roll-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const lanes = W > H ? 3 : 2;
  const wide = W / lanes;
  const nap = wide * 1.06;
  // down one lane, across, up the next one: one unbroken movement
  const over = nap * 0.18;
  const route = range(lanes).flatMap((i): Point[] => { const x = wide * (i + 0.5); return i % 2 ? [[x, H + over], [x, -over]] : [[x, -over], [x, H + over]]; });
  // changing lanes happens outside the frame and costs next to no time, so the roller is hardly ever out of sight
  const legs = route.slice(1).map((q, i) => Math.hypot(q[0] - route[i][0], q[1] - route[i][1]) * (i % 2 ? 0.12 : 1));
  const total = legs.reduce((a, b) => a + b, 0);
  const way = total * mix(p, EASE.inOut(p), 0.35);
  let [left, leg] = [way, 0];
  while (leg < legs.length - 1 && left > legs[leg]) left -= legs[leg++];
  const k = Math.min(1, left / legs[leg]);
  const head: Point = [mix(route[leg][0], route[leg + 1][0], k), mix(route[leg][1], route[leg + 1][1], k)];
  const isUp = leg % 4 === 2;
  const done = [...route.slice(0, leg + 1), head];
  // painted lanes: everything the roller has covered
  const lanePath = done.slice(1).flatMap((q, i) => (Math.abs(q[0] - done[i][0]) < 1 ? [`M${q[0] - nap / 2} ${Math.min(q[1], done[i][1])}h${nap}V${Math.max(q[1], done[i][1])}h${-nap}Z`] : [])).join("");
  const area = { x: 0, y: 0, width: W, height: H, maskUnits: "userSpaceOnUse" as const };
  if (presentationDirection === "exiting") return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: "absolute" }}><mask id={id} {...area}><rect width={W} height={H} fill="#fff" /><path d={lanePath || NOTHING} fill="#000" /></mask></svg>
      <AbsoluteFill style={{ mask: `url(#${id})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
  const thick = nap * 0.3;
  const turn = (way / (thick * 0.5)) % 1;
  return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: "absolute" }}><mask id={`${id}in`} {...area}><path d={lanePath || NOTHING} fill="#fff" /></mask></svg>
      <AbsoluteFill style={{ mask: `url(#${id}in)` }}>{children}</AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }}>
        <g transform={`translate(${head[0].toFixed(1)} ${head[1].toFixed(1)}) scale(1 ${isUp ? -1 : 1})`} strokeLinejoin="round" strokeLinecap="round" stroke={INK} strokeWidth={9 * u}>
          {/* bent wire and handle trail behind the roll */}
          <path d={`M${nap * 0.5} 0 H${nap * 0.56} V${-thick * 1.5} H0 V${-thick * 2.1}`} fill="none" strokeWidth={26 * u} />
          <path d={`M${nap * 0.5} 0 H${nap * 0.56} V${-thick * 1.5} H0 V${-thick * 2.1}`} fill="none" stroke="#C3CBD8" strokeWidth={11 * u} />
          <rect x={-30 * u} y={-thick * 3.6} width={60 * u} height={thick * 1.6} rx={26 * u} fill={COLORS.flagRed} />
          <rect x={-nap / 2} y={-thick / 2} width={nap} height={thick} rx={24 * u} fill={COLORS.yellow} />
          {range(3).map((i) => { const y = ((i + turn) % 3) / 3; return <path key={i} d={`M${-nap * 0.46} ${(y - 0.5) * thick * 0.86} H${nap * 0.46}`} stroke="#E0A211" strokeWidth={8 * u} opacity={Math.sin(Math.PI * y)} />; })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ routeGrow */
const RouteGrow: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const id = `route-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  // a line of a city network: straight, one bend, straight
  const line =
    W > H
      ? `M${-0.1 * W} ${0.8 * H}C${0.35 * W} ${0.8 * H} ${0.3 * W} ${0.5 * H} ${0.5 * W} ${0.5 * H}S${0.65 * W} ${0.2 * H} ${1.1 * W} ${0.2 * H}`
      : `M${-0.1 * W} ${0.84 * H}C${0.5 * W} ${0.84 * H} ${0.1 * W} ${0.5 * H} ${0.5 * W} ${0.5 * H}S${0.5 * W} ${0.16 * H} ${1.1 * W} ${0.16 * H}`;
  const drawn = EASE.inOut(ramp(p, 0, 0.42));
  const wide = Math.hypot(W, H) * 0.92 * EASE.camera(ramp(p, 0.3, 1));
  const stroke = (width: number, color: string) => <path d={line} fill="none" stroke={color} strokeWidth={width} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - drawn} />;
  const area = { x: 0, y: 0, width: W, height: H, maskUnits: "userSpaceOnUse" as const };
  if (presentationDirection === "exiting") return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: "absolute" }}><mask id={id} {...area}><rect width={W} height={H} fill="#fff" />{stroke(wide + 30 * u, "#000")}</mask></svg>
      <AbsoluteFill style={{ mask: `url(#${id})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <mask id={`${id}in`} {...area}>{wide > 1 && stroke(wide, "#fff")}</mask>
        <mask id={`${id}rim`} {...area}><rect width={W} height={H} fill="#fff" />{wide > 1 && stroke(wide, "#000")}</mask>
        <g mask={`url(#${id}rim)`}>
          {stroke(wide + 58 * u, INK)}
          {stroke(wide + 38 * u, COLORS.yellow)}
          {wide > 1 && stroke(wide + 9 * u, INK)}
        </g>
      </svg>
      <AbsoluteFill style={{ mask: `url(#${id}in)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ mapHop */
const MapHop: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const isWide = W > H;
  const middle: Point = [W / 2, H * 0.44];
  const [one, two]: Point[] = isWide ? [[W * 0.27, H * 0.62], [W * 0.73, H * 0.36]] : [[W * 0.3, H * 0.62], [W * 0.7, H * 0.3]];
  const small = Math.min(W, H) * 0.17;
  const full = Math.hypot(W, H) * 0.62;
  // zoom out to the pin, look along the route, zoom in to the other one
  const e = isExiting ? 1 - EASE.camera(ramp(p, 0, 0.46)) : EASE.camera(ramp(p, 0.5, 1));
  const pin = isExiting ? one : two;
  const at: Point = [mix(pin[0], middle[0], e), mix(pin[1], middle[1], e)];
  const pop = isExiting ? 1 - EASE.in(ramp(p, 0.62, 0.8)) : EASE.outBack(ramp(p, 0.22, 0.46));
  const r = small * (full / small) ** e * pop;
  const k = mix(0.36, 1, e) * pop;
  const isOpen = e > 0.995; // so wide open that there is no pin to see
  const tail = `M${at[0] - r * 0.62} ${at[1] + r * 0.86} Q${at[0] - r * 0.2} ${at[1] + r * 1.4} ${at[0]} ${at[1] + r * 1.85} Q${at[0] + r * 0.2} ${at[1] + r * 1.4} ${at[0] + r * 0.62} ${at[1] + r * 0.86} Z`;
  const map = Math.min(ramp(p, 0.1, 0.34), 1 - ramp(p, 0.66, 0.9));
  const route = `M${one[0]} ${one[1] + small * 1.9} C${mix(one[0], two[0], 0.1)} ${H * 0.86} ${mix(one[0], two[0], 0.9)} ${H * (isWide ? 0.92 : 0.66)} ${two[0]} ${two[1] + small * 1.9}`;
  if (r < 1) return null;
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }} strokeLinejoin="round" strokeLinecap="round">
        {isExiting && (
          <g opacity={map} fill="none">
            {/* streets of a map, then the way from pin to pin */}
            {[`M${-W * 0.1} ${H * 0.3} L${W * 0.5} ${H * 0.52} L${W * 1.1} ${H * 0.44}`, `M${W * 0.2} ${-H * 0.1} L${W * 0.36} ${H * 0.5} L${W * 0.16} ${H * 1.1}`, `M${W * 0.86} ${-H * 0.1} L${W * 0.62} ${H * 0.6} L${W * 0.8} ${H * 1.1}`, `M${-W * 0.1} ${H * 0.86} L${W * 1.1} ${H * 0.72}`].map((street) => (
              <path key={street} d={street} stroke="#C5CEDF" strokeWidth={30 * u} />
            ))}
            <path d={route} stroke={INK} strokeWidth={30 * u} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - EASE.inOut(ramp(p, 0.2, 0.52))} />
            <path d={route} stroke={COLORS.yellow} strokeWidth={14 * u} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - EASE.inOut(ramp(p, 0.2, 0.52))} />
          </g>
        )}
        {!isOpen && (
          <g opacity={ramp(1 - e, 0, 0.18)}>
            <path d={tail} fill={COLORS.flagRed} stroke={INK} strokeWidth={10 * u} />
            <circle cx={at[0]} cy={at[1]} r={r + 26 * u} fill={COLORS.flagRed} stroke={INK} strokeWidth={10 * u} />
            <circle cx={at[0]} cy={at[1]} r={r} fill="#FBFCFE" stroke={INK} strokeWidth={8 * u} />
          </g>
        )}
      </svg>
      <AbsoluteFill style={{ clipPath: `circle(${r.toFixed(1)}px at ${at[0].toFixed(1)}px ${at[1].toFixed(1)}px)` }}>
        <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${(at[0] - middle[0] * k).toFixed(2)}px, ${(at[1] - middle[1] * k).toFixed(2)}px) scale(${k.toFixed(4)})` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ sheetToss */
const SheetToss: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.out(ramp(p, 0.2, 1));
    return <AbsoluteFill style={{ opacity: p < COVERED * 1.6 ? 0 : 1, scale: String(0.94 + 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  const back = 1 - 0.07 * EASE.inOut(ramp(p, 0, 0.34)); // the camera steps back and the edge of the sheet comes into view
  const toss = ramp(p, 0.16, 1) ** 2.1;
  return (
    <AbsoluteFill style={{ transformOrigin: "20% 110%", transform: `translate(${(-1.45 * W * toss).toFixed(1)}px, ${(-0.1 * H * toss).toFixed(1)}px) rotate(${(-20 * toss).toFixed(2)}deg)` }}>
      <AbsoluteFill style={{ scale: String(back) }}>
        <AbsoluteFill style={{ opacity: ramp(p, 0, COVERED * 1.6), background: "#FBFCFE", border: `${8 * u}px solid ${INK}`, borderRadius: 10 * u, boxSizing: "border-box", boxShadow: `${16 * u}px ${18 * u}px 0 rgba(12,22,40,0.16)` }} />
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ registry */
const make = <T extends Record<string, unknown>>(component: React.FC<Props<T>>, props: T): TransitionPresentation<T> => ({ component, props });
type None = Record<string, never>;
const plain = (component: React.FC<Props>) => make<None>(whileMoving(component), {});
const MaskRevealMove = whileMoving(MaskReveal);
const WhipMove = whileMoving(WhipPan);

/** `maskReveal({ shape: "stamp" })` — the shape B opens through. */
export const maskReveal = (props: MaskProps = {}) => make(MaskRevealMove, props);
/** `whipPan({ axis: "y" })` throws the camera upwards. */
export const whipPan = (props: WhipProps = {}) => make(WhipMove, props);

export const SEAMLESS = {
  matchMorph: plain(MatchMorph),
  zoomThrough: plain(ZoomThrough),
  maskReveal: maskReveal(),
  whipPan: whipPan(),
  whipTilt: whipPan({ axis: "y" }),
  lightSweep: plain(LightSweepSwap),
  cameraRoll: plain(CameraRoll),
  tramPass: plain(TramPass),
  paperStorm: plain(PaperStorm),
  pagePeel: plain(PagePeel),
  ticketTear: plain(inFront(TicketTear)),
  doorsOpen: plain(inFront(DoorsOpen)),
  cubeTurn: plain(CubeTurn),
  mapFold: plain(MapFold),
  rackFocus: plain(RackFocus),
  inkSpread: plain(InkSpread),
  rollerPaint: plain(RollerPaint),
  routeGrow: plain(RouteGrow),
  mapHop: plain(MapHop),
  sheetToss: plain(inFront(SheetToss)),
} as const;

/**
 * Frames by which the content of the next scene starts earlier under a seamless transition. The normal scenes appear
 * half-way through their transition; here the next scene is already seen then, so it has to be standing. As much as the
 * opening scene of a video gets: its object is complete and still has its main action ahead.
 */
export const SEAMLESS_LEAD = 26;
