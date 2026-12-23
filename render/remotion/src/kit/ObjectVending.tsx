import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { ANCHOR, CHANGE, COILS, COIN_R, type CoinPose, EDGE, FUNNEL, GUSTS, HALF, HUM_ENDS, LAND, LEFT, PAID, SHELF, TIP, TOKEN_IN, barsAt, bottleAt, coilAt, coinAt, creditAt, fieldAt, flapAt, floatAt, lensAt, matAt, part, placeAt, pointsAt, rowAt, sloshAt, swingAt, yawAt } from "./vendingMotion";

/**
 * A village vending machine at dusk. It is a small space model: every shelf, bottle and wire coil has a place (x across,
 * z in depth, y down), so we can walk from the front to the side and the circle of a coil opens into a wave. The machine
 * is always seen whole; a round magnifier shows the coin checker behind the front plate, then the coil and the falling
 * bottle, then the change. All motion: vendingMotion.ts.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const f2 = (v: number) => v.toFixed(2);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const RAD = Math.PI / 180;
const BODY = "#2FB5AE";
const BODY_D = "#1F8E89";
const BODY_L = "#7FDCD5";
const STEEL = "#C9CED4";
const STEEL_D = "#8E96A3";
const DARK = "#2B3344";

/* ---------------------------------------------------------------- goods */
const JUICE = ["#FF9A1F", "#E5484D", "#8CC63F", "#FFC72E", "#B0447F", "#FF9A1F", "#E5484D"];
const BOTTLE = (() => { const side = HALF.map(([h, w]) => [w, h] as [number, number]); return `M${side.map(([x, y]) => `${x} ${y}`).join(" L")} L${[...side].reverse().map(([x, y]) => `${-x} ${y}`).join(" L")} Z`; })();
const Fruit = ({ kind, r }: { kind: number; r: number }) => (
  <g transform={`scale(${r})`}>
    {kind % 3 === 0 && <><circle r="1" fill="#FF9A1F" /><path d="M0 0 L0.7 0.5 M0 0 L-0.7 0.5 M0 0 V-0.85 M0 0 L0.75 -0.45 M0 0 L-0.75 -0.45 M0 0 V0.85" stroke="#FFE3B0" strokeWidth="0.16" /></>}
    {kind % 3 === 1 && <><path d="M0 -0.5 C1.3 -1.2 1.2 1 0 1 C-1.2 1 -1.3 -1.2 0 -0.5 Z" fill="#E5484D" /><path d="M0 -0.5 q0.1 -0.5 0.5 -0.7" stroke={INK} strokeWidth="0.2" fill="none" /></>}
    {kind % 3 === 2 && <><path d="M0 -1.1 C0.6 -1 0.4 -0.3 0.8 0.2 C1.2 1.1 -1.2 1.1 -0.8 0.2 C-0.4 -0.3 -0.6 -1 0 -1.1 Z" fill="#8CC63F" /><path d="M0 -1.1 v-0.4" stroke={INK} strokeWidth="0.2" /></>}
  </g>
);
/** One product; its foot stands at 0,0. `c` and `s` tell how much of its front and of its side we see. */
const Good = ({ kind, lane, c, s, sw }: { kind: number; lane: number; c: number; s: number; sw: number }) => {
  const e = { ...line, strokeWidth: sw };
  if (kind === 2) return <g transform={`translate(0 ${-ANCHOR})`}><path d={BOTTLE} fill={JUICE[lane]} {...e} /><path d="M-1.2 -5.6 H1.2 V-7 H-1.2 Z" fill="#FFF8E6" /><path d="M-1.35 -9.5 h2.7 v2.2 h-2.7 Z" fill={lane % 2 ? "#F5B921" : "#2E9E5B"} {...e} strokeWidth={sw * 0.8} /><path d="M-3 0.2 H3 V6.4 H-3 Z" fill={PAPER} /><g transform="translate(0 3.3)"><Fruit kind={lane} r={1.9} /></g><path d="M-2.1 -1 V8" stroke={PAPER} strokeWidth="0.55" opacity="0.55" /><path d={BOTTLE} fill="none" {...e} /></g>;
  if (kind === 0) { const w = 3.3 * c + 1.9 * s; const tone = ["#D9B27C", "#E9CF9F", "#C98D55", "#D9B27C", "#E9CF9F", "#C98D55", "#D9B27C"][lane]; return <g><path d={`M${-w} 0 Q${-w * 1.12} -6 ${-w * 0.86} -11.4 L${-w} -13.4 H${w} L${w * 0.86} -11.4 Q${w * 1.12} -6 ${w} 0 Z`} fill={tone} {...e} /><path d={`M${-w * 0.86} -11.4 H${w * 0.86}`} stroke={INK} strokeWidth={sw * 0.6} /><ellipse cy="-5.6" rx={w * 0.66} ry="3" fill={["#E5484D", "#2E9E5B", "#F5B921"][lane % 3]} /><ellipse cx={w * 0.12} cy="-5.6" rx={w * 0.36} ry="1.5" fill="#FFE9B8" /></g>; }
  if (kind === 1) return <g><path d="M-3.2 0 H3.2 V-6 Q3.2 -7 2.6 -7 H-2.6 Q-3.2 -7 -3.2 -6 Z" fill={["#B0243C", "#7A2A5A", "#E88A1A", "#B0243C", "#F0B429", "#7A2A5A", "#E88A1A"][lane]} {...e} /><path d="M-3.2 -5 H3.2 V-1.4 H-3.2 Z" fill={PAPER} /><g transform="translate(0 -3.1)"><Fruit kind={lane + 1} r={1.2} /></g><path d="M-3.2 0 H3.2 V-6 Q3.2 -7 2.6 -7 H-2.6 Q-3.2 -7 -3.2 -6 Z" fill="none" {...e} /><path d="M-3.4 -9 H3.4 V-6.8 H-3.4 Z" fill={PAPER} {...e} /><path d="M-2.4 -9 v2.2 M-0.8 -9 v2.2 M0.8 -9 v2.2 M2.4 -9 v2.2" stroke={lane % 2 ? "#3D7BEA" : "#E5484D"} strokeWidth="0.8" /></g>;
  const [w, d, h] = kind === 3 ? [13.6, 10, 6.6] : [6, 6, 10];
  const [l, m, r] = [(-w * c - d * s) / 2, (-w * c + d * s) / 2, (w * c + d * s) / 2];
  const [a, b] = kind === 3 ? ["#B8C6A4", "#93A47E"] : [["#FFFFFF", "#CFE0FB", "#F7D9B0", "#FFFFFF", "#CFE0FB", "#F7D9B0", "#FFFFFF"][lane], "#B9C2D2"];
  const face = (x0: number, x1: number, fill: string) => x1 - x0 > 0.15 && <path d={`M${f2(x0)} 0 H${f2(x1)} V${-h} H${f2(x0)} Z`} fill={fill} {...e} />;
  const mid = c > s ? (m + r) / 2 : (l + m) / 2; const wide = Math.max(c, s);
  return <g>{face(l, m, s > 0.95 ? a : b)}{face(m, r, a)}{kind === 3 ? <><path d={`M${f2(l)} -3.4 H${f2(r)}`} stroke={INK} strokeWidth={sw * 0.8} /><path d={`M${f2(l)} -1.4 q${f2((r - l) / 8)} 1.6 ${f2((r - l) / 4)} 0 t${f2((r - l) / 4)} 0 t${f2((r - l) / 4)} 0 t${f2((r - l) / 4)} 0`} fill="none" stroke="#6F8060" strokeWidth={sw * 0.7} /><ellipse cx={f2(mid)} cy="-5" rx={2.2 * wide} ry="1.1" fill="#F0C9A0" stroke={INK} strokeWidth={sw * 0.5} /></> : <><path d={`M${f2(l)} ${-h} L${f2(l + (r - l) * 0.2)} -12.4 H${f2(r - (r - l) * 0.2)} L${f2(r)} ${-h} Z`} fill={a} {...e} /><path d={`M${f2(mid - 1.7 * wide)} -7.6 h${f2(3.4 * wide)} v4.6 h${f2(-3.4 * wide)} Z`} fill={["#3D7BEA", "#8A5A38", "#2E9E5B"][lane % 3]} /><circle cx={f2(mid)} cy="-5.3" r={1.1 * wide} fill={PAPER} /></>}</g>;
};

