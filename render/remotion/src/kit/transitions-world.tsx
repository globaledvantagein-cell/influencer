import React from "react";
import { AbsoluteFill } from "remotion";
import { LEAF_COLORS, LEAVES } from "./leafShapes";
import { EASE, swell } from "./motion";
import { ChangeBehind, COVERED, DirectionalBlur, edgeAt, type Gap, GroundShade, inFront, INK, mix, PAPER, pick, plain, type Point, type Props, ramp, range, smearOf, softSide, solidAt, toPath, toSigma, useFrameSize } from "./seamlessTools";
import { COLORS } from "./theme";

/**
 * Seamless transitions with a thing from daily life in the picture. Same rules as transitions-seamless.tsx: every pixel
 * shows A, B or something solid between them, the brand mark stays readable, nothing touches a scene at rest.
 *  stampSlam     — a big office stamp comes down on A, and B spreads from under it like fresh ink
 *  cloudDive     — the camera flies through clouds
 *  phoneSwipe    — A turns out to be on a phone (16:9: a tablet), one swipe, and we are in B
 *  rollerShutter — a German roller shutter comes down over A and goes up on B
 *  unzip         — a zip opens the picture from top to bottom
 *  floorDown     — down through the ceiling of a house into the next room
 *  bookTurn      — A and B are pages of a book
 *  dialTurn      — the rings of a safe dial turn, one after the other, until they show B
 *  lensPass      — a magnifying glass slides in, shows B and takes over the picture
 *  foamRise      — a glass is filled past the camera: golden drink, bubbles, foam
 *  leafStorm     — autumn leaves blow past
 *  movingVan     — a whole removal van drives past, the scenes change behind it
 *  craneLift     — a crane lifts A away on its hook
 *  paperPlane    — A folds itself into a paper plane and flies off
 *  mailAway      — A slips into an envelope and is posted
 *  jigsaw        — B is laid piece by piece
 */
const STEEL = "#C3CBD8";
const STEEL_L = "#E6EBF2";
const STEEL_D = "#8D97A8";
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E4B27C";
const CREAM = "#FFF4D6";
/** A drawing over the whole frame, in frame pixels. */
const Drawing: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity }) => {
  const { W, H } = useFrameSize();
  return <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity }} strokeLinejoin="round" strokeLinecap="round">{children}</svg>;
};

