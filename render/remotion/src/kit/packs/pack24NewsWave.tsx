import React, { useId, useMemo } from "react";
import { useKitConfig } from "../clock";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { type Cam, camOf, HOME, LANDS, PEAKS, type Place, PLACES, railAt, reachedAt, roomOf, STREAMS, viewOf, WAVE_EVERY, WAVE_FROM, WAVE_SPEED } from "./pack24Europe";
import { boxOf, f1, f2, f4, ovalOf, type P2, type P3, pageOf, shapeOf, wireOf } from "./pack24Page";
import { blend, rollOn, settleIn, soft } from "./softMotion";

/** A radio mast sends calm waves of light over a turning relief map; where they pass, places wake up. Laws: pack24Europe.ts. */
type View = ReturnType<typeof viewOf>;
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;
const flat = (view: View, spots: readonly P2[]) => shapeOf(spots.map((q) => { const [x, y] = view(q); return [x, y] as P2; }));

/* ------------------------------------------------ things on the map; (0, 0) = foot in the middle, `on` = awake */
const Town: React.FC<{ on: number; seed: number }> = ({ on, seed }) => {
  const wall = (tone: string) => blend("#8792AE", tone, on);
  const pane = blend("#3B4768", "#FFD45C", on);
  const roof = blend("#5B4A66", "#D8452F", on);
  const isRound = seed % 2 === 0;
  return (
    <>
      <path d="M-30 1H-9V-15L-19.5 -27L-30 -15Z" fill={wall("#FFF1D6")} stroke={INK} strokeWidth="2.6" /><path d="M-33 -13L-19.5 -29L-6 -13Z" fill={roof} stroke={INK} strokeWidth="2.6" />
      <path d="M13 1H33V-13H13Z" fill={wall("#FFE3B0")} stroke={INK} strokeWidth="2.6" /><path d="M10 -12L16 -24H30L36 -12Z" fill={blend("#4C4F72", "#B3392B", on)} stroke={INK} strokeWidth="2.6" />
      <path d="M-7 1H14V-20H-7Z" fill={wall("#FFFFFF")} stroke={INK} strokeWidth="2.6" /><path d="M-9 -19L-1 -30H16V-19Z" fill={roof} stroke={INK} strokeWidth="2.6" />
      <path d="M0 -18H12V-42H0Z" fill={wall("#FFFFFF")} stroke={INK} strokeWidth="2.6" />
      <path d={isRound ? "M-1.5 -41Q-1 -49 4 -51Q5.6 -53 6 -58Q6.4 -53 8 -51Q13 -49 13.5 -41Z" : "M-1.5 -41L6 -62L13.5 -41Z"} fill={blend("#3F5C6B", "#2E9C7C", on)} stroke={INK} strokeWidth="2.6" />
      <path d={`${boxOf(-25, -11, 4.5, 5.5)}${boxOf(-17.5, -11, 4.5, 5.5)}${boxOf(-4, -14, 4, 5)}${boxOf(3, -10, 6, 11)}${boxOf(17, -9, 4.5, 5)}${boxOf(25, -9, 4.5, 5)}${boxOf(3.8, -36, 4.4, 7)}`} fill={pane} stroke={INK} strokeWidth="1.3" />
    </>
  );
};
/** A newspaper that unfolds: `open` from folded to flat, both halves turn at the fold. */
const Paper: React.FC<{ open: number; name: string; tone: string }> = ({ open, name, tone }) => {
  const a = mix(1.45, 0.22, open);
  const [w, skew] = [30 * Math.cos(a), 9 * Math.sin(a)];
  const lines = (from: number, to: number, y: number) => range(3).map((i) => `M${from} ${y + i * 5.4}H${to}`).join("");
  return (
    <>
      <g transform={`matrix(${f2(-w / 30)} ${f2(-skew / 30)} 0 1 0 0)`}><path d="M0 -20H30V20H0Z" fill="#E9EDF5" stroke={INK} strokeWidth="2.6" /><path d={boxOf(5, -15, 20, 13)} fill={tone} stroke={INK} strokeWidth="1.4" /><path d="M5 -4L12 -10L17 -6L21 -9L25 -5V-2H5Z" fill="#FFFFFF" opacity="0.8" /><path d={lines(5, 25, 4)} stroke="#8A93A8" strokeWidth="2" /></g>
      <g transform={`matrix(${f2(w / 30)} ${f2(-skew / 30)} 0 1 0 0)`}><path d="M0 -20H30V20H0Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" /><text {...LETTERS} x="15" y="-6" fontSize="13.5" fill={INK} textLength="23" lengthAdjust="spacingAndGlyphs">{name}</text><path d="M4 -2.6H26" stroke={INK} strokeWidth="1.6" /><path d={lines(4, 13.5, 3) + lines(17, 26, 3)} stroke="#8A93A8" strokeWidth="2" /></g>
    </>
  );
};
/** A newsstand: striped awning, racks of papers, a lamp under the roof. `on` lights it, `open` unfolds its paper. */
const Stand: React.FC<{ on: number; open: number; t: number; sign?: string; isBig?: boolean }> = ({ on, open, t, sign = "NEWS", isBig }) => {
  const wood = blend("#3E5279", "#1F6FEB", on);
  return (
    <>
      <path d="M-33 1H33V-40H-33Z" fill={wood} stroke={INK} strokeWidth="2.8" /><path d="M-26 -14V-32H26V-14Z" fill={blend("#26324F", "#FFDF82", on)} stroke={INK} strokeWidth="2.2" />
      <path d={`${boxOf(-23, -27, 9, 13)}${boxOf(-11, -27, 9, 13)}${boxOf(1, -27, 9, 13)}${boxOf(13, -27, 9, 13)}`} fill={blend("#8792AE", "#FFFFFF", on)} stroke={INK} strokeWidth="1.5" />
      <path d="M-21 -24H-16M-9 -24H-4M3 -24H8M15 -24H20" stroke="#DD1F26" strokeWidth="2.2" /><path d="M-21 -20H-16M-9 -20H-4M3 -20H8M15 -20H20M-21 -17H-17M-9 -17H-5M3 -17H7M15 -17H19" stroke="#8A93A8" strokeWidth="1.3" />
      <path d="M-37 -14H37V-9H-37Z" fill={blend("#8792AE", "#FFF1D6", on)} stroke={INK} strokeWidth="2.2" /><path d={`${boxOf(-25, -7, 12, 6)}${boxOf(-6, -7, 12, 6)}${boxOf(13, -7, 12, 6)}`} fill={blend("#2B3A5C", "#1554C0", on)} stroke={INK} strokeWidth="1.4" />
      <path d="M-34 -46H34L42 -32H-42Z" fill={blend("#8792AE", "#FFFFFF", on)} stroke={INK} strokeWidth="2.8" />
      <path d="M-23 -46H-12L-14.5 -32H-28ZM-1 -46H10L13 -32H-1ZM21 -46H34L42 -32H27Z" fill={blend("#6C5470", "#DD1F26", on)} />
      <path d={range(7).map((i) => `M${-42 + i * 12} -32a6 5 0 0 0 12 0Z`).join("")} fill={blend("#8792AE", "#FFFFFF", on)} stroke={INK} strokeWidth="1.8" />
      <rect x="-27" y="-62" width="54" height="15" rx="3" fill={blend("#7C7156", "#FFC53D", on)} stroke={INK} strokeWidth="2.6" /><text {...LETTERS} y="-50" fontSize="13" fill={INK} letterSpacing="0.6">{sign}</text>
      {open > 0 && <g transform={`translate(${isBig ? 4 : 0} ${f1(-62 - (isBig ? 27 : 36) * open - 3 * Math.sin(t / 29))}) rotate(${f2(-5 + 3 * Math.sin(t / 41))}) scale(${f4(mix(0.4, 1.05, open))})`} opacity={f2(soft(open, 0, 0.3))}><Paper open={soft(open, 0.25, 1)} name={isBig ? "AKTUELL" : "NEWS"} tone="#FFC53D" /></g>}
    </>
  );
};
/** Lattice mast, `high` px, seven fields red and white, dishes, dipoles, lamp. */
const Mast: React.FC<{ high: number; t: number; wide: number }> = ({ high, t, wide }) => {
  const [n, top] = [14, high * 0.86];
  const half = (y: number) => mix(wide, wide * 0.46, y / top);
  const field = (i: number) => { const [a, b] = [(i / 7) * top, ((i + 1) / 7) * top]; return shapeOf([[-half(a), -a], [half(a), -a], [half(b), -b], [-half(b), -b]]); };
  const web = range(n).map((i) => { const [a, b] = [(i / n) * top, ((i + 1) / n) * top]; return `M${f1(-half(a))} ${f1(-a)}L${f1(half(b))} ${f1(-b)}M${f1(half(a))} ${f1(-a)}L${f1(-half(b))} ${f1(-b)}M${f1(-half(b))} ${f1(-b)}H${f1(half(b))}`; }).join("");
  const rims = `M${f1(-wide)} 0L${f1(-half(top))} ${f1(-top)}M${f1(wide)} 0L${f1(half(top))} ${f1(-top)}M0 0V${f1(-top)}`;
  const tube = (tone: string, w: number, d: string) => <><path d={d} stroke={INK} strokeWidth={w + 3.4} fill="none" /><path d={d} stroke={tone} strokeWidth={w} fill="none" /></>;
  const lamp = 0.5 + 0.5 * Math.sin(t / 15);
  const k = wide / 17;
  return (
    <>
      {range(7).map((i) => <path key={i} d={field(i)} fill={i % 2 ? "#FFFFFF" : "#DD1F26"} opacity="0.36" />)}
      <path d={web} stroke={INK} strokeWidth={f1(4.6 * k)} fill="none" /><path d={web} stroke="#F4F6FB" strokeWidth={f1(1.9 * k)} fill="none" />
      <path d={rims} stroke={INK} strokeWidth={f1(8 * k)} fill="none" />
      {range(7).map((i) => { const [a, b] = [(i / 7) * top, ((i + 1) / 7) * top]; return <path key={i} d={`M${f1(-half(a))} ${f1(-a)}L${f1(-half(b))} ${f1(-b)}M${f1(half(a))} ${f1(-a)}L${f1(half(b))} ${f1(-b)}M0 ${f1(-a)}V${f1(-b)}`} stroke={i % 2 ? "#FFFFFF" : "#DD1F26"} strokeWidth={f1(4.4 * k)} fill="none" />; })}
      {[0.55, 0.74].map((q, i) => <g key={q} transform={`translate(${f1((i ? -1 : 1) * (half(q * top) + 9 * k))} ${f1(-q * top)}) scale(${f4((i ? -1 : 1) * k)} ${f4(k)})`}><path d="M-10 0H2" stroke={INK} strokeWidth="6" /><ellipse cx="5" cy="0" rx="7" ry="14" fill="#DDE3EE" stroke={INK} strokeWidth="3.4" /><ellipse cx="8" cy="0" rx="3.6" ry="9" fill="#9AA3B2" /><path d="M8 0H17" stroke={INK} strokeWidth="3" /></g>)}
      {tube("#C9D3E3", 5 * k, `M0 ${f1(-top)}V${f1(-high)}`)}
      {[0.9, 0.95].map((q) => <g key={q}>{tube("#C9D3E3", 3 * k, `M${f1(-17 * k)} ${f1(-high * q)}H${f1(17 * k)}M${f1(-17 * k)} ${f1(-high * q - 8 * k)}v${f1(16 * k)}M${f1(17 * k)} ${f1(-high * q - 8 * k)}v${f1(16 * k)}`)}</g>)}
      <circle cy={f1(-high)} r={f1((10 + 9 * lamp) * k)} fill="#FF6B57" opacity={f2(0.18 + 0.3 * lamp)} /><circle cy={f1(-high)} r={f1(6 * k)} fill={blend("#A8141A", "#FF7A5C", lamp)} stroke={INK} strokeWidth={f1(2.8 * k)} />
      <path d={`M${f1(-wide * 1.7)} 4H${f1(wide * 1.7)}V${f1(-10 * k)}H${f1(-wide * 1.7)}Z`} fill="#9AA3B2" stroke={INK} strokeWidth="3" />
    </>
  );
};
/** A train of five coaches on the loop, each a box that follows the rails. */
const COACHES = 5;
const trainOf = (view: View, front: number, on: number) => range(COACHES).map((i) => {
  const [a, b] = [view(railAt(front - i * 0.031)), view(railAt(front - i * 0.031 - 0.029))];
  const k = (a[2] + b[2]) / 2;
  const [w, h] = [0.16 * k, 0.62 * k];
  const body: P2[] = [[a[0], a[1] + w], [b[0], b[1] + w], [b[0], b[1] - h], [a[0], a[1] - h]];
  const at = (u: number, v: number): P2 => [mix(a[0], b[0], u), mix(a[1], b[1], u) + mix(w, -h, v)];
  const roof: P2[] = [[a[0], a[1] - h], [b[0], b[1] - h], [mix(b[0], a[0], 0.06), b[1] - h - w * 1.7], [mix(a[0], b[0], i ? 0.06 : 0.3), a[1] - h - w * 1.7]];
  return {
    depth: (a[1] + b[1]) / 2,
    node: (
      <g key={i}>
        <path d={shapeOf(body)} fill={blend("#A5B0C8", "#FFFFFF", on)} stroke={INK} strokeWidth="2.6" /><path d={shapeOf(roof)} fill={blend("#7E8CA5", "#DDE3EE", on)} stroke={INK} strokeWidth="2.2" />
        <path d={shapeOf([at(0.04, 0.48), at(0.96, 0.48), at(0.96, 0.82), at(0.04, 0.82)])} fill={blend("#3B4768", "#FFD45C", on)} /><path d={wireOf([at(0.02, 0.26), at(0.98, 0.26)])} stroke="#DD1F26" strokeWidth={f1(0.1 * k)} />
        <path d={[0.27, 0.5, 0.73].map((u) => wireOf([at(u, 0.48), at(u, 0.82)])).join("")} stroke={INK} strokeWidth="1.5" />
      </g>
    ),
  };
});
/** One ring of light on the map: soft inside, a bright line, a second one just behind. */
const Ring: React.FC<{ view: View; r: number }> = ({ view, r }) => {
  if (r <= 0.2 || r > 46) return null;
  const see = soft(r, 0.2, 3) * (1 - soft(r, 18, 39));
  const round = (q: number) => shapeOf(range(72).map((i): P2 => { const a = (i / 72) * 6.28319; const [x, y] = view([q * Math.cos(a), q * Math.sin(a)]); return [x, y]; }));
  return (
    <g fill="none" opacity={f2(see)}>
      <path d={round(r * 0.97)} stroke="#FFE08A" strokeWidth={f1(26 + r * 0.9)} opacity="0.16" /><path d={round(r * 0.985)} stroke="#FFE08A" strokeWidth={f1(11 + r * 0.3)} opacity="0.3" />
      <path d={round(r)} stroke="#FFF6D8" strokeWidth="4.4" /><path d={round(Math.max(0.1, r - 1.7))} stroke="#FFE9A8" strokeWidth="2.2" opacity={f2(0.55 * soft(r, 1.8, 5))} />
    </g>
  );
};
const wavesAt = (t: number) => { const last = Math.floor((t - WAVE_FROM) / WAVE_EVERY); return range(3).map((i) => last - i).filter((n) => n >= 0).map((n) => ({ n, r: (t - WAVE_FROM - n * WAVE_EVERY) * WAVE_SPEED })); };

