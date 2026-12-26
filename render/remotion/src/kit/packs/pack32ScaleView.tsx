import React, { useId, useMemo } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, range, type SceneFx, useFx } from "../vfxTools";
import { type BuildingKey, BUILDINGS } from "./pack32Landmarks";
import { coinSpot, type Frame, frameOf, HOUSE_SPOTS, type Load, LOADS, poseAt } from "./pack32Scale";
import { box, hump, inside, n1, n2, open, oval, pageOf, poly, rnd, soft, tint } from "./pack32Tools";

const [GOLD, GOLD_LIGHT, GOLD_DARK] = ["#F2B632", "#FFDF85", "#B97C14"];
const windows = (xs: number[], ys: number[], w: number, h: number) => ys.flatMap((y) => xs.map((x) => box(x - w / 2, y, w, h))).join("");

/** Three homes, foot at 0 0, 100 = as wide as a town house. */
const TownHouse = React.memo(() => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M22 -170V-200H36V-160Z" fill="#B4574A" />
    <path d="M-48 0V-146H48V0Z" fill="#F7E3B8" /><path d="M30 -146H48V0H30Z" fill="#DDBE84" stroke="none" />
    <path d="M-54 -146L-36 -184H36L54 -146Z" fill="#D0604E" /><path d="M24 -184H36L54 -146H36Z" fill="#A8473A" stroke="none" />
    <path d="M-54 -146H54" strokeWidth="6" /><path d={`M-18 -148V-166L0 -180L18 -166V-148Z`} fill="#F7E3B8" strokeWidth="3" /><path d={box(-7, -166, 14, 14)} fill="#4B7FC9" strokeWidth="2.4" />
    <path d={windows([-30, 0, 30], [-132, -94], 17, 25)} fill="#5E93DE" strokeWidth="2.6" /><path d={windows([-30, 0, 30], [-132, -94], 17, 7)} fill="#CFE3FF" stroke="none" />
    <path d="M-42 -64H42" strokeWidth="3" stroke="#C39A56" /><path d={windows([-28, 30], [-46], 22, 24)} fill="#FFD66B" strokeWidth="2.6" />
    <path d="M-13 0V-38A13 13 0 0 1 13 -38V0Z" fill="#2D7D5B" strokeWidth="3" /><circle cx="7" cy="-20" r="2.6" fill="#FFD66B" stroke="none" />
    <path d="M-42 -68H-18V-60H-42Z" fill="#E4573F" strokeWidth="2.4" /><path d="M-40 -70q4 -8 8 0q4 -8 8 0" fill="none" stroke="#2F9A5E" strokeWidth="4" />
    <path d="M-48 0V-146H48V0Z" fill="none" />
  </g>
));
TownHouse.displayName = "TownHouse";
const TimberHouse = React.memo(() => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M-36 0V-78H36V0Z" fill="#FFF7E6" /><path d="M22 -78H36V0H22Z" fill="#E3D3B4" stroke="none" />
    <path d="M-44 -76L0 -132L44 -76Z" fill="#B4574A" /><path d="M0 -132L44 -76H26Z" fill="#8E3F35" stroke="none" /><path d="M-24 -78L0 -108L24 -78Z" fill="#FFF7E6" strokeWidth="3" />
    <path d="M-36 -40H36M-12 -78V-40M12 -78V-40M-36 -78L-12 -40M36 -78L12 -40M0 -106V-78M-36 0L-16 -40M36 0L16 -40" stroke="#6B4530" strokeWidth="5" fill="none" />
    <path d={windows([0], [-70], 15, 20)} fill="#FFD66B" strokeWidth="2.6" /><path d="M-10 0V-28H10V0Z" fill="#3D74C6" strokeWidth="3" />
    <path d="M-36 0V-78H36V0ZM-44 -76L0 -132L44 -76Z" fill="none" />
  </g>
));
TimberHouse.displayName = "TimberHouse";
const Block = React.memo(() => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M-34 0V-124H34V0Z" fill="#9CC3F5" /><path d="M20 -124H34V0H20Z" fill="#6F9FE0" stroke="none" /><path d="M-38 -124H38V-133H-38Z" fill="#E8EEF7" strokeWidth="3" />
    <path d={windows([-17, 13], [-114, -88, -62, -36], 18, 14)} fill="#24457F" strokeWidth="2.4" /><path d={windows([13], [-88], 18, 14) + windows([-17], [-36], 18, 14)} fill="#FFD66B" strokeWidth="2.4" />
    <path d={[-96, -70, -44, -18].map((y) => `M-30 ${y}H-3v-6H-30Z`).join("")} fill="#FFFFFF" strokeWidth="2.4" /><path d="M4 0V-16H22V0Z" fill="#E4573F" strokeWidth="2.6" />
    <path d="M14 -133V-152M8 -150H20M10 -145H18" strokeWidth="2.6" fill="none" /><path d="M-34 0V-124H34V0Z" fill="none" />
  </g>
));
Block.displayName = "Block";
const HOUSES = [TownHouse, TimberHouse, Block];