/** The sold bottle with moving juice. The surface stays level (plus its swing); in free fall the air sits in the middle. */
const INNER = (() => { const side = HALF.map(([h, w]) => [w * 0.84, h * 0.95] as [number, number]); return [...side, ...[...side].reverse().map(([x, y]) => [-x, y] as [number, number])]; })();
const clipAbove = (points: [number, number][], n: [number, number], at: number) => { const out: [number, number][] = []; points.forEach((p, i) => { const q = points[(i + 1) % points.length]; const [a, b] = [p[0] * n[0] + p[1] * n[1] - at, q[0] * n[0] + q[1] * n[1] - at]; if (a <= 0) out.push(p); if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return out; };
const areaOf = (p: [number, number][]) => Math.abs(p.reduce((v, [x, y], i) => { const q = p[(i + 1) % p.length]; return v + x * q[1] - q[0] * y; }, 0)) / 2;
const airOf = (lean: number, slosh: number) => {
  const [c, s] = [Math.cos(lean * RAD), Math.sin(lean * RAD)]; const turned = INNER.map(([x, y]) => [x * c - y * s, x * s + y * c] as [number, number]);
  const n: [number, number] = [Math.sin(slosh * RAD), Math.cos(slosh * RAD)]; let [lo, hi] = [-10, 10]; const want = areaOf(INNER) * 0.15;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (areaOf(clipAbove(turned, n, m)) < want) lo = m; else hi = m; }
  return clipAbove(turned, n, lo);
};
const SoldBottle = ({ lean, slosh, float, sw }: { lean: number; slosh: number; float: number; sw: number }) => {
  const air = airOf(lean, slosh);
  return (
    <g>
      <g transform={`rotate(${f2(lean)})`}><path d={BOTTLE} fill={JUICE[0]} {...line} strokeWidth={sw} /></g>
      {air.length > 2 && <path d={`M${air.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(" L")} Z`} fill="#FFF8E6" opacity={f2(1 - float)} />}
      <g transform={`rotate(${f2(lean)})`}>
        <ellipse cy="-1.4" rx="1.9" ry="2.7" fill="#FFF8E6" opacity={f2(float)} />
        <path d="M-1.35 -9.5 h2.7 v2.2 h-2.7 Z" fill="#2E9E5B" {...line} strokeWidth={sw * 0.8} /><path d="M-3 0.8 H3 V6.4 H-3 Z" fill={PAPER} /><g transform="translate(0 3.6)"><Fruit kind={0} r={1.8} /></g><path d="M-2.1 -1 V8" stroke={PAPER} strokeWidth="0.55" opacity="0.55" /><path d={BOTTLE} fill="none" {...line} strokeWidth={sw} />
      </g>
    </g>
  );
};

/* ---------------------------------------------------------------- shelves and coils */
const ROWS = [{ y: -163, kind: 0, gap: 5, r: 3 }, { y: -140, kind: 1, gap: 8, r: 3.3 }, { y: SHELF, kind: 2, gap: 7, r: 3.4 }, { y: -92, kind: 3, gap: 11.6, r: 3.2 }, { y: -68, kind: 4, gap: 7.4, r: 3.2 }];
const LANE = 7.9;
const laneX = (j: number) => 4.6 + LANE * (j + 0.5);
const BACK = -76;
const TRAY = { x0: 3.4, x1: 60.6 };
const PRICES = ["1.20", "2.50", "0.80", "2.90", "1.10"];

/* ---------------------------------------------------------------- the coin checker, in millimetres */
const Coin = ({ pose, kind }: { pose: CoinPose; kind: "token" | "euro" | "cents" }) => (
  <g transform={`translate(${f2(pose.x)} ${f2(pose.y)}) scale(1 ${f2(1 - 0.87 * pose.flat)})`}>
    <circle r={COIN_R} fill={kind === "token" ? "#A9825A" : "#E8BC4A"} {...line} strokeWidth="1.9" />
    <g transform={`rotate(${f2(pose.turn)})`}>
      {kind === "cents" ? <><circle r="9" fill="none" stroke="#A97A20" strokeWidth="0.9" /><text y="4" textAnchor="middle" fontSize="11" fontWeight="900" fontFamily="Arial, sans-serif" fill={INK} stroke="none">20</text></> : kind === "token" ? <><circle r="7.6" fill="#8F6A45" stroke="#6B4C2E" strokeWidth="0.9" /><circle r="3" fill="#4A5266" stroke={INK} strokeWidth="1.2" /><path d="M-9.6 -2 l2.4 1.2 M6 7.2 l1.4 1.6 M4 -9 l0.6 2" stroke={INK} strokeWidth="0.9" strokeLinecap="round" /></>
        : <><circle r="8.2" fill="#D5DAE2" stroke="#A97A20" strokeWidth="0.9" /><path d="M-2.6 -3 L0.6 -5.4 V5.2 M-2.4 5.3 H3.4" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />{range(12).map((i) => <circle key={i} cx={f2(9.9 * Math.cos(i * 30 * RAD))} cy={f2(9.9 * Math.sin(i * 30 * RAD))} r="0.6" fill={INK} opacity="0.65" />)}</>}
    </g>
    <path d="M-8 -6.4 A10.2 10.2 0 0 1 -2 -10" fill="none" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
  </g>
);
const LEAF = "M0 0 C5 -7 14 -8 22 0 C14 6 5 6 0 0 Z";
const Leaf = ({ x, y, turn, fill, k = 1 }: { x: number; y: number; turn: number; fill: string; k?: number }) => <g transform={`translate(${f2(x)} ${f2(y)}) rotate(${f2(turn)}) scale(${k})`}><path d={LEAF} fill={fill} {...line} strokeWidth="1.5" /><path d="M-5 0 H20 M6 0 l4 -4 M11 0 l4 -3 M7 0 l4 3" stroke={INK} strokeWidth="0.8" strokeLinecap="round" /></g>;

const CUT = "M-96 -54 H100 V112 H-96 Z"; // the part of the front plate that is taken away
const Checker = ({ t, isCut }: { t: number; isCut: boolean }) => {
  const token = coinAt(0, t);
  const euro = coinAt(1, t);
  const points = pointsAt(t);
  return (
    <g>
      {isCut && <clipPath id="vending-cut"><path d={CUT} /></clipPath>}
      {isCut && (
        <g clipPath="url(#vending-cut)">
          <rect x="-104" y="-58" width="208" height="170" fill="#55627A" />
          <path d={range(18).map((i) => `M${-104 + i * 12} -58 V112`).join(" ")} stroke="#5F6D87" strokeWidth="1" />
          {/* way for good coins and way back, a little lighter */}
          <path d="M-88 -26 H-24 V10 L-41 35 L16 56 L14 104 H86 V60 L22 36 L-24 20 V10 H-88 Z" fill="#6C7A95" /><path d="M-88 -26 H-34 L-40 36 L-62 64 V112 H-88 Z" fill="#6C7A95" />
          {/* chute */}
          <path d="M46 -58 V-31 M78 -58 V-20 Q78 -9 68 -8" fill="none" {...line} strokeWidth="5.4" /><path d="M46 -58 V-31 M78 -58 V-20 Q78 -9 68 -8" fill="none" stroke={STEEL} strokeWidth="2.6" strokeLinecap="round" />
          {/* three measuring coils with the lines of their fields */}
          {COILS.map((way, c) => { const x = FUNNEL.x - way * Math.cos(12 * RAD); const y = -20 + way * Math.sin(12 * RAD); const on = fieldAt(c, t); return <g key={c} transform={`translate(${f2(x)} ${f2(y)}) rotate(-12)`}><path d="M-6 -23 h12 v7 h-12 Z M-6 13.4 h12 v7 h-12 Z" fill="#C77B3B" {...line} strokeWidth="1.5" /><path d="M-3.4 -23 v7 M0 -23 v7 M3.4 -23 v7 M-3.4 13.4 v7 M0 13.4 v7 M3.4 13.4 v7" stroke="#7C4517" strokeWidth="1.1" />{on > 0.02 && [0, 1, 2].map((k) => <path key={k} d={`M${-4 + k * 4} -15.4 Q${(-17 + k * 17) * 1} -1 ${-4 + k * 4} 13`} fill="none" stroke="#FFD23F" strokeWidth={k === 1 ? 0.01 : 1.5} strokeLinecap="round" opacity={f2(on)} />)}{on > 0.02 && <path d="M-9 -15.4 Q-26 -1 -9 13 M9 -15.4 Q26 -1 9 13" fill="none" stroke="#FFD23F" strokeWidth="1.1" strokeLinecap="round" opacity={f2(on * 0.7)} />}</g>; })}
          {/* the track, 12 degrees */}
          <path d="M65 -7.6 L-23.6 11.2 L-23.6 15.6 L65 -3 Z" fill={STEEL} {...line} strokeWidth="1.7" /><path d="M44 -31 L-34 -14.4" {...line} strokeWidth="4" /><path d="M44 -31 L-34 -14.4" stroke={STEEL_D} strokeWidth="1.6" strokeLinecap="round" />
          {/* cables of the coils run to the board */}
          {COILS.map((way, c) => { const x = FUNNEL.x - way * Math.cos(12 * RAD); const y = -4 + way * Math.sin(12 * RAD); return <path key={c} d={`M${f2(x)} ${f2(y + 5)} q2 ${f2(7 + c * 2.6)} ${f2(Math.max(4, 37 - x))} ${f2(10 + c * 1.6 - way * 0.02)}`} fill="none" stroke={["#E5484D", "#F5B921", "#7DB3FF"][c]} strokeWidth="1.5" />; })}
          {/* two light barriers: the coin breaks the beam */}
          {[[48, -34, 76, -34], [-30, -9, -24, 15]].map(([x0, y0, x1, y1], i) => { const isBroken = [token, euro].some((p) => p.isIn && Math.hypot(p.x - (x0 + x1) / 2, p.y - (y0 + y1) / 2) < COIN_R + 1); return <g key={i}><path d={`M${x0} ${y0} L${x1} ${y1}`} stroke="#FF8A8E" strokeWidth="1.2" strokeDasharray="2 1.6" opacity={isBroken ? 0.15 : 0.9} />{[[x0, y0], [x1, y1]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.1" fill={isBroken ? "#7A2A2E" : "#FF5A5F"} stroke={INK} strokeWidth="1" />)}</g>; })}
          {[[-76, -46, 20], [92, 100, 70], [-10, 98, 130], [92, -46, 45]].map(([x, y, a]) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${a})`}><circle r="3.4" fill={STEEL_D} {...line} strokeWidth="1.2" /><path d="M-2 0 H2" stroke={INK} strokeWidth="1.1" /></g>)}
          {/* shaft wall, way back, way in */}
          <path d="M-90 -28 V112" {...line} strokeWidth="5.4" /><path d="M-90 -28 V112" stroke={STEEL} strokeWidth="2.6" />
          <path d="M-40 35.4 L15.4 56 V61 L-44 39.6 Z" fill={STEEL} {...line} strokeWidth="1.7" />
          <path d="M-62 64 L-44 40 L-40 44 L-52 68 V112 H-60 V68 Z" fill={STEEL_D} {...line} strokeWidth="1.7" />
          {/* cash box with its pile */}
          <path d="M12 74 V105 H86 V62" fill="none" {...line} strokeWidth="6" /><path d="M12 74 V105 H86 V62" fill="none" stroke={STEEL} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
          {[[28, 100.6, 0], [52, 100.6, 1], [74, 100.4, 0], [37, 96.9, 1], [62, 96.9, 0], [48, 93.2, 0]].map(([x, y, k], i) => <path key={i} d={`M${x - 11.4} ${y - 1.6} h22.8 v3.2 h-22.8 Z`} fill={k ? "#D5DAE2" : "#E8BC4A"} {...line} strokeWidth="1.2" />)}
          <Coin pose={euro} kind="euro" />
          {token.isIn && t < TOKEN_IN + 49 && <Coin pose={token} kind="token" />}
          {/* the points */}
          <g transform={`translate(-60 66) rotate(${f2(points)})`}><path d="M-2.4 2 L-1.1 -61 H1.1 L2.4 2 Z" fill="#E5484D" {...line} strokeWidth="1.5" /></g><circle cx="-60" cy="66" r="4.4" fill="#59627A" {...line} strokeWidth="1.6" /><circle cx="-60" cy="66" r="1.4" fill={INK} />
          {/* the little computer that compares the three values */}
          <g transform="translate(42 6)"><rect width="50" height="40" rx="3" fill="#2A7A5A" {...line} strokeWidth="1.9" /><path d="M4 9 H12 L16 14 M4 20 H14 M4 31 H12 L16 26 M36 14 L40 9 H46 M36 26 L40 31 H46 M36 20 H46" fill="none" stroke="#8FD6B5" strokeWidth="1.3" /><rect x="14" y="11" width="22" height="18" rx="1.4" fill="#1B2338" stroke={INK} strokeWidth="1.2" /><path d="M18 9 v2 M22 9 v2 M26 9 v2 M30 9 v2 M18 29 v2 M22 29 v2 M26 29 v2 M30 29 v2" stroke={STEEL} strokeWidth="1.3" /><circle cx="18.4" cy="15" r="1.3" fill="#8FA0C0" /></g>
        </g>
      )}
      {isCut && <path d={CUT} fill="none" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />}
      {/* return cup, open to the front */}
      <path d="M-98 88 H-38 V112 Q-38 130 -56 130 H-80 Q-98 130 -98 112 Z" fill="#39445A" {...line} strokeWidth="2.6" /><path d="M-93 108 Q-92 126 -76 126.4 H-60 Q-44 126 -43 108" fill="none" stroke="#5F6D87" strokeWidth="1.6" />
      {(t >= TOKEN_IN + 49 || (!isCut && t > TOKEN_IN + 46)) && <Coin pose={token} kind="token" />}
      {t > CHANGE - 6 && <Coin pose={{ x: -74 + 18 * part(t, CHANGE, CHANGE + 9), y: 117 - 26 * (1 - Math.min(1, Math.max(0, (t - CHANGE + 6) / 6)) ** 2) - (t > CHANGE && t < CHANGE + 6 ? 4 * Math.sin(((t - CHANGE) / 6) * Math.PI) : 0), turn: (t - CHANGE) * 14 * (t < CHANGE + 9 ? 1 : 0) + (t < CHANGE + 9 ? 0 : 126), flat: 0, isIn: true }} kind="cents" />}
      <path d="M-98 113 Q-94 122 -80 122 H-56 Q-42 122 -38 113 Q-38 130 -56 130 H-80 Q-98 130 -98 113 Z" fill={BODY_L} {...line} strokeWidth="2.4" />
      {/* groove and funnel on the outside; two leaves hold what lies in it */}
      <path d="M46 -64 L52 -50 H72 L78 -64 Z" fill={STEEL} {...line} strokeWidth="2.2" />
      {!token.isIn && <Coin pose={token} kind="token" />}{!euro.isIn && <Coin pose={euro} kind="euro" />}
      <path d="M-34 -87 L50.6 -56.2 L49 -50.4 L-36 -81.4 Z" fill={STEEL} {...line} strokeWidth="2.2" /><path d="M-30 -82.6 L46 -55" stroke={PAPER} strokeWidth="1.2" opacity="0.8" /><path d="M-22 -77 v11 M26 -59.4 v9" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {[0, 1].map((i) => { const q = Math.max(0, t - GUSTS[i]); const [x, y] = i ? [13.6, -66.4] : [42, -58]; const flutter = Math.sin(t * 0.9 + i * 2) * (2 + 8 * part(t, GUSTS[i] - 12, GUSTS[i])); return q < 60 ? <Leaf key={i} x={x + q * q * 0.5 + q} y={y - q * 2.6 + Math.sin(q * 0.5) * 5} turn={-64 + flutter + q * 9} fill={i ? "#E88A1A" : "#D9472B"} /> : null; })}
    </g>
  );
};

/* ---------------------------------------------------------------- the machine */
type MachineProps = { t: number; zoom: number; part?: "column" };
/** The whole machine in its own space; the magnifier draws it a second time, larger (`part` = only the control column, cut open). */
const Machine = ({ t, zoom, part: only }: MachineProps) => {
  const yaw = yawAt(t) * RAD;
  const c = Math.max(0, Math.cos(yaw));
  const s = Math.max(0, Math.sin(yaw));
  const X = (x: number, z: number) => 44 + (x - 44) * c + (z + 42.5) * s;
  const w = (v: number) => v * Math.min(1.25, (1.6 / zoom) ** 0.45);
  const front = (z: number) => `matrix(${c.toFixed(4)} 0 0 1 ${f2(X(0, z))} 0)`;
  const side = (x: number) => `matrix(${s.toFixed(4)} 0 0 1 ${f2(X(x, 0))} 0)`;
  const quad = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => `M${f2(X(x0, z0))} ${y0} L${f2(X(x1, z1))} ${y0} L${f2(X(x1, z1))} ${y1} L${f2(X(x0, z0))} ${y1} Z`;
  const open = part(yawAt(t), 8, 62);
  const hum = t < HUM_ENDS ? 0.06 * Math.sin(t * 2.1) * (1 - part(t, HUM_ENDS - 14, HUM_ENDS)) : 0;
  const sold = bottleAt(t);
  const swing = swingAt(t);
  const across = Math.max(0.05, Math.cos((yawAt(t) - 90 + swing) * RAD));
  const soldX = laneX(0) + (23 - laneX(0)) * part(t, 342, 378);
  const soldZ = sold.z + (-7.4 - sold.z) * part(t, 342, 378);
  const soldY = t > 340 ? sold.y + (matAt(-7.4) - 3 - sold.y) * part(t, 342, 378) : sold.y;
  const lean = t > 340 ? sold.lean + (270 - sold.lean) * part(t, 342, 378) : sold.lean;
  const flap = flapAt(t);
  const credit = creditAt(t);
  const bottle = (
    <g transform={`translate(${f2(X(soldX, soldZ))} ${f2(soldY)}) scale(${f2(t > 340 ? across : 1)} ${f2(1 - sold.squash)})`}><SoldBottle lean={lean} slosh={sloshAt(t)} float={floatAt(t)} sw={w(0.75)} /></g>
  );

  /** One lane: from the back to the front: far half of the wire, product, near half. */
  const lane = (i: number, j: number) => {
    const row = ROWS[i];
    const isSold = i === 2 && j === 0;
    const xc = row.kind === 3 ? laneX(j) + LANE / 2 : laneX(j);
    const shift = isSold ? rowAt(t) : 0;
    const count = Math.floor((EDGE - BACK) / row.gap);
    const deep = j === 0 ? (s < 0.03 ? 2 : count) : s < 0.03 ? 1 : s > 0.97 ? (j === 1 || (row.kind === 3 && j === 2) ? count : 0) : 4;
    const isEmpty = i === 1 && j === 4;
    const thick = 0.62 + (isSold ? 0.38 * s : 0);
    if (!deep) return null;
    return (
      <g key={j}>
        {range(deep + 2).reverse().map((n) => {
          const zc = EDGE - row.gap * n + shift;
          const wire = { far: "", near: "" };
          let last = "";
          range(17).forEach((k) => {
            const u = (k / 16 - 0.5) * row.gap; const z = zc + u;
            if (z > EDGE - 1.2 || z < BACK) { last = ""; return; }
            const a = (u / row.gap) * Math.PI * 2; const dx = row.r * Math.sin(a);
            const at = `${f2(X(xc + dx, z))} ${f2(row.y - row.r - 0.2 - row.r * Math.cos(a))}`;
            const key = u * c - dx * s > -0.001 ? "near" : "far";
            if (last && last !== key) wire[last as "far" | "near"] += ` L${at}`;
            wire[key] += last === key ? ` L${at}` : ` M${at}`; last = key;
          });
          const hasGood = n > 0 && n <= deep && zc - row.gap * 0.4 > BACK && !isEmpty && !(isSold && n === 1 && t >= LEFT);
          return (
            <g key={n}>
              {wire.far && <path d={wire.far} fill="none" stroke="#7C8794" strokeWidth={w(isSold ? 0.8 : 0.5)} strokeLinecap="round" />}
              {hasGood && (isSold && n === 1 && t >= TIP - 14 ? bottle : <g transform={`translate(${f2(X(xc, zc))} ${row.y})`}><Good kind={row.kind} lane={j} c={c} s={s} sw={w(0.62)} /></g>)}
              {isSold && s > 0.6 && wire.far && hasGood && <path d={wire.far} fill="none" stroke={INK} strokeWidth={w(1)} strokeLinecap="round" opacity="0.7" />}
              {wire.near && <><path d={wire.near} fill="none" stroke={INK} strokeWidth={w(thick * 1.5)} strokeLinecap="round" strokeLinejoin="round" /><path d={wire.near} fill="none" stroke={isSold && s > 0.5 ? "#8FC0FF" : "#E8EEF5"} strokeWidth={w(thick * 0.8)} strokeLinecap="round" strokeLinejoin="round" /></>}
            </g>
          );
        })}
      </g>
    );
  };

  const lamp = [X(44, 10), -190];
  return (
    <g>
          {/* roof with its wooden beam: we look at it from below */}
          <path d={`M${f2(X(-6, 16))} -196.6 L${f2(X(94, 16))} -196.6 L${f2(X(94, -90))} -187 L${f2(X(-6, -90))} -187 Z`} fill="#3A4256" {...line} strokeWidth={w(1.3)} />
          <path d={[[6, 4], [82, 4], [6, -78], [82, -78]].map(([x, z]) => `M${f2(X(x, z))} -183 V${z > 0 ? -195 : -188}`).join(" ")} stroke={INK} strokeWidth={w(2.2)} />
          {s > 0.02 && <path d={`M${f2(X(-6, 17))} -201 L${f2(X(-6, -91))} -191 V-187.6 L${f2(X(-6, 17))} -197.4 Z`} fill="#59627A" {...line} strokeWidth={w(1.3)} />}
          {c > 0.02 && <g transform={front(16)}><path d={`M-7 -199 ${range(20).map((i) => `q1.27 ${i % 2 ? 2 : -2.6} 2.53 0 q1.27 ${i % 2 ? -2.6 : 2} 2.53 0`).join(" ")} V-196 H-7 Z`} fill="#59627A" {...line} strokeWidth={w(1.2)} /><path d="M-7 -198 H95 V-194 H-7 Z" fill="#D9A066" {...line} strokeWidth={w(1.3)} /><path d="M-3 -196.6 h30 M34 -195.4 h26 M66 -196.4 h22" stroke="#A8713D" strokeWidth="0.7" /></g>}
          <path d={`M${f2(lamp[0] - 5)} -192 h10 l-2 -2.4 h-6 Z`} fill={DARK} {...line} strokeWidth={w(1)} /><path d={`M${f2(lamp[0] - 3.6)} -192 q3.6 4.4 7.2 0 Z`} fill="#FFF3C4" stroke={INK} strokeWidth={w(0.8)} />

          <g transform={`translate(${f2(hum)} 0)`}>
            {/* inside: back wall, dividing wall, light */}
            <path d={quad(0, -82, 63, -82, -181, -4)} fill="#F6E4B8" /><path d={quad(63, -82, 63, 0, -181, -4)} fill="#FBECC6" />
            {s > 0.02 && <g transform={side(63)}><path d="M-30 -181 H0 V-22 H-30 Z" fill="#FFF8E2" /><path d="M-14 -181 H0 V-22 H-14 Z" fill="#FFFDF3" />{[-79.6, -27].map((z) => <g key={z}><path d={`M${z - 1.5} -181 h3 v136 h-3 Z`} fill={STEEL} stroke="#A9B1BC" strokeWidth={w(0.5)} /><path d={range(27).map((k) => `M${z} ${-178 + k * 5} v2.2`).join(" ")} stroke="#6E7785" strokeWidth={w(0.8)} strokeLinecap="round" /></g>)}<path d="M-72 -181 V-45 M-60 -181 V-45 M-48 -181 V-45 M-36 -181 V-45" stroke="#EAD6A4" strokeWidth={w(0.7)} /></g>}
            {!only && ROWS.map((row, i) => {
              const lanes = row.kind === 3 ? [6, 4, 2, 0].slice(1) : [6, 5, 4, 3, 2, 1, 0];
              const second = row.kind === 3 ? 2 : 1;
              const veil = Math.max(0, (s - 0.8) / 0.2) * 0.5;
              return (
                <g key={i}>
                  <path d={quad(TRAY.x0, BACK - 1, TRAY.x1, EDGE, row.y - 0.4, row.y + 1.4)} fill={STEEL_D} />
                  {lanes.map((j) => <g key={j}>{lane(i, j)}{j === second && veil > 0 && <path d={quad(4, -81, 4, EDGE + 0.4, row.y - 20, row.y + 0.4)} fill="#F9E9C0" opacity={f2(veil)} />}</g>)}
                  {/* tray: its side, its front with the prices */}
                  {s > 0.02 && <><path d={quad(TRAY.x0, BACK - 1, TRAY.x0, EDGE, row.y, row.y + 1.8)} fill={STEEL} {...line} strokeWidth={w(0.8)} />
                    <g transform={side(laneX(0))}><path d={`M${BACK - 5.6} ${row.y - 7} h5 v7.4 h-5 Z`} fill="#59627A" {...line} strokeWidth={w(0.7)} />{(() => { const turn = i === 2 ? coilAt(t) : 0; return <g transform={`translate(${BACK - 3.1} ${row.y - 3.5})`}><g transform={`rotate(${f2(turn)})`}><path d="M2 -0.5 A2.05 2.05 0 1 1 1.75 -1.1 L1.1 -0.8 L1.3 -0.3 Z" fill="#F5B921" stroke={INK} strokeWidth={w(0.45)} /></g><circle r="0.5" fill={INK} /></g>; })()}</g></>}
                  {c > 0.02 && <g transform={front(EDGE)}><path d={`M${TRAY.x0} ${row.y - 0.2} H${TRAY.x1} V${row.y + 3.4} H${TRAY.x0} Z`} fill={STEEL} {...line} strokeWidth={w(0.8)} /><path d={range(8).map((j) => `M${f2(4.6 + j * LANE)} ${row.y} v-3`).join(" ")} stroke={INK} strokeWidth={w(0.6)} />{lanes.map((j) => <g key={j} transform={`translate(${f2(row.kind === 3 ? laneX(j) + LANE / 2 : laneX(j))} ${row.y + 1.7}) rotate(${f2((rnd(i * 7 + j, 4) - 0.5) * 4)})`}><rect x="-3" y="-1.2" width="6" height="2.4" rx="0.3" fill={PAPER} stroke={INK} strokeWidth="0.25" /><text y="0.8" textAnchor="middle" fontSize="2.3" fontWeight="700" fontFamily="Arial, sans-serif" fill={INK} stroke="none">{PRICES[i]}</text></g>)}</g>}
                </g>
              );
            })}

            {/* below the shelves: sloping rubber mat, light curtain, cooling */}
            {s > 0.02 && (
              <g transform={side(6)}>
                <path d={`M-82 -44 L-38 -40 L-34 ${f2(matAt(-34))} L-4 ${f2(matAt(-4))} V-21.4 H-82 Z`} fill="#D9C38E" /><path d="M-82 -21.8 H0 V-4 H-82 Z" fill="#4A5670" />
                <path d={`M-80 -44 L-38 -41 L-34 ${f2(matAt(-34))} L-4 ${f2(matAt(-4))}`} fill="none" {...line} strokeWidth={w(2.6)} /><path d={`M-80 -44 L-38 -41 L-34 ${f2(matAt(-34))}`} fill="none" stroke={STEEL} strokeWidth={w(1.2)} /><path d={`M-34 ${f2(matAt(-34))} L-4 ${f2(matAt(-4))}`} stroke="#59627A" strokeWidth={w(1.5)} strokeDasharray="1.1 0.7" />
                <path d="M-80 -21.8 H-1" stroke={INK} strokeWidth={w(1.2)} />
                {/* compressor, pipes, fan */}
                <path d="M-74 -5 V-13 Q-74 -18.6 -66 -18.6 Q-58 -18.6 -58 -13 V-5 Z" fill={DARK} {...line} strokeWidth={w(1)} /><path d="M-71 -13 q0.6 -3 4 -3.4" stroke="#8795B5" strokeWidth={w(0.8)} fill="none" strokeLinecap="round" /><path d="M-58 -12 h6 v-6 h4 v12 h4 v-12 h4 v12 h4 v-12 h4 v6 h4" fill="none" stroke={INK} strokeWidth={w(1.7)} strokeLinejoin="round" /><path d="M-58 -12 h6 v-6 h4 v12 h4 v-12 h4 v12 h4 v-12 h4 v6 h4" fill="none" stroke="#D98B4A" strokeWidth={w(0.8)} strokeLinejoin="round" />
                <g transform="translate(-14 -12.4)"><circle r="7" fill="#39445A" {...line} strokeWidth={w(1)} />{[0, 90, 180, 270].map((a) => <path key={a} d="M0 0 Q3 -5 5.4 -2.6 Q4 0.6 0 0 Z" fill={STEEL} stroke={INK} strokeWidth={w(0.4)} transform={`rotate(${f2(a + t * 11)})`} />)}<circle r="1.2" fill={INK} /></g>
                {/* eyes of the light curtain */}
                {range(5).map((i) => { const z = -21 + i * 3.6; const isHit = t > LEFT && t < LAND + 12 && Math.abs(sold.z - z) < 4 && sold.y > -46; return <circle key={i} cx={z} cy="-41" r="0.75" fill={isHit ? "#7A2A2E" : "#FF5A5F"} stroke={INK} strokeWidth={w(0.35)} />; })}
              </g>
            )}
            {t >= LEFT && bottle}
            {t >= LAND && t < LAND + 7 && <g opacity={f2(1 - (t - LAND) / 7)}>{[-1, 1].map((k) => <path key={k} d={`M${f2(X(laneX(0), sold.z) + k * (5 + t - LAND))} ${f2(matAt(sold.z) - 1)} q${k * 2} -2 ${k * 3.4} -1.2`} fill="none" stroke={INK} strokeWidth={w(0.9)} strokeLinecap="round" />)}</g>}

            {/* the door cut through: frame, glass, flap */}
            {s > 0.02 && (
              <g transform={side(6)}>
                <path d="M-5 -183 H0 V-174 H-5 Z M-5 -59 H0 V-41.4 H-5 Z M-5 -24.4 H0 V-4 H-5 Z" fill="url(#vending-hatch)" {...line} strokeWidth={w(0.9)} /><path d="M-3.8 -174 H-1.4 V-59 H-3.8 Z" fill="#CFEAF6" fillOpacity="0.75" stroke={INK} strokeWidth={w(0.7)} /><path d="M-3 -170 V-64" stroke={PAPER} strokeWidth={w(0.5)} />
                <path d="M-7.4 -178 h2.2 v117 h-2.2 Z" fill="#FFFBEA" stroke={INK} strokeWidth={w(0.5)} opacity="0.9" />
              </g>
            )}
            {s > 0.02 && <g transform={`translate(${f2(X(6, -2))} -40.6) rotate(${f2(-flap)})`}><path d="M-0.9 0 H0.9 V15.8 H-0.9 Z" fill="#39445A" {...line} strokeWidth={w(0.8)} opacity={f2(Math.min(1, s * 2))} /><circle r="1.2" fill={STEEL} stroke={INK} strokeWidth={w(0.6)} /></g>}

            {/* left wall, cut open while we walk round */}
            {s > 0.02 && <g transform={side(0)}><path d={`M-85 -183 H0 V-4 H-85 Z ${open > 0.01 ? `M${f2(-42.5 - 39.5 * open)} ${f2(-93 - 87 * open)} V${f2(-93 + 86 * open)} H${f2(-42.5 + 42.5 * open)} V${f2(-93 - 87 * open)} Z` : ""}`} fillRule="evenodd" fill={BODY_D} {...line} strokeWidth={w(1.7)} /></g>}

            {/* the front */}
            {c > 0.02 && (
              <g transform={front(0)}>
                <path d="M0 -183 H88 V-4 H0 Z M5 -174 V-59 H60 V-174 Z M5 -41 V-25 H41 V-41 Z" fillRule="evenodd" fill={BODY} {...line} strokeWidth={w(1.7)} />
                <path d="M2 -181 H86" stroke={BODY_L} strokeWidth="1.2" strokeLinecap="round" /><path d="M63.4 -183 V-4" stroke={BODY_D} strokeWidth="0.9" />
                {/* glass: a still reflection, water drops at the cold edge */}
                <path d="M5 -174 H60 V-59 H5 Z" fill="none" stroke={INK} strokeWidth="2.6" />
                <path d="M12 -172 H24 L8 -128 V-160 Z M31 -172 H37 L8 -92 V-108 Z" fill={PAPER} opacity="0.22" /><path d={range(7).map((i) => `M${8 + i * 7.4} -61 V${-84 - (i % 2)} l1.7 -2.4 l1.7 2.4 V-61 Z`).join(" ")} fill="#3E5068" opacity="0.09" />
                {range(26).map((i) => <circle key={i} cx={f2(7.4 + rnd(i, 21) * 50)} cy={f2(-61.4 - rnd(i, 22) ** 2 * 9)} r={f2(0.25 + rnd(i, 23) * 0.4)} fill="#E8F6FC" stroke="#7FA6BE" strokeWidth="0.15" />)}
                {/* painted goods over the flap, vents under it */}
                <g transform="translate(12 -49.6)"><Fruit kind={0} r={3.6} /></g><g transform="translate(23 -49.6)"><Fruit kind={1} r={3.6} /></g><g transform="translate(34 -49)"><Fruit kind={2} r={3.8} /></g><path d="M45 -46 C41.6 -46 41.8 -53.6 45 -53.6 C48.2 -53.6 48.4 -46 45 -46 Z" fill="#F7E3C8" /><path d="M56 -46 C51 -45.6 51 -52.4 56 -52.8 C60.6 -52.6 60.4 -46.4 56 -46 Z" fill="#D9A95F" /><path d="M54.4 -50 h0.1 M57 -48.4 h0.1 M57.6 -51 h0.1" stroke="#8A5A28" strokeWidth="0.8" strokeLinecap="round" />
                <path d={range(3).map((k) => range(17).map((i) => `M${7 + i * 3.2} ${-17.4 + k * 3.4} h1.8`).join(" ")).join(" ")} stroke={INK} strokeWidth="1.1" strokeLinecap="round" /><path d="M46 -38 h12 M46 -34 h12 M46 -30 h12" stroke={BODY_D} strokeWidth="1.6" strokeLinecap="round" />
                {/* smoky flap: the bottle shines through */}
                <path d="M5 -41 H41 V-25 H5 Z" fill="none" stroke={INK} strokeWidth={w(1.4)} /><path d={`M6 -40.4 H40 L${f2(40 + flap * 0.05)} ${f2(-40.4 + 14.8 * Math.cos(flap * RAD))} H${f2(6 - flap * 0.05)} Z`} fill="#2B3344" fillOpacity="0.42" {...line} strokeWidth={w(0.9)} /><path d="M9 -38 L20 -38 L12 -28 H9 Z" fill={PAPER} opacity="0.13" /><path d={`M7.4 ${f2(-40.4 + 14 * Math.cos(flap * RAD))} H38.6`} stroke={STEEL} strokeWidth="0.9" strokeLinecap="round" />

                {/* control column */}
                <path d="M65.4 -181 H86 V-62 H65.4 Z" fill="#26968F" stroke={BODY_D} strokeWidth="0.6" />
                <rect x="67" y="-168" width="17.4" height="13" rx="1.2" fill="#1B2338" {...line} strokeWidth={w(0.9)} />
                <text x="68.4" y="-162.6" fontSize="3.8" fontWeight="700" fontFamily="Consolas, monospace" fill="#8FA0C0" stroke="none">{credit === 20 || t > CHANGE ? "31 ✓" : "31"}</text>{credit === 0 && t < PAID && <text x="83.2" y="-162.6" textAnchor="end" fontSize="3.8" fontWeight="700" fontFamily="Consolas, monospace" fill="#8FA0C0" stroke="none">0.80</text>}
                <text x="83.2" y="-157" textAnchor="end" fontSize="5.4" fontWeight="900" fontFamily="Consolas, monospace" fill={credit ? "#8CF0B0" : "#FFD23F"} stroke="none">{(credit / 100).toFixed(2)}</text>
                {range(12).map((i) => { const isLit = (i === 2 || i === 0) && t < LAND; return <g key={i} transform={`translate(${f2(70.2 + (i % 3) * 5.5)} ${f2(-148.6 + Math.floor(i / 3) * 5.4)})`}><rect x="-2.2" y="-2.1" width="4.4" height="4.2" rx="0.8" fill={isLit ? "#FFD23F" : "#E9EDF3"} stroke={INK} strokeWidth={w(0.55)} /><text y="1.2" textAnchor="middle" fontSize="3.4" fontWeight="900" fontFamily="Arial, sans-serif" fill={INK} stroke="none">{["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "↵"][i]}</text></g>; })}
                {/* card field, lock */}
                <rect x="67.6" y="-79" width="16.2" height="11" rx="1.4" fill={DARK} {...line} strokeWidth={w(0.8)} /><path d="M72 -75.4 q1.4 1.9 0 3.8 M74.4 -76.4 q2.2 2.9 0 5.8 M76.8 -77.4 q3 3.9 0 7.8" fill="none" stroke="#8CF0B0" strokeWidth="0.9" strokeLinecap="round" /><circle cx="75.7" cy="-52" r="2.6" fill={STEEL} {...line} strokeWidth={w(0.8)} /><path d="M75.7 -53.2 v2.4" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
                <path d="M69 -44 h13.4 M69 -40.6 h13.4 M69 -37.2 h13.4 M69 -33.8 h13.4" stroke={INK} strokeWidth="1" strokeLinecap="round" opacity="0.7" />
                <g transform="translate(75.6 -96) scale(0.1)"><Checker t={t} isCut={!!only} /></g>
              </g>
            )}
            {/* feet */}
            <path d={[[5, -4], [83, -4], [5, -80]].map(([x, z]) => `M${f2(X(x, z) - 2.6)} -4 h5.2 l-1 4 h-3.2 Z`).join(" ")} fill={DARK} {...line} strokeWidth={w(0.9)} />
          </g>
    </g>
  );
};

/* ---------------------------------------------------------------- the round magnifier */
const LENS = { x: 146.6, y: 74, r: 45 };
const SIZE = 0.88; // of the machine on the page
const FLOOR = 184;
/** Three little gauges on the rim: size, metal, thickness of the coin. */
const Gauges = ({ t }: { t: number }) => (
  <g>
    {barsAt(t).map((b, i) => {
      const [x, y] = [[-28, 41], [0, 50], [28, 41]][i]; const a = Math.min(0.999, b.fill) * Math.PI * 2; const tone = b.isGood ? "#2E9E5B" : "#E5484D";
      return (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="9.6" fill={PAPER} {...line} strokeWidth="2.2" /><circle r="6.9" fill="none" stroke="#DDE3EE" strokeWidth="2.4" />{b.fill > 0.01 && <path d={`M0 -6.9 A6.9 6.9 0 ${a > Math.PI ? 1 : 0} 1 ${f2(6.9 * Math.sin(a))} ${f2(-6.9 * Math.cos(a))}`} fill="none" stroke={tone} strokeWidth="2.4" />}
          {i === 0 && <path d="M-3.4 0 H3.4 M-3.4 -2 V2 M3.4 -2 V2" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />}{i === 1 && <><circle r="3.4" fill="#E8BC4A" stroke={INK} strokeWidth="0.9" /><circle r="1.8" fill="#D5DAE2" stroke={INK} strokeWidth="0.7" /></>}{i === 2 && <path d="M-3.2 -1.4 H3.2 V1.4 H-3.2 Z M0 -4.4 V-2.4 M0 4.4 V2.4" fill="#E8BC4A" stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />}
          {b.mark > 0.02 && <g transform={`translate(6.6 6.4) scale(${f2(b.mark)})`}><circle r="4.4" fill={tone} {...line} strokeWidth="1.2" /><path d={b.isGood ? "M-2 0.2 L-0.6 1.7 L2.1 -1.6" : "M-1.6 -1.6 L1.6 1.6 M1.6 -1.6 L-1.6 1.6"} stroke={PAPER} strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>}
        </g>
      );
    })}
  </g>
);

export const VendingObject: Draw = ({ t }) => {
  const place = placeAt(t);
  const yaw = yawAt(t) * RAD;
  const lens = lensAt(t);
  const spot = lens && { x: place + (lens.x - 44) * SIZE, y: FLOOR + lens.y * SIZE, r: (LENS.r / lens.zoom) * SIZE };
  const lampX = 44 + 52.5 * Math.sin(yaw);
  const moth = { a: t * 0.11, x: lampX + Math.cos(t * 0.11) * 13 + Math.sin(t * 0.37) * 1.6, y: -184 + Math.sin(t * 0.11) * 5 + Math.sin(t * 0.29) * 1.5 };
  const binX = 44 + 64 * Math.cos(yaw) + 8.5 * Math.sin(yaw);
  /** The cone from the ringed spot to the magnifier: the two outer tangents. */
  const cone = (() => { if (!lens || !spot) return null; const R = LENS.r * lens.size; const [dx, dy] = [LENS.x - spot.x, LENS.y - spot.y]; const d = Math.hypot(dx, dy); const base = Math.atan2(dy, dx); const tip = Math.acos((spot.r - R) / d); const at = (cx: number, cy: number, q: number, k: number) => `${f2(cx + q * Math.cos(base + k * tip))} ${f2(cy + q * Math.sin(base + k * tip))}`; return `M${at(spot.x, spot.y, spot.r, 1)} L${at(LENS.x, LENS.y, R, 1)} L${at(LENS.x, LENS.y, R, -1)} L${at(spot.x, spot.y, spot.r, -1)} Z`; })();
  return (
    <g opacity={ease(t, 0, 5)}>
      <defs>
        <clipPath id="vending-lens"><circle r={LENS.r} /></clipPath>
        <pattern id="vending-hatch" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="2" fill="#DCE0E6" /><path d="M0 0 V2" stroke="#8E96A3" strokeWidth="0.8" /></pattern>
      </defs>
      {/* autumn leaves on the wind that also frees the coins; they pass behind the machine */}
      {range(6).map((i) => { const k = ((t + i * 41 + 20) % 246) / 246; return <g key={i} opacity={f2(Math.min(1, k * 9, (1 - k) * 9))}><Leaf x={14 + k * 166 + Math.sin(k * 14 + i) * 5} y={22 + ((i * 53) % 90) + k * 62 + Math.sin(k * 21 + i * 2) * 7} turn={k * 620 + i * 80} fill={["#D9472B", "#E88A1A", "#F0B429", "#B5562A"][i % 4]} k={0.34} /></g>; })}
      {cone && lens && lens.size > 0.01 && <path d={cone} fill="#9FC6EE" opacity={f2(lens.size * 0.45)} />}
      <g transform={`translate(${f2(place - 44 * SIZE)} ${FLOOR}) scale(${SIZE})`}>
        {/* its own piece of ground: slabs in the grass */}
        <path d="M-11 3 Q-14 -4 2 -5.4 Q40 -9 84 -6.4 Q118 -7.4 124 -1 Q126 6 108 8 Q64 11.4 14 9.4 Q-8 9.4 -11 3 Z" fill="#5E9B62" {...line} strokeWidth="3" /><path d="M-2 2.4 Q-4 -2 6 -3 H92 Q104 -3 104 1.6 Q103 5.6 92 6 H10 Q-1 6 -2 2.4 Z" fill="#A9B0C0" {...line} strokeWidth="1.8" /><path d="M20 -3 L17 6 M46 -3 V6 M72 -3 L74 6" stroke="#7C8498" strokeWidth="1.3" />
        <path d={[[-7, 3], [-3, 7], [110, 4], [117, 0], [106, 7], [24, 9]].map(([x, y]) => `M${x - 2.4} ${y} l-1 -4.4 l2.4 3.4 l1 -5.6 l1.4 5.6 l2.4 -3.8 l-1 4.8`).join(" ")} fill="#7DB77F" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <g transform={`translate(${f2(binX)} 1)`}><path d="M-8 -32 H8 L6.6 0 H-6.6 Z" fill="#59627A" {...line} strokeWidth="1.9" /><path d="M-9.4 -36.4 H9.4 V-31 H-9.4 Z" fill="#7C879C" {...line} strokeWidth="1.8" /><path d="M-3.6 -26 V-5 M0 -26 V-5 M3.6 -26 V-5" stroke="#424B60" strokeWidth="1.2" strokeLinecap="round" /></g>
        <Machine t={t} zoom={SIZE} />
        {/* moth at the lamp */}
        <circle cx={f2(lampX)} cy="-189" r="10" fill="#FFD65C" opacity="0.28" />
        <g transform={`translate(${f2(moth.x)} ${f2(moth.y)}) rotate(${f2(Math.sin(moth.a) * 24)}) scale(1.35)`}><path d={`M0 0 L${f2(-3.4 * Math.abs(Math.sin(t * 1.3)) - 0.8)} -2.6 L-0.8 1.7 Z M0 0 L${f2(3.4 * Math.abs(Math.sin(t * 1.3)) + 0.8)} -2.6 L0.8 1.7 Z`} fill="#F4E8D0" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" /><path d="M0 -1.2 V2" stroke={INK} strokeWidth="1" strokeLinecap="round" /></g>
      </g>
      {/* magnifier: ring on the spot, cone, lens with its rim */}
      {lens && spot && cone && lens.size > 0.01 && (
        <g>
          <path d={cone} fill="none" stroke={INK} strokeWidth="1.1" strokeDasharray="3 2.4" opacity={f2(lens.size * 0.7)} />
          <g opacity={f2(Math.min(1, lens.size * 2.5))}><circle cx={f2(spot.x)} cy={f2(spot.y)} r={f2(spot.r)} fill="none" stroke={INK} strokeWidth="3" /><circle cx={f2(spot.x)} cy={f2(spot.y)} r={f2(spot.r)} fill="none" stroke="#FFD23F" strokeWidth="1.3" /></g>
          <g transform={`translate(${LENS.x} ${LENS.y}) scale(${f2(lens.size)})`}>
            <path d="M31 31 L42 42" {...line} strokeWidth="9" /><path d="M31 31 L42 42" stroke="#E5484D" strokeWidth="4.6" strokeLinecap="round" />
            <circle r={LENS.r} fill="#DCEBF5" /><g clipPath="url(#vending-lens)"><g transform={`scale(${lens.zoom}) translate(${f2(-lens.x)} ${f2(-lens.y)})`}><Machine t={t} zoom={lens.zoom} part={lens.kind === "shelf" ? undefined : "column"} /></g></g>
            <circle r={LENS.r} fill="none" {...line} strokeWidth="5.6" /><circle r={LENS.r} fill="none" stroke="#FFD23F" strokeWidth="2.6" /><path d="M-36 -12 A38 38 0 0 1 -15 -35" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
            {lens.kind === "coin" && <Gauges t={t} />}
          </g>
        </g>
      )}
    </g>
  );
};
