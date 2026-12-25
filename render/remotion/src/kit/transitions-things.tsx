import React, { useId } from "react";
import { AbsoluteFill } from "remotion";
import { EASE, swell } from "./motion";
import { ChangeBehind, COVERED, DirectionalBlur, GroundShade, inFront, INK, mix, PAPER, pick, plain, type Point, type Props, ramp, range, smearOf, solidAt, toPath, toSigma, useFrameSize } from "./seamlessTools";
import { COLORS } from "./theme";

/**
 * The third set of seamless transitions: things that turn, roll, fall and open. Rules as in transitions-seamless.tsx.
 *  calendarFlip — the pages of a wall calendar fly over, the last one is B
 *  windowOpen   — A is on the two wings of a window; they swing open onto B
 *  newsSpin     — B comes spinning in on the front page of a newspaper
 *  scissorCut   — scissors cut A in two, the lower half falls
 *  dominoes     — A stands on a row of dominoes that knock each other over
 *  curtain      — a stage curtain closes over A and opens on B
 *  coinRoll     — a big coin rolls through the picture, the scenes change behind it
 *  gearRoll     — the same with a gear wheel
 *  carWiper     — rain runs over A, one sweep of the wiper and we see B
 *  wallpaper    — B is rolled down the wall strip by strip
 *  coinFlood    — coins pour past the camera
 *  luggageBelt  — suitcases go by on the belt of an airport, the scenes change behind them
 */
const STEEL = "#C3CBD8";
const STEEL_L = "#E6EBF2";
const STEEL_D = "#8D97A8";
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E4B27C";
const CREAM = "#FFF4D6";
const GOLD_D = "#D39A1C";
const GOLD_L = "#FFE08A";
const SHEET = "#FBFCFE";