/** A plain gold coin; `flat` = how much of its face one sees. */
const Coin: React.FC<{ x: number; y: number; k: number; flat?: number }> = ({ x, y, k, flat = 0.3 }) => {
  const [r, ry, thick] = [31 * k, Math.max(1.2, 31 * k * Math.abs(flat)), 10 * k * Math.sqrt(1 - flat * flat)];
  return (
    <g stroke={INK} strokeWidth={n1(2.8 * k)}>
      <path d={`M${n1(x - r)} ${n1(y - thick)}V${n1(y)}A${n1(r)} ${n1(ry)} 0 0 0 ${n1(x + r)} ${n1(y)}V${n1(y - thick)}Z`} fill={GOLD_DARK} />
      <path d={oval(x, y - thick, r, ry)} fill={GOLD} /><path d={oval(x, y - thick, r * 0.68, ry * 0.66)} fill="none" stroke={GOLD_DARK} strokeWidth={n1(2 * k)} />
      <path d={`M${n1(x - r * 0.84)} ${n1(y - thick - ry * 0.2)}A${n1(r * 0.86)} ${n1(ry * 0.84)} 0 0 1 ${n1(x)} ${n1(y - thick - ry * 0.82)}`} fill="none" stroke={GOLD_LIGHT} strokeWidth={n1(3 * k)} />
    </g>
  );
};

type Spot = readonly [number, number];
/** The pan with its chains; the frame of the drawing hangs in the end of the beam. */
const Pan: React.FC<{ end: Spot; swing: number; frame: Frame; word: string; children: React.ReactNode }> = ({ end, swing, frame: { hang, pan, k }, word, children }) => {
  const chain = (x: number, y: number) => <><path d={`M0 6L${n1(x)} ${n1(y)}`} stroke={INK} strokeWidth={n1(6.4 * k)} /><path d={`M0 6L${n1(x)} ${n1(y)}`} stroke={GOLD} strokeWidth={n1(3.4 * k)} strokeDasharray={`${n1(8 * k)} ${n1(4 * k)}`} strokeLinecap="butt" /></>;
  const lip = 17 * k;
  return (
    <g transform={`translate(${n1(end[0])} ${n1(end[1])}) rotate(${n2((-swing * 180) / Math.PI)})`} strokeLinejoin="round" strokeLinecap="round">
      <g fill="none">{chain(0, hang - lip)}</g>
      <path d={oval(0, hang, pan, lip)} fill={GOLD_DARK} stroke={INK} strokeWidth="5" />
      <g transform={`translate(0 ${n1(hang)})`}>{children}</g>
      <path d={`M${n1(-pan)} ${n1(hang)}A${n1(pan)} ${n1(lip)} 0 0 0 ${n1(pan)} ${n1(hang)}C${n1(pan * 0.86)} ${n1(hang + 36 * k)} ${n1(pan * 0.4)} ${n1(hang + 46 * k)} 0 ${n1(hang + 46 * k)}S${n1(-pan * 0.86)} ${n1(hang + 36 * k)} ${n1(-pan)} ${n1(hang)}Z`} fill={GOLD} stroke={INK} strokeWidth="5" />
      <path d={`M${n1(pan * 0.3)} ${n1(hang + 41 * k)}C${n1(pan * 0.62)} ${n1(hang + 38 * k)} ${n1(pan * 0.84)} ${n1(hang + 24 * k)} ${n1(pan * 0.94)} ${n1(hang + 9 * k)}`} fill="none" stroke={GOLD_DARK} strokeWidth={n1(8 * k)} />
      <path d={`M${n1(-pan * 0.88)} ${n1(hang + 14 * k)}Q${n1(-pan * 0.66)} ${n1(hang + 28 * k)} ${n1(-pan * 0.4)} ${n1(hang + 33 * k)}`} fill="none" stroke={GOLD_LIGHT} strokeWidth={n1(5 * k)} />
      <g fill="none">{chain(-pan, hang)}{chain(pan, hang)}</g><circle r={n1(9 * k)} cy="2" fill={GOLD} stroke={INK} strokeWidth="4" />
      <g transform={`translate(0 ${n1(hang + 31 * k)}) scale(${n2(k)})`}><rect x="-68" y="-21" width="136" height="42" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="4.4" /><text y="12" fontSize="33" textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fill={INK} letterSpacing="1">{word}</text></g>
    </g>
  );
};