/* ------------------------------------------------------------------ stampSlam */
/** A whole stamp, 540 wide and 780 high; its rubber stands on y = 0. Light wood, so the brand mark stays readable in front. */
const OfficeStamp: React.FC = () => (
  <g stroke={INK} strokeWidth="11">
    <path d="M-62 -560 Q-128 -590 -128 -662 Q-128 -780 0 -780 Q128 -780 128 -662 Q128 -590 62 -560 Z" fill={WOOD_L} />
    <path d="M-88 -690 Q-78 -736 -30 -748" fill="none" stroke={CREAM} strokeWidth="17" />
    <path d="M-62 -560 H62 Q58 -430 104 -352 Q132 -306 210 -292 H-210 Q-132 -306 -104 -352 Q-58 -430 -62 -560 Z" fill={WOOD} />
    <path d="M-34 -520 Q-34 -430 -70 -350" fill="none" stroke={WOOD_L} strokeWidth="13" />
    <path d="M-74 -566 H74 V-534 H-74 Z" fill={COLORS.yellow} strokeWidth="9" />
    <rect x="-262" y="-292" width="524" height="172" rx="22" fill={WOOD} />
    <path d="M198 -286 H240 Q256 -286 256 -270 V-142 Q256 -126 240 -126 H198 Z" fill={WOOD_D} stroke="none" />
    {[-268, -238, -168, -142].map((y, i) => <path key={y} d={`M-236 ${y} q110 ${i % 2 ? 14 : -12} 214 0 t190 5`} fill="none" stroke={i % 2 ? WOOD_D : WOOD_L} strokeWidth="6" />)}
    <rect x="-262" y="-292" width="524" height="172" rx="22" fill="none" />
    {/* paper label with the picture of the stamp: a tick in a seal */}
    <rect x="-98" y="-268" width="196" height="124" rx="10" fill={CREAM} strokeWidth="8" />
    <circle cy="-206" r="46" fill="none" stroke={COLORS.green} strokeWidth="9" />
    <path d="M-22 -204 L-6 -188 L24 -224" fill="none" stroke={COLORS.green} strokeWidth="14" />
    {/* brass band, rubber, wet ink */}
    <path d="M-270 -120 H270 V-76 H-270 Z" fill={COLORS.yellow} />
    {range(8).map((i) => <circle key={i} cx={-224 + i * 64} cy="-98" r="7" fill="#E0A211" strokeWidth="4" />)}
    <path d="M-252 -76 H252 V-20 H-252 Z" fill={COLORS.flagRed} />
    <path d="M-252 -22 H252 V0 H-252 Z" fill="#17804A" strokeWidth="8" />
  </g>
);
const STAMP_LANDS = 0.42; // when it stands on the paper; it presses until STAMP_LIFTS
const STAMP_LIFTS = 0.52;
const StampSlam: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const k = (H * (W > H ? 0.58 : 0.4)) / 780;
  const floor = H * (W > H ? 0.74 : 0.62);
  const above = -40 * k;
  const footAt = (q: number) => (q < STAMP_LIFTS ? mix(above, floor, EASE.camera(ramp(q, 0, STAMP_LANDS))) : mix(floor, above, EASE.camera(ramp(q, STAMP_LIFTS, 1))));
  const foot = footAt(p);
  const near = (foot - above) / (floor - above);
  // B is the print: it spreads from under the rubber, with a green rim of ink that dries on the way
  const gap: Gap = { gap: 24 * u, soft: 190 * u, unit: "px" };
  const edge = edgeAt(EASE.camera(ramp(p, STAMP_LANDS - 0.02, 1)), Math.hypot(W / 2, floor), gap);
  const center = `radial-gradient(circle at ${W / 2}px ${floor}px`;
  const scene = <AbsoluteFill style={{ maskImage: softSide(isExiting ? "after" : "before", edge, center, gap) }}>{children}</AbsoluteFill>;
  if (isExiting) return scene;
  const ink = 0.5 * swell(ramp(p, STAMP_LANDS, 0.96));
  const at = (v: number) => `${(edge + v * u).toFixed(1)}px`;
  const puff = ramp(p, STAMP_LANDS - 0.04, 0.8);
  return (
    <AbsoluteFill>
      {scene}
      {ink > 0 && <AbsoluteFill style={{ opacity: ink, background: `${center}, rgba(23,128,74,0) ${at(-150)}, rgba(23,128,74,0.75) ${at(0)}, rgba(23,128,74,0) ${at(150)})` }} />}
      <Drawing>
        <GroundShade x={W / 2} y={floor + 4 * u} wide={mix(820, 600, near) * k} high={90 * k} dark={0.4 * near ** 2} />
        {/* dust pressed out at the sides, and it lingers */}
        {range(8).map((i) => {
          const x = W / 2 + (i % 2 ? 1 : -1) * k * (230 + 190 * EASE.out(puff) * (0.5 + pick(i, 4)));
          return <circle key={i} cx={x} cy={floor - EASE.out(puff) * (10 + pick(i, 5) * 90) * k} r={(16 + pick(i, 6) * 26) * k} fill={PAPER} stroke={INK} strokeWidth={5 * u} opacity={0.9 * swell(puff)} />;
        })}
      </Drawing>
      <DirectionalBlur y={toSigma(smearOf(footAt, p, frames)) * 0.45}>
        <Drawing><g transform={`translate(${W / 2} ${foot.toFixed(1)}) scale(${k.toFixed(4)})`}><OfficeStamp /></g></Drawing>
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ cloudDive */
/** A flat cloud 400 wide: one outline round all puffs, blue shade below, light on top. */
const PUFFS: [number, number, number][] = [[-130, 26, 62], [-66, -26, 82], [28, -48, 98], [112, -4, 76], [160, 36, 52], [34, 34, 82], [-54, 40, 70]];
const Cloud: React.FC<{ line: number }> = ({ line }) => (
  <>
    {PUFFS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + line / 2} fill={INK} />)}
    {PUFFS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r - line / 2} fill="#D5E3FA" />)}
    {PUFFS.map(([x, y, r], i) => <circle key={i} cx={x - r * 0.08} cy={y - r * 0.16} r={(r - line / 2) * 0.86} fill={PAPER} />)}
    <path d="M-12 -92 A64 64 0 0 1 64 -108 M-112 -46 A52 52 0 0 1 -84 -78 M112 -46 q22 2 32 18" fill="none" stroke="#B9CFF2" strokeWidth={line * 0.8} strokeLinecap="round" />
  </>
);
const CloudDive: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const q = mix(p, EASE.camera(p), 0.7);
  // flying forward: everything ahead grows by the same factor every moment
  const zoom = isExiting ? 1.9 ** q : 1.9 ** (q - 1);
  const isSeen = isExiting ? p < 0.5 : p >= 0.5;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: isSeen ? 1 : 0, scale: String(zoom), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>
      {!isExiting && (
        <Drawing>
          {range(26).map((i) => {
            // each cloud reaches the lens at its own moment; the ones in the middle all do so around the cut
            const isMiddle = i >= 18;
            const at = isMiddle ? 0.5 + (i - 21.5) * 0.012 : 0.42 + (i / 18) * 0.42;
            const near = 7.5 ** ((q - at) * 2.6);
            if (near < 0.16 || near > 9) return null;
            const a = i * 2.4 + 0.6;
            const off = isMiddle ? 0.16 : 0.42 + pick(i, 2) * 0.16;
            const x = W / 2 + Math.cos(a) * W * off * near;
            const y = H * 0.46 + Math.sin(a) * H * off * near;
            const size = (Math.max(W, H * 0.72) / 400) * (isMiddle ? 1.15 : 0.62 + pick(i, 3) * 0.3) * near;
            // flown through: it opens up around us
            // the big ones in the middle go quickly, before they fill the picture with plain white
            const seen = Math.min(ramp(near, 0.16, 0.3), 1 - ramp(near, isMiddle ? 1.05 : 2.6, isMiddle ? 1.6 : 5));
            return seen > 0 && <g key={i} opacity={seen} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size * (i % 2 ? -1 : 1)).toFixed(3)} ${size.toFixed(3)})`}><Cloud line={(9 * u) / Math.max(0.5, size) + 2} /></g>;
          })}
        </Drawing>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ phoneSwipe */
const rounded = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const PhoneSwipe: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const isTablet = W > H;
  const away = Math.min(EASE.inOut(ramp(p, 0, 0.4)), 1 - EASE.inOut(ramp(p, 0.6, 1)));
  const k = mix(1, isTablet ? 0.72 : 0.66, away);
  const swipeAt = (q: number) => EASE.inOut(ramp(q, 0.24, 0.78));
  const swipe = swipeAt(p);
  const [w, h] = [W * k, H * k];
  const [x, y] = [(W - w) / 2, (H - h) / 2 + away * H * 0.012];
  const rim = 34 * u;
  const round = 74 * u * away + 4;
  const solid = Math.min(solidAt(p), solidAt(1 - p));
  const screen: React.CSSProperties = { position: "absolute", left: x, top: y, width: w, height: h, borderRadius: round, overflow: "hidden" };
  const picture = (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${((isExiting ? -swipe : 1 - swipe) * w).toFixed(1)}px, 0px) scale(${k.toFixed(4)})` }}><DirectionalBlur x={toSigma(smearOf(swipeAt, p, frames) * W) * 0.6}>{children}</DirectionalBlur></div>
  );
  if (isExiting) return (
    <AbsoluteFill>
      <Drawing>
        <rect x={x - rim + 22 * u} y={y - rim + 30 * u} width={w + rim * 2} height={h + rim * 2} rx={round + rim} fill={INK} opacity={0.16 * ramp(away, 0.3, 1)} />
        {/* side keys */}
        {!isTablet && [[0.2, 0.05], [0.29, 0.09], [0.4, 0.09]].map(([at, long], i) => <rect key={at} x={i ? x - rim - 13 * u : x + w + rim - 5 * u} y={y + h * at} width={18 * u} height={h * long} rx={7 * u} fill={STEEL_D} stroke={INK} strokeWidth={6 * u} />)}
        {/* a frame with a hole: a filled one would shine through while the screen is still fading in */}
        <path fillRule="evenodd" d={`${rounded(x - rim, y - rim, w + rim * 2, h + rim * 2, round + rim)}${rounded(x, y, w, h, round)}`} fill="#222B3D" stroke={INK} strokeWidth={9 * u} />
        <rect x={x - rim + 9 * u} y={y - rim + 9 * u} width={w + rim * 2 - 18 * u} height={h + rim * 2 - 18 * u} rx={round + rim - 8 * u} fill="none" stroke="#5B6B8C" strokeWidth={5 * u} />
      </Drawing>
      <div style={screen}>
        <div style={{ position: "absolute", inset: 0, background: "#FBFCFE", opacity: solid }} />
        {picture}
      </div>
    </AbsoluteFill>
  );
  const touch = ramp(p, 0.2, 0.28) * (1 - ramp(p, 0.62, 0.72));
  const finger: Point = [mix(x + w * 0.84, x + w * 0.2, swipe), y + h * 0.72];
  return (
    <AbsoluteFill>
      <div style={screen}>{picture}</div>
      <Drawing opacity={away}>
        {/* camera, page dots, and the touch point with the path it came from */}
        {!isTablet && <rect x={W / 2 - 74 * u} y={y + 16 * u} width={148 * u} height={34 * u} rx={17 * u} fill={INK} />}
        <circle cx={isTablet ? W / 2 : W / 2 + 48 * u} cy={isTablet ? y - rim / 2 : y + 33 * u} r={9 * u} fill="#33518F" />
        {[0, 1, 2].map((i) => <circle key={i} cx={W / 2 + (i - 1) * 44 * u} cy={y + h - 44 * u} r={(i === (swipe > 0.5 ? 1 : 0) ? 13 : 9) * u} fill={i === (swipe > 0.5 ? 1 : 0) ? COLORS.blue : "#B9C3D6"} />)}
        <path d={`M${finger[0]} ${finger[1]} H${Math.min(x + w * 0.84, finger[0] + w * 0.34)}`} stroke={COLORS.blueLight} strokeWidth={46 * u} opacity={0.32 * touch} />
        <circle cx={finger[0]} cy={finger[1]} r={52 * u} fill={COLORS.blue} opacity={0.3 * touch} />
        <circle cx={finger[0]} cy={finger[1]} r={34 * u} fill={PAPER} stroke={COLORS.blue} strokeWidth={9 * u} opacity={0.92 * touch} />
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ rollerShutter */
const RollerShutter: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  // it comes down, stands for a moment, goes up again
  const downAt = (q: number) => (q < 0.5 ? EASE.camera(ramp(q, 0, 0.48)) : 1 - EASE.camera(ramp(q, 0.52, 1)));
  const edge = (H * 1.03 + 40 * u) * downAt(p) - 40 * u;
  const isExiting = presentationDirection === "exiting";
  if (isExiting) return p < 0.5 ? <AbsoluteFill style={{ clipPath: `inset(${Math.min(H, Math.max(0, edge)).toFixed(1)}px 0 0 0)` }}>{children}</AbsoluteFill> : null;
  const slat = H / (W > H ? 13 : 21);
  const rail = 46 * u;
  const frame = Math.min(solidAt(p), solidAt(1 - p));
  const n = Math.ceil(edge / slat) + 1;
  return (
    <AbsoluteFill>
      {p >= 0.5 && <AbsoluteFill style={{ clipPath: `inset(${Math.min(H, Math.max(0, edge)).toFixed(1)}px 0 0 0)` }}>{children}</AbsoluteFill>}
      <DirectionalBlur y={toSigma(smearOf(downAt, p, frames) * H) * 0.4}><Drawing>
        <g stroke={INK}>
          <path d={`M0 ${-40 * u} H${W} V${edge} H0 Z`} fill="#E9EDF4" stroke="none" />
          {range(n).map((i) => {
            const y = edge - (i + 1) * slat; // the slats hang on the lowest one, so they all move with it
            return (
              <g key={i}>
                <path d={`M0 ${y + slat * 0.16} H${W}`} stroke={PAPER} strokeWidth={slat * 0.2} strokeLinecap="butt" />
                <path d={`M0 ${y + slat * 0.8} H${W}`} stroke="#D3DAE6" strokeWidth={slat * 0.26} strokeLinecap="butt" />
                <path d={`M0 ${y + slat} H${W}`} strokeWidth={5 * u} />
                {/* light slots */}
                {range(W > H ? 24 : 14).map((k) => <path key={k} d={`M${rail + ((W - rail * 2) * (k + 0.5)) / (W > H ? 24 : 14) - 12 * u} ${y + slat * 0.93} h${24 * u}`} stroke="#A9B4C8" strokeWidth={5 * u} />)}
              </g>
            );
          })}
          {/* enamel sign screwed onto the slats: a shop with a clock */}
          <g transform={`translate(${W / 2} ${edge - H * 0.55}) scale(${u * 1.25})`} strokeWidth="9">
            <rect x="-250" y="-190" width="500" height="380" rx="26" fill={COLORS.yellow} />
            <rect x="-228" y="-168" width="456" height="336" rx="14" fill="none" strokeWidth="6" />
            {[[-206, -146], [206, -146], [-206, 146], [206, 146]].map(([sx, sy]) => <circle key={`${sx}${sy}`} cx={sx} cy={sy} r="9" fill={STEEL} strokeWidth="5" />)}
            <path d="M-176 -20 V96 H-6 V-20" fill={CREAM} />
            <path d="M-190 -76 H8 L24 -20 H-206 Z" fill={PAPER} />
            {[0, 1, 2].map((k) => <path key={k} d={`M${-186 + k * 76} -76 h38 l${2 - k} 56 h-42 Z`} fill={COLORS.flagRed} strokeWidth="5" />)}
            <rect x="-160" y="8" width="66" height="60" fill="#CFE0FB" strokeWidth="6" />
            <rect x="-74" y="8" width="48" height="88" fill={WOOD} strokeWidth="6" />
            <circle cx="118" cy="14" r="84" fill={PAPER} />
            {range(12).map((k) => <path key={k} d="M118 -58 V-46" strokeWidth={k % 3 ? 4 : 9} transform={`rotate(${k * 30} 118 14)`} />)}
            <path d="M118 14 V-34" strokeWidth="13" /><path d="M118 14 L158 36" strokeWidth="13" />
            <circle cx="118" cy="14" r="8" fill={COLORS.flagRed} strokeWidth="5" />
          </g>
          {/* bottom bar with its rubber and grip */}
          <path d={`M0 ${edge - 34 * u} H${W} V${edge + 16 * u} H0 Z`} fill={STEEL} strokeWidth={8 * u} />
          <path d={`M0 ${edge + 16 * u} H${W} V${edge + 30 * u} H0 Z`} fill="#33405C" strokeWidth={6 * u} />
          <rect x={W / 2 - 90 * u} y={edge - 26 * u} width={180 * u} height={30 * u} rx={14 * u} fill={STEEL_D} strokeWidth={7 * u} />
        </g>
      </Drawing></DirectionalBlur>
      <Drawing opacity={frame}>
        {/* rails, and the belt that pulls it */}
        <g stroke={INK} strokeWidth={7 * u}>
          {[0, W - rail].map((x) => <path key={x} d={`M${x} ${-20 * u} h${rail} V${H + 20 * u} h${-rail} Z`} fill={STEEL_L} />)}
          <path d={`M${W - rail * 0.72} ${-20 * u} h${rail * 0.44} V${H + 20 * u} h${-rail * 0.44} Z`} fill="#D9C48A" strokeWidth={5 * u} />
          {range(40).map((i) => { const y = ((((i / 40) * H * 1.1 + edge) % (H * 1.1)) + H * 1.1) % (H * 1.1) - H * 0.05; return <path key={i} d={`M${W - rail * 0.68} ${y} h${rail * 0.36}`} stroke="#A88D4A" strokeWidth={4 * u} />; })}
          {range(5).map((i) => <circle key={i} cx={rail / 2} cy={H * (0.1 + i * 0.2)} r={8 * u} fill={STEEL_D} strokeWidth={4 * u} />)}
        </g>
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ unzip */
const Unzip: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const slider = mix(-0.08, 1.22, EASE.camera(ramp(p, 0.02, 0.72))) * H;
  const wide = W * 0.5 * EASE.camera(ramp(p, 0.06, 0.86));
  const apart = W * 0.75 * EASE.camera(ramp(p, 0.42, 1));
  /** Half the opening at height y: closed below the slider, a soft curve above it. */
  const gap = (y: number) => {
    const k = Math.min(1.2, Math.max(0, (slider - y) / H));
    return wide * k ** 0.72 * (1 + 0.25 * k) + apart * Math.min(1, k * 2.4);
  };
  const ys = range(41).map((i) => (H * i) / 40);
  const side = (s: -1 | 1): Point[] => ys.map((y) => [W / 2 + s * gap(y), y]);
  const [left, right] = [side(-1), side(1)];
  if (presentationDirection === "exiting") return (
    <>
      {([-1, 1] as const).map((s) => (
        <AbsoluteFill key={s} style={{ clipPath: `path("${toPath(s < 0 ? [[-10, 0], ...left, [-10, H]] : [[W + 10, 0], ...right, [W + 10, H]])}")` }}>
          {/* the cloth is pushed aside with the edge */}
          <AbsoluteFill style={{ transformOrigin: `50% ${Math.min(H, Math.max(0, slider))}px`, transform: `translate(${(s * (apart * 0.8 + wide * 0.22)).toFixed(1)}px, 0px) rotate(${(s * 3.2 * EASE.camera(ramp(p, 0.1, 0.8))).toFixed(2)}deg)` }}>{children}</AbsoluteFill>
        </AbsoluteFill>
      ))}
    </>
  );
  const tape = 46 * u;
  const seen = solidAt(p);
  const teeth = Math.round(H / (30 * u));
  const swing = Math.sin(p * 9) * 9 * swell(p); // the grip lags behind once and settles
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `path("${toPath([...left, ...right.slice().reverse()])}")` }}>{children}</AbsoluteFill>
      <Drawing opacity={seen}>
        {[left, right].map((edge, i) => {
          const s = i ? 1 : -1;
          return (
            <g key={i}>
              <path d={toPath([...edge, ...edge.slice().reverse().map(([x, y]): Point => [x + s * tape, y])])} fill="#2B3D66" stroke={INK} strokeWidth={7 * u} />
              <path d={`M${edge.map(([x, y]) => `${(x + s * tape * 0.72).toFixed(1)} ${y.toFixed(1)}`).join("L")}`} fill="none" stroke="#6FA3F7" strokeWidth={4 * u} strokeDasharray={`${14 * u} ${12 * u}`} />
            </g>
          );
        })}
        {/* metal teeth: they grip each other below the slider and stand free above it */}
        {range(teeth).map((i) => {
          const y = (H * (i + 0.5)) / teeth;
          const s = i % 2 ? 1 : -1;
          const isOpen = y < slider;
          const x = W / 2 + s * gap(y);
          return <rect key={i} x={isOpen ? (s > 0 ? x - 16 * u : x - 14 * u) : W / 2 - (s > 0 ? 10 : 24) * u} y={y - 8 * u} width={(isOpen ? 30 : 34) * u} height={16 * u} rx={5 * u} fill={i % 4 < 2 ? COLORS.yellow : "#E0A211"} stroke={INK} strokeWidth={4 * u} />;
        })}
        <g transform={`translate(${W / 2} ${slider}) scale(${u * 1.5})`} stroke={INK} strokeWidth="7">
          <path d="M-46 -58 H46 L30 44 Q0 62 -30 44 Z" fill={STEEL} />
          <path d="M-46 -58 H-22 L-12 48 Q-24 48 -30 44 Z" fill={STEEL_L} stroke="none" />
          <path d="M-46 -58 H46 L30 44 Q0 62 -30 44 Z" fill="none" />
          <rect x="-13" y="-44" width="26" height="42" rx="10" fill={STEEL_D} />
          <g transform={`translate(0 -8) rotate(${swing})`}>
            <path d="M-20 0 H20 L26 118 Q0 138 -26 118 Z" fill={COLORS.yellow} />
            <rect x="-11" y="74" width="22" height="34" rx="9" fill={PAPER} strokeWidth="5" />
          </g>
        </g>
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ floorDown */
const FloorDown: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const thick = 330 * u;
  const move = (q: number) => EASE.inOut(q) * 0.75 + EASE.camera(q) * 0.25;
  const way = (H + thick) * move(p);
  const sigma = toSigma(smearOf(move, p, frames) * (H + thick)) * 0.55;
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ translate: `0px ${(-way).toFixed(1)}px` }}><DirectionalBlur y={sigma}>{children}</DirectionalBlur></AbsoluteFill>;
  const y0 = H - way;
  const line = { stroke: INK, strokeWidth: 8 * u };
  const n = W > H ? 5 : 3;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ translate: `0px ${(H + thick - way).toFixed(1)}px` }}><DirectionalBlur y={sigma}>{children}</DirectionalBlur></AbsoluteFill>
      <DirectionalBlur y={sigma * 0.7}>
        <Drawing>
          <g transform={`translate(0 ${y0})`}>
            {/* skirting and floor boards of the room above */}
            <path d={`M-20 0 H${W + 20} V${44 * u} H-20 Z`} fill={WOOD_L} {...line} />
            {range(n * 3).map((i) => <path key={i} d={`M${(W * (i + 0.5)) / (n * 3)} 0 V${44 * u}`} stroke={WOOD_D} strokeWidth={5 * u} />)}
            {/* insulation, beams, pipe, cable */}
            <path d={`M-20 ${44 * u} H${W + 20} V${250 * u} H-20 Z`} fill="#FFE08A" {...line} />
            {range(W > H ? 34 : 19).map((i) => <path key={i} d={`M${i * 60 * u - 20 * u} ${66 * u} q${30 * u} ${80 * u} 0 ${160 * u}`} fill="none" stroke="#E0A211" strokeWidth={6 * u} />)}
            {range(n).map((i) => {
              const x = (W * (i + 0.5)) / n - 70 * u;
              return (
                <g key={i}>
                  <rect x={x} y={52 * u} width={140 * u} height={190 * u} fill={WOOD} {...line} />
                  {[20, 44, 70].map((r) => <ellipse key={r} cx={x + 70 * u} cy={147 * u} rx={r * 0.8 * u} ry={r * u} fill="none" stroke={WOOD_D} strokeWidth={5 * u} />)}
                </g>
              );
            })}
            <path d={`M-20 ${206 * u} H${W + 20}`} stroke={INK} strokeWidth={44 * u} strokeLinecap="butt" />
            <path d={`M-20 ${206 * u} H${W + 20}`} stroke={COLORS.blueLight} strokeWidth={28 * u} strokeLinecap="butt" />
            <path d={`M-20 ${200 * u} H${W + 20}`} stroke={PAPER} strokeWidth={6 * u} opacity="0.7" />
            <g transform={`translate(${W * 0.34} ${206 * u}) scale(${u})`} stroke={INK} strokeWidth="8"><rect x="-34" y="-32" width="68" height="64" rx="8" fill={STEEL} /><path d="M0 -32 V-58" /><path d="M-40 -58 H40" stroke={INK} strokeWidth="26" /><path d="M-40 -58 H40" stroke={COLORS.flagRed} strokeWidth="14" /></g>
            <path d={`M-20 ${84 * u} q${W * 0.25} ${44 * u} ${W * 0.5} 0 t${W * 0.6} 0`} fill="none" stroke={INK} strokeWidth={13 * u} />
            <path d={`M-20 ${84 * u} q${W * 0.25} ${44 * u} ${W * 0.5} 0 t${W * 0.6} 0`} fill="none" stroke={COLORS.green} strokeWidth={6 * u} />
            {/* plaster of the ceiling, a lamp hangs into the next room */}
            <path d={`M-20 ${250 * u} H${W + 20} V${thick} H-20 Z`} fill="#F4F6FA" {...line} />
            {range(26).map((i) => <circle key={i} cx={pick(i, 1) * W} cy={(262 + pick(i, 2) * 56) * u} r={(3 + pick(i, 3) * 4) * u} fill="#B9C3D6" />)}
            <g transform={`translate(${W * (W > H ? 0.16 : 0.14)} ${thick}) scale(${u})`} stroke={INK} strokeWidth="8">
              <path d="M-30 0 H30 L20 16 H-20 Z" fill={STEEL} />
              <path d="M0 16 V96" fill="none" />
              <path d="M-76 160 Q-70 98 0 96 Q70 98 76 160 Z" fill={COLORS.flagRed} />
              <path d="M-26 160 A26 26 0 0 0 26 160 Z" fill={COLORS.yellow} />
            </g>
          </g>
        </Drawing>
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ bookTurn */
const BookTurn: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const turnAt = (q: number) => EASE.camera(ramp(q, 0.04, 0.8)); // the page lies flat before the book goes away
  const turn = 180 * turnAt(p);
  const solid = Math.min(solidAt(p), solidAt(1 - p));
  const back = 1 - 0.09 * Math.min(EASE.camera(ramp(p, 0, 0.4)), 1 - EASE.camera(ramp(p, 0.6, 1)));
  /** One half of a scene on paper; `s` = -1 left page, 1 right page. */
  const page = (s: -1 | 1, shade = 0) => (
    <AbsoluteFill style={{ clipPath: s < 0 ? `inset(0 ${W / 2}px 0 0)` : `inset(0 0 0 ${W / 2}px)` }}>
      <AbsoluteFill style={{ background: "#FFFDF6", opacity: solid }} />
      {children}
      {/* the paper bends into the spine */}
      <AbsoluteFill style={{ opacity: solid, background: s < 0 ? "linear-gradient(90deg, rgba(12,22,40,0) 41%, rgba(12,22,40,0.05) 46%, rgba(12,22,40,0.22) 50%)" : "linear-gradient(90deg, rgba(12,22,40,0.22) 50%, rgba(12,22,40,0.05) 54%, rgba(12,22,40,0) 59%)" }} />
      <svg width={W} height={H} style={{ position: "absolute", opacity: solid }}><path d={s < 0 ? `M${W / 2} ${5 * u} H${5 * u} V${H - 5 * u} H${W / 2} Z` : `M${W / 2} ${5 * u} H${W - 5 * u} V${H - 5 * u} H${W / 2} Z`} fill="none" stroke={INK} strokeWidth={9 * u} /></svg>
      {shade > 0 && <AbsoluteFill style={{ background: INK, opacity: shade * solid }} />}
    </AbsoluteFill>
  );
  const lift = Math.sin((turn * Math.PI) / 180);
  const flying = (angle: number, s: -1 | 1) => (
    <AbsoluteFill style={{ transform: `rotateY(${angle.toFixed(2)}deg)`, transformOrigin: "50% 50%", backfaceVisibility: "hidden" }}><DirectionalBlur x={toSigma(smearOf(turnAt, p, frames) * Math.PI * W * 0.4) * 0.6}>{page(s, 0.16 * lift)}</DirectionalBlur></AbsoluteFill>
  );
  const stage: React.CSSProperties = { perspective: `${2.4 * Math.max(W, H)}px`, scale: String(back) };
  if (isExiting) return (
    <AbsoluteFill style={stage}>
      {/* the block of pages below, and a ribbon */}
      <Drawing opacity={solid}>
        {[4, 3, 2, 1].map((i) => <rect key={i} x={-i * 13 * u} y={i * 9 * u} width={W + i * 26 * u} height={H} rx={8 * u} fill={i % 2 ? "#F3ECD8" : "#FFFDF6"} stroke={INK} strokeWidth={6 * u} />)}
        <path d={`M${W * 0.46} ${H} v${90 * u} l${26 * u} ${-26 * u} l${26 * u} ${26 * u} v${-90 * u} Z`} fill={COLORS.flagRed} stroke={INK} strokeWidth={7 * u} />
      </Drawing>
      {turn < 180 && page(-1, 0.18 * ramp(turn, 90, 180) * lift)}
      {turn < 90 && flying(-turn, 1)}
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ ...stage, zIndex: 0 }}>
      {turn > 1 && <AbsoluteFill style={{ clipPath: turn < 90 ? `inset(0 0 0 ${(W / 2) * (1 + Math.cos((turn * Math.PI) / 180) * 1.02)}px)` : undefined }}>{page(1, 0.14 * lift * (1 - 0.6 * EASE.inOut(ramp(turn, 40, 140))))}</AbsoluteFill>}
      {turn >= 90 && flying(180 - turn, -1)}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ dialTurn */