/** A drawing over the whole frame, in frame pixels. */
const Drawing: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity }) => {
  const { W, H } = useFrameSize();
  return <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity }} strokeLinejoin="round" strokeLinecap="round">{children}</svg>;
};
/** Scene B behind something that carries A: hidden until that is solid, then it settles into place. */
const Behind: React.FC<{ p: number; from?: number; small?: number; children: React.ReactNode }> = ({ p, from = 0.2, small = 0.94, children }) => (
  <AbsoluteFill style={{ opacity: p < COVERED ? 0 : 1, scale: String(small + (1 - small) * EASE.camera(ramp(p, from, 1))), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>
);

/* ------------------------------------------------------------------ calendarFlip */
const LEAVES = 3;
const CalendarFlip: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const solid = Math.min(solidAt(p), solidAt(1 - p));
  const back = 1 - 0.1 * Math.min(EASE.inOut(ramp(p, 0, 0.24)), 1 - EASE.inOut(ramp(p, 0.76, 1)));
  const bar = 62 * u;
  /** Page i turns up over the rings; the first one is A, the ones after it are days going by. */
  const turned = (i: number) => EASE.camera(ramp(p, 0.08 + i * 0.17, 0.08 + i * 0.17 + 0.52)) * 180;
  const page = (i: number, content: React.ReactNode) => {
    const a = turned(i);
    if (a >= 89.5) return null;
    return (
      <AbsoluteFill key={i} style={{ transformOrigin: "50% 0%", transform: `rotateX(${a.toFixed(2)}deg)`, zIndex: LEAVES - i, opacity: i && p < COVERED ? 0 : 1 }}>
        <AbsoluteFill style={{ background: SHEET, border: `${8 * u}px solid ${INK}`, borderRadius: 14 * u, boxSizing: "border-box", opacity: i ? 1 : solid }} />
        {content}
        <AbsoluteFill style={{ background: INK, opacity: 0.13 * Math.sin((a * Math.PI) / 180) }} />
      </AbsoluteFill>
    );
  };
  const day = (i: number) => (
    <Drawing>
      <path d={`M${8 * u} ${H * 0.2} H${W - 8 * u} V${20 * u} H${8 * u} Z`} fill={i % 2 ? COLORS.blue : COLORS.flagRed} stroke={INK} strokeWidth={8 * u} />
      {range(3).map((k) => <path key={k} d={`M${W * (0.16 + k * 0.26)} ${H * 0.145} h${W * 0.15}`} stroke={PAPER} strokeWidth={20 * u} />)}
      <text x={W / 2} y={H * (W > H ? 0.72 : 0.6)} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={Math.min(W, H) * 0.62} fill={INK}>{i + 1}</text>
      {range(14).map((k) => <rect key={k} x={W * (0.1 + (k % 7) * 0.117)} y={H * (W > H ? 0.82 : 0.78) + Math.floor(k / 7) * 74 * u} width={W * 0.085} height={52 * u} rx={8 * u} fill={k === i + 2 ? COLORS.yellow : "#E3E8F2"} stroke={INK} strokeWidth={4 * u} />)}
    </Drawing>
  );
  const stage: React.CSSProperties = { perspective: `${2.2 * Math.max(W, H)}px`, perspectiveOrigin: "50% 30%", scale: String(back), transformOrigin: "50% 48%" };
  // B lies below all the pages; it is part of the pad from the first moment on
  if (!isExiting) return (
    <AbsoluteFill style={stage}>
      <Drawing opacity={solid}>
        {[3, 2, 1].map((i) => <rect key={i} x={i * 9 * u} y={i * 12 * u} width={W} height={H} rx={14 * u} fill={i % 2 ? "#E3E8F2" : SHEET} stroke={INK} strokeWidth={6 * u} />)}
        <rect width={W} height={H} rx={14 * u} fill={SHEET} stroke={INK} strokeWidth={8 * u} />
      </Drawing>
      {turned(LEAVES - 1) > 1 && children}
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={stage}>
      {range(LEAVES).map((i) => page(i, i ? day(i) : children))}
      <AbsoluteFill style={{ zIndex: 9 }}>
        <Drawing opacity={solid}>
          <rect x={-14 * u} y={-bar * 0.55} width={W + 28 * u} height={bar} rx={18 * u} fill={WOOD} stroke={INK} strokeWidth={9 * u} />
          <path d={`M${20 * u} ${-bar * 0.28} H${W * 0.6}`} stroke={WOOD_L} strokeWidth={8 * u} />
          {range(W > H ? 18 : 11).map((i) => {
            const x = (W * (i + 0.5)) / (W > H ? 18 : 11);
            return <g key={i}><circle cx={x} cy={bar * 0.9} r={10 * u} fill={INK} /><path d={`M${x} ${bar * 0.9} V${-bar * 0.75}`} stroke={INK} strokeWidth={22 * u} /><path d={`M${x} ${bar * 0.9} V${-bar * 0.75}`} stroke={STEEL} strokeWidth={10 * u} /></g>;
          })}
        </Drawing>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ windowOpen */
const WindowOpen: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") return <Behind p={p} small={0.88}>{children}</Behind>;
  const solid = solidAt(p);
  const handle = EASE.inOut(ramp(p, 0.02, 0.24)) * 90; // first the handles, then the wings
  const open = 104 * EASE.camera(ramp(p, 0.17, 0.96));
  const bar = 58 * u;
  const gone = 1 - ramp(p, 0.84, 1);
  return (
    <AbsoluteFill style={{ perspective: `${1.5 * Math.max(W, H)}px`, perspectiveOrigin: "50% 45%" }}>
      {([-1, 1] as const).map((s) => (
        <AbsoluteFill key={s} style={{ transformOrigin: s < 0 ? "0% 50%" : "100% 50%", transform: `rotateY(${(-s * open).toFixed(2)}deg)`, opacity: gone }}>
          <svg width={W} height={H} style={{ position: "absolute", overflow: "visible", opacity: solid }} strokeLinejoin="round">
            <g transform={s > 0 ? `translate(${W} 0) scale(-1 1)` : undefined} stroke={INK} strokeWidth={8 * u}>
              <rect x="0" y="0" width={W / 2} height={H} fill="#F1F6FF" />
              {/* sash with its mitred corners, and a glazing bar */}
              <path fillRule="evenodd" d={`M0 0H${W / 2}V${H}H0ZM${bar} ${bar}V${H - bar}H${W / 2 - bar}V${bar}Z`} fill={PAPER} />
              {[[0, 0, 1, 1], [W / 2, 0, -1, 1], [0, H, 1, -1], [W / 2, H, -1, -1]].map(([x, y, dx, dy]) => <path key={`${x}${y}`} d={`M${x} ${y} l${dx * bar} ${dy * bar}`} strokeWidth={5 * u} />)}
              <path d={`M${bar} ${H * 0.68} H${W / 2 - bar}`} stroke={INK} strokeWidth={34 * u} strokeLinecap="butt" />
              <path d={`M${bar} ${H * 0.68} H${W / 2 - bar}`} stroke={PAPER} strokeWidth={20 * u} strokeLinecap="butt" />
              {/* light on the glass, at its edges only */}
              <path d={`M${bar * 1.5} ${bar * 3.4} L${bar * 3.4} ${bar * 1.5} M${bar * 1.5} ${bar * 5} L${bar * 5} ${bar * 1.5}`} stroke="#CFE0FB" strokeWidth={16 * u} strokeLinecap="round" />
              {[0.16, 0.84].map((y) => <g key={y}><rect x={-4 * u} y={H * y - 46 * u} width={26 * u} height={92 * u} rx={8 * u} fill={STEEL_D} strokeWidth={6 * u} /><path d={`M${-4 * u} ${H * y} h${26 * u}`} strokeWidth={5 * u} /></g>)}
              {s < 0 && (
                <g transform={`translate(${W / 2 - bar / 2} ${H * 0.5})`}>
                  <rect x={-17 * u} y={-42 * u} width={34 * u} height={84 * u} rx={10 * u} fill={STEEL} strokeWidth={6 * u} />
                  <g transform={`rotate(${handle})`}><rect x={-13 * u} y={-13 * u} width={26 * u} height={150 * u} rx={13 * u} fill={STEEL_L} strokeWidth={7 * u} /></g>
                </g>
              )}
            </g>
          </svg>
          <AbsoluteFill style={{ clipPath: s < 0 ? `inset(0 ${W / 2}px 0 0)` : `inset(0 0 0 ${W / 2}px)` }}>{children}</AbsoluteFill>
          <AbsoluteFill style={{ background: INK, opacity: 0.2 * Math.sin((Math.min(90, open) * Math.PI) / 180), clipPath: s < 0 ? `inset(0 ${W / 2}px 0 0)` : `inset(0 0 0 ${W / 2}px)` }} />
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ newsSpin */
const NewsSpin: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const e = EASE.camera(ramp(p, 0, 0.82));
  const near = 0.07 * ramp(p, 0, 0.12) * 12 ** e; // it flies towards us at a steady speed and brakes
  const spinAt = (q: number) => -540 * (1 - EASE.camera(ramp(q, 0, 0.84)));
  const turn = spinAt(p);
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ opacity: 1 - ramp(p, 0.66, 0.78), scale: String(1 - 0.06 * e), transformOrigin: "50% 44%" }}>{children}</AbsoluteFill>;
  const full = EASE.inOut(ramp(p, 0.7, 1));
  const k = mix(near, 1, full);
  const solid = 1 - ramp(p, 0.86, 1);
  // the picture on the front page: B itself, a little smaller, with the paper's head above and text around it
  const wide = Math.max(W, H * 0.8);
  const [x, y] = [-W * 0.06 - (wide - W) / 2, -H * 0.2];
  const [w, h] = [wide + W * 0.12, H * 1.42];
  const spin = toSigma(smearOf(spinAt, p, frames)) * u * 0.6;
  return (
    <AbsoluteFill style={{ transformOrigin: "50% 48%", transform: `scale(${k.toFixed(4)}) rotate(${turn.toFixed(2)}deg)`, filter: spin > 1.5 ? `blur(${Math.min(5, spin).toFixed(1)}px)` : undefined }}>
      <Drawing opacity={solid}>
        <rect x={x + 26 * u} y={y + 34 * u} width={w} height={h} fill={INK} opacity="0.16" />
        <rect x={x - 12 * u} y={y + 12 * u} width={w} height={h} fill="#E2DDCD" stroke={INK} strokeWidth={7 * u} />
        <rect x={x} y={y} width={w} height={h} fill="#FAF6EA" stroke={INK} strokeWidth={9 * u} />
        <text x={W / 2} y={y + H * 0.105} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={H * (W > H ? 0.12 : 0.066)} letterSpacing={8 * u} fill={INK}>NACHRICHTEN</text>
        <path d={`M${x + 40 * u} ${y + H * 0.13} H${x + w - 40 * u} M${x + 40 * u} ${y + H * 0.165} H${x + w - 40 * u}`} stroke={INK} strokeWidth={7 * u} />
        {[0.06, 0.44, 0.74].map((at) => <path key={at} d={`M${x + w * at} ${y + H * 0.148} h${w * 0.18}`} stroke="#A79F88" strokeWidth={12 * u} />)}
        <rect x="0" y="0" width={W} height={H} fill={SHEET} stroke={INK} strokeWidth={8 * u} />
        {range(3).map((c) => range(6).map((r) => <path key={`${c}${r}`} d={`M${x + w * (0.05 + c * 0.32)} ${H * 1.03 + r * 34 * u} h${w * (r === 5 ? 0.16 : 0.26)}`} stroke="#A79F88" strokeWidth={12 * u} />))}
      </Drawing>
      {children}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ scissorCut */
const ScissorCut: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") return <Behind p={p} from={0.36}>{children}</Behind>;
  const solid = solidAt(p);
  const y0 = H * 0.52;
  // the blades close three times on their way across
  const way = mix(-0.12, 1.3, EASE.camera(ramp(p, 0.02, 0.64)));
  const tip = W * way;
  const bite = 14.5 + 8.5 * Math.cos(way * Math.PI * 5.2);
  const cutLine = (x: number) => y0 + Math.sin((x / W) * 5) * 9 * u;
  const xs = range(25).map((i) => (W * 1.04 * i) / 24 - W * 0.02);
  const edge = xs.map((x): Point => [x, cutLine(x)]);
  // what is already cut hangs down; when the cut is through the lower half drops
  const hang = 5 * EASE.camera(ramp(p, 0.14, 0.6));
  const fall = EASE.camera(ramp(p, 0.48, 1.04));
  const up = EASE.camera(ramp(p, 0.52, 1));
  const top = toPath([[-30, -30], [W + 30, -30], ...edge.slice().reverse()]);
  const low = toPath([...edge, [W + 30, H + 30], [-30, H + 30]]);
  const half = (d: string, transform: string, origin: string) => (
    <AbsoluteFill style={{ transform, transformOrigin: origin }}>
      <Drawing opacity={solid}>
        <path d={d} fill={INK} opacity="0.13" transform={`translate(${14 * u} ${24 * u})`} />
        <path d={d} fill={SHEET} stroke={INK} strokeWidth={8 * u} />
      </Drawing>
      <AbsoluteFill style={{ clipPath: `path("${d}")` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
  const blade = (s: -1 | 1) => (
    <g transform={`rotate(${s * bite})`} stroke={INK} strokeWidth="8" strokeLinejoin="round">
      <path d={`M0 ${s * -10} L300 ${s * -4} Q318 0 300 ${s * 6} L40 ${s * 34} L0 ${s * 24} Z`} fill={s < 0 ? STEEL_L : STEEL} />
      <path d={`M36 ${s * 14} L262 ${s * 2}`} stroke={PAPER} strokeWidth="6" strokeLinecap="round" />
      <path d={`M0 ${s * -8} L-60 ${s * -14} C-110 ${s * -26} -124 ${s * -62} -176 ${s * -76} C-240 ${s * -92} -296 ${s * -56} -288 ${s * -12} C-280 ${s * 30} -214 ${s * 34} -164 ${s * 10} C-120 ${s * -10} -80 ${s * 22} 0 ${s * 24} Z`} fill={COLORS.flagRed} />
      <ellipse cx="-218" cy={s * -28} rx="44" ry="26" fill={SHEET} transform={`rotate(${s * 14} -218 ${s * -28})`} />
    </g>
  );
  return (
    <AbsoluteFill>
      {half(top, `translate(0px, ${(-H * 0.72 * up).toFixed(1)}px) rotate(${(3 * up).toFixed(2)}deg)`, "100% 0%")}
      {half(low, `translate(${(-W * 0.06 * fall).toFixed(1)}px, ${(H * 0.98 * fall).toFixed(1)}px) rotate(${(-hang - 16 * fall).toFixed(2)}deg)`, `${W}px ${y0}px`)}
      <Drawing opacity={solid * (1 - EASE.camera(ramp(p, 0.56, 0.74)))}>
        {/* the line still to be cut */}
        <path d={`M${xs.filter((x) => x > tip + 60 * u).map((x) => `${x.toFixed(1)} ${cutLine(x).toFixed(1)}`).join("L") || `${W * 2} 0`}`} fill="none" stroke={COLORS.flagRed} strokeWidth={9 * u} strokeDasharray={`${30 * u} ${26 * u}`} />
        <g transform={`translate(${tip - 210 * u * 1.35} ${cutLine(tip)}) scale(${u * 1.35})`}>
          {blade(1)}
          {blade(-1)}
          <circle r="22" cx="14" fill={STEEL_D} stroke={INK} strokeWidth="8" /><path d="M4 -8 L24 8" stroke={INK} strokeWidth="6" />
        </g>
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ dominoes */
const TILES = 6;
const Dominoes: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  if (presentationDirection === "entering") return <Behind p={p} from={0.3}>{children}</Behind>;
  const solid = solidAt(p);
  const w = W / TILES;
  return (
    <AbsoluteFill>
      {range(TILES).slice().reverse().map((i) => {
        // each one tips when the one before leans on it
        const k = ramp(p, 0.1 + i * 0.07, 0.1 + i * 0.07 + 0.55);
        const angle = 100 * EASE.camera(k) ** 1.35;
        const slide = EASE.camera(ramp(k, 0.4, 1)); // it lies down and goes out of the picture in one move
        return (
          <AbsoluteFill key={i} style={{ transformOrigin: `${(i + 1) * w}px ${H}px`, transform: `translate(${(slide * W * 0.45).toFixed(1)}px, ${(slide * H * 0.56).toFixed(1)}px) rotate(${angle.toFixed(2)}deg)` }}>
            <Drawing opacity={solid}>
              <rect x={i * w - 20 * u} y={12 * u} width={w} height={H} rx={18 * u} fill={WOOD_D} stroke={INK} strokeWidth={7 * u} />
              <rect x={i * w} y={4 * u} width={w} height={H - 8 * u} rx={18 * u} fill={SHEET} stroke={INK} strokeWidth={8 * u} />
              {/* pips at head and foot, where no scene has anything */}
              {[0.045, 0.955].map((y, n) => range(1 + ((i * 2 + n * 3) % 3)).map((q, _, all) => <circle key={`${y}${q}`} cx={(i + 0.5) * w + (q - (all.length - 1) / 2) * w * 0.26} cy={H * y} r={w * 0.075} fill={INK} />))}
              {[0.09, 0.91].map((y) => <path key={y} d={`M${i * w + 22 * u} ${H * y} h${w - 44 * u}`} stroke="#B9C3D6" strokeWidth={7 * u} />)}
            </Drawing>
            <AbsoluteFill style={{ clipPath: `inset(0 ${Math.max(0, W - (i + 1) * w)}px 0 ${i * w}px)` }}>{children}</AbsoluteFill>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ curtain */
const Curtain: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const shut = p < 0.5 ? EASE.camera(ramp(p, 0, 0.49)) : 1 - EASE.camera(ramp(p, 0.51, 1));
  const half = (W / 2 + 20 * u) * shut;
  const isSeen = isExiting ? p < 0.5 : p >= 0.5;
  const folds = W > H ? 9 : 6;
  const sway = Math.sin(p * 8) * 13 * u * Math.min(1, swell(p) * 1.4);
  const cloth = (s: -1 | 1) => (
    <g transform={s > 0 ? `translate(${W} 0) scale(-1 1)` : undefined} stroke={INK}>
      <path d={`M${-20 * u} -20 H${half} ${range(9).map((i) => `Q${half + (i % 2 ? 16 : -14) * u + (sway * i) / 9} ${(H * (i + 0.5)) / 9} ${half + (sway * (i + 1)) / 9} ${(H * (i + 1)) / 9}`).join(" ")} V${H + 20} H${-20 * u} Z`} fill="#E5484F" strokeWidth={10 * u} />
      {/* folds get narrower as the cloth is pushed together */}
      {range(folds).map((i) => {
        const x = (half * (i + 0.5)) / folds;
        const w = half / folds;
        return (
          <g key={i} strokeLinecap="round">
            <path d={`M${x + w * 0.2} 0 q${sway * 0.4} ${H * 0.5} ${(sway * i) / folds} ${H}`} fill="none" stroke="#C22A33" strokeWidth={w * 0.34} />
            <path d={`M${x - w * 0.2} 0 q${sway * 0.4} ${H * 0.5} ${(sway * i) / folds} ${H}`} fill="none" stroke="#F4777C" strokeWidth={w * 0.16} />
          </g>
        );
      })}
      {/* golden hem with fringes */}
      <path d={`M${-20 * u} ${H * 0.945} H${half} V${H * 0.968} H${-20 * u} Z`} fill={COLORS.yellow} strokeWidth={7 * u} />
      {range(folds * 4).map((i) => <path key={i} d={`M${(half * (i + 0.5)) / (folds * 4)} ${H * 0.97} v${H * 0.03}`} stroke={GOLD_D} strokeWidth={Math.max(3 * u, (half / (folds * 4)) * 0.4)} />)}
    </g>
  );
  const rail = Math.min(solidAt(p), solidAt(1 - p));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: isSeen ? 1 : 0, clipPath: `inset(0 ${Math.min(W / 2, half).toFixed(1)}px)` }}>{children}</AbsoluteFill>
      {!isExiting && (
        <Drawing>
          {cloth(-1)}
          {cloth(1)}
          {/* light pelmet on top: the brand mark stands in front of it */}
          <g opacity={rail} stroke={INK} strokeWidth={8 * u}>
            {range(W > H ? 8 : 5).map((i, _, all) => { const w = W / all.length; const deep = (W > H ? 0.125 : 0.148) * H; return <path key={i} d={`M${i * w} -20 H${(i + 1) * w} V${deep * 0.66} Q${(i + 0.5) * w} ${deep * 1.18} ${i * w} ${deep * 0.66} Z`} fill={i % 2 ? CREAM : "#FFE9B0"} />; })}
            <path d={`M0 ${22 * u} H${W}`} stroke={INK} strokeWidth={34 * u} /><path d={`M0 ${22 * u} H${W}`} stroke={COLORS.yellow} strokeWidth={18 * u} />
          </g>
        </Drawing>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ coinRoll, gearRoll */
const Coin: React.FC<{ turn: number }> = ({ turn }) => (
  <>
    <circle r="1" fill={GOLD_D} stroke={INK} strokeWidth="0.022" />
    <g transform={`rotate(${turn})`}>
      {range(60).map((i) => <path key={i} d="M0 -0.985 V-0.945" stroke={INK} strokeWidth="0.012" transform={`rotate(${i * 6})`} />)}
      <circle r="0.93" fill={COLORS.yellow} stroke={INK} strokeWidth="0.014" />
      {range(12).map((i) => <path key={i} d="M0 -0.055 L0.016 -0.018 L0.054 -0.016 L0.025 0.008 L0.034 0.046 L0 0.024 L-0.034 0.046 L-0.025 0.008 L-0.054 -0.016 L-0.016 -0.018 Z" fill={CREAM} stroke={INK} strokeWidth="0.008" transform={`rotate(${i * 30}) translate(0 -0.79) rotate(${-i * 30})`} />)}
      <circle r="0.64" fill={STEEL_L} stroke={INK} strokeWidth="0.018" />
      <circle r="0.585" fill="none" stroke={STEEL_D} strokeWidth="0.012" />
      <path d="M0.27 -0.27 A0.37 0.37 0 1 0 0.27 0.27 M-0.47 -0.075 H0.08 M-0.47 0.085 H0.045" fill="none" stroke={INK} strokeWidth="0.15" strokeLinecap="butt" />
      <path d="M0.27 -0.27 A0.37 0.37 0 1 0 0.27 0.27 M-0.455 -0.075 H0.07 M-0.455 0.085 H0.035" fill="none" stroke={COLORS.blue} strokeWidth="0.11" strokeLinecap="butt" />
    </g>
    {/* light stays where the light is while the coin turns */}
    <path d="M-0.86 -0.24 A0.89 0.89 0 0 1 -0.24 -0.86" fill="none" stroke={PAPER} strokeWidth="0.045" strokeLinecap="round" opacity="0.85" />
  </>
);
const Gear: React.FC<{ turn: number }> = ({ turn }) => {
  const teeth = 18;
  const rim = range(teeth).flatMap((i): Point[] => ([[-0.36, 0.9], [-0.22, 1], [0.22, 1], [0.36, 0.9]] as const).map(([a, r]) => { const g = ((i + a) / teeth) * Math.PI * 2; return [Math.cos(g) * r, Math.sin(g) * r]; }));
  return (
    <g transform={`rotate(${turn})`} strokeLinejoin="round">
      <path d={`M${rim.map((q) => `${q[0].toFixed(4)} ${q[1].toFixed(4)}`).join("L")}Z`} fill="#A9C8F9" stroke={INK} strokeWidth="0.022" />
      <circle r="0.78" fill="#BCD4FB" stroke={INK} strokeWidth="0.014" />
      {range(6).map((i) => <g key={i} transform={`rotate(${i * 60})`}><path d="M0.27 -0.13 L0.62 -0.26 A0.68 0.68 0 0 1 0.62 0.26 L0.27 0.13 Z" fill="#E1ECFD" stroke={INK} strokeWidth="0.016" /><circle cx={Math.cos(0.52) * 0.73} cy={Math.sin(0.52) * 0.73} r="0.028" fill={STEEL} stroke={INK} strokeWidth="0.01" /></g>)}
      <circle r="0.25" fill={COLORS.yellow} stroke={INK} strokeWidth="0.02" />
      <circle r="0.12" fill={STEEL_D} stroke={INK} strokeWidth="0.018" />
      <path d="M-0.035 -0.17 H0.035 V-0.09 H-0.035 Z" fill={STEEL_D} stroke={INK} strokeWidth="0.012" />
    </g>
  );
};
/** A whole wheel, 40 % of the picture high, rolls from left to right; the scenes change behind its middle. */
const roll = (Wheel: React.FC<{ turn: number }>): React.FC<Props> => {
  const Roll: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
    const { W, H, u } = useFrameSize();
    const isExiting = presentationDirection === "exiting";
    const r = H * (W > H ? 0.29 : 0.205);
    const ground = H * (W > H ? 0.92 : 0.75);
    const start = -r - 30 * u;
    const way = W + 2 * (r + 30 * u);
    const x = start + way * EASE.glide(p);
    const scene = <ChangeBehind isExiting={isExiting} p={p} frames={frames} x={x} way={1}>{children}</ChangeBehind>;
    if (isExiting) return scene;
    // it rolls and does not slip: the turn follows from the way
    const turn = ((x - W / 2) / r) * (180 / Math.PI);
    return (
      <AbsoluteFill>
        {scene}
        <Drawing><GroundShade x={x} y={ground} wide={r * 1.9} high={r * 0.16} dark={0.42} /></Drawing>
        <DirectionalBlur x={toSigma(smearOf(EASE.glide, p, frames) * way) * 0.35}>
          <Drawing><g transform={`translate(${x.toFixed(1)} ${(ground - r).toFixed(1)}) scale(${r.toFixed(1)})`}><Wheel turn={turn} /></g></Drawing>
        </DirectionalBlur>
      </AbsoluteFill>
    );
  };
  return Roll;
};

/* ------------------------------------------------------------------ carWiper */
const CarWiper: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u, whole } = useFrameSize();
  const [px, py] = [W / 2, H * 1.5]; // the joint lies far below the picture, so the blade crosses it at a speed one can follow
  const long = Math.hypot(W / 2, H * 1.5) + 60 * u;
  const from = -Math.atan2(W / 2 + 130 * u, H * 0.5) * (180 / Math.PI);
  const angle = mix(from, -from, EASE.camera(ramp(p, 0.2, 1)));
  const at = (deg: number, r: number): Point => [px + Math.sin((deg * Math.PI) / 180) * r, py - Math.cos((deg * Math.PI) / 180) * r];
  // the part that is already wiped, as a slice of pie
  const wiped = toPath([[px, py], ...range(25).map((i) => at(mix(from - 6, angle, i / 24), long * 1.3))]);
  const isWiping = p > 0.2;
  const wet = EASE.camera(ramp(p, 0, 0.3));
  if (presentationDirection === "exiting") return (
    <AbsoluteFill style={{ clipPath: isWiping ? `path(evenodd, "${whole}${wiped}")` : undefined }}>
      <AbsoluteFill style={{ filter: wet > 0.05 ? `blur(${(wet * 5 * u).toFixed(1)}px)` : undefined }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: "#CFE0FB", opacity: 0.42 * wet }} />
      <Drawing>
        {range(W > H ? 64 : 46).map((i) => {
          const hit = pick(i, 1) * 0.2;
          const k = EASE.out(ramp(p, hit, hit + 0.16));
          if (k <= 0) return null;
          const r = (16 + pick(i, 2) ** 2 * 46) * u;
          const x = pick(i, 3) * W;
          const run = Math.max(0, p - hit - 0.08) ** 1.6 * H * (0.1 + pick(i, 4) * 0.45) * (r > 30 * u ? 1 : 0);
          const y = pick(i, 5) * H * 1.05 - H * 0.03 + run;
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
              {run > 4 && <path d={`M0 ${-run} V0`} stroke="#A9C8F6" strokeWidth={r * 0.55} opacity="0.8" />}
              <path d={`M0 ${-r * 1.25} C${r * 0.7} ${-r * 0.5} ${r} 0 ${r * 0.86} ${r * 0.45} A${r * 0.95} ${r * 0.95} 0 0 1 ${-r * 0.86} ${r * 0.45} C${-r} 0 ${-r * 0.7} ${-r * 0.5} 0 ${-r * 1.25} Z`} fill="#BBD5FB" stroke={INK} strokeWidth={5 * u} />
              <path d={`M${-r * 0.5} ${r * 0.1} Q${-r * 0.5} ${-r * 0.3} ${-r * 0.2} ${-r * 0.55}`} fill="none" stroke={PAPER} strokeWidth={r * 0.2} />
            </g>
          );
        })}
      </Drawing>
    </AbsoluteFill>
  );
  const [tx, ty] = at(angle, long);
  const [mx, my] = at(angle, long * 0.52);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: isWiping ? `path("${wiped}")` : "inset(100%)" }}>{children}</AbsoluteFill>
      {isWiping && (
        <Drawing>
          {/* water pushed ahead of the blade */}
          {range(16).map((i) => { const [x, y] = at(angle + 1.6 + pick(i, 6) * 3.6, long * (0.3 + (i / 16) * 0.68)); return <circle key={i} cx={x} cy={y} r={(8 + pick(i, 7) * 20) * u} fill="#BBD5FB" stroke={INK} strokeWidth={5 * u} />; })}
          <path d={`M${at(angle + 1.1, long * 0.24).join(" ")} L${at(angle + 1.1, long).join(" ")}`} stroke="#8FB8F4" strokeWidth={26 * u} />
          {/* rubber, blade, arm with its joints */}
          <path d={`M${at(angle, long * 0.22).join(" ")} L${tx} ${ty}`} stroke={INK} strokeWidth={34 * u} />
          <path d={`M${at(angle - 0.35, long * 0.225).join(" ")} L${at(angle - 0.35, long * 0.995).join(" ")}`} stroke="#5B6B8C" strokeWidth={12 * u} />
          <path d={`M${at(angle - 2.6, long * 0.1).join(" ")} L${at(angle - 2, long * 0.52).join(" ")} L${mx} ${my}`} fill="none" stroke={INK} strokeWidth={44 * u} />
          <path d={`M${at(angle - 2.6, long * 0.1).join(" ")} L${at(angle - 2, long * 0.52).join(" ")} L${mx} ${my}`} fill="none" stroke="#33405C" strokeWidth={26 * u} />
          {[0.34, 0.52, 0.72].map((k) => { const [x, y] = at(angle, long * k); return <circle key={k} cx={x} cy={y} r={20 * u} fill={STEEL} stroke={INK} strokeWidth={7 * u} />; })}
        </Drawing>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ wallpaper */
const Wallpaper: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p }) => {
  const { W, H, u, whole } = useFrameSize();
  const strips = W > H ? 5 : 3;
  const w = W / strips;
  const thick = 120 * u;
  const done = range(strips).map((i) => { const from = 0.02 + i * (0.36 / (strips - 1)); return mix(-thick, H + thick * 1.4, EASE.camera(ramp(p, from, from + 0.6))); });
  const hung = done.map((y, i) => (y > 0 ? `M${i * w} 0H${(i + 1) * w}V${y.toFixed(1)}H${i * w}Z` : "")).join("");
  if (presentationDirection === "exiting") return <AbsoluteFill style={{ clipPath: hung ? `path(evenodd, "${whole}${hung}")` : undefined }}>{children}</AbsoluteFill>;
  const card = 1 - ramp(p, 0.82, 1);
  return (
    <AbsoluteFill>
      <Drawing opacity={card}>{done.map((y, i) => y > 0 && <rect key={i} x={i * w} y="0" width={w} height={y} fill={SHEET} stroke={INK} strokeWidth={6 * u} />)}</Drawing>
      <AbsoluteFill style={{ clipPath: hung ? `path("${hung}")` : "inset(100%)" }}>{children}</AbsoluteFill>
      <Drawing>
        {done.map((y, i) => {
          if (y <= -thick || y >= H + thick * 1.3) return null;
          const left = 1 - (y + thick) / (H + thick * 2.4); // the roll gets thinner while it runs out
          const r = thick * (0.3 + 0.36 * left);
          const turn = (y / r) * 57;
          return (
            <g key={i} transform={`translate(${i * w} ${y})`} stroke={INK}>
              <rect x={10 * u} y={r * 0.4} width={w - 4 * u} height={r * 1.6} rx={r * 0.5} fill={INK} opacity="0.14" stroke="none" />
              <rect x={-6 * u} y={-r} width={w + 12 * u} height={r * 2} rx={r * 0.28} fill="#EEF2FA" strokeWidth={8 * u} />
              <path d={`M${8 * u} ${-r * 0.5} H${w - 8 * u}`} stroke={PAPER} strokeWidth={r * 0.34} strokeLinecap="butt" />
              <path d={`M${8 * u} ${r * 0.62} H${w - 8 * u}`} stroke="#C5CEDF" strokeWidth={r * 0.4} strokeLinecap="butt" />
              {/* pattern on the back, it turns with the roll */}
              {range(3).map((k) => { const g = ((turn + k * 120) * Math.PI) / 180; return Math.cos(g) > 0 ? range(4).map((q) => <path key={`${k}${q}`} d={`M${w * (0.14 + q * 0.24)} ${Math.sin(g) * r * 0.8} h${w * 0.09}`} stroke={COLORS.blueLight} strokeWidth={13 * u * Math.cos(g)} />) : null; })}
              {[0, w].map((x) => <g key={x}><ellipse cx={x} cy="0" rx={r * 0.34} ry={r} fill="#DCE3F0" strokeWidth={7 * u} /><ellipse cx={x} cy="0" rx={r * 0.15} ry={r * 0.42} fill={WOOD} strokeWidth={5 * u} /></g>)}
            </g>
          );
        })}
      </Drawing>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ coinFlood */
const CoinFlood: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const isExiting = presentationDirection === "exiting";
  const isSeen = isExiting ? p < 0.5 : p >= 0.5;
  const r = Math.max(W / 5.4, H / 9);
  const [cols, rows] = [Math.ceil(W / (r * 1.12)) + 1, Math.ceil(H / (r * 1.1)) + 1];
  const speed = H * 1.12 + r * 1.6;
  const pour = (q: number) => EASE.glide(q) * 2 - 1; // it swells and dies down
  const fall = pour(p);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: isSeen ? 1 : 0 }}>{children}</AbsoluteFill>
      {!isExiting && (
        <DirectionalBlur y={toSigma(smearOf(pour, p, frames) * speed) * 0.26}>
          <Drawing>
            {range(cols * rows).map((n) => {
              const i = (n * 13) % (cols * rows);
              const [c, q] = [i % cols, Math.floor(i / cols)];
              const own = 0.95 + pick(i, 1) * 0.4;
              const x = (W * (c + 0.5 * (q % 2))) / (cols - 0.5) + (pick(i, 2) - 0.5) * r * 0.2 + fall * (pick(i, 3) - 0.5) * W * 0.3;
              const y = (H * q) / (rows - 1) + fall * speed * own + (pick(i, 4) - 0.5) * r * 0.2;
              // near the cut they show their face, so nothing can be seen between them
              const face = Math.max(0.3, Math.abs(Math.cos(fall * (1.4 + pick(i, 5) * 2.4))));
              return <g key={n} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(pick(i, 6) * 360 + fall * 60).toFixed(1)}) scale(${(r * 1.02).toFixed(1)} ${(r * 1.02 * face).toFixed(1)})`}>
                {face < 0.94 && <circle cy={0.12 / face} r="1" fill={GOLD_D} stroke={INK} strokeWidth="0.05" />}
                <circle r="1" fill={i % 4 === 3 ? "#E0955A" : COLORS.yellow} stroke={INK} strokeWidth="0.05" />
                <circle r="0.8" fill={i % 4 === 3 ? "#EFB483" : GOLD_L} stroke={i % 4 === 3 ? "#A8622C" : GOLD_D} strokeWidth="0.05" />
                <path d="M0.3 -0.32 A0.44 0.44 0 1 0 0.3 0.32 M-0.6 -0.1 H0.08 M-0.6 0.12 H0.03" fill="none" stroke={INK} strokeWidth="0.13" strokeLinecap="round" />
                <path d="M-0.66 -0.58 A0.88 0.88 0 0 1 -0.28 -0.83" fill="none" stroke={PAPER} strokeWidth="0.07" strokeLinecap="round" />
              </g>;
            })}
            {/* one last look at the light: small sparks on the edges */}
            {range(6).map((i) => { const k = ramp(p, 0.24 + i * 0.05, 0.5 + i * 0.05); return k > 0 && k < 1 ? <path key={i} d="M0 -1 L0.16 -0.16 L1 0 L0.16 0.16 L0 1 L-0.16 0.16 L-1 0 L-0.16 -0.16 Z" fill={PAPER} stroke={INK} strokeWidth="0.08" transform={`translate(${W * pick(i, 7)} ${H * pick(i, 8)}) scale(${swell(k) * 70 * u})`} /> : null; })}
          </Drawing>
        </DirectionalBlur>
      )}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ luggageBelt */
/** A suitcase 100 wide and 1000 high before scaling; four kinds, every one packed differently. */
const CASES: [string, string, string][] = [[COLORS.blueLight, COLORS.blue, "wheels"], [COLORS.yellow, GOLD_D, "stickers"], ["#7ED6A3", COLORS.green, "straps"], [WOOD_L, WOOD, "leather"], ["#F48A8F", COLORS.flagRed, "wheels"]];
const Suitcase: React.FC<{ i: number; w: number }> = ({ i, w }) => {
  const [fill, shade, kind] = CASES[i % CASES.length];
  const line = { stroke: INK, strokeWidth: 9, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <>
      <path d={`M${w * 0.34} 34 V-30 H${w * 0.66} V34`} fill="none" {...line} strokeWidth={34} />
      <path d={`M${w * 0.34} 34 V-30 H${w * 0.66} V34`} fill="none" stroke={STEEL} strokeWidth="16" />
      <rect x="6" y="26" width={w - 12} height="842" rx="44" fill={fill} {...line} strokeWidth={12} />
      <path d={`M${w * 0.84} 34 H${w - 50} Q${w - 12} 34 ${w - 12} 74 V820 Q${w - 12} 860 ${w - 50} 860 H${w * 0.84} Z`} fill={shade} opacity="0.75" />
      {kind === "wheels" && range(4).map((k) => <path key={k} d={`M${w * (0.18 + k * 0.17)} 190 V790`} {...line} stroke={shade} strokeWidth={20} />)}
      {kind === "straps" && [0.24, 0.68].map((x) => <g key={x}><rect x={w * x} y="26" width={w * 0.1} height="842" fill={CREAM} {...line} strokeWidth={7} /><rect x={w * x - 10} y="420" width={w * 0.1 + 20} height="64" rx="10" fill={STEEL} {...line} strokeWidth={7} /></g>)}
      {kind === "stickers" && (
        <>
          <g transform={`translate(${w * 0.36} 350) rotate(-12)`}><circle r="78" fill={PAPER} {...line} /><path d="M-46 8 L-10 -2 L-26 -44 L-8 -46 L26 -12 L54 -20 Q66 -14 52 -4 L-40 22 Z" fill={COLORS.blue} {...line} strokeWidth={5} /></g>
          <g transform={`translate(${w * 0.58} 580) rotate(9)`}><rect x="-94" y="-54" width="188" height="108" rx="12" fill={COLORS.flagRed} {...line} /><path d="M-62 -14 H62 M-62 18 H24" stroke={PAPER} strokeWidth="16" strokeLinecap="round" /></g>
          <g transform={`translate(${w * 0.3} 740) rotate(-6)`}><path d="M0 -58 L16 -18 L58 -16 L26 12 L36 54 L0 30 L-36 54 L-26 12 L-58 -16 L-16 -18 Z" fill={CREAM} {...line} /></g>
        </>
      )}
      {kind === "leather" && (
        <>
          <path d={`M30 300 H${w - 30} M30 330 H${w - 30}`} {...line} stroke={WOOD_D} strokeWidth={10} strokeDasharray="22 16" />
          {[0.2, 0.7].map((x) => <g key={x}><rect x={w * x} y="230" width={w * 0.12} height="170" rx="8" fill={WOOD_D} {...line} /><rect x={w * x - 8} y="318" width={w * 0.12 + 16} height="52" rx="8" fill={COLORS.yellow} {...line} strokeWidth={7} /></g>)}
          {[[50, 70], [w - 50, 70], [50, 824], [w - 50, 824]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="17" fill={COLORS.yellow} {...line} strokeWidth={6} />)}
        </>
      )}
      {/* tag for the flight */}
      <g transform={`translate(${w * 0.66} 20) rotate(${8 + (i % 3) * 7})`}><path d="M0 0 V60" {...line} strokeWidth={6} /><path d="M-30 60 H30 V214 H-30 Z" fill={PAPER} {...line} strokeWidth={7} /><path d="M-17 100 V186 M-6 100 V186 M4 100 V186 M17 100 V186" stroke={INK} strokeWidth="6" /></g>
      {[0.16, 0.84].map((x) => <g key={x}><rect x={w * x - 34} y="858" width="68" height="34" rx="8" fill={INK} /><circle cx={w * x} cy="898" r="27" fill="#33405C" {...line} /></g>)}
    </>
  );
};
const LuggageBelt: React.FC<Props> = ({ children, presentationDirection, presentationProgress: p, presentationDurationInFrames: frames }) => {
  const { W, H, u } = useFrameSize();
  const id = `belt-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const isExiting = presentationDirection === "exiting";
  const one = 560;
  const n = W > H ? 4 : 3;
  const k = (H * (W > H ? 0.54 : 0.37)) / 1000;
  const long = n * one * k;
  const start = W + 30 * u;
  const way = start + long + 30 * u;
  const nose = start - EASE.glide(p) * way;
  const scene = <ChangeBehind isExiting={isExiting} p={p} frames={frames} x={nose + long / 2} way={-1}>{children}</ChangeBehind>;
  if (isExiting) return scene;
  const [from, to] = [-620, n * one + 620];
  const seen = Math.min(EASE.camera(ramp(p, 0, 0.2)), 1 - EASE.camera(ramp(p, 0.8, 1)));
  return (
    <AbsoluteFill>
      {scene}
      <DirectionalBlur x={toSigma(smearOf(EASE.glide, p, frames) * way) * 0.32}>
        <Drawing>
          <g transform={`translate(${nose.toFixed(1)} ${(H * (W > H ? 0.95 : 0.765) - 1020 * k).toFixed(1)}) scale(${k.toFixed(4)})`}>
            {/* the belt is there only around the cases and fades out ahead of and behind them */}
            <linearGradient id={`${id}near`} gradientUnits="userSpaceOnUse" x1={from} x2={to} y1="0" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.24" stopColor="#fff" /><stop offset="0.76" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id={id} maskUnits="userSpaceOnUse" x={from} y="880" width={to - from} height="180"><rect x={from} y="880" width={to - from} height="180" fill={`url(#${id}near)`} /></mask>
            <g mask={`url(#${id})`} opacity={seen}>
              <path d={`M${from - 20} 925 H${to + 20} V1020 H${from - 20} Z`} fill="#33405C" stroke={INK} strokeWidth="11" />
              {range(Math.ceil((to - from) / 112)).map((i) => <path key={i} d={`M${from + i * 112} 940 l-26 66`} stroke="#5B6B8C" strokeWidth="11" strokeLinecap="round" />)}
            </g>
            {range(n).map((i) => <g key={i} transform={`translate(${i * one + 14} ${200 + pick(i, 3) * 26}) scale(1 ${0.79 - pick(i, 3) * 0.028})`}><Suitcase i={i} w={one - 28} /></g>)}
          </g>
        </Drawing>
      </DirectionalBlur>
    </AbsoluteFill>
  );
};

export const THINGS = {
  calendarFlip: plain(inFront(CalendarFlip)),
  windowOpen: plain(inFront(WindowOpen)),
  newsSpin: plain(NewsSpin),
  scissorCut: plain(inFront(ScissorCut)),
  dominoes: plain(inFront(Dominoes)),
  curtain: plain(Curtain),
  coinRoll: plain(roll(Coin)),
  gearRoll: plain(roll(Gear)),
  carWiper: plain(CarWiper),
  wallpaper: plain(Wallpaper),
  coinFlood: plain(CoinFlood),
  luggageBelt: plain(LuggageBelt),
} as const;
