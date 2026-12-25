import { useKitConfig } from "./clock";
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { fontsReady } from "./fonts";
import { EASE, swell } from "./motion";
import { ChangeBehind, COVERED, DirectionalBlur, edgeAt, type Gap, GroundShade, inFront, INK, make, mix, PAPER, pick, plain, type Point, type Props, ramp, range, Smear, SMEAR_COPIES, smearOf, softSide, solidAt, toPath, toSigma, useFrameSize, whileMoving, whip } from "./seamlessTools";
import { COLORS } from "./theme";
import { THINGS } from "./transitions-things";
import { WORLD } from "./transitions-world";
import { softBlur } from "./softBlur";

/**
 * Seamless transitions: the cuts film editors hide. The eye follows one movement and does not see where scene A ends.
 *  matchMorph   — the hero object of A flies into the place of B's hero object and becomes it
 *  zoomThrough  — the camera dives into the middle of A and comes out in B
 *  maskReveal   — B opens inside a shape (circle, stamp, pin, house, keyhole)
 *  whipPan      — the camera is thrown sideways; whipTilt: the same upwards
 *  lightSweep   — a soft diagonal glow passes, the scenes swap under it
 *  cameraRoll   — the camera rolls a quarter turn
 *  tramPass     — a whole tram drives past on its rail; the scenes change softly behind it and go along with it a little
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
 * More, with things from daily life in the picture, are in transitions-world.tsx and transitions-things.tsx.
 *
 * Rules they all keep: scenes are transparent, so the background and the brand mark never move; every pixel shows A, B
 * or something solid between them, so no frame is empty; at progress 0 and 1 the scene is untouched (no filter, clip or
 * transform). Every move starts and ends softly and fills the whole time (0.9 s, but the length comes in the props); what
 * drives through the picture is seen whole. Motion blur is as long as the way while the shutter is open (SHUTTER).
 */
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
  const { width } = useKitConfig();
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
  // the words of A are gone before those of B come; between them the object flies alone
  const rest = isExiting ? 1 - EASE.camera(ramp(p, 0.04, 0.42)) : EASE.camera(ramp(p, 0.42, 0.86));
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
  const hole = softSide(isExiting ? "after" : "before", radius, `radial-gradient(circle at ${DIVE_AT}`, { gap: radius * 0.03, soft: radius * 0.42, unit: "px" });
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
  const open = mix(EASE.camera(ramp(p, 0.22, 1)), ramp(p, 0.22, 1) ** 1.35, 0.35);
  const r = Math.max(0.5, small * EASE.outBack(ramp(p, 0, 0.34)) * (full / small) ** open);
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
  const x = mix(-36, 136, EASE.camera(p));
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
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const turn = (q: number) => (EASE.cine(Math.min(1, Math.max(0, q))) - (isExiting ? 0 : 1)) * ROLL;
  const smear = ((smearOf(turn, p, frames) * Math.PI) / 180) * Math.hypot(W, H) * 0.3;
  // B opens from the point the camera rolls around, at the fastest moment: a round edge is not turned by the roll
  const gap: Gap = { gap: 14 * u, soft: 190 * u, unit: "px" };
  const edge = edgeAt(EASE.camera(ramp(p, 0.16, 0.66)), Math.hypot(W / 2, H * 0.56), gap);
  // the camera leans in while it rolls, so the corners stay filled
  const lean = (q: number) => 1 + 0.22 * swell(q);
  return (
    <AbsoluteFill style={{ maskImage: softSide(isExiting ? "after" : "before", edge, "radial-gradient(circle at 50% 44%", gap) }}>
      <Smear p={p} frames={frames} isFast={smear > 4} step={smear / SMEAR_COPIES / 2.4} at={(q) => ({ transform: `rotate(${turn(q).toFixed(3)}deg) scale(${lean(q).toFixed(4)})`, transformOrigin: "50% 44%" })}>
        {children}
      </Smear>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ tramPass */
/**
 * A whole tram from the side, both ends the same (such cars turn round without a loop). Drawn with its rail at y = 0:
 * 1300 long, 730 high with the pantograph on the wire. `turn` = how far the wheels have turned (degrees), `spin` = how far
 * they turn while the shutter is open: then the spokes smear and the rims stay sharp.
 */
const TRAM = { long: 1300, high: 745, wheel: 46 };
const TRAM_GLASS = "#CFE0FB";
const TRAM_SHELL = "M100 -548 Q58 -548 46 -500 L12 -300 Q6 -262 6 -224 V-116 Q6 -84 36 -84 H1264 Q1294 -84 1294 -116 V-224 Q1294 -262 1288 -300 L1254 -500 Q1242 -548 1200 -548 Z";
const TramWheel: React.FC<{ x: number; turn: number; spin: number }> = ({ x, turn, spin }) => (
  <g transform={`translate(${x} ${-TRAM.wheel})`} stroke={INK}>
    <circle r={TRAM.wheel} fill="#5B6B8C" strokeWidth="8" />
    <circle r="33" fill="#C3CBD8" strokeWidth="5" />
    {range(5).map((i) => (
      <g key={i} transform={`rotate(${(turn + (i / 4 - 0.5) * spin).toFixed(1)})`} opacity="0.34">
        {[0, 60, 120].map((a) => <path key={a} d="M0 -31 V31" stroke="#33405C" strokeWidth="9" transform={`rotate(${a})`} />)}
      </g>
    ))}
    <circle r="11" fill={COLORS.yellow} strokeWidth="5" />
  </g>
);
const Tram: React.FC<{ id: string; turn: number; spin: number }> = ({ id, turn, spin }) => {
  const line = { stroke: INK, strokeWidth: 8 };
  const shine = (x: number) => <path d={`M${x + 52} -434 L${x + 26} -300 M${x + 84} -434 L${x + 54} -286`} stroke={PAPER} strokeWidth="11" opacity="0.75" />;
  const door = (x: number) => (
    <g key={x}>
      <rect x={x} y="-462" width="120" height="352" rx="10" fill={COLORS.yellow} {...line} />
      {[x + 12, x + 66].map((leaf) => <rect key={leaf} x={leaf} y="-444" width="42" height="222" rx="12" fill={TRAM_GLASS} {...line} strokeWidth={5} />)}
      <path d={`M${x + 60} -462 V-110`} {...line} strokeWidth={7} />
      <path d={`M${x + 50} -196 v40 M${x + 70} -196 v40`} {...line} strokeWidth={7} />
      <circle cx={x + 60} cy="-476" r="8" fill={COLORS.green} {...line} strokeWidth={4} />
    </g>
  );
  /** One end of the car: windscreen with a pillar and the side window of the cab, lamp, bumper. */
  const end = (
    <g>
      <path d="M56 -452 H92 V-268 H26 Z" fill={TRAM_GLASS} {...line} strokeWidth={6} />
      <path d="M106 -452 H150 V-268 H106 Z" fill={TRAM_GLASS} {...line} strokeWidth={6} />
      <path d="M74 -436 L48 -290" stroke={PAPER} strokeWidth="10" opacity="0.8" />
      <rect x="14" y="-196" width="46" height="32" rx="14" fill="#FFF6D8" {...line} strokeWidth={6} />
      <path d="M-6 -106 H46" {...line} strokeWidth={20} />
      <path d="M44 -446 H18 V-410" fill="none" {...line} strokeWidth={6} />
      <rect x="8" y="-416" width="20" height="50" rx="7" fill="#33405C" {...line} strokeWidth={5} />
    </g>
  );
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* pantograph: lower and upper arm, the head presses on the wire */}
      <path d="M612 -548 V-568 M688 -548 V-568 M596 -570 H704" {...line} strokeWidth={9} />
      <path d="M694 -572 L588 -646" stroke={INK} strokeWidth="13" />
      <path d="M588 -646 L664 -724" stroke={INK} strokeWidth="13" /><path d="M588 -646 L664 -724" stroke={COLORS.flagRed} strokeWidth="5" />
      <path d="M606 -716 Q612 -730 628 -730 H700 Q716 -730 722 -716" fill="none" {...line} strokeWidth={10} />
      {/* boxes on the roof */}
      {[[210, 230], [860, 230]].map(([x, w]) => <g key={x}><rect x={x} y="-588" width={w} height="44" rx="9" fill="#E6EBF2" {...line} strokeWidth={7} /><path d={range(5).map((i) => `M${x + w * (0.2 + i * 0.15)} -576 v18`).join("")} stroke="#8D97A8" strokeWidth="6" /></g>)}
      {/* underframe and bogies */}
      <path d="M60 -100 H1240 V-64 Q1240 -54 1230 -54 H70 Q60 -54 60 -64 Z" fill="#22304C" stroke={INK} strokeWidth="6" />
      {[380, 920].map((x) => (
        <g key={x}>
          <TramWheel x={x - 72} turn={turn} spin={spin} />
          <TramWheel x={x + 72} turn={turn} spin={spin} />
          <path d={`M${x - 104} -58 L${x - 84} -78 H${x + 84} L${x + 104} -58 L${x + 78} -44 H${x - 78} Z`} fill="#8D97A8" {...line} strokeWidth={6} opacity="0.96" />
          <path d={`M${x - 12} -70 v18 M${x + 12} -70 v18`} stroke={INK} strokeWidth="7" />
        </g>
      ))}
      {/* body */}
      <clipPath id={`${id}shell`}><path d={TRAM_SHELL} /></clipPath>
      <path d={TRAM_SHELL} fill={COLORS.blue} />
      <g clipPath={`url(#${id}shell)`}>
        <path d="M0 -560 H1300 V-478 H0 Z" fill="#FFF4D6" />
        <path d="M0 -240 H1300 V-190 H0 Z" fill={PAPER} />
        <path d="M0 -224 H1300 V-206 H0 Z" fill={COLORS.flagRed} />
        <path d="M0 -122 H1300 V-80 H0 Z" fill="#33405C" />
        <path d="M0 -478 H1300 M0 -240 H1300 M0 -190 H1300 M0 -122 H1300" fill="none" stroke={INK} strokeWidth="6" />
        <path d="M80 -532 H1220" stroke={PAPER} strokeWidth="10" />
      </g>
      {end}
      <g transform="translate(1300 0) scale(-1 1)">{end}<rect x="14" y="-196" width="46" height="32" rx="14" fill={COLORS.flagRed} {...line} strokeWidth={6} /></g>
      {[322, 490, 658, 826].map((x) => (
        <g key={x}>
          <rect x={x} y="-452" width="152" height="184" rx="16" fill={TRAM_GLASS} {...line} />
          {shine(x)}
          <path d={`M${x + 4} -404 H${x + 148}`} stroke={INK} strokeWidth="5" />
        </g>
      ))}
      {door(172)}
      {door(1008)}
      <rect x="470" y="-534" width="360" height="50" rx="9" fill="#22262E" {...line} strokeWidth={6} />
      <text x="650" y="-496" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="42" letterSpacing="4" fill="#FFB02E">5 ZENTRUM</text>
      <path d={TRAM_SHELL} fill="none" stroke={INK} strokeWidth="11" />
    </g>
  );
};
const TramPass: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const id = `tram-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const isExiting = presentationDirection === "exiting";
  // the whole tram is in the picture: roof below the first lines of a scene, rail below its last one
  const k = (H * (W > H ? 0.52 : 0.375)) / TRAM.high;
  const rail = H * (W > H ? 0.9 : 0.745);
  const long = TRAM.long * k;
  const start = W + 30 * u;
  const way = start + long + 30 * u;
  const nose = start - EASE.glide(p) * way;
  const step = smearOf(EASE.glide, p, frames) * way; // px while the shutter is open
  const scene = <ChangeBehind isExiting={isExiting} p={p} frames={frames} x={nose + long / 2} way={-1}>{children}</ChangeBehind>;
  if (isExiting) return scene;
  const seen = Math.min(EASE.camera(ramp(p, 0, 0.2)), 1 - EASE.camera(ramp(p, 0.8, 1)));
  const turn = -((nose - start) / k / TRAM.wheel) * (180 / Math.PI);
  const around = 420 * k;
  return (
    <AbsoluteFill>
      {scene}
      <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }}>
        <defs>
          {/* the rail is there only around the tram and fades out ahead of and behind it */}
          <linearGradient id={`${id}near`} gradientUnits="userSpaceOnUse" x1={nose - around} x2={nose + long + around} y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.24" stopColor="#fff" /><stop offset="0.76" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}wire`}><stop offset="0" stopColor={INK} stopOpacity="0" /><stop offset="0.4" stopColor={INK} /><stop offset="0.6" stopColor={INK} /><stop offset="1" stopColor={INK} stopOpacity="0" /></linearGradient>
          <mask id={`${id}mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}><rect width={W} height={H} fill={`url(#${id}near)`} /></mask>
        </defs>
        <g mask={`url(#${id}mask)`} opacity={seen}>
          {range(Math.ceil(W / (92 * k)) + 1).map((i) => <rect key={i} x={(i * 92 - 30) * k} y={rail + 9 * k} width={54 * k} height={17 * k} rx={5 * k} fill="#C98B52" stroke={INK} strokeWidth={5 * k} />)}
          <path d={`M0 ${rail + 5 * k} H${W}`} stroke={INK} strokeWidth={15 * k} />
          <path d={`M0 ${rail + 3 * k} H${W}`} stroke="#C3CBD8" strokeWidth={5 * k} />
        </g>
        {/* only a short piece of the wire, so it does not run through the words */}
        <rect x={nose + long / 2 - 330 * k} y={rail - 740.5 * k} width={660 * k} height={5 * k} fill={`url(#${id}wire)`} />
        <GroundShade x={nose + long / 2} y={rail + 12 * k} wide={long * 1.08} high={68 * k} />
      </svg>
      {/* the car itself is smeared only a little: the eye follows it, so it stays recognisable */}
      <DirectionalBlur x={toSigma(step) * 0.3}>
        <svg width={long} height={H} style={{ position: "absolute", left: nose, top: 0, overflow: "visible" }}>
          <g transform={`translate(0 ${rail.toFixed(1)}) scale(${k.toFixed(4)})`}><Tram id={id} turn={-turn} spin={(step / k / TRAM.wheel) * (180 / Math.PI)} /></g>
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
  const speed = W * 1.12 + tall * 0.8; // way before and after the middle, in px per half
  // the gust: it swells and dies down, fastest when the camera is covered
  const gust = (q: number) => EASE.glide(q) * 2 - 1;
  const blow = gust(p);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: isSeen ? 1 : 0, translate: `${((isExiting ? -1 : 1) * 40 * (isExiting ? EASE.camera(p) : 1 - EASE.camera(p))).toFixed(1)}px 0px` }}>{children}</AbsoluteFill>
      {!isExiting && (
        <DirectionalBlur x={toSigma(smearOf(gust, p, frames) * speed) * 0.4}>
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
  const d = mix(first, 0, mix(EASE.inOut(p), EASE.camera(p), 0.6)) + (p > 0 ? 0.5 : 0);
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
const TicketTear: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.out(ramp(p, 0.1, 1));
    return <AbsoluteFill style={{ opacity: p < COVERED ? 0 : 1, scale: String(0.94 + 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  // the rip runs down the sheet, slightly slanted; paper fibres stick out on one side
  const rip = range(TEETH + 1).map((i): Point => [W * (0.55 - 0.1 * (i / TEETH)) + (pick(i, 8) - 0.5) * 46 * u, (H * 1.02 * i) / TEETH - H * 0.01]);
  const fibre = rip.map(([x, y], i): Point => [x + (10 + pick(i, 9) * 22) * u, y]);
  // paper colour comes in under the scene before anything moves, so B stays hidden until the sheet opens
  const paper = solidAt(p);
  const throwAway = (q: number) => EASE.camera(ramp(q, 0.26, 1));
  const opened = throwAway(p);
  const angle = 4 * EASE.camera(ramp(p, 0.12, 0.5)) + 24 * opened; // pulled open, then both halves are thrown aside
  const away = W * 0.86 * opened;
  const fall = H * 0.2 * opened;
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
        <AbsoluteFill style={{ clipPath: `path("${toPath(shape)}")` }}><DirectionalBlur x={toSigma(smearOf(throwAway, p, frames) * W * 0.86) * 0.7}>{children}</DirectionalBlur></AbsoluteFill>
      </AbsoluteFill>
    );
  };
  return <AbsoluteFill>{([-1, 1] as const).map(half)}</AbsoluteFill>;
};
/* ------------------------------------------------------------------ doorsOpen */
const DoorsOpen: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.out(ramp(p, 0.15, 1));
    return <AbsoluteFill style={{ opacity: p < COVERED ? 0 : 1, scale: String(0.9 + 0.1 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  const out = EASE.inOut(ramp(p, 0, 0.24)); // plug doors first come out towards us
  const slide = (q: number) => mix(EASE.inOut(ramp(q, 0.16, 1)), EASE.camera(ramp(q, 0.16, 1)), 0.5);
  const open = slide(p);
  const sigma = toSigma(smearOf(slide, p, frames) * W * 0.5) * 0.7;
  const seal = 20 * u;
  return (
    <AbsoluteFill>
      {([-1, 1] as const).map((side) => (
        <AbsoluteFill key={side} style={{ transform: `translate(${(side * open * (W / 2 + 60 * u)).toFixed(1)}px, 0px) scale(${1 + 0.025 * out})`, transformOrigin: "50% 50%" }}>
          <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity: solidAt(p) }}>
            <g transform={side > 0 ? `translate(${W} 0) scale(-1 1)` : undefined}>
              <path d={`M${-40 * u} ${-40 * u} H${W / 2} V${H + 40 * u} H${-40 * u} Z`} fill="#F4F6FA" stroke={INK} strokeWidth={9 * u} />
              <path d={`M${W / 2 - seal} ${-40 * u} H${W / 2} V${H + 40 * u} H${W / 2 - seal} Z`} fill="#33405C" />
              <path d={`M${W / 2 - seal * 2.1} ${-40 * u} V${H + 40 * u}`} stroke={COLORS.yellow} strokeWidth={14 * u} />
              <path d={`M${W / 2 - seal * 2.7} ${-40 * u} V${H + 40 * u}`} stroke={INK} strokeWidth={5 * u} />
            </g>
          </svg>
          <AbsoluteFill style={{ clipPath: side < 0 ? `inset(0 ${W / 2}px 0 0)` : `inset(0 0 0 ${W / 2}px)` }}><DirectionalBlur x={sigma}>{children}</DirectionalBlur></AbsoluteFill>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cubeTurn */
const CubeTurn: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const e = EASE.cine(p);
  const turn = (presentationDirection === "exiting" ? 0 : 90) - 90 * e;
  const back = Math.sin(Math.PI * e) * 0.34 * W; // the camera steps back, so the edge of the box stays in the picture
  const side = Math.min(1, Math.sin(Math.PI * p) * 1.5);
  const eye = 2.2 * Math.max(W, H);
  // the near side is see-through at both ends, so a side that is still turned away from the eye must not be drawn
  if (Math.cos((turn * Math.PI) / 180) * (eye + W / 2 + back) <= W / 2) return null;
  return (
    <AbsoluteFill style={{ perspective: `${eye}px`, perspectiveOrigin: "50% 44%" }}>
      <AbsoluteFill style={{ transform: `translateZ(${(-W / 2 - back).toFixed(1)}px) rotateY(${turn.toFixed(3)}deg) translateZ(${W / 2}px)`, backfaceVisibility: "hidden" }}>
        <AbsoluteFill style={{ background: `linear-gradient(90deg, ${PAPER}, #EEF2FA)`, border: `${9 * u}px solid ${INK}`, boxSizing: "border-box", opacity: side }} />
        <AbsoluteFill style={{ background: INK, opacity: 0.16 * Math.abs(Math.sin((turn * Math.PI) / 180)) }} />
        <DirectionalBlur x={toSigma(smearOf(EASE.cine, p, frames) * W) * 0.6}>{children}</DirectionalBlur>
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
  const slope = Math.sqrt(1 - flatness * flatness);
  const steep = slope * EASE.inOut(ramp(slope, 0, 0.55)); // the folds come and go softly, a flat sheet shows none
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
const DEFOCUS = 9; // px at 1080: large words can be read at any moment
const RackFocus: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  // the focus ring turns once: A is sharp at the start, B at the end; a lens also zooms a touch while it refocuses
  const off = isExiting ? EASE.inOut(ramp(p, 0, 0.72)) : 1 - EASE.inOut(ramp(p, 0.28, 1));
  const blur = off * DEFOCUS * u;
  return (
    <AbsoluteFill style={{ opacity: isExiting ? 1 - EASE.inOut(ramp(p, 0.42, 0.58)) : EASE.inOut(ramp(p, 0.42, 0.58)), scale: String(isExiting ? 1 + 0.05 * off : 1 - 0.04 * off), filter: softBlur(blur) }}>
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
    // a drop spreads softly; the wet edge runs ahead of the picture
    const k = ramp(p, late, 1);
    const r = far * big * mix(k ** 1.9, EASE.camera(k), 0.6) + extra * EASE.camera(ramp(k, 0, 0.3)) * (1 - 0.3 * k);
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
  const way = total * EASE.glide(p);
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
const SheetToss: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.out(ramp(p, 0.2, 1));
    return <AbsoluteFill style={{ opacity: p < COVERED ? 0 : 1, scale: String(0.94 + 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  const back = 1 - 0.07 * EASE.inOut(ramp(p, 0, 0.34)); // the camera steps back and the edge of the sheet comes into view
  const fling = (q: number) => EASE.camera(ramp(q, 0.2, 1));
  const toss = fling(p);
  return (
    <AbsoluteFill style={{ transformOrigin: "20% 110%", transform: `translate(${(-1.45 * W * toss).toFixed(1)}px, ${(-0.1 * H * toss).toFixed(1)}px) rotate(${(-20 * toss).toFixed(2)}deg)` }}>
      <AbsoluteFill style={{ scale: String(back) }}>
        <AbsoluteFill style={{ opacity: solidAt(p), background: "#FBFCFE", border: `${8 * u}px solid ${INK}`, borderRadius: 10 * u, boxSizing: "border-box", boxShadow: `${16 * u}px ${18 * u}px 0 rgba(12,22,40,0.16)` }} />
        <DirectionalBlur x={toSigma(smearOf(fling, p, frames) * 1.45 * W) * 0.6}>{children}</DirectionalBlur>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ registry */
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
  ...WORLD,
  ...THINGS,
} as const;

/**
 * Ticks by which the content of the next scene starts earlier under a seamless transition. The normal scenes appear
 * half-way through their transition; here the next scene is already seen then, so it has to be standing. As much as the
 * opening scene of a video gets: its object is complete and still has its main action ahead.
 */
export const SEAMLESS_LEAD = 34;
/** The same for the other transitions: words and object arrive together with their scene. */
export const SCENE_LEAD = 20;