const RINGS = 5;
const DialTurn: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const [cx, cy] = [W / 2, H * 0.46];
  const far = Math.hypot(W / 2, H * 0.54) + 20;
  const radius = (i: number) => far * [0, 0.2, 0.38, 0.58, 0.78, 1][i];
  const state = range(RINGS).map((i) => {
    // from the middle outwards, every second ring the other way round
    const k = EASE.camera(ramp(p, 0.02 + i * 0.08, 0.64 + i * 0.08));
    const way = i % 2 ? -1 : 1;
    return { angle: way * 120, k };
  });
  const seen = Math.min(solidAt(p), solidAt(1 - p));
  return (
    <AbsoluteFill>
      {/* A turns away and fades, B comes in with the same turn: in no ring both can be seen */}
      {state.map((ring, i) => (isExiting ? ring.k < 0.5 : ring.k > 0.5) && (
        <AbsoluteFill key={i} style={{ opacity: ramp(Math.abs(ring.k - 0.5), 0, 0.2), transformOrigin: `${cx}px ${cy}px`, transform: `rotate(${(ring.angle * (ring.k - (isExiting ? 0 : 1))).toFixed(2)}deg)`, clipPath: `path(evenodd, "${[radius(i + 1), radius(i)].filter((r) => r > 0).map((r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`).join("")}")` }}>{children}</AbsoluteFill>
      ))}
      {!isExiting && (
        <Drawing opacity={seen}>
          {state.slice(0, RINGS - 1).map((ring, i) => {
            const r = radius(i + 1);
            const marks = 24 + i * 16;
            return (
              <g key={i} transform={`translate(${cx} ${cy}) rotate(${ring.angle * ring.k})`}>
                <circle r={r} fill="none" stroke={INK} strokeWidth={46 * u} />
                <circle r={r} fill="none" stroke={STEEL} strokeWidth={32 * u} />
                <circle r={r} fill="none" stroke={COLORS.yellow} strokeWidth={32 * u} opacity={swell(ring.k) ** 0.5} />
                {range(marks).map((m) => <path key={m} d={`M0 ${-r - 14 * u} V${-r + (m % 4 ? 2 : 13) * u}`} stroke={INK} strokeWidth={(m % 4 ? 4 : 7) * u} transform={`rotate(${(m * 360) / marks})`} />)}
              </g>
            );
          })}
          {/* the fixed pointer of the dial */}
          <path d={`M${cx - 34 * u} ${cy - radius(4) - 78 * u} H${cx + 34 * u} L${cx} ${cy - radius(4) - 26 * u} Z`} fill={COLORS.flagRed} stroke={INK} strokeWidth={8 * u} />
        </Drawing>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ lensPass */
const LensPass: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u, whole } = useFrameSize();
  const small = Math.min(W, H) * 0.27;
  const come = EASE.camera(ramp(p, 0, 0.56)); // first the whole glass is seen, and before it stops it comes nearer
  const open = EASE.camera(ramp(p, 0.4, 1));
  const r = small * ((Math.hypot(W, H) * 0.62) / small) ** open;
  // it slides in along a curve, as if moved over a page
  const x = mix(W + small * 1.4, W / 2, come);
  const y = mix(H * 0.86, H * 0.44, come) - Math.sin(come * Math.PI) * H * 0.07;
  const ring = `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: `path(evenodd, "${whole}${ring}")` }}>{children}</AbsoluteFill>;
  const near = 1 + 0.42 * (1 - EASE.camera(ramp(p, 0.4, 1)));
  const rim = small * 0.15 * (r / small) ** 0.75;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `path("${ring}")` }}>
        <AbsoluteFill style={{ transformOrigin: "50% 44%", transform: `translate(${((x - W / 2) * 0.55).toFixed(1)}px, ${((y - H * 0.44) * 0.55).toFixed(1)}px) scale(${near.toFixed(4)})` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      <Drawing>
        <g transform={`translate(${x} ${y})`}>
          <g transform="rotate(40)" stroke={INK} strokeWidth={10 * u}>
            <rect x={r + rim * 0.8} y={-rim * 0.55} width={r * 0.24} height={rim * 1.1} fill={STEEL} />
            <rect x={r + rim * 0.8 + r * 0.24} y={-rim * 0.95} width={r * 1.15} height={rim * 1.9} rx={rim * 0.6} fill={COLORS.flagRed} />
            <path d={`M${r * 1.5 + rim} ${-rim * 0.45} h${r * 0.6}`} stroke="#FF7A80" strokeWidth={rim * 0.28} />
          </g>
          <circle r={r + rim / 2} fill="none" stroke={INK} strokeWidth={rim + 20 * u} />
          <circle r={r + rim / 2} fill="none" stroke={STEEL} strokeWidth={rim} />
          <path d={`M${-(r + rim * 0.62) * 0.94} ${-(r + rim * 0.62) * 0.34} A${r + rim * 0.62} ${r + rim * 0.62} 0 0 1 ${-(r + rim * 0.62) * 0.34} ${-(r + rim * 0.62) * 0.94}`} fill="none" stroke={PAPER} strokeWidth={rim * 0.3} />
          {/* light on the glass, only at its edge */}
          <path d={`M${-r * 0.86} ${-r * 0.2} A${r * 0.88} ${r * 0.88} 0 0 1 ${-r * 0.4} ${-r * 0.78}`} fill="none" stroke={PAPER} strokeWidth={24 * u} opacity={0.75 * (1 - open)} />
        </g>
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ foamRise */
const FoamRise: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const deep = H * 1.12; // column of drink
  const foam = H * 0.17;
  const top = mix(H * 1.06, -(deep + foam) - H * 0.06, EASE.glide(p));
  const wave = (y: number, size: number, seed: number, n = 9): Point[] => range(n * 4 + 1).map((i) => [(W * 1.1 * i) / (n * 4) - W * 0.05, y + (Math.sin((i / 4) * Math.PI * 2 + p * 9 + seed) * 0.6 + Math.sin((i / 4) * 2.7 + seed * 3 - p * 6) * 0.4) * size]);
  const upper = wave(top + foam * 0.5, 16 * u, 1);
  const lower = wave(top + foam + deep, 30 * u, 4, 4);
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: `path("${toPath([[-10, -10], [W + 10, -10], ...upper.slice().reverse()])}")` }}>{children}</AbsoluteFill>;
  const drink = toPath([...upper, ...lower.slice().reverse()]);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `path("${toPath([...lower, [W + 10, H + 10], [-10, H + 10]])}")` }}>{children}</AbsoluteFill>
      <Drawing>
        <path d={drink} fill="#F6B73C" stroke={INK} strokeWidth={10 * u} />
        {/* lighter and darker streaks of the drink */}
        {range(7).map((i) => { const x = W * (0.06 + i * 0.15); return <path key={i} d={`M${x} ${top + foam * 1.7} q${26 * u} ${deep * 0.3} 0 ${deep * (0.5 + pick(i, 2) * 0.3)}`} fill="none" stroke={i % 2 ? "#FFD577" : "#E39A1E"} strokeWidth={(16 + pick(i, 3) * 18) * u} opacity="0.75" />; })}
        {/* bubbles climb faster than the surface */}
        {range(W > H ? 60 : 44).map((i) => {
          const y = top + foam + ((pick(i, 4) * deep - p * H * (0.5 + pick(i, 5))) % deep + deep) % deep * 0.96;
          const r = (6 + pick(i, 6) ** 2 * 24) * u;
          return <g key={i} transform={`translate(${W * pick(i, 7) + Math.sin(p * 14 + i) * 12 * u} ${y})`}><circle r={r} fill="#FFE3A3" stroke={INK} strokeWidth={4 * u} /><circle cx={-r * 0.3} cy={-r * 0.35} r={r * 0.26} fill={PAPER} /></g>;
        })}
        {/* foam: one outline round many bubbles */}
        {[INK, "#FFF9EA"].map((fill, k) => range(W > H ? 34 : 22).map((i) => {
          const row = i % 3;
          const r = foam * (0.24 + pick(i, 8) * 0.12);
          return <circle key={`${k}${i}`} cx={(W * 1.08 * (i + 0.5)) / (W > H ? 34 : 22) - W * 0.04} cy={top + foam * [0.42, 0.68, 0.9][row]} r={r + (k ? -5 : 5) * u} fill={fill} />;
        }))}
        <path d={`M${-W * 0.05} ${top + foam * 0.5} H${W * 1.05} V${top + foam * 0.95} H${-W * 0.05} Z`} fill="#FFF9EA" />
        {range(18).map((i) => <circle key={i} cx={W * pick(i, 9)} cy={top + foam * (0.36 + pick(i, 10) * 0.6)} r={(7 + pick(i, 11) * 15) * u} fill="none" stroke="#E2D2A6" strokeWidth={5 * u} />)}
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ leafStorm */
const LeafStorm: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const isSeen = isExiting ? p < 0.5 : p >= 0.5;
  const tall = Math.max(W / 2.3, H / 3.4);
  const [cols, rows] = [Math.ceil(W / (tall * 0.34)) + 1, Math.ceil(H / (tall * 0.4)) + 1];
  const speed = W * 1.15 + tall * 0.8;
  const gust = (q: number) => EASE.glide(q) * 2 - 1; // it swells and dies down
  const blow = gust(p);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: isSeen ? 1 : 0 }}>{children}</AbsoluteFill>
      {!isExiting && (
        <DirectionalBlur x={toSigma(smearOf(gust, p, frames) * speed) * 0.32}>
          <Drawing>
            {range(cols * rows).map((n) => {
              const i = (n * 11) % (cols * rows);
              const [c, r] = [i % cols, Math.floor(i / cols)];
              const own = 0.92 + pick(i, 1) * 0.55;
              const turn = pick(i, 4) * 360 + blow * (pick(i, 5) - 0.5) * 420;
              // a leaf tumbles: its width goes through its edge, the back is paler
              const tumble = Math.cos(blow * 3 * (pick(i, 6) - 0.5) + (pick(i, 7) - 0.5) * 0.9);
              const x = (W * (c + 0.5 * (r % 2))) / (cols - 0.5) - blow * speed * own + (pick(i, 2) - 0.5) * tall * 0.12;
              const y = (H * r) / (rows - 1) + Math.sin(blow * 4 + i) * 40 * u - blow * H * 0.1 * own;
              const [fill, dark] = LEAF_COLORS[i % LEAF_COLORS.length];
              const leaf = LEAVES[(i * 3 + r) % LEAVES.length];
              const k = (tall / 200) * mix(1, own, 0.4) * 1.28;
              return (
                <g key={n} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${(k * Math.max(0.5, Math.abs(tumble))).toFixed(3)} ${k.toFixed(3)})`} strokeWidth="5">
                  <path d={leaf.d} fill={fill} stroke={INK} />
                  <path d={leaf.veins} fill="none" stroke={dark} strokeWidth="4" />
                  <path d="M0 60 V98" stroke={INK} strokeWidth="7" fill="none" />
                </g>
              );
            })}
          </Drawing>
        </DirectionalBlur>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ movingVan */