const beamAt = (u: number, sign: number, long: number): Spot => { const v = Math.abs(u); return [u * long, -22 * (1 - v * v) + sign * mix(17, 7.5, v ** 0.8)]; };
/** The beam with its engraving, turned round the knife edge. */
const Beam: React.FC<{ long: number; tilt: number; x: number; y: number; hasNeedle: boolean; k: number }> = ({ long, tilt, x, y, hasNeedle, k }) => {
  const us = range(41).map((i) => i / 20 - 1);
  const [up, down] = [us.map((u) => beamAt(u, -1, long)), us.map((u) => beamAt(u, 1, long))];
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n2((tilt * 180) / Math.PI)})`} strokeLinejoin="round" strokeLinecap="round">
      {hasNeedle && <><path d={`M-7 0L0 ${n1(176 * k)}L7 0Z`} fill="#E4573F" stroke={INK} strokeWidth="3.6" /></>}
      <path d={poly([...up, ...down.slice().reverse()])} fill={GOLD} stroke={INK} strokeWidth="5" />
      <path d={open(us.slice(1, -1).map((u) => { const [a, b] = beamAt(u, 1, long); return [a, b - 5.4]; }))} fill="none" stroke={GOLD_DARK} strokeWidth="6" /><path d={open(us.slice(2, -2).map((u) => { const [a, b] = beamAt(u, -1, long); return [a, b + 5.4]; }))} fill="none" stroke={GOLD_LIGHT} strokeWidth="4" />
      <path d={[-1, 1].flatMap((side) => [0.24, 0.42, 0.6, 0.78].map((u) => { const [a, b] = beamAt(u * side, 0, long); return oval(a, b, 5 - u * 2); })).join("")} fill="#FFF3CF" stroke={INK} strokeWidth="2" />
      {[-1, 1].map((side) => <g key={side}><path d={`M${n1(side * long)} 0q${side * 24} -4 ${side * 22} -22q${-side * 4} -14 ${-side * 16} -8`} fill="none" stroke={INK} strokeWidth="11" /><path d={`M${n1(side * long)} 0q${side * 24} -4 ${side * 22} -22q${-side * 4} -14 ${-side * 16} -8`} fill="none" stroke={GOLD} strokeWidth="4.4" /><circle cx={n1(side * long)} r="10" fill={GOLD_LIGHT} stroke={INK} strokeWidth="4" /></g>)}
      <circle cy="-6" r="25" fill={GOLD} stroke={INK} strokeWidth="5" /><circle cy="-6" r="13" fill="#2D7D5B" stroke={INK} strokeWidth="3.6" /><path d="M-7 -11q4 -5 9 -3" stroke="#BFEBD3" strokeWidth="3" fill="none" />
    </g>
  );
};
/** Foot and column (9:16). */
const Column: React.FC<{ frame: Frame }> = ({ frame: { x, y, ground, k } }) => {
  const h = ground - y;
  const w = (v: number, up: number) => `${n1(x + v * k)} ${n1(up)}`;
  return (
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
      <ellipse cx={n1(x + 26 * k)} cy={n1(ground + 6)} rx={n1(196 * k)} ry={n1(19 * k)} fill={INK} opacity="0.16" stroke="none" />
      <path d={`M${w(-150, ground)}V${n1(ground - 26 * k)}H${n1(x + 150 * k)}V${n1(ground)}Z`} fill="#2D7D5B" /><path d={`M${w(84, ground - 3)}V${n1(ground - 24 * k)}H${n1(x + 147 * k)}V${n1(ground - 3)}Z`} fill="#1F5E43" stroke="none" />
      <path d={`M${w(-140, ground - 14 * k)}q${n1(40 * k)} ${n1(-12 * k)} ${n1(90 * k)} 0t${n1(80 * k)} -4`} fill="none" stroke="#7CC7A2" strokeWidth="2.6" />
      <path d={`M${w(-112, ground - 26 * k)}V${n1(ground - 46 * k)}H${n1(x + 112 * k)}V${n1(ground - 26 * k)}Z`} fill="#37926B" /><path d={`M${w(-106, ground - 41 * k)}H${n1(x + 60 * k)}`} stroke="#A9E0C4" strokeWidth="3" />
      <path d={`M${w(-62, ground - 46 * k)}C${w(-56, ground - 66 * k)} ${w(-22, ground - 66 * k)} ${w(-18, ground - 96 * k)}L${w(-13, y + 14)}H${n1(x + 13 * k)}L${w(18, ground - 96 * k)}C${w(22, ground - 66 * k)} ${w(56, ground - 66 * k)} ${w(62, ground - 46 * k)}Z`} fill={GOLD} />
      <path d={`M${w(4, y + 16)}H${n1(x + 11 * k)}L${w(15, ground - 96 * k)}C${w(20, ground - 64 * k)} ${w(44, ground - 62 * k)} ${w(56, ground - 49 * k)}H${n1(x + 24 * k)}C${w(8, ground - 64 * k)} ${w(6, ground - 80 * k)} ${w(6, ground - 96 * k)}Z`} fill={GOLD_DARK} stroke="none" /><path d={`M${w(-11, ground - 98 * k)}L${w(-7, y + 44)}`} stroke={GOLD_LIGHT} strokeWidth={n1(5 * k)} strokeLinecap="round" />
      {[0.42, 0.7].map((u) => <path key={u} d={`M${w(-21, y + h * u)}h${n1(42 * k)}v${n1(11 * k)}h${n1(-42 * k)}Z`} fill={GOLD_LIGHT} strokeWidth="4" />)}
      {/* the arc over which the needle swings */}
      <path d={`M${range(9).map((i) => { const a = (i / 8 - 0.5) * 0.86; return `${n1(x + Math.sin(a) * 184 * k)} ${n1(y + Math.cos(a) * 184 * k)}`; }).join("L")}`} fill="none" stroke={INK} strokeWidth={n1(17 * k)} strokeLinecap="round" /><path d={`M${range(9).map((i) => { const a = (i / 8 - 0.5) * 0.86; return `${n1(x + Math.sin(a) * 184 * k)} ${n1(y + Math.cos(a) * 184 * k)}`; }).join("L")}`} fill="none" stroke="#FFF7E2" strokeWidth={n1(10 * k)} strokeLinecap="round" />
      <path d={range(7).map((i) => { const a = (i / 6 - 0.5) * 0.76; return `M${n1(x + Math.sin(a) * 180 * k)} ${n1(y + Math.cos(a) * 180 * k)}L${n1(x + Math.sin(a) * 188 * k)} ${n1(y + Math.cos(a) * 188 * k)}`; }).join("")} strokeWidth="2.6" />
    </g>
  );
};

/** Far away the two towns: Munich on the left, Leipzig on the right, pale as in haze. */
const FAR_TOWNS: readonly (readonly [BuildingKey, number, number])[] = [["olympiaturm", 0.045, 1], ["munichRathaus", 0.26, 1.5], ["frauenkirche", 0.13, 1.75], ["cityHochhaus", 0.9, 1.35], ["leipzigRathaus", 0.76, 1.4]];
const Far = React.memo<{ W: number; ground: number; k: number; isShort: boolean }>(({ W, ground, k, isShort }) => (
  <g strokeLinejoin="round">
    <path d={`M-40 ${ground}V${n1(ground - 70 * k)}Q${n1(W * 0.12)} ${n1(ground - 128 * k)} ${n1(W * 0.3)} ${n1(ground - 60 * k)}T${n1(W * 0.62)} ${n1(ground - 52 * k)}T${W + 40} ${n1(ground - 78 * k)}V${ground}Z`} fill="#DCE7F8" />
    {FAR_TOWNS.map(([name, u, s]) => { const { outline, fill } = BUILDINGS[name]; const at = isShort ? u : u < 0.5 ? u * 0.72 : 1 - (1 - u) * 0.72; return <path key={name} transform={`translate(${n1(at * W)} ${n1(ground)}) scale(${n2(s * k)})`} d={poly(outline)} fill={tint(fill, "#DCE8FB", 0.74)} stroke="#A9C0E6" strokeWidth={n2(2.6 / (s * k))} />; })}
  </g>
));
Far.displayName = "Far";
const Tree: React.FC<{ x: number; y: number; k: number; t: number; n: number }> = ({ x, y, k, t, n }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)})`} stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <ellipse cx="16" cy="1" rx="38" ry="6" fill={INK} opacity="0.14" stroke="none" /><path d="M-5 0L-3 -44H4L6 0Z" fill="#8A5A3C" />
    <g transform={`rotate(${n2(1.1 * Math.sin(t * 0.032 + n * 2))} 0 -40)`}><path d="M-34 -52C-48 -76 -28 -98 -14 -98C-8 -122 28 -118 28 -94C48 -86 46 -50 24 -46C10 -36 -20 -36 -34 -52Z" fill="#4FB37C" /><path d="M24 -46C46 -50 48 -86 28 -94C34 -70 14 -54 -18 -50C-6 -40 12 -38 24 -46Z" fill="#2F8A5A" stroke="none" /><path d="M-26 -70q2 -14 14 -18" fill="none" stroke="#B4E6C8" strokeWidth="5" strokeLinecap="round" /></g>
  </g>
);
const Lantern: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)})`} stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M-9 0L-5 -12H5L9 0Z" fill="#33435F" /><path d="M0 -12V-104" strokeWidth="7" /><path d="M-11 -104H11L15 -134H-15Z" fill="#FFE7A3" /><path d="M-18 -134H18L0 -150Z" fill="#33435F" /></g>;
const Bench: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)})`} stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M-36 0V-20M36 0V-20" strokeWidth="5" /><path d="M-46 -24H46V-16H-46ZM-44 -46H44V-37H-44Z" fill="#C98B52" /></g>;