const COLUMN = ["#DD1F26", "#1F6FEB", "#22A05A"] as const;
/** An advertising column (Litfass column) beside the newsstand. */
const AdColumn: React.FC<{ on: number }> = ({ on }) => (
  <>
    <path d="M-17 1V-62H17V1Z" fill={blend("#8792AE", "#FFFDF5", on)} stroke={INK} strokeWidth="2.8" /><path d="M8 -61H16V0H8Z" fill="#B9C4D6" opacity="0.6" />
    {COLUMN.map((tone, i) => <path key={tone} d={boxOf(i === 1 ? -2 : -13, -56 + i * 16, 14 + (i === 1 ? 2 : 0), 14)} fill={blend("#5E6A8A", tone, on)} stroke={INK} strokeWidth="1.5" />)}
    <text {...LETTERS} x="-6" y="-13.6" fontSize="7.4" fill="#FFFFFF">JOB</text><path d="M-10 -52H-2M-10 -48H-3M1 -36H10M1 -32H8" stroke="#FFFFFF" strokeWidth="1.8" />
    <path d="M-22 -62H22L17 -69H-17Z" fill="#2E7D6B" stroke={INK} strokeWidth="2.6" /><path d="M-14 -69Q-12 -81 0 -83Q12 -81 14 -69Z" fill="#3C9C85" stroke={INK} strokeWidth="2.6" /><path d="M0 -83V-90" stroke={INK} strokeWidth="3.4" />
    <path d="M-20 1V-6H20V1Z" fill="#2E7D6B" stroke={INK} strokeWidth="2.4" />
  </>
);
/** A snow-capped ridge, `q` = half its width. */
const Peak: React.FC<{ q: number; on: number }> = ({ q, on }) => (
  <>
    <path d={`M${f1(-q)} 0Q${f1(-q * 0.4)} ${f1(-q * 0.7)} 0 ${f1(-q * 1.5)}Q${f1(q * 0.5)} ${f1(-q * 0.6)} ${f1(q)} 0Z`} fill={blend("#4A5F80", "#A7B6CF", on)} stroke={INK} strokeWidth="2.6" />
    <path d={`M${f1(q * 0.02)} ${f1(-q * 1.44)}Q${f1(q * 0.5)} ${f1(-q * 0.6)} ${f1(q * 0.95)} -1H${f1(q * 0.2)}Q${f1(q * 0.28)} ${f1(-q * 0.6)} ${f1(q * 0.02)} ${f1(-q * 1.44)}Z`} fill={blend("#33466A", "#7488AB", on)} />
    <path d={`M0 ${f1(-q * 1.5)}L${f1(-q * 0.33)} ${f1(-q * 0.88)}L${f1(-q * 0.1)} ${f1(-q)}L${f1(q * 0.08)} ${f1(-q * 0.82)}L${f1(q * 0.34)} ${f1(-q * 0.92)}Z`} fill={blend("#A9B7D3", "#FFFFFF", on)} stroke={INK} strokeWidth="1.6" />
  </>
);
const lightsOf = (view: View, places: readonly Place[], t: number) => places.map((p, i) => { const [x, y, s] = view(p.at); return { ...p, i, x, y, s: (s / 25.5) * p.k, on: soft(t, reachedAt(p.at) - 4, reachedAt(p.at) + 20), open: settleIn(t - reachedAt(p.at) - 6, 44) }; });