/** A whole removal van from the side, the road at y = 1080. Drives to the left. `spin` = how far its wheels turn while the shutter is open. */
const VAN = { long: 1960, high: 1110, wheel: 120 };
const VanSide: React.FC<{ turn: number; spin: number }> = ({ turn, spin }) => {
  const length = VAN.long;
  const line = { stroke: INK, strokeWidth: 9, strokeLinejoin: "round" as const };
  const wheel = (x: number) => (
    <g transform={`translate(${x} 960)`}>
      <path d="M-150 -40 A150 150 0 0 1 150 -40 Z" fill="#33405C" {...line} />
      <circle r="120" fill="#22283A" {...line} />
      <circle r="66" fill={STEEL} {...line} />
      {range(4).map((q) => <g key={q} opacity="0.42" transform={`rotate(${(turn + (q / 3 - 0.5) * spin).toFixed(1)})`}>{range(6).map((i) => <circle key={i} cy="-40" r="9" fill={STEEL_D} {...line} strokeWidth={4} transform={`rotate(${i * 60})`} />)}</g>)}
      <circle r="15" fill={COLORS.yellow} {...line} strokeWidth={6} />
    </g>
  );
  const box = 330;
  const mid = (box + length) / 2;
  return (
    <>
      {/* box body */}
      <path d={`M${box} -20 H${length - 20} Q${length} -20 ${length} 0 V900 H${box} Z`} fill={CREAM} {...line} strokeWidth={12} />
      {range(Math.floor((length - box) / 150)).map((i) => <path key={i} d={`M${box + 110 + i * 150} 176 V840`} stroke="#E4D3A2" strokeWidth="8" />)}
      <path d={`M${box} 640 H${length} V730 H${box} Z`} fill={COLORS.blue} {...line} />
      <path d={`M${box} 748 H${length} V778 H${box} Z`} fill={COLORS.yellow} {...line} strokeWidth={6} />
      {/* picture on the side: a house on its way, and what it is for */}
      <g transform={`translate(${mid} 400)`} {...line}>
        <path d="M-120 20 V-86 L0 -186 L120 -86 V20 Z" fill={COLORS.flagRed} />
        <path d="M-150 -70 L0 -198 L150 -70" fill="none" strokeWidth="22" />
        <rect x="-32" y="-64" width="64" height="84" fill={CREAM} />
        <circle cx="14" cy="-20" r="6" fill={INK} stroke="none" />
        <path d="M-250 -10 H-160 M-280 -60 H-178 M-240 -110 H-168" stroke={COLORS.blue} strokeWidth="18" strokeLinecap="round" />
        <text y="136" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="112" letterSpacing="10" fill={INK} stroke="none">UMZUG</text>
      </g>
      {/* marker lights and rivets */}
      {range(Math.ceil((length - box) / 420)).map((i) => <rect key={i} x={box + 60 + i * 420} y="812" width="46" height="24" rx="8" fill="#F08A3C" {...line} strokeWidth={6} />)}
      {/* cab */}
      {/* light like the box: a dark cab in front of a light box would pass as a flicker */}
      <path d={`M20 900 V520 L86 180 Q94 130 150 130 H${box - 8} V900 Z`} fill={CREAM} {...line} strokeWidth={12} />
      <path d={`M20 640 H${box - 8} V730 H20 Z`} fill={COLORS.blue} {...line} />
      <path d={`M20 748 H${box - 8} V778 H20 Z`} fill={COLORS.yellow} {...line} strokeWidth={6} />
      <path d={`M56 500 L112 210 Q118 184 146 184 H${box - 56} V500 Z`} fill="#CFE0FB" {...line} />
      <path d="M150 210 L104 440 M204 210 L160 470" stroke={PAPER} strokeWidth="15" strokeLinecap="round" opacity="0.8" />
      <path d={`M${box - 100} 580 h56`} {...line} strokeWidth={16} strokeLinecap="round" />
      <rect x="6" y="640" width="60" height="80" rx="16" fill={COLORS.yellow} {...line} />
      <path d={`M8 860 H${length - 4} V930 Q${length - 4} 946 ${length - 20} 946 H26 Q8 946 8 928 Z`} fill="#33405C" {...line} />
      {wheel(190)}
      {wheel(length - 210)}
      {wheel(length - 480)}
    </>
  );
};
const MovingVan: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const k = (H * (W > H ? 0.52 : 0.355)) / VAN.high;
  const road = H * (W > H ? 0.92 : 0.75);
  const long = VAN.long * k;
  const start = W + 30 * u;
  const way = start + long + 30 * u;
  const nose = start - EASE.glide(p) * way;
  const scene = <ChangeBehind isExiting={isExiting} p={p} frames={frames} x={nose + long / 2} way={-1}>{children}</ChangeBehind>;
  if (isExiting) return scene;
  const step = smearOf(EASE.glide, p, frames) * way;
  const degrees = (px: number) => (px / k / VAN.wheel) * (180 / Math.PI);
  return (
    <AbsoluteFill>
      {scene}
      <Drawing><GroundShade x={nose + long / 2} y={road} wide={long * 1.1} high={120 * k} /></Drawing>
      {/* the van is smeared only a little: the eye follows it, so it stays recognisable */}
      <DirectionalBlur x={toSigma(step) * 0.3}>
        <Drawing><g transform={`translate(${nose.toFixed(1)} ${(road - 1080 * k).toFixed(1)}) scale(${k.toFixed(4)})`}><VanSide turn={degrees(nose)} spin={degrees(step)} /></g></Drawing>
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ craneLift */
const CraneLift: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.camera(ramp(p, 0.2, 1));
    // it is not there before the sheet goes up, or it would look out at its sides
    return <AbsoluteFill style={{ opacity: EASE.camera(ramp(p, 0.3, 0.56)), scale: String(0.93 + 0.07 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  // the camera steps back until hook and ropes are in the picture, then it goes up and swings once as a load on a rope does
  const back = 1 - 0.3 * EASE.camera(ramp(p, 0, 0.4));
  const lift = (q: number) => EASE.camera(ramp(q, 0.26, 1));
  const up = H * 1.3 * lift(p);
  const swing = Math.sin(ramp(p, 0.26, 1) * Math.PI * 1.5) * 2.6 * EASE.camera(ramp(p, 0.26, 0.5));
  const [px, py] = [W / 2, -H * 0.42];
  const hook = -150 * u;
  return (
    <AbsoluteFill style={{ transformOrigin: `${px}px ${py}px`, transform: `translate(0px, ${(-up).toFixed(1)}px) rotate(${swing.toFixed(2)}deg)` }}>
      <AbsoluteFill style={{ scale: String(back), transformOrigin: "50% 74%" }}>
        <Drawing opacity={solidAt(p)}>
          <rect x={24 * u} y={34 * u} width={W} height={H} rx={12 * u} fill={INK} opacity="0.14" />
          <rect x="0" y="0" width={W} height={H} rx={12 * u} fill="#FBFCFE" stroke={INK} strokeWidth={13 * u} />
          {/* ropes from the ring to the eyes at the corners */}
          {[60 * u, W - 60 * u].map((x) => (
            <g key={x}>
              <path d={`M${W / 2} ${hook} L${x} ${40 * u}`} stroke={INK} strokeWidth={22 * u} />
              <path d={`M${W / 2} ${hook} L${x} ${40 * u}`} stroke={STEEL} strokeWidth={10 * u} strokeDasharray={`${18 * u} ${7 * u}`} strokeLinecap="butt" />
              <rect x={x - 44 * u} y={20 * u} width={88 * u} height={56 * u} rx={9 * u} fill={STEEL_D} stroke={INK} strokeWidth={8 * u} />
              <circle cx={x} cy={42 * u} r={17 * u} fill={STEEL_L} stroke={INK} strokeWidth={8 * u} />
              <circle cx={x - 28 * u} cy={64 * u} r={5 * u} fill={INK} /><circle cx={x + 28 * u} cy={64 * u} r={5 * u} fill={INK} />
            </g>
          ))}
          {/* hook block with hazard stripes on its cable */}
          <g transform={`translate(${W / 2} ${hook}) scale(${u})`} stroke={INK} strokeWidth="9">
            <path d="M-26 -190 V-1400 M26 -190 V-1400" strokeWidth="12" />
            <rect x="-78" y="-200" width="156" height="116" rx="16" fill={COLORS.yellow} />
            <path d="M-60 -92 L-24 -192 M-12 -92 L24 -192 M36 -92 L70 -186" strokeWidth="22" strokeLinecap="butt" />
            <circle cy="-142" r="22" fill={STEEL} />
            <path d="M0 -84 V-52 C58 -46 60 26 4 30 C-32 32 -48 6 -40 -16" fill="none" stroke={INK} strokeWidth="38" />
            <path d="M0 -84 V-52 C58 -46 60 26 4 30 C-32 32 -48 6 -40 -16" fill="none" stroke={COLORS.flagRed} strokeWidth="21" />
          </g>
        </Drawing>
        <DirectionalBlur y={toSigma(smearOf(lift, p, frames) * H * 1.3) * 0.5}>{children}</DirectionalBlur>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ paperPlane */
const PaperPlane: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.camera(ramp(p, 0.2, 1));
    return <AbsoluteFill style={{ opacity: EASE.camera(ramp(p, COVERED, 0.36)), scale: String(0.94 + 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  const back = 1 - 0.16 * EASE.inOut(ramp(p, 0, 0.2));
  const corners = EASE.camera(ramp(p, 0.08, 0.34)); // both upper corners to the middle
  const wings = EASE.camera(ramp(p, 0.24, 0.54)); // the long sides once more
  const shut = EASE.camera(ramp(p, 0.42, 0.66)); // closed along the middle: we see it from the side
  const fly = EASE.camera(ramp(p, 0.54, 1.03));
  const line = { stroke: INK, strokeWidth: 9 * u };
  const c = Math.min(W / 2, H * 0.42);
  // sheet with its corners gone, then narrower
  const slim = mix(1, 0.44, wings);
  const body: Point[] = [[W / 2, 0], [W / 2 + (W / 2) * slim, c + wings * H * 0.16], [W / 2 + (W / 2) * slim, H], [W / 2 - (W / 2) * slim, H], [W / 2 - (W / 2) * slim, c + wings * H * 0.16]];
  const flap = (s: -1 | 1): Point[] => [[W / 2, 0], [W / 2 + s * (W / 2), c], [W / 2 + s * mix(W / 2, 6 * u, corners), mix(0, c, corners)]];
  const wing = (s: -1 | 1): Point[] => [[W / 2, 0], [W / 2 + s * (W / 2) * slim, c + H * 0.16 * wings], [W / 2 + s * (W / 2) * slim, H], [W / 2 + s * mix((W / 2) * slim, 8 * u, wings), H], [W / 2 + s * mix((W / 2) * slim, 8 * u, wings), c + H * 0.1]];
  const size = Math.min(W, H) / 1080;
  const [fx, fy] = [mix(W * 0.5, W * 1.35, fly ** 1.3), H * 0.5 - Math.sin(fly * 1.9) * H * 0.34];
  // closed, the sheet is seen from the side: it turns into the dart while both lie in the same direction
  const turned = ramp(shut, 0.5, 0.86);
  const dart = shut > 0.5 && (
    <Drawing opacity={turned}>
      {/* the way it has flown */}
      <path d={`M${range(14).map((i) => { const k = (fly * i) / 13; return `${mix(W * 0.5, W * 1.35, k ** 1.3) - 150 * u} ${H * 0.5 - Math.sin(k * 1.9) * H * 0.34 + 40 * u}`; }).join("L")}`} fill="none" stroke="#9FB4DA" strokeWidth={9 * u} strokeDasharray={`${26 * u} ${24 * u}`} opacity={ramp(fly, 0.02, 0.2) * (1 - ramp(fly, 0.6, 0.95))} />
      <Dart x={fx} y={fy} size={size * mix(2.3, 1.7, fly)} turn={-90 + shut * 62 + fly * 18} />
    </Drawing>
  );
  if (shut >= 1) return dart;
  const sheet = (
    <AbsoluteFill style={{ opacity: 1 - ramp(shut, 0.66, 1), transformOrigin: "50% 50%", transform: `scale(${back * mix(1, 0.62, wings) * (1 - 0.2 * shut)}) rotate(${shut * 62}deg) scale(${1 - 0.72 * shut}, 1)` }}>
      <Drawing opacity={solidAt(p)}>
        <path d={corners > 0 ? toPath(body) : `M0 0H${W}V${H}H0Z`} fill={INK} opacity="0.13" transform={`translate(${20 * u} ${28 * u})`} />
        <path d={corners > 0 ? toPath(body) : `M0 0H${W}V${H}H0Z`} fill="#FBFCFE" {...line} />
      </Drawing>
      <AbsoluteFill style={{ clipPath: corners > 0 ? `path("${toPath(body)}")` : undefined }}>{children}</AbsoluteFill>
      {corners > 0 && (
        <Drawing>
          {([-1, 1] as const).map((s) => <path key={s} d={toPath(flap(s))} fill={s < 0 ? "#EEF2FA" : "#DDE4F1"} {...line} />)}
          {wings > 0 && ([-1, 1] as const).map((s) => <path key={s} opacity={ramp(wings, 0, 0.3)} d={toPath(wing(s))} fill={s < 0 ? "#F7F9FD" : "#E6EBF6"} {...line} />)}
          <path d={`M${W / 2} 0 V${H}`} stroke="#9FB4DA" strokeWidth={6 * u} strokeDasharray={`${22 * u} ${18 * u}`} />
        </Drawing>
      )}
    </AbsoluteFill>
  );
  return <>{sheet}{dart}</>;
};
const Dart: React.FC<{ x: number; y: number; size: number; turn: number }> = ({ x, y, size, turn }) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${size.toFixed(3)})`} stroke={INK} strokeWidth="7" strokeLinejoin="round">
    <path d="M170 -20 L-150 -92 L-96 -8 Z" fill="#F7F9FD" />
    <path d="M170 -20 L-96 -8 L-116 70 Z" fill="#C9D5EC" />
    <path d="M170 -20 L-96 -8 L-160 40 Z" fill="#E6EBF6" />
    <path d="M170 -20 L-60 -44" stroke="#9FB4DA" strokeWidth="5" />
  </g>
);

/* ------------------------------------------------------------------ mailAway */
const MailAway: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") {
    const e = EASE.camera(ramp(p, 0.3, 1));
    return <AbsoluteFill style={{ opacity: EASE.camera(ramp(p, COVERED, 0.36)), scale: String(0.94 + 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  }
  const w = Math.min(W * 0.86, H * 0.92);
  const h = w * 0.64;
  const cx = W / 2;
  const top = H * 0.5 - h * 0.28;
  const small = EASE.inOut(ramp(p, 0, 0.3)); // the sheet gets small enough for the envelope
  const inside = EASE.inOut(ramp(p, 0.24, 0.46));
  const closed = EASE.inOut(ramp(p, 0.4, 0.56));
  const stuck = EASE.outBack(ramp(p, 0.48, 0.64));
  const go = (q: number) => EASE.camera(ramp(q, 0.56, 1)) * (W * 1.2 + w);
  const k = mix(1, Math.min((w * 0.86) / W, (h * 0.96) / H), small);
  const sheetTop = mix((H - H * k) / 2, mix(top - H * k * 0.45, top + h * 0.03, inside), small);
  const seen = ramp(p, 0.06, 0.2);
  const line = { stroke: INK, strokeWidth: 9 * u };
  const env = (d: string, fill: string) => <path d={d} fill={fill} {...line} />;
  const flapY = mix(top - h * 0.5, top + h * 0.56, closed);
  const rise = mix(H * 0.7, 0, EASE.out(ramp(p, 0.04, 0.3)));
  return (
    <AbsoluteFill style={{ transform: `translate(${go(p).toFixed(1)}px, ${(-go(p) * 0.1).toFixed(1)}px) rotate(${(-7 * EASE.camera(ramp(p, 0.56, 1))).toFixed(2)}deg)` }}>
      <DirectionalBlur x={toSigma(smearOf(go, p, frames))}>
        <Drawing opacity={seen}>
          <g transform={`translate(0 ${rise})`}>
            <rect x={cx - w / 2 + 18 * u} y={top + 26 * u} width={w} height={h} rx={14 * u} fill={INK} opacity="0.14" />
            <rect x={cx - w / 2} y={top} width={w} height={h} rx={10 * u} fill="#E9C777" {...line} />
            {closed < 0.5 && env(`M${cx - w / 2} ${top} L${cx} ${flapY} L${cx + w / 2} ${top} Z`, "#D9B25C")}
          </g>
        </Drawing>
        <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${((W - W * k) / 2).toFixed(1)}px, ${sheetTop.toFixed(1)}px) scale(${k.toFixed(4)})` }}>
          <AbsoluteFill style={{ background: "#FBFCFE", border: `${(8 * u) / k}px solid ${INK}`, boxSizing: "border-box", opacity: solidAt(p) }} />
          {children}
        </AbsoluteFill>
        <Drawing opacity={seen}>
          <g transform={`translate(0 ${rise})`}>
            {env(`M${cx - w / 2} ${top + 8 * u} L${cx - w * 0.04} ${top + h * 0.56} L${cx - w / 2} ${top + h - 4 * u} Z`, "#FFE3A0")}
            {env(`M${cx + w / 2} ${top + 8 * u} L${cx + w * 0.04} ${top + h * 0.56} L${cx + w / 2} ${top + h - 4 * u} Z`, "#F6D486")}
            {env(`M${cx - w / 2} ${top + h} L${cx - w * 0.06} ${top + h * 0.5} Q${cx} ${top + h * 0.44} ${cx + w * 0.06} ${top + h * 0.5} L${cx + w / 2} ${top + h} Z`, "#FFECBE")}
            {closed >= 0.5 && env(`M${cx - w / 2} ${top} L${cx} ${flapY} L${cx + w / 2} ${top} Z`, "#FFE3A0")}
            {stuck > 0 && (
              <g transform={`translate(${cx} ${top + h * 0.52}) scale(${u * 1.5 * stuck}) rotate(${(1 - stuck) * -40})`} stroke={INK} strokeWidth="6">
                <path d="M52 0 Q58 18 42 28 Q36 48 16 46 Q0 60 -16 46 Q-36 48 -42 28 Q-58 18 -52 0 Q-58 -18 -42 -28 Q-36 -48 -16 -46 Q0 -60 16 -46 Q36 -48 42 -28 Q58 -18 52 0 Z" fill={COLORS.flagRed} />
                <path d="M-18 2 L-4 16 L20 -14" fill="none" stroke={PAPER} strokeWidth="10" />
              </g>
            )}
          </g>
        </Drawing>
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ jigsaw */
/** One side of a piece from a to b with a knob; `out` = 1 knob, -1 hole, 0 straight edge of the picture. */
const side = (a: Point, b: Point, out: number): Point[] => {
  if (out === 0) return [a];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  const [nx, ny] = [(dy / long) * out, (-dx / long) * out];
  const r = Math.min(long * 0.13, 95);
  const at = (along: number, off: number): Point => [a[0] + dx * along + nx * off, a[1] + dy * along + ny * off];
  const q = r / long;
  return [a, at(0.5 - q * 0.62, 0), ...range(13).map((i) => { const g = ((-232 + i * 23.7) * Math.PI) / 180; return at(0.5 + Math.cos(g) * q, r * 0.86 - Math.sin(g) * r); }), at(0.5 + q * 0.62, 0)];
};
const Jigsaw: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u, whole } = useFrameSize();
  const [cols, rows] = W > H ? [4, 2] : [2, 4];
  const [w, h] = [W / cols, H / rows];
  const pieces = range(cols * rows).map((i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    const knob = (x: number, y: number, v: number) => (pick(x * 7 + y * 13, v) > 0.5 ? 1 : -1);
    const [a, b, d, e]: Point[] = [[c * w, r * h], [(c + 1) * w, r * h], [(c + 1) * w, (r + 1) * h], [c * w, (r + 1) * h]];
    const shape = toPath([...side(a, b, r ? -knob(c, r, 1) : 0), ...side(b, d, c < cols - 1 ? knob(c + 1, r, 2) : 0), ...side(d, e, r < rows - 1 ? knob(c, r + 1, 1) : 0), ...side(e, a, c ? -knob(c, r, 2) : 0)]);
    const from = 0.02 + ((i * 5) % (cols * rows)) * (0.6 / (cols * rows));
    return { i, shape, k: ramp(p, from, from + 0.3), cx: (c + 0.5) * w, cy: (r + 0.5) * h };
  });
  const lying = pieces.filter((q) => q.k >= 1);
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: lying.length ? `path(evenodd, "${whole}${lying.map((q) => q.shape).join("")}")` : undefined }}>{children}</AbsoluteFill>;
  const seams = 1 - ramp(p, 0.84, 1);
  return (
    <AbsoluteFill>
      {/* laid pieces stay card until the picture is finished, then the card gives way to the background */}
      <Drawing opacity={seams}>{lying.map((q) => <path key={q.i} d={q.shape} fill="#FBFCFE" />)}</Drawing>
      {lying.length > 0 && <AbsoluteFill style={{ clipPath: `path("${lying.map((q) => q.shape).join("")}")` }}>{children}</AbsoluteFill>}
      <Drawing opacity={seams}>{lying.map((q) => <path key={q.i} d={q.shape} fill="none" stroke={INK} strokeWidth={9 * u} />)}</Drawing>
      {pieces.filter((q) => q.k > 0 && q.k < 1).map((q) => {
        // laid down: it comes from above the table, large and turned, and clicks into its place
        const e = EASE.inOut(q.k);
        const s = 1 + 0.55 * (1 - e);
        const move = `translate(${((1 - e) * (pick(q.i, 3) - 0.5) * W * 0.5).toFixed(1)}px, ${((1 - e) * H * 0.5 * (pick(q.i, 4) > 0.5 ? 1 : -1)).toFixed(1)}px) rotate(${((1 - e) * (pick(q.i, 5) - 0.5) * 70).toFixed(1)}deg) scale(${s.toFixed(3)})`;
        return (
          <AbsoluteFill key={q.i} style={{ transformOrigin: `${q.cx}px ${q.cy}px`, transform: move, opacity: ramp(q.k, 0, 0.2) }}>
            <Drawing>
              <path d={q.shape} fill={INK} opacity="0.16" transform={`translate(${26 * u * (1 - e) + 4} ${34 * u * (1 - e) + 4})`} />
              <path d={q.shape} fill="#FBFCFE" />
            </Drawing>
            <AbsoluteFill style={{ clipPath: `path("${q.shape}")` }}>{children}</AbsoluteFill>
            <Drawing><path d={q.shape} fill="none" stroke={INK} strokeWidth={10 * u} /></Drawing>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

export const WORLD = {
  stampSlam: plain(StampSlam),
  cloudDive: plain(CloudDive),
  phoneSwipe: plain(PhoneSwipe),
  rollerShutter: plain(RollerShutter),
  unzip: plain(Unzip),
  floorDown: plain(FloorDown),
  bookTurn: plain(BookTurn),
  dialTurn: plain(DialTurn),
  lensPass: plain(LensPass),
  foamRise: plain(FoamRise),
  leafStorm: plain(LeafStorm),
  movingVan: plain(MovingVan),
  craneLift: plain(inFront(CraneLift)),
  paperPlane: plain(inFront(PaperPlane)),
  mailAway: plain(inFront(MailAway)),
  jigsaw: plain(Jigsaw),
} as const;