const PuffsAt: React.FC<{ t: number; x: number; y: number; from: number }> = ({ t, x, y, from }) => (
  <>{range(4).map((i) => { const age = t - from - i * 26; if (age < 0) return null; const u = (age % 104) / 104; return <circle key={i} cx={n1(x + 26 * u + 5 * Math.sin(u * 7 + i))} cy={n1(y - 62 * u)} r={n1(5 + 11 * u)} fill="#C3D2EA" opacity={n2(0.75 * soft(u, 0, 0.18) * (1 - soft(u, 0.45, 1)))} />; })}</>
);

export const RentScale: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 24);
  const id = `b${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const frame = useMemo(() => frameOf(page), [page]);
  if (!isOn) return null;
  const { isShort } = page;
  const { x, y, long, hang, k, tiltBy, ground, isStanding } = frame;
  const pose = poseAt(t);
  const tilt = pose.tilt * tiltBy;
  const come = soft(t, 2, 26);
  // it rises from the ground (9:16) or comes down on its chain (16:9)
  const off = isStanding ? (1 - come) * 90 : (come - 1) * 240;
  const endOf = (side: number): Spot => [x + side * long * Math.cos(tilt), y + off + side * long * Math.sin(tilt)];
  const ends = [endOf(-1), endOf(1)];
  const swings = [pose.left, pose.right];
  const inPan = (side: 0 | 1, [a, b]: Spot): Spot => { const f = swings[side]; const down = hang + b * k; return [ends[side][0] + a * k * Math.cos(f) + down * Math.sin(f), ends[side][1] + down * Math.cos(f) - a * k * Math.sin(f)]; };
  const spotOf = ({ isHouse, n }: Load) => (isHouse ? HOUSE_SPOTS[n] : coinSpot(n));
  const flights = LOADS.filter((q) => t > q.start && t < q.land);
  const lying = LOADS.filter((q) => t >= q.land);
  const flying = flights.map((q) => {
    const u = (t - q.start) / (q.land - q.start);
    const e = soft(u, 0, 1) * 0.72 + 0.28 * (1 - (1 - u) ** 2.2);
    const [a, b] = inPan(q.isHouse ? 0 : 1, spotOf(q));
    const from: Spot = q.isHouse ? [-120, b - 130 * k] : [W + 50, b - (40 + 150 * rnd(q.n, "from")) * k];
    return { ...q, u, at: [mix(from[0], a, e), mix(from[1], b, e) - 74 * k * Math.sin(Math.PI * e) * (q.isHouse ? 0.8 : 1)] as Spot };
  });
  const near = (coin: Load) => coin.n % 3 === 1; // the pile in the middle stands in front
  const coins = lying.filter((q) => !q.isHouse).sort((a, b) => Number(near(a)) - Number(near(b)) || a.n - b.n);
  const houses = lying.filter((q) => q.isHouse);
  const glint = (n: number) => { const age = (t - 170 - n * 47) % 188; return t > 170 + n * 47 ? hump(age, 40) : 0; };
  const fk = isShort ? 1 : 0.86;
  const shadowAt = (side: 0 | 1) => { const low = ends[side][1] + hang + 46 * k; const up = inside((ground - low) / 200); return <ellipse key={side} cx={n1(ends[side][0] + 14)} cy={n1(ground + (isShort ? 22 : 8))} rx={n1(frame.pan * (0.96 - 0.3 * up))} ry={n1((isShort ? 15 : 9) * (1 - 0.3 * up))} fill={INK} opacity={n2((0.17 - 0.08 * up) * come)} />; };
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}floor`} x2="0" y2="1"><stop offset="0" stopColor="#D8E3F3" /><stop offset="1" stopColor="#B9CBE6" /></linearGradient>
        <radialGradient id={`${id}sun`}><stop offset="0" stopColor="#FFE9AE" stopOpacity="0.85" /><stop offset="1" stopColor="#FFF1CF" stopOpacity="0" /></radialGradient>
      </defs>
      <g opacity={come < 1 ? n2(come) : undefined}>
        <circle cx={n1(W * (isShort ? 0.5 : 0.1))} cy={n1(ground - 260)} r={isShort ? 420 : 330} fill={`url(#${id}sun)`} />
        <g transform={`translate(${n1(5 * Math.sin(t * 0.008))} 0)`}><Far W={W} ground={ground - (isShort ? 10 : 4)} k={fk} isShort={isShort} /></g>
        <path d={`M-40 ${n1(ground - 12)}Q${n1(W / 2)} ${n1(ground - (isShort ? 26 : 14))} ${W + 40} ${n1(ground - 12)}V${H + 60}H-40Z`} fill={`url(#${id}floor)`} stroke={INK} strokeWidth="3.4" />
        <path d={range(3).map((i) => `M-40 ${n1(ground + 14 + i * i * 14 + i * 12)}H${W + 40}`).join("") + range(17).map((i) => { const u = i / 8 - 1; return `M${n1(W / 2 + u * W * 0.62)} ${n1(ground - 12)}L${n1(W / 2 + u * W * 0.95)} ${H + 10}`; }).join("")} stroke="#9FB6D8" strokeWidth="2.2" fill="none" />
        <Lantern x={W * (isShort ? 0.335 : 0.232)} y={ground + 2} k={0.8 * fk} /><Lantern x={W * (isShort ? 0.665 : 0.768)} y={ground + 2} k={0.8 * fk} />
        {(isShort ? [[0.03, 1], [0.97, 1.06]] : [[0.012, 0.9], [0.984, 0.96]]).map(([u, s], i) => <Tree key={i} x={u * W} y={ground + 12} k={s} t={t} n={i} />)}
        <Bench x={W * (isShort ? 0.5 + 0.38 : 0.7)} y={ground + 20} k={0.72 * fk} />
        {shadowAt(0)}{shadowAt(1)}
      </g>
      <g opacity={isStanding && come < 1 ? n2(come) : undefined}>
        {isStanding ? <g transform={off ? `translate(0 ${n1(off)})` : undefined}><Column frame={frame} /></g> : <g fill="none"><path d={`M${n1(x)} -60V${n1(y + off)}`} stroke={INK} strokeWidth="15" /><path d={`M${n1(x)} -60V${n1(y + off)}`} stroke={GOLD} strokeWidth="7" strokeDasharray="20 9" /></g>}
        {isStanding && <path d={`M${n1(x - 13)} ${n1(y + off - 28)}Q${n1(x)} ${n1(y + off - 74)} ${n1(x + 13)} ${n1(y + off - 28)}Z`} fill={GOLD_LIGHT} stroke={INK} strokeWidth="4" />}
        <Beam long={long} tilt={tilt} x={x} y={y + off} hasNeedle={isStanding} k={k} />
        <Pan end={ends[0]} swing={swings[0]} frame={frame} word="RENT">
          {houses.map(({ n }) => { const House = HOUSES[n]; const [a, b] = HOUSE_SPOTS[n]; return <g key={n} transform={`translate(${n1(a * k)} ${n1(b * k)}) scale(${n2(k)})`}><House /></g>; })}
          {houses.length > 0 && <PuffsAt t={t} x={(HOUSE_SPOTS[0][0] + 29) * k} y={-206 * k} from={LOADS[0].land + 6} />}
        </Pan>
        <Pan end={ends[1]} swing={swings[1]} frame={frame} word="SALARY">
          {coins.map(({ n }) => { const [a, b] = coinSpot(n); return <Coin key={n} x={a * k} y={b * k} k={k} />; })}
          {[33, 34, 26].map((n, i) => { const g = glint(i); const [a, b] = coinSpot(n); const r = 15 * k * g; const [gx, gy] = [(a - 18) * k, (b - 13) * k]; return g > 0.02 ? <path key={n} d={`M${n1(gx)} ${n1(gy - r)}Q${n1(gx)} ${n1(gy)} ${n1(gx + r)} ${n1(gy)}Q${n1(gx)} ${n1(gy)} ${n1(gx)} ${n1(gy + r)}Q${n1(gx)} ${n1(gy)} ${n1(gx - r)} ${n1(gy)}Q${n1(gx)} ${n1(gy)} ${n1(gx)} ${n1(gy - r)}Z`} fill="#FFFFFF" /> : null; })}
        </Pan>
      </g>
      {flying.map(({ isHouse, n, u, at }) => {
        if (!isHouse) return <Coin key={`c${n}`} x={at[0]} y={at[1]} k={k} flat={mix(Math.cos((1 - u) * (5.2 + 2 * rnd(n, "spin"))), 0.3, soft(u, 0.55, 1))} />;
        const House = HOUSES[n];
        return <g key={`h${n}`} transform={`translate(${n1(at[0])} ${n1(at[1])}) rotate(${n2(-9 * Math.sin(Math.PI * u) * (1 - u * 0.4))}) scale(${n2(k)})`}><House /></g>;
      })}
    </Full>
  );
};