export const NewsScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen, W, H } = useFx(props, 22);
  const id = useId();
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  if (!isOn) return null;
  const { isShort, low, words, y: oy, k } = page;
  const cam: Cam = camOf(page, t);
  const view = viewOf(cam);
  const come = soft(t, -16, 10);
  const waves = wavesAt(t);
  const lit = 2 + 44 * soft(t, WAVE_FROM, WAVE_FROM + 130);
  const thick = cam.s * (isShort ? 0.75 : 0.34);
  const lands = LANDS.map((l) => flat(view, l)).join("");
  const size = isShort ? 1 : 0.62 * mix(0.62, 1, roomOf(page)); // upright things are smaller where the camera lies low
  const places = lightsOf(view, PLACES, t).filter(({ x, y }) => x > -90 && x < W + 90 && y < H + 60);
  const run = 0.0021 * rollOn(t - 24, 30) + 0.12;
  const rails = range(90).map((i): P2 => { const [x, y] = view(railAt(i / 90)); return [x, y]; });
  const [mx, my] = view([0, 0]);
  const isTall = isShort || words.left > mx + 50; // on 16:9 it stands beside the words, or stays below them
  const high = isShort ? Math.min(420, my - low - 10) : isTall ? my - 300 : Math.max(70, my - words.bottom - 34);
  const wide = isShort || !isTall ? 17 : 24;
  const guys = range(4).flatMap((i) => { const a = i * 1.5708 + 0.6; const r = isShort ? 5 : 1.7; const [x, y] = view([r * Math.cos(a), r * Math.sin(a)]); return [[mx, my - high * 0.8, x, y], [mx, my - high * 0.42, mix(mx, x, 0.8), mix(my, y, 0.8)]]; });
  const things = [
    ...PEAKS.map(({ at, h }, i) => { const [x, y, s] = view(at); return { depth: y, node: <g key={`p${i}`} transform={`translate(${f1(x)} ${f1(y)})`}><Peak q={h * s * size * 0.72} on={soft(t, reachedAt(at), reachedAt(at) + 30)} /></g> }; }),
    ...places.map(({ i, x, y, s, on, open, kind }) => ({ depth: y, node: <g key={`t${i}`} transform={`translate(${f1(x)} ${f1(y)}) scale(${f4(s * size)})`}><ellipse cy="2" rx="62" ry={isShort ? 27 : 13} fill={`url(#${id}w)`} opacity={f2(on)} />{kind === "town" ? <Town on={on} seed={i} /> : <Stand on={on} open={open} t={t + i * 40} />}</g> })),
    ...trainOf(view, run, soft(t, 30, 60)),
  ].sort((a, b) => a.depth - b.depth);
  const [standAt, big]: [P2, number] = isShort ? [[W * 0.835, H - 34], 2.05] : [[W * 0.905, H - 20], words.right > W * 0.84 ? mix(1.5, 1.9, roomOf(page)) : 2.35];
  const standOn = soft(t, 62, 88);
  const horizon = isShort ? low - 10 : low + 2;
  // slips that fly from the map past the words up to the rings round the object
  const lane = Math.min(words.left / 2 + 6, 60);
  const many = isShort ? 8 : 6;
  const slips = lane < 26 ? [] : range(many).flatMap((i) => {
    const life = 210;
    const at = t - 70 - (i * life) / many;
    if (at < 0) return [];
    const p = (at % life) / life;
    if (p < 0.04 || p > 0.98) return [];
    const side = i % 2 ? 1 : -1;
    return [{ i, x: (side < 0 ? lane : W - lane) + 9 * Math.sin(p * 9 + i), y: mix(H * 0.86, oy + 120 * k, p), turn: 16 * Math.sin(p * 7 + i * 2), wide: 0.55 + 0.45 * Math.cos(p * 11 + i), see: soft(p, 0.04, 0.2) * (1 - soft(p, 0.82, 0.98)) }];
  });
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={f1(horizon)} y2={H}><stop offset="0" stopColor="#21407E" stopOpacity="0" /><stop offset="0.07" stopColor="#21407E" stopOpacity="0.12" /><stop offset="0.17" stopColor="#21407E" stopOpacity="0.56" /><stop offset="0.28" stopColor="#21407E" stopOpacity="0.9" /><stop offset="1" stopColor="#132A5C" /></linearGradient>
        <radialGradient id={`${id}w`}><stop offset="0" stopColor="#FFD766" stopOpacity="0.95" /><stop offset="0.5" stopColor="#FFC53D" stopOpacity="0.4" /><stop offset="1" stopColor="#FFC53D" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}l`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${f1(mx)} ${f1(my)}) scale(${f4(lit * cam.s)} ${f4(lit * cam.s * cam.tilt * 1.15)})`}><stop offset="0" stopColor="#A6DB93" /><stop offset="0.55" stopColor="#7FC08A" /><stop offset="0.86" stopColor="#4F8F86" /><stop offset="1" stopColor="#3B6B7C" /></radialGradient>
      </defs>
      <g opacity={f2(come)}>
        <path d={boxOf(-10, horizon, W + 20, H - horizon + 10)} fill={`url(#${id}s)`} />
        <path d={range(26).map((i) => { const at = view([-30 + 60 * pick(i, "nw-x"), -26 + 52 * pick(i, "nw-y")]); const w = at[2] * (0.5 + 0.4 * Math.sin(t / 34 + i * 2)); if (at[1] < horizon + 66) return ""; return `M${f1(at[0] - w)} ${f1(at[1])}q${f1(w / 2)} ${f1(-w * 0.22)} ${f1(w)} 0t${f1(w)} 0`; }).join("")} fill="none" stroke="#6F93D8" strokeWidth="2.6" opacity="0.7" />
        {/* the relief: stacked slices make its thickness */}
        <path d={lands} transform={`translate(0 ${f1(thick)})`} fill={INK} stroke={INK} strokeWidth="6" /><path d={lands} fill={INK} stroke={INK} strokeWidth="6" />
        {range(3).map((i) => <path key={i} d={lands} transform={`translate(0 ${f1(thick * (1 - i / 3))})`} fill={i < 1 ? "#2B4C63" : "#3F6E78"} />)}
        <path d={lands} fill={`url(#${id}l)`} stroke="#D8F3C8" strokeWidth="1.4" />
        <path d={STREAMS.map((l) => wireOf(l.map((q) => { const [x, y] = view(q); return [x, y] as P2; }))).join("")} fill="none" stroke="#5C9BF0" strokeWidth={isShort ? 4 : 3} />
        <path d={flat(view, HOME)} transform={`translate(0 ${isShort ? -3 : -2})`} fill={INK} stroke={INK} strokeWidth="5" /><path d={flat(view, HOME)} transform={`translate(0 ${isShort ? -7 : -4})`} fill={blend("#B08A3A", "#FFC53D", soft(t, WAVE_FROM, WAVE_FROM + 24))} stroke={INK} strokeWidth="3" />
        <path d={shapeOf(rails)} fill="none" stroke={INK} strokeWidth={isShort ? 9 : 6} /><path d={shapeOf(rails)} fill="none" stroke="#D9C9A8" strokeWidth={isShort ? 5.4 : 3.4} strokeDasharray="3 6" />
        {waves.map(({ n, r }) => <Ring key={n} view={view} r={r} />)}
        {things.filter(({ depth }) => depth <= my + 1).map(({ node }) => node)}
        <path d={guys.map(([a, b, c, e]) => wireOf([[a, b], [c, e]])).join("")} stroke={INK} strokeWidth="2.4" opacity="0.8" />
        <path d={guys.map(([, , c, e]) => ovalOf(c, e, 5, 3)).join("")} fill="#9AA3B2" stroke={INK} strokeWidth="2" />
        <g transform={`translate(${f1(mx)} ${f1(my)})`}>
          {/* the wave leaves the antenna: soft rings that open in the air */}
          {waves.map(({ n, r }) => {
            const q = r * 13;
            const see = soft(r, 0, 2) * (1 - soft(r, 5, 13));
            return see > 0 && <g key={n} fill="none" opacity={f2(see)}>{[0, 1, 2].map((j) => <ellipse key={j} cy={f1(-high * 0.93)} rx={f1(Math.max(1, q - j * 15))} ry={f1(Math.max(1, q - j * 15) * 0.42)} stroke={j ? "#FFC53D" : "#F0A51E"} strokeWidth={6 - j * 1.6} opacity={f2(0.85 - j * 0.25)} />)}</g>;
          })}
          <Mast high={high} t={t} wide={wide} />
        </g>
        {things.filter(({ depth }) => depth > my + 1).map(({ node }) => node)}
        <g transform={`translate(${f1(standAt[0])} ${f1(standAt[1])}) scale(${big})`}>
          <ellipse cy="2" rx="70" ry="12" fill={INK} opacity="0.4" /><ellipse cy="-8" rx="84" ry="44" fill={`url(#${id}w)`} opacity={f2(0.75 * standOn)} />
          {!isShort && <g transform="translate(-68 3) scale(0.92)"><AdColumn on={standOn} /></g>}
          <Stand on={standOn} open={settleIn(t - 70, 50)} t={t} sign="KIOSK" isBig />
        </g>
        {isShort && <g transform={`translate(${f1(W * 0.1)} ${f1(H - 30)}) scale(2.1)`}><ellipse cy="2" rx="30" ry="7" fill={INK} opacity="0.4" /><AdColumn on={soft(t, 66, 92)} /></g>}
      </g>
      {slips.map(({ x, y, turn, wide, see, i }) => <g key={i} transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)}) scale(${f4(mix(0.25, 1, wide))} 1)`} opacity={f2(see)}><path d="M-17 -13H17V13H-17Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" /><path d="M-12 -7H12" stroke={COLUMN[i % 3]} strokeWidth="4.4" /><path d="M-12 0H12M-12 5.6H6" stroke="#8A93A8" strokeWidth="2.4" /></g>)}
    </Full>
  );
};

/* ------------------------------------------------ rings of news round the object */
type Orbit = { r: number; y: number; pitch: number; roll: number; count: number; speed: number; from: number; k: number };
const ORBITS: readonly Orbit[] = [
  { r: 1, y: 152, pitch: 0.27, roll: -0.1, count: 10, speed: 0.0125, from: 22, k: 1.12 },
  { r: 0.93, y: 58, pitch: -0.27, roll: 0.13, count: 8, speed: 0.0105, from: 40, k: 1 },
];
const TONES = ["#1F6FEB", "#DD1F26", "#22A05A", "#E0A211"] as const;
/** All slips of one ring: where they are, how they stand to us. (0, 0) = middle of the ring. */
const slipsOf = ({ r, pitch, roll, count, speed, from, k }: Orbit, radius: number, t: number, n: number) => {
  const R = radius * r;
  const [cp, sp, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const at = ([x, y, z]: P3): P3 => { const [v, w] = [y * cp + z * sp, z * cp - y * sp]; const m = 620 / (620 - w); return [(x * cr - v * sr) * m, (x * sr + v * cr) * m, w]; };
  const turn = rollOn(t - from, 30) * speed;
  return {
    line: shapeOf(range(64).map((i): P2 => { const a = (i / 64) * 6.28319; const q = at([R * Math.cos(a), 0, R * Math.sin(a)]); return [q[0], q[1]]; })),
    slips: range(count).map((i) => {
      const come = settleIn(t - from - i * 5, 40);
      const a = (i / count) * 6.28319 + turn + (1 - come) * 0.9;
      const far = R * mix(1.06, 1, come);
      const lean = 0.16 * Math.sin(t / 33 + i * 1.7);
      const [w, h] = [9.4 * k * mix(0.4, 1, come), 7.4 * k * mix(0.4, 1, come)];
      // the slip stands on the ring, its face turned outwards
      const spot = (u: number, v: number): P3 => at([(far + lean * v * 9) * Math.cos(a) + Math.sin(a) * u * w, v * h, (far + lean * v * 9) * Math.sin(a) - Math.cos(a) * u * w]);
      const [p, q, s] = [spot(-1, -1), spot(1, -1), spot(-1, 1)];
      const facing = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
      return { i, z: spot(0, 0)[2], see: soft(come, 0, 0.35), isFront: facing > 0, tone: TONES[(i + n) % 4], q: (u: number, v: number): P2 => { const [x, y] = spot(u, v); return [x, y]; } };
    }),
  };
};
export const NewsRings: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const { width: W } = useKitConfig();
  if (!isOn) return null;
  const { size, room = 30 } = props;
  const radius = Math.min(150, W / 2 / (size / 200) - 22);
  const rings = ORBITS.map((o, n) => ({ o: { ...o, y: n === 1 ? Math.max(o.y, 74 - room) : o.y }, n, ...slipsOf(o, radius, t, n) }));
  const layer = (isBehind: boolean) => rings.map(({ o, n, line, slips }) => (
    <g key={n} transform={`translate(100 ${o.y})`}>
      {isBehind && <path d={line} fill="none" stroke="#1F6FEB" strokeWidth="1.2" opacity={f2(0.35 * soft(t, o.from, o.from + 40))} />}
      {slips.filter(({ z }) => z < 0 === isBehind).sort((a, b) => a.z - b.z).map(({ i, see, isFront, tone, q }) => (
        <g key={i} opacity={f2(see)}>
          <path d={shapeOf([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)])} fill={isFront ? "#FFFFFF" : "#DDE3EE"} stroke={INK} strokeWidth="1.7" />
          {isFront
            ? <><path d={shapeOf([q(-0.74, -0.68), q(0.74, -0.68), q(0.74, -0.3), q(-0.74, -0.3)])} fill={tone} /><path d={shapeOf([q(-0.74, -0.06), q(-0.08, -0.06), q(-0.08, 0.68), q(-0.74, 0.68)])} fill="#CFE0FB" stroke={INK} strokeWidth="0.6" /><path d={[0.02, 0.32, 0.62].map((v) => wireOf([q(0.14, v), q(0.74, v)])).join("")} stroke="#6B7488" strokeWidth="0.9" /></>
            : <path d={[-0.5, -0.1, 0.3].map((v) => wireOf([q(-0.7, v), q(0.7, v)])).join("")} stroke="#9AA3B2" strokeWidth="0.9" />}
        </g>
      ))}
    </g>
  ));
  return <><OnObject size={size} opacity={seen} isBehind>{layer(true)}</OnObject><OnObject size={size} opacity={seen}>{layer(false)}</OnObject></>;
};
