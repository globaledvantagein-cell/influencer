import { BAGS, type BagKind, CART_LENGTH, CART_X, DECK_Y, FOOT, LAST_BAG, NOSE_DOWN, SLOPE, STAND, STOP, TOUCH, bagAt, beltLift, beltWay, cartSink, cartSlack, chockAt, doorAt, fanAt, heightAt, legAt, liftAt, loaderAt, nodAt, sleeveAt, spoilerAt, trainAt, wayAt } from "./airportMotion";
import { type Draw, INK, PAPER, ease, reach } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * A free piece of land with a runway: a twin jet sinks more and more slowly, touches with its main wheels, lifts the
 * spoilers, reverses, lowers its nose, brakes; the land runs under it until the stand comes. Then chocks, belt loader and
 * baggage cart come and the bags ride down the belt. A round magnifier shows the wheels, later the bags. One shot, no cut.
 * All motion in airportMotion.ts; the airline is invented. 4 units per metre at the wheels.
 */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a: number, b: number) => ((a % b) + b) % b;
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
const RAD = Math.PI / 180;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const BLUE = "#1F6FEB";
const BLUE_D = "#1554C0";
const YELLOW = "#F5B921";
const STEEL = "#C3CBD6";
const STEEL_D = "#8E96A3";
const TYRE = "#2B2F3A";

/* ---------------------------------------------------------------- the aircraft, in metres, nose to the right, 0 = main wheels on the ground */
const BODY = "M20.3 -3.45 C20.3 -4.3 19.1 -4.85 18.1 -5.25 C16.9 -5.75 15.8 -5.9 14.4 -5.9 L-9 -5.9 C-13 -5.86 -15.6 -5.65 -17.2 -5.35 C-17.7 -5.2 -17.7 -4.75 -17.2 -4.62 C-13.6 -3.85 -10 -1.95 -5.5 -1.9 L15.5 -1.9 C18 -1.95 20.3 -2.6 20.3 -3.45 Z";
type Plane = { k: number; pitch: number; leg: number; noseLeg: number; lift: number; flap: number; spoiler: number; sleeve: number; fan: { speed: number; turn: number }; wheelTurn: number | null; door: number; beacon: number };

/** A wheel: spokes when it turns slowly, a grey ring when it is only a blur. */
const Wheel = ({ x, y, r, turn, sw }: { x: number; y: number; r: number; turn: number | null; sw: number }) => (
  <g transform={`translate(${f2(x)} ${f2(y)})`}><circle r={r} fill={TYRE} stroke={INK} strokeWidth={sw} /><circle r={r * 0.56} fill={turn === null ? "#A7AFBB" : STEEL} />{turn === null ? <circle r={r * 0.4} fill="none" stroke={STEEL_D} strokeWidth={r * 0.16} /> : range(5).map((i) => <circle key={i} cx={f2(r * 0.36 * Math.cos(turn + i * 1.257))} cy={f2(r * 0.36 * Math.sin(turn + i * 1.257))} r={r * 0.09} fill={INK} />)}<circle r={r * 0.14} fill={INK} /></g>
);

const Aircraft = ({ k, pitch, leg, noseLeg, lift, flap, spoiler, sleeve, fan, wheelTurn, door, beacon }: Plane) => {
  const w = (px: number) => Number((px / k).toFixed(4)); // line widths are given on the picture, not in metres
  const tipY = -3.7 - 1.35 * lift; // the wing bends up in flight and hangs on the ground
  const edge = (u: number): [number, number] => [0.5 - 5.6 * u, -2.72 + (tipY + 2.72) * (0.55 * u + 0.45 * u * u)]; // hinge line of the spoilers
  const back = (u: number): [number, number] => [-2.7 - 3.3 * u, -2.2 + (tipY + 2.25) * (0.55 * u + 0.45 * u * u)]; // trailing edge
  const quad = (list: [number, number][]) => `M${list.map(([a, b]) => `${f2(a)} ${f2(b)}`).join(" L")} Z`;
  const plate = (u0: number, u1: number, at: typeof edge, v: [number, number]) => { const [a, b] = [at(u0), at(u1)]; return quad([a, b, [b[0] + v[0], b[1] + v[1]], [a[0] + v[0], a[1] + v[1]]]); };
  const a = spoiler * RAD;
  const blur = Math.min(1, Math.max(0, (fan.speed - 14) / 60));
  return (
    <g>
      <g transform={`translate(0 ${f2(-leg)}) rotate(${(-pitch).toFixed(3)} 0 -0.58)`}>
        {/* nose leg with its doors, main leg behind the wing */}
        <path d={`M14.7 -2 L14.9 -1.2 M16.3 -2 L16.2 -1.2`} stroke={INK} strokeWidth={w(2.6)} strokeLinecap="round" /><path d={`M15.4 -2.2 V${f2(-0.42 + noseLeg)} M15.4 -1.5 L16.5 -2`} stroke={INK} strokeWidth={w(3.4)} strokeLinecap="round" /><path d={`M15.4 -2 V${f2(-0.5 + noseLeg)}`} stroke={STEEL} strokeWidth={w(1.4)} />
        {/* tail: fin with rudder, far and near tailplane */}
        <path d="M-7.6 -5.8 C-9.6 -6 -10.4 -6.6 -11 -7.4 L-14.6 -12 H-17.3 L-15.9 -5.5 Z" fill={YELLOW} {...line} strokeWidth={w(2.6)} /><path d="M-11.2 -7.5 L-14.2 -11.5 H-15 L-12.6 -7 L-11.6 -6 H-9.6 C-10.4 -6.4 -10.8 -6.9 -11.2 -7.5 Z" fill="#FFE08A" /><path d="M-15.9 -11.8 L-14.3 -5.8" stroke={INK} strokeWidth={w(1)} /><path d="M-16.9 -10.2 C-15.6 -9.6 -14.6 -9.9 -13.3 -10.4 L-12.4 -9.2 C-14 -8.4 -15 -8 -16.5 -8.4 Z" fill={BLUE} />
        <path d={BODY} fill={PAPER} {...line} strokeWidth={w(2.8)} />
        <Own.clipPath id="airport-body"><path d={BODY} /></Own.clipPath>
        <Own.g clipPath="url(#airport-body)">
          <path d="M-18 -4.4 C-12 -3.9 -9 -3.2 -4 -2.75 S8 -2.3 21 -2.5 V-1 H-18 Z" fill="#DDE3EE" />
          {/* one blue wave, no name */}
          <path d="M-18 -6.2 L-13.6 -6.2 C-11.4 -4.6 -8.6 -3.5 -5 -3.1 C-1 -2.7 2.4 -2.6 6 -2.1 L4 -1.4 L-6 -1.5 C-10 -2.2 -13 -3.4 -18 -4.4 Z" fill={BLUE} /><path d="M-12.6 -6.2 C-10.4 -4.7 -7.6 -3.8 -4.2 -3.4 C-1 -3 2.4 -2.9 6.4 -2.3" fill="none" stroke={YELLOW} strokeWidth="0.26" />
          <path d="M-9 -5.55 H14.6" stroke={PAPER} strokeWidth="0.3" />
          {range(26).map((i) => { const x = 13.6 - i * 0.83; return <rect key={i} x={f2(x - 0.15)} y="-4.72" width="0.32" height="0.46" rx="0.15" fill="#33507E" stroke={INK} strokeWidth={w(0.35)} />; })}
          <path d="M15 -5.25 h0.95 q0.2 0 0.2 0.2 V-3.3 h-1.15 Z M-10.1 -5.2 h0.9 V-3.35 h-0.9 Z" fill="none" stroke={INK} strokeWidth={w(0.9)} /><path d="M15.4 -4.75 h0.36 v0.4 h-0.36 Z" fill="#33507E" />
          <path d="M3.1 -5.05 h0.62 v1.05 h-0.62 Z M-8.2 -3.5 h1.7 v1.25 h-1.7 Z" fill="none" stroke={INK} strokeWidth={w(0.6)} />
          <path d="M18.9 -4.95 V-2 M9.3 -5.9 V-1.9 M-5.4 -5.9 V-1.9" stroke="#B9C2D2" strokeWidth={w(0.7)} />
        </Own.g>
        {/* cockpit windows, light on the belly side of the nose */}
        <path d="M16.9 -4.95 L18.05 -5.12 L18.95 -4.62 L18.35 -4.4 L16.95 -4.42 Z" fill="#1B2A4A" stroke={INK} strokeWidth={w(1)} strokeLinejoin="round" /><path d="M17.72 -5.06 L17.8 -4.42 M18.3 -5 L18.42 -4.42" stroke={PAPER} strokeWidth={w(0.7)} /><path d="M17.1 -4.85 L17.5 -4.9 L17.3 -4.55" fill="#7FA6F2" />
        {/* cargo door: opening with a lit hold, the panel swings out and up around its top edge */}
        <path d="M10.4 -4.14 H12.25 V-2.8 H10.4 Z" fill={door > 1 ? "#2A3350" : PAPER} stroke={INK} strokeWidth={w(1.1)} strokeLinejoin="round" />
        {door > 1 && <><path d="M10.5 -2.98 H12.2" stroke="#59627A" strokeWidth="0.16" /><path d="M10.6 -4.02 H12.05" stroke="#FFE08A" strokeWidth={w(1.5)} strokeLinecap="round" /></>}
        {door > 1 && (() => { const c = Math.cos(door * RAD); const g = Math.sin(door * RAD) * 0.1; const y = -4.14 + 1.34 * c; return <path d={`M10.4 -4.14 H12.25 L${f2(12.25 + g)} ${f2(y)} H${f2(10.4 - g)} Z`} fill={c > 0 ? PAPER : "#B9C4D6"} stroke={INK} strokeWidth={w(1.3)} strokeLinejoin="round" />; })()}
        <path d="M-12.4 -4.95 L-16.6 -5.62 H-18.1 L-16.3 -4.72 L-15.6 -4.6 Z" fill="#D3DBE8" {...line} strokeWidth={w(2)} />
        {/* main leg */}
        <path d={`M0 -2.4 V${f2(-0.62 + leg)} M0.1 -1.4 L1.5 -2.2`} stroke={INK} strokeWidth={w(4)} strokeLinecap="round" /><path d={`M0 -2.4 V${f2(-0.7 + leg)}`} stroke={STEEL} strokeWidth={w(1.7)} /><path d="M-0.95 -2.3 L-0.75 -1.3 H-0.3 V-2.3 Z" fill={PAPER} stroke={INK} strokeWidth={w(1.1)} />
        {/* flaps behind the wing, slats before it */}
        {flap > 0.02 && <>{[[0, 0.34], [0.36, 0.72]].map(([u0, u1]) => <path key={u0} d={plate(u0, u1, back, [-1.45 * flap, 0.85 * flap])} fill="#B9C4D6" {...line} strokeWidth={w(1.7)} />)}<path d={`M${f2(4.9 + 0.35 * flap)} ${f2(-2.4 + 0.2 * flap)} L${f2(-4 + 0.3 * flap)} ${f2(tipY + 0.25 * flap)}`} stroke={INK} strokeWidth={w(3.4)} strokeLinecap="round" /><path d={`M${f2(4.9 + 0.35 * flap)} ${f2(-2.4 + 0.2 * flap)} L${f2(-4 + 0.3 * flap)} ${f2(tipY + 0.25 * flap)}`} stroke={STEEL} strokeWidth={w(1.5)} strokeLinecap="round" /></>}
        {/* engine: pylon, hot nozzle, cowl whose rear sleeve slides back for reverse */}
        <path d="M5.9 -2.7 L1.9 -2.9 L1.6 -2.2 L5.2 -2 Z" fill="#B9C4D6" {...line} strokeWidth={w(1.4)} /><path d="M2.6 -2.35 L1.2 -2.15 V-1.4 L2.6 -1.2 Z" fill={STEEL_D} {...line} strokeWidth={w(1.5)} /><path d="M1.3 -2 L0.4 -1.78 L1.3 -1.55 Z" fill="#59627A" {...line} strokeWidth={w(1.1)} />
        <path d="M2.9 -2.85 H5 V-0.72 H2.9 Z" fill="#3A4152" /><path d="M3.2 -2.6 V-0.95 M3.6 -2.65 V-0.9 M4 -2.7 V-0.85" stroke="#8E96A3" strokeWidth={w(0.8)} />
        <path d={`M${f2(2.35 - sleeve)} -2.5 Q${f2(3.3 - sleeve)} -2.94 ${f2(4.15 - sleeve)} -2.98 V-0.6 Q${f2(3.3 - sleeve)} -0.64 ${f2(2.35 - sleeve)} -1.06 Z`} fill={BLUE_D} {...line} strokeWidth={w(1.9)} />
        <path d="M4.15 -2.98 Q5.8 -3.02 6.9 -2.76 V-0.82 Q5.8 -0.56 4.15 -0.6 Z" fill={BLUE} {...line} strokeWidth={w(2.2)} /><path d="M4.5 -2.65 Q5.7 -2.7 6.5 -2.5" fill="none" stroke="#6FA3F7" strokeWidth={w(2)} strokeLinecap="round" />
        <ellipse cx="6.98" cy="-1.79" rx="0.44" ry="1.02" fill={STEEL} stroke={INK} strokeWidth={w(1.7)} />
        <g transform="translate(7.02 -1.79) scale(0.33 0.84)"><circle r="1" fill="#20242E" /><circle r="0.8" fill="none" stroke="#6B7488" strokeWidth="0.34" opacity={f2(0.25 + 0.55 * blur)} />{blur < 1 && <path d={range(12).map((i) => { const q = (fan.turn + i * 30) * RAD; return `M${f2(0.3 * Math.cos(q))} ${f2(0.3 * Math.sin(q))} L${f2(0.95 * Math.cos(q + 0.25))} ${f2(0.95 * Math.sin(q + 0.25))}`; }).join(" ")} stroke="#C3CBD6" strokeWidth="0.15" opacity={f2(1 - blur)} />}<circle r="0.3" fill="#8E96A3" /><path d={range(9).map((i) => { const q = (fan.turn + i * 38) * RAD; const r = 0.03 + i * 0.028; return `${i ? "L" : "M"}${f2(r * Math.cos(q))} ${f2(r * Math.sin(q))}`; }).join(" ")} fill="none" stroke={PAPER} strokeWidth="0.09" opacity={f2(1 - blur * 0.8)} /></g>
        {/* near wing, its winglet and the four spoiler plates */}
        <path d={`M5 -2.5 Q${f2(0.6)} ${f2(-2.78 - 0.18 * lift)} -4.3 ${f2(tipY)} L-6 ${f2(tipY + 0.06)} Q-4 ${f2(-2.75 - 0.2 * lift)} -2.8 -2.15 Q1.4 -1.62 5 -2.5 Z`} fill="#D3DBE8" {...line} strokeWidth={w(2.4)} /><path d={`M3.4 -2.5 Q0 -2.72 -4 ${f2(tipY + 0.08)}`} fill="none" stroke={PAPER} strokeWidth={w(1.5)} strokeLinecap="round" />
        <path d={`M-1.4 -2.05 l-2.1 0.32 l0.3 0.26 l2 -0.2 Z`} fill="#B9C4D6" {...line} strokeWidth={w(1.1)} />
        {spoiler > 0.2 && range(4).map((i) => <path key={i} opacity={f2(Math.min(1, spoiler / 16))} d={plate(0.08 + i * 0.19, 0.24 + i * 0.19, edge, [-1.15 * Math.cos(a), -1.15 * Math.sin(a)])} fill="#F2F5FA" {...line} strokeWidth={w(1.5)} />)}
        <path d={`M-4.2 ${f2(tipY + 0.1)} L-5.9 ${f2(tipY - 2.1)} H-6.9 L-6 ${f2(tipY + 0.1)} Z`} fill={BLUE} {...line} strokeWidth={w(1.9)} />
        {/* red body lamp: a soft pulse while the engines run */}
        {beacon > 0.01 && <><circle cx="3" cy="-6.05" r="0.9" fill="#FF5A5F" opacity={f2(beacon * 0.35)} /><circle cx="3" cy="-6.02" r="0.26" fill="#E5484D" stroke={INK} strokeWidth={w(0.6)} /></>}
        <circle cx="-17.5" cy="-5" r="0.2" fill="#FFF3C4" stroke={INK} strokeWidth={w(0.6)} />
        <Wheel x={15.4} y={-0.4 + noseLeg} r={0.4} turn={wheelTurn === null ? null : wheelTurn * 1.45} sw={w(1.4)} />
      </g>
      <Wheel x={0} y={-0.58} r={0.58} turn={wheelTurn} sw={w(1.8)} />
    </g>
  );
};

/* ---------------------------------------------------------------- vehicles and bags, 8 units per metre */
const Bag = ({ kind, t }: { kind: BagKind; t: number }) => {
  const s = { ...line, strokeWidth: 0.9 };
  if (kind === "guitar") return <g {...s}><path d="M-5.2 -0.2 Q-5.4 -4.2 -2.8 -4.2 Q-1.4 -4.2 -0.8 -3.5 Q0.4 -4 1.4 -2.9 L4.9 -2.7 Q5.3 -1.5 4.9 -0.4 L-0.6 -0.1 Z" fill="#7A4A2B" /><path d="M-4.2 -1 Q-4.4 -3.2 -2.8 -3.2 M2 -1.8 H4.2" fill="none" stroke="#B98354" strokeWidth="0.7" /><path d="M-2 -4.1 q0.9 -1.3 2 -0.4" fill="none" strokeWidth="0.7" /><path d="M-1 -1.2 h1 v0.9 h-1 Z" fill={YELLOW} strokeWidth="0.4" /></g>;
  if (kind === "pram") return <g {...s}><path d="M-3 -5.2 L2.6 -1.4 M2.4 -5 L-2.4 -1.4" strokeWidth="1" /><path d="M-3.1 -4.6 Q-3 -7 0 -7 V-4.6 Z" fill="#2FA3A3" /><path d="M-3.2 -4.6 H2.7 Q2.3 -2.6 0.4 -2.5 H-1.8 Q-3 -2.7 -3.2 -4.6 Z" fill="#59C3C3" /><path d="M2.6 -4.8 L3.6 -6.5" strokeWidth="1.1" />{[-2.5, 2.4].map((a) => <g key={a}><circle cx={a} cy="-1.2" r="1.15" fill={PAPER} strokeWidth="0.9" /><circle cx={a} cy="-1.2" r="0.25" fill={INK} stroke="none" /></g>)}</g>;
  if (kind === "pet") { const twitch = Math.max(0, Math.sin(t * 0.13)) ** 6 * 16 * Math.sin(t * 0.9); return <g {...s}><g transform={`rotate(${f3(twitch)} -0.6 -5)`}><path d="M-1.4 -5 Q-2.6 -8.8 -1.3 -9 Q-0.1 -8.8 -0.3 -5 Z" fill="#C9A27E" strokeWidth="0.7" /><path d="M-1.1 -5.4 Q-1.6 -7.8 -1.2 -8 Q-0.7 -7.8 -0.7 -5.4" fill="#F0C6B4" stroke="none" /></g><path d="M-3.6 -5.4 H3.6 V0 H-3.6 Z" fill="#E3B27C" /><path d="M-3.6 -5.4 H3.6 V-4.5 H-3.6 Z" fill="#C98D55" /><path d="M-2.2 -5.4 h2.2 v0.9 h-2.2 Z" fill="#4A2C18" stroke="none" />{range(6).map((i) => <circle key={i} cx={-2 + (i % 3) * 2} cy={-3.3 + Math.floor(i / 3) * 1.6} r="0.42" fill="#4A2C18" stroke="none" />)}</g>; }
  const [w, h, c, l, dk] = kind === "red" ? [7.4, 5.4, "#E5484D", "#FF9C9C", "#A8141A"] as const : [6.6, 7, BLUE, "#8FB8FF", BLUE_D] as const;
  return <g {...s}><path d={`M-1.3 ${-h} v-1.3 h2.6 v1.3`} fill="none" strokeWidth="0.9" /><rect x={-w / 2} y={-h} width={w} height={h - 0.4} rx="1" fill={c} /><path d={`M${-w / 2 + 0.5} -1.3 H${w / 2 - 0.5}`} stroke={dk} strokeWidth="0.9" /><path d={`M${-w / 2 + 1.7} ${-h + 0.9} V-1.2 M0 ${-h + 0.9} V-1.2 M${w / 2 - 1.7} ${-h + 0.9} V-1.2`} stroke={l} strokeWidth="0.55" /><circle cx={-w / 2 + 1.1} cy="-0.3" r="0.55" fill={INK} stroke="none" /><circle cx={w / 2 - 1.1} cy="-0.3" r="0.55" fill={INK} stroke="none" /><path d={`M${w / 2 - 1.2} ${-h + 0.4} l1.5 0.6 l-0.3 1.4 l-1.5 -0.6 Z`} fill={PAPER} strokeWidth="0.4" /></g>;
};

const Cart = ({ x, sink, turn, children }: { x: number; sink: number; turn: number; children?: React.ReactNode }) => {
  const L = CART_LENGTH;
  return (
    <g transform={`translate(${f2(x)} 0)`}>
      <path d={`M${L + 0.6} -3.4 H${L + 6}`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <g transform={`translate(0 ${f2(sink)})`}>
        <path d={`M1.4 ${DECK_Y - 13} H${L} V${DECK_Y} H1.4 Z`} fill="#4A5570" /><path d={`M${L - 6} ${DECK_Y - 13} H${L} V${DECK_Y} H${L - 6} Z`} fill="#3D4660" /><path d={`M3 ${DECK_Y - 11.6} H${L - 1}`} stroke="#5E6A88" strokeWidth="1.2" />
        {children}
        {/* side net, roof, posts, floor with driven rollers */}
        <path d={`${range(11).map((i) => `M${f2(1.6 + i * 2.7)} ${DECK_Y - 13} L${f2(Math.min(L, 1.6 + i * 2.7 + 4))} ${DECK_Y - 7} M${f2(1.6 + i * 2.7)} ${DECK_Y - 7} L${f2(Math.min(L, 1.6 + i * 2.7 + 4))} ${DECK_Y - 13}`).join(" ")} M1.6 ${DECK_Y - 7} H${L}`} stroke="#C3CBD6" strokeWidth="0.4" opacity="0.75" />
        <path d={`M1 ${DECK_Y - 13} V${DECK_Y} M${L} ${DECK_Y - 13} V${DECK_Y}`} stroke={INK} strokeWidth="1.9" /><path d={`M1 ${DECK_Y - 13} V${DECK_Y} M${L} ${DECK_Y - 13} V${DECK_Y}`} stroke={PAPER} strokeWidth="0.7" />
        <path d={`M-0.8 ${DECK_Y - 13} L1 ${DECK_Y - 15.4} H${L} L${L + 1.6} ${DECK_Y - 13} Z`} fill={PAPER} {...line} strokeWidth="1.4" /><path d={`M0.4 ${DECK_Y - 13.7} H${L + 0.6}`} stroke="#C3CBD6" strokeWidth="0.7" />
        <path d={`M-0.4 ${DECK_Y} H${L + 1} V${DECK_Y + 2.4} H-0.4 Z`} fill={YELLOW} {...line} strokeWidth="1.3" />{range(11).map((i) => <g key={i}><circle cx={1.6 + i * 2.65} cy={DECK_Y + 0.9} r="0.72" fill={PAPER} stroke={INK} strokeWidth="0.45" /><path d={`M${1.6 + i * 2.65} ${DECK_Y + 0.9} l${f2(0.6 * Math.cos(turn + i))} ${f2(0.6 * Math.sin(turn + i))}`} stroke={INK} strokeWidth="0.4" /></g>)}
      </g>
      {[5, L - 5].map((a) => <circle key={a} cx={a} cy="-1.7" r="2.2" fill={TYRE} stroke={INK} strokeWidth="1" />)}{[5, L - 5].map((a) => <g key={a} transform={`translate(${a} -1.7) rotate(${f3((x / 2.2 / RAD) % 360)})`}><circle r="1.1" fill={STEEL} /><path d="M-1 0 H1 M0 -1 V1" stroke={INK} strokeWidth="0.4" /></g>)}
    </g>
  );
};

const Tractor = ({ x, t }: { x: number; t: number }) => (
  <g transform={`translate(${f2(x)} 0)`} {...line} strokeWidth="1.5">
    <path d="M14 -9 L15.6 -17 H23.4 L25 -9" fill="#CFE6F7" fillOpacity="0.8" /><path d="M14 -17.8 H25 V-16.4 H14 Z" fill={PAPER} /><path d="M17 -8 q2 -4 1.6 -5" fill="none" strokeWidth="1.2" /><path d="M21.6 -11.4 l2 3" strokeWidth="1.3" />
    <path d="M0 -3 V-8 Q0 -9 1 -9 H25 Q27.6 -8.8 27.8 -6 V-3 Z" fill={PAPER} /><path d="M0 -5.6 H27.8 V-3.8 H0 Z" fill={YELLOW} strokeWidth="0.8" /><path d="M2.4 -8 h7 M2.4 -6.8 h7" strokeWidth="0.7" /><circle cx="26.6" cy="-7" r="0.9" fill="#FFF3C4" strokeWidth="0.6" />
    <circle cx="19.4" cy="-18.9" r="1.2" fill="#F08A24" strokeWidth="0.7" /><circle cx="19.4" cy="-18.9" r="2.4" fill="#F9B25E" stroke="none" opacity={f2(0.22 + 0.2 * Math.sin((t * Math.PI) / 20))} />
    {[5.6, 21.6].map((a) => <g key={a} transform={`translate(${a} -2.6) rotate(${f3((x / 2.8 / RAD) % 360)})`}><circle r="2.8" fill={TYRE} /><circle r="1.3" fill={STEEL} strokeWidth="0.6" /><path d="M-1.2 0 H1.2 M0 -1.2 V1.2" strokeWidth="0.4" /></g>)}
  </g>
);

const Loader = ({ t }: { t: number }) => {
  const x = loaderAt(t);
  const up = beltLift(t);
  const angle = 3 + (SLOPE / RAD - 3) * up; // flat while driving
  const len = 42;
  const a = angle * RAD;
  const [hx, hy] = [FOOT.x - len * Math.cos(a), FOOT.y - len * Math.sin(a)];
  const at = (s: number, off: number) => `${f2(hx + s * Math.cos(a) + off * Math.sin(a))} ${f2(hy + s * Math.sin(a) - off * Math.cos(a))}`;
  const way = beltWay(t);
    return (
    <g transform={`translate(${f2(x)} 0)`}>
      {/* rail, lifting ram, belt frame with the belt running around it */}
      <path d={`M${at(7, 0)} L${at(8, 7)} L${at(37, 7)} L${at(38, 0)} M${at(18, 0)} L${at(18, 7)} M${at(28, 0)} L${at(28, 7)}`} fill="none" {...line} strokeWidth="1.5" /><path d={`M${at(8, 7)} L${at(37, 7)}`} stroke={PAPER} strokeWidth="0.6" />
      <path d={`M108 -5 L${at(16, -2)}`} stroke={INK} strokeWidth="3" strokeLinecap="round" /><path d={`M108 -5 L${at(16, -2)}`} stroke={STEEL} strokeWidth="1.4" strokeLinecap="round" /><path d={`M115 -5 L${at(27, -2)}`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d={`M${at(-0.6, 0.2)} L${at(len + 0.4, 0.2)} L${at(len + 0.4, -2.8)} L${at(-0.6, -2.8)} Z`} fill={YELLOW} {...line} strokeWidth="1.4" /><path d={`M${at(0, 0)} L${at(len, 0)}`} stroke="#23262C" strokeWidth="1.7" strokeLinecap="round" />
      <path d={range(15).map((i) => { const s = mod(i * 2.8 + way, 42); return `M${at(s, -0.5)} L${at(s, 0.9)}`; }).join(" ")} stroke="#8E96A3" strokeWidth="0.7" strokeLinecap="round" />
      {[0, len].map((s) => { const [cx, cy] = at(s, -1.3).split(" "); return <g key={s} transform={`translate(${cx} ${cy}) rotate(${f3((way / 1.4 / RAD) % 360)})`}><circle r="1.5" fill={STEEL} stroke={INK} strokeWidth="0.8" /><path d="M-1 0 H1" stroke={INK} strokeWidth="0.5" /></g>; })}
      {/* low car with its cabin under the door */}
      <path d="M84 -3 V-7.4 H117.6 V-3 Z" fill={PAPER} {...line} strokeWidth="1.6" /><path d="M96 -5.8 H117.6 V-4.4 H96 Z" fill={BLUE} /><path d="M85 -7.4 L86.4 -15.4 H94.6 V-7.4 Z" fill={PAPER} {...line} strokeWidth="1.5" /><path d="M87 -9 L87.8 -14 H92.8 V-9 Z" fill="#A9CDEB" stroke={INK} strokeWidth="0.8" /><path d="M88.6 -9.6 L91 -13.4" stroke={PAPER} strokeWidth="1" /><path d="M98 -7.2 h7 v-2.4 h-7 Z M109 -7.4 v-1.4 h5 v1.4" fill={STEEL} stroke={INK} strokeWidth="0.8" /><circle cx="85" cy="-5.6" r="0.8" fill="#FFF3C4" stroke={INK} strokeWidth="0.5" />
      {[91, 111].map((c) => <g key={c} transform={`translate(${c} -2.7) rotate(${f3((x / 2.8 / RAD) % 360)})`}><circle r="2.8" fill={TYRE} stroke={INK} strokeWidth="1.2" /><circle r="1.3" fill={STEEL} /><path d="M-1.2 0 H1.2 M0 -1.2 V1.2" stroke={INK} strokeWidth="0.4" /></g>)}
    </g>
  );
};

const Cone = ({ x, y, tilt }: { x: number; y: number; tilt: number }) => <g transform={`translate(${f2(x)} ${y}) rotate(${f3(tilt)})`}><path d="M-2.6 0 H2.6 V-0.9 H-2.6 Z" fill="#E5684A" stroke={INK} strokeWidth="0.8" /><path d="M-1.7 -0.9 L-0.5 -6.6 H0.5 L1.7 -0.9 Z" fill="#E5684A" stroke={INK} strokeWidth="0.9" strokeLinejoin="round" /><path d="M-1.2 -3.2 H1.2 L0.9 -4.7 H-0.9 Z" fill={PAPER} /></g>;

/* ---------------------------------------------------------------- the land: 90 m from the camera, 9.5 m below its eye */
const [XM, YM] = [92, 150]; // where the main wheels stand in the picture
const D = 90;
const EYE = 112;
const depthY = (d: number, z = 0) => EYE + ((38 - 4 * z) * D) / d;
const smooth = (v: number, a: number, b: number) => { const p = Math.min(1, Math.max(0, (v - a) / (b - a))); return p * p * (3 - 2 * p); };
/** Things grow out of the ground at the right end of the land and sink into it at the left end, so nothing is cut. */
const Grow = ({ x, y, r = 4, children }: { x: number; y: number; r?: number; children: React.ReactNode }) => { const g = smooth(x, 9 + r, 22 + r) * (1 - smooth(x, 177 - r, 190 - r)); return g < 0.02 ? null : <g transform={`translate(${f2(x)} ${f2(y)}) scale(${f4(g)})`}>{children}</g>; };
const LAND = "M5 151 C4 143 13 138 26 134.6 C40 131 58 131.4 76 130 C100 128 122 130.4 146 130.2 C166 130 186 135 192.6 142 C198 149 195.6 160 187 166 C176 173.4 156 176 134 178.4 C110 181 84 178.6 60 177.6 C38 176.6 18 172 10 165 C5.4 160.6 5.2 156 5 151 Z";
const CLOUDS = [[54, 26, 1.05], [17, 76, 0.55], [128, 40, 1.3], [172, 78, 0.8]];
const Cloud = ({ x, y, s }: { x: number; y: number; s: number }) => <g transform={`translate(${f2(x)} ${y}) scale(${s})`}><path d="M-14 0 q-5 -1 -3 -4.4 q2 -3 6 -2 q2 -5.6 8 -4.6 q5 1 5.6 4.6 q5 -1.6 7 1.6 q1.6 4 -3 4.8 Z" fill="#FFFDF8" {...line} strokeWidth={2 / s} /><path d="M-14 -1.2 q9 1 20 0" stroke="#FFC9A3" strokeWidth="1.6" strokeLinecap="round" /></g>;

const Tower = ({ t }: { t: number }) => <g {...line} strokeWidth="1.6"><path d="M-5 0 L-3.4 -30 H3.4 L5 0 Z" fill="#E4E9F1" /><path d="M-2 -3 L-1.4 -28" stroke={PAPER} strokeWidth="1.6" /><path d="M-10 -39 H10 L7 -30 H-7 Z" fill="#33507E" /><path d="M-5 -39 l1.4 9 M5 -39 l-1.4 9" strokeWidth="0.9" /><path d="M-11 -39 H11 V-42 H-11 Z" fill="#E5484D" /><path d="M0 -42 V-48" /><path d={`M${f2(-4.4 * Math.cos(t * 0.09))} -46.4 H${f2(4.4 * Math.cos(t * 0.09))}`} strokeWidth="2.2" /></g>;
const Hangar = <g {...line} strokeWidth="1.5"><path d="M-19 0 V-10 Q0 -23 19 -10 V0 Z" fill="#CBD4E2" /><path d="M-13 0 V-9.4 H13 V0" fill="#8FA5C4" /><path d="M-4.4 0 V-9.4 M4.4 0 V-9.4" strokeWidth="0.9" /></g>;
const Terminal = <g {...line} strokeWidth="1.6"><path d="M-40 0 V-18 H42 V0 Z" fill="#8FC0E6" /><path d="M-39 -17.4 H41 V-12 H-39 Z" fill="#B9DDF5" stroke="none" />{range(13).map((i) => <path key={i} d={`M${-34 + i * 6.2} -18 V0`} strokeWidth="0.7" />)}<path d="M-40 -11.6 H42" strokeWidth="0.9" />{range(4).map((i) => <path key={i} d={`M${-31 + i * 19} -2 l5 -9 h3 l-5 9 Z`} fill="#D8EEFB" stroke="none" />)}<path d="M-45 -16.6 Q-28 -29 -6 -23 T26 -23.4 T47 -20 L45.6 -17 Q34 -20 22 -19.4 T-8 -19 T-44 -14.6 Z" fill={PAPER} /></g>;
const Tree = ({ n }: { n: number }) => (n % 3 ? <g {...line} strokeWidth="1.2"><path d="M0 0 V-4" strokeWidth="1.8" /><path d={`M0 ${-13 - 3 * rnd(n, 1)} L4.6 -3 H-4.6 Z`} fill="#4E9A72" /></g> : <g {...line} strokeWidth="1.2"><path d="M0 0 V-5" strokeWidth="1.8" /><path d="M-5 -6 q-2 -5 2.4 -6.4 q3 -3.6 6 0 q4 1.4 2 6 q-5 3 -10.4 0.4 Z" fill="#6DB57F" /></g>);

const World = ({ t, zoom }: { t: number; zoom: number }) => {
  const isLens = zoom > 1;
  const way = wayAt(t);
  const x = (s: number, d = D) => XM + ((s - way) * 4 * D) / d;
  const h = heightAt(t) * 4;
  const v = (wayAt(t + 0.5) - wayAt(t - 0.5)) / 0.58; // turn of the wheels per frame, radians
  const [from, to] = isLens ? [40, 200] : [-4, 204];
  /** Marks every `gap` metres at distance d that are in the picture now. */
  const row = (d: number, gap: number, off = 0, reachOut = 0) => { const k = (4 * D) / d; const n0 = Math.ceil(((from - XM - reachOut) / k + way - off) / gap); const n1 = Math.floor(((to - XM) / k + way - off) / gap); return range(Math.max(0, n1 - n0 + 1)).map((i) => ({ n: n0 + i, s: (n0 + i) * gap + off, x: x((n0 + i) * gap + off, d) })); };
  const strip = (d0: number, d1: number, s0: number, s1: number) => { const q = (s: number, d: number) => `${f2(Math.min(400, Math.max(-400, x(s, d))))} ${f2(depthY(d))}`; return `M${q(s0, d0)} L${q(s1, d0)} L${q(s1, d1)} L${q(s0, d1)} Z`; };
  const apron = STAND - 46; // concrete begins here, the runway marks end
  const running = 1 - ease(t, STOP + 6, STOP + 16);
  const fan = fanAt(t);
  const noseTouched = t - NOSE_DOWN;
  const lift = liftAt(t);
  // one puff for each wheel group: born at the touch, left behind at once, lying low
  const puff = (at: number, wx: number, size: number, seed: number) => { const p = t - at; if (p < 0 || p > 34) return null; const cx = wx + (wayAt(at) - way) * 4; const grow = 1 - Math.exp(-p / 7); const balls = range(7).map((i) => { const r = size * (0.1 + 0.13 * grow) * (0.75 + 0.5 * rnd(i, seed)); return { r, x: cx - size * 0.1 + (i / 6) * size * (0.45 + 0.65 * grow) - size * 0.3 * grow, y: YM - r * 0.72 - grow * size * 0.05 * (i % 3) }; }); return <g key={seed} opacity={f2(0.95 * smooth(p, 0, 7) * Math.max(0, 1 - p / 34) ** 0.7 * (isLens ? 1 : smooth(cx, 2, 34)))}>{balls.map((b, i) => <circle key={i} cx={f2(b.x)} cy={f2(b.y)} r={f2(b.r + 0.6)} fill="#66738D" />)}{balls.map((b, i) => <circle key={i} cx={f2(b.x)} cy={f2(b.y)} r={f2(b.r)} fill="#B4C1D6" />)}{balls.map((b, i) => <circle key={i} cx={f2(b.x + b.r * 0.12)} cy={f2(b.y - b.r * 0.22)} r={f2(b.r * 0.66)} fill="#DCE4EF" />)}</g>; };

  const ground = (
    <g>
      <path d="M-10 100 H210 V200 H-10 Z" fill="#8CBF74" />
      {[150, 128].map((d, j) => <path key={d} d={row(d, 34 + j * 7, j * 17, 60).filter(({ s }) => s < apron - 12).map(({ n, x: a }) => `M${f2(a)} ${f2(depthY(d))} h${f2(16 + 14 * rnd(n, j))}`).join(" ")} stroke="#7AAD63" strokeWidth={f2(1.2 + j * 0.5)} strokeLinecap="round" />)}
      {/* runway: side lines, rubber of all the landings before, centre line, touch-down marks */}
      <path d={strip(112.5, 67.5, -900, apron)} fill="#8A92A1" /><path d={`M${f2(Math.max(-20, x(-900)))} ${f2(depthY(112.5))} H${f2(Math.min(220, x(apron, 112.5)))} M-20 ${f2(depthY(67.5))} H${f2(Math.max(-20, Math.min(220, x(apron, 67.5))))}`} stroke={INK} strokeWidth="1.1" /><path d={`M-20 ${f2(depthY(110))} H${f2(Math.max(-20, Math.min(220, x(apron, 110))))} M-20 ${f2(depthY(69))} H${f2(Math.max(-20, Math.min(220, x(apron, 69))))}`} stroke={PAPER} strokeWidth="1" />
      {[[97, -120, 90], [93.6, -60, 130], [86.4, -100, 110], [84, -40, 150]].map(([d, a, b]) => <path key={d} d={strip(d, d - 1.7, a, b)} fill="#5B6270" opacity="0.6" />)}
      {row(D, 50, 14, 120).filter(({ s }) => s + 30 < apron).map(({ n, x: a }) => <path key={n} d={`M${f2(a)} ${YM - 0.6} h120 v1.3 h-120 Z`} fill={PAPER} />)}
      {[[-150, 50, 3.4], [-300, 22, 2], [0, 22, 2], [150, 22, 1.2]].flatMap(([s, len, width]) => [1, -1].map((side) => <path key={`${s}${side}`} d={strip(D + side * 9 + width, D + side * 9 - width, s, s + len)} fill={PAPER} />))}
      {t > TOUCH && <path d={strip(D - 0.9, D - 2.1, 0, Math.min(3.2, way))} fill="#23262C" opacity="0.75" />}
      {/* concrete of the stand: slabs, oil, lead-in line, hatched zone */}
      <path d={strip(400, 40, apron, apron + 200)} fill="#C9CFD8" /><path d={`M${f2(x(apron, 400))} ${f2(depthY(400))} L${f2(x(apron, 40))} ${f2(depthY(40))}`} stroke={INK} strokeWidth="1.1" />
      {x(apron, 60) < 210 && <g><path d={`${row(D, 14, STAND % 14, 200).filter(({ s }) => s > apron).map(({ s }) => `M${f2(x(s, 180))} ${f2(depthY(180))} L${f2(x(s, 48))} ${f2(depthY(48))}`).join(" ")} ${[132, 74].map((d) => `M${f2(Math.max(-20, x(apron, d)))} ${f2(depthY(d))} H210`).join(" ")}`} stroke="#AEB6C2" strokeWidth="0.8" />{range(9).map((i) => <ellipse key={i} cx={f2(x(STAND - 24 + i * 6.3, [84, 70, 62][i % 3]))} cy={f2(depthY([84, 70, 62][i % 3]))} rx={f2(2 + 2.4 * rnd(i, 2))} ry={f2(0.5 + 0.4 * rnd(i, 3))} fill="#A3ABB8" opacity="0.8" />)}<path d={strip(D + 1.6, D - 1.6, apron, STAND + 16)} fill={YELLOW} /><path d={strip(D + 7, D - 8, STAND + 15.2, STAND + 16)} fill={YELLOW} /><path d={`${strip(72, 63, STAND - 15, STAND + 19)} ${range(8).map((i) => `M${f2(x(STAND - 15 + i * 4.25, 63))} ${f2(depthY(63))} L${f2(x(STAND - 11.5 + i * 4.25, 72))} ${f2(depthY(72))}`).join(" ")}`} fill="none" stroke="#E5684A" strokeWidth="0.9" /></g>}
      {/* near grass */}
      {[54, 50].map((d, j) => <path key={d} d={row(d, 11 + j * 3, j * 5, 40).filter(({ s }) => s < apron - 4).map(({ n, x: a }) => `M${f2(a)} ${f2(depthY(d))} h${f2(12 + 14 * rnd(n, j + 9))}`).join(" ")} stroke={j ? "#9CCB84" : "#78AB61"} strokeWidth="1.7" strokeLinecap="round" />)}
      {/* shadow: the low sun is behind, so it runs ahead of the aircraft and closes up while it sinks */}
      <g fill="#3E4656" opacity="0.42"><ellipse cx={f2(XM + 6 + h * 1.4)} cy={YM + 3.4} rx={f2(74 - h * 0.6)} ry="2.7" /><path d={`M${f2(XM + 20 + h * 1.4)} ${YM + 3} L${f2(XM - 14 + h * 1.4)} ${YM + 10} h-9 L${f2(XM - 14 + h * 1.4)} ${YM + 3} Z`} /></g><ellipse cx={f2(XM + h * 1.4)} cy={f2(YM + 0.6 + h * 0.12)} rx={f2(3.6 + h * 0.2)} ry="0.9" fill="#23262C" opacity={f2(0.75 - h * 0.03)} />
    </g>
  );

  // --- the stand comes with the ground; its things are measured in 8 units per metre
  const off = (STAND - way) * 8;
  const at8 = (a: number) => XM + (a + off) / 2;
  const train = trainAt(t);
  const slack = cartSlack(t);
  const cartX = CART_X + train + slack;
  const sink = cartSink(t);
  const chock = chockAt(t);
  const bags = BAGS.map((bag, i) => ({ ...bag, i, at: bagAt(i, t) }));
  const put = (b: (typeof bags)[number], dx: number) => <g key={b.i} transform={`translate(${f2(b.at.x + dx)} ${f2(b.at.y + (b.row === 0 && b.at.inCart ? -0.9 : 0))}) rotate(${f3(b.at.tilt)})`}><Bag kind={b.kind} t={t} /></g>;
  const wind = (a: number) => { const near = Math.max(0, 1 - Math.abs(-off - 40 - a) / 50); return running * near * (5 + 1.5 * Math.sin(t * 0.2)); }; // jet wind leans on the cones
  const sparrow = ease(t, LAST_BAG + 6, LAST_BAG + 34);
  const hop = Math.max(0, Math.sin((t - LAST_BAG) * 0.11)) ** 10;
  const plane = (
    <g>
      {range(3).map((i) => <path key={i} d={`M${XM - 2} ${f2(YM - 6.4 - h - i * 1.7)} ${range(9).map((j) => `L${XM - 8 - j * 5} ${f2(YM - 6.4 - h - i * 1.7 - j * 0.2 + Math.sin(j * 1.1 + t * 0.3 + i * 1.7) * (0.25 + j * 0.09))}`).join(" ")}`} fill="none" stroke="#A9B8D0" strokeWidth="0.8" strokeLinecap="round" opacity={f2(0.6 * Math.min(1 - sleeveAt(t) * (1 - ease(t, STOP - 40, STOP - 20)), Math.max(running, fan.speed / 300)))} />)}
      <g transform={`translate(${XM} ${f2(YM - h)}) scale(4)`}><Aircraft k={4 * zoom} pitch={nodAt(t)} leg={legAt(t)} noseLeg={noseTouched < 0 ? 0.25 : 0.25 * Math.exp(-noseTouched / 4)} lift={lift} flap={1 - ease(t, STOP - 46, STOP + 10)} spoiler={spoilerAt(t) * (1 - ease(t, STOP - 40, STOP - 24))} sleeve={0.9 * sleeveAt(t) * (1 - ease(t, STOP - 52, STOP - 34))} fan={fan} wheelTurn={t < TOUCH ? 0.4 : v > 0.6 ? null : way / 0.58} door={doorAt(t)} beacon={running * (0.5 + 0.5 * Math.sin((t * Math.PI) / 15))} /></g>
    </g>
  );

  return (
    <g>
      {isLens ? ground : <><path d={LAND} transform="translate(0 8)" fill="#8A5F42" {...line} strokeWidth="3" /><path d="M22 176 q3 3 7 2 M60 184 q5 2 9 0 M104 186 q4 2 9 0.4 M146 182 q5 0.6 8 -1.4 M176 174 q3 -1 5 -3" fill="none" stroke="#B98A62" strokeWidth="1.8" strokeLinecap="round" /><Own.g clipPath="url(#airport-land)">{ground}</Own.g><path d={LAND} fill="none" {...line} strokeWidth="3" /></>}
      {/* far side: trees, hangar, tower, wind sock, slope lamps, the terminal */}
      {row(182, 27, 5).filter(({ s }) => (s < 30 || s > 96) && s < STAND - 38).map(({ n, x: a }) => <Grow key={n} x={a} y={depthY(178)} r={14}><Tree n={n} /></Grow>)}
      <Grow x={x(52, 180)} y={depthY(176)} r={18}>{Hangar}</Grow><Grow x={x(84, 180)} y={depthY(176)} r={6}><Tower t={t} /></Grow><Grow x={x(STAND - 21, 180)} y={depthY(172)} r={6}><Tower t={t} /></Grow>
      {(() => { const g = smooth(t, STOP - 40, STOP - 4); return g > 0.02 ? <g transform={`translate(${f2(Math.min(146, x(STAND + 22, 180)))} ${f2(depthY(172))}) scale(${f4(g * 0.92)})`}>{Terminal}</g> : null; })()}
      <Grow x={x(24, 132)} y={depthY(132)} r={12}><g><path d="M0 0 V-15" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />{range(4).map((i) => { const wave = (k: number) => Math.sin(t * 0.18 - k * 0.9) * 0.4 * k; return <path key={i} d={`M${f2(-i * 3.6)} ${f2(-15 + i * 0.5 + wave(i))} v${f2(5 - i * 0.7)} L${f2(-(i + 1) * 3.6)} ${f2(-10.6 - i * 0.2 + wave(i + 1))} v${f2(-4.3 + i * 0.7)} Z`} fill={i % 2 ? PAPER : "#E5684A"} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />; })}</g></Grow>
      {range(4).map((i) => <Grow key={i} x={x(-150, 118 + i * 6) + i * 4} y={depthY(118 + i * 6)}><path d="M-2.2 0 V-3.4 H2.2 V0 Z" fill="#59627A" stroke={INK} strokeWidth="0.8" /><circle cx="0" cy="-1.9" r="1.3" fill={i < 2 ? "#E5484D" : "#FFFBEA"} stroke={INK} strokeWidth="0.5" /></Grow>)}
      {row(118, 60, 20).filter(({ s }) => s < apron).map(({ n, x: a }) => <Grow key={n} x={a} y={depthY(118)}><circle cy="-1.6" r="2.4" fill="#FFE08A" opacity="0.6" /><circle cy="-1.6" r="1.1" fill="#FFF6DC" stroke={INK} strokeWidth="0.6" /></Grow>)}
      {plane}
      {puff(TOUCH + 1, XM - 4, 22, 2)}{puff(TOUCH, XM - 1, 26, 1)}{puff(NOSE_DOWN, XM + 61, 13, 3)}
      {/* reversers blow dust and spray forward */}
      {(() => { const on = Math.min(1, Math.max(0, (t - TOUCH - 16) / 12)) * (1 - ease(t, STOP - 60, STOP - 40)); return on > 0.02 ? range(16).map((i) => { const k = mod(t + i * 5.3, 32) / 32; const a = (18 + 34 * rnd(i, 6)) * RAD; const r = 9 + k * 24; return <circle key={i} cx={f2(XM + 19 + Math.cos(a) * r - k * k * 17)} cy={f2(Math.min(YM - 0.8, YM - 6 + Math.sin(a) * r * (i % 2 ? 0.4 : -0.36)))} r={f2(1.2 + k * 3)} fill="#E8EEF6" stroke="#93A3BC" strokeWidth="0.5" opacity={f2(0.8 * on * Math.sin(Math.PI * k))} />; }) : null; })()}

      {off < 330 && <g transform={`translate(${f2(XM + off / 2)} ${YM}) scale(0.5)`}>
        <Lift g={smooth(at8(-72), 12, 26) * (1 - smooth(at8(-72), 172, 186))} x={-72} y={3}><Cone x={-72} y={3} tilt={wind(-72)} /></Lift><Lift g={1 - smooth(at8(24), 172, 186)} x={24} y={9}><Cone x={24} y={9} tilt={wind(24)} /></Lift>
        {/* water drips from the cold wing */}
        {t > STOP + 8 && [0, 1].map((i) => { const q = mod(t + i * 37, 74); const y = -16 + 0.09 * q * q; return y < 0.6 ? <path key={i} d={`M${-14 + i * 20} ${f2(y - 1.6)} q1.2 1.8 0 2.6 q-1.2 -0.8 0 -2.6 Z`} fill="#8CC4EE" stroke={INK} strokeWidth="0.4" /> : <ellipse key={i} cx={-14 + i * 20} cy="1" rx={f2(Math.min(5, 1 + (q - 13.6) * 0.3))} ry="0.7" fill="none" stroke="#7FA6C8" strokeWidth="0.5" opacity={f2(Math.max(0, 1 - (q - 13.6) / 22))} />; })}
        {/* a rope pulls the chocks to the nose wheel */}
        {chock > 0 && (() => { const a = 123.2; const c = 60 * (1 - chock); return <g {...line} opacity={f2(Math.min(1, chock * 8))}><path d={`M${f2(a - 6 - c)} -1.2 H${f2(a - 30 - c)}`} stroke="#59627A" strokeWidth="0.8" /><path d={`M${f2(a - 4.1 - c)} 0.6 h-4.4 l0.6 -1.6 l3 -1.6 Z`} fill={YELLOW} strokeWidth="0.9" /><path d={`M${f2(a + 4.1 + c * 0.6)} 0.6 h4.4 l-0.6 -1.6 l-3 -1.6 Z`} fill={YELLOW} strokeWidth="0.9" /></g>; })()}
        {/* loader, bags on their way, baggage train in the near lane */}
        <Lift g={1 - smooth(at8(160), 176, 200)} x={160} y={0}><Loader t={t} /></Lift>
        {doorAt(t) > 8 && <Own.g clipPath="url(#airport-hold)">{bags.filter((b) => !b.at.inCart && (b.at.x > 98 || doorAt(t) > 88 || b.at.x - b.w / 2 > 83)).reverse().map((b) => put(b, 0))}</Own.g>}
        <Lift g={1 - smooth(at8(-115), 160, 186)} x={cartX + 32} y={0}><Tractor x={CART_X + CART_LENGTH + 6.4 + train} t={t} /><Cart x={cartX} sink={sink} turn={-beltWay(t) * 0.7}>{[0, 1].flatMap((r) => bags.filter((b) => b.at.inCart && b.row === r).map((b) => put(b, -cartX)))}</Cart></Lift>
        {/* a sparrow comes down on the roof of the cart */}
        {sparrow > 0 && (() => { const sx = cartX + 7 + (1 - sparrow) * 46; const sy = DECK_Y - 15.4 + sink - (1 - sparrow) * 30 - hop * 1.6; const flap = sparrow < 0.985; const beat = Math.sin(t * 0.6); return <g transform={`translate(${f2(sx)} ${f2(sy)}) scale(-1.7 1.7)`} {...line} strokeWidth="0.55"><path d="M-0.4 -0.1 v-1 M0.6 -0.1 v-1" /><path d="M-3.8 -1.6 L-1.4 -2.7 Q0 -4 1.4 -3.8 Q2.6 -5 3.4 -4 L4.2 -3.6 L3.3 -3.2 Q2.8 -1 0.6 -0.9 Q-1 -0.8 -1.6 -1.5 Z" fill="#B98354" /><path d="M1.2 -1.2 Q2.6 -1.6 3 -3 Q2 -3.2 1.6 -2.6 Z" fill="#F4E3C3" stroke="none" /><path d={flap ? `M0.8 -3 L-1.4 ${f2(-3 - 3.6 * beat)} L-1.8 -2.2 Z` : "M0.9 -2.9 L-2 -1.7 L-0.4 -1.5 Z"} fill="#7A4A2B" /><circle cx="2.7" cy="-3.8" r="0.28" fill={INK} stroke="none" /></g>; })()}
      </g>}
    </g>
  );
};
/** Scales a thing of the stand out of the ground around its foot. */
const Lift = ({ g, x, y, children }: { g: number; x: number; y: number; children: React.ReactNode }) => (g < 0.02 ? null : <g transform={g > 0.99 ? undefined : `translate(${f2(x)} ${y}) scale(${f4(g)}) translate(${f2(-x)} ${-y})`}>{children}</g>);

const LENS = { x: 133, y: 53, r: 42 };
/** The lens grows softly and swings a little over its size. */
const openLens = (t: number, a: number) => smooth(t, a, a + 24);
/** Round magnifier: first the main wheels at the touch, later the hold, the belt and the cart. */
const Magnifier = ({ t }: { t: number }) => {
  const open = t < STOP ? openLens(t, TOUCH - 62) * (1 - smooth(t, TOUCH + 44, TOUCH + 64)) : openLens(t, STOP + 26);
  if (open < 0.02) return null;
  const isWheel = t < STOP;
  const zoom = isWheel ? 2.9 : 3;
  const [tx, ty] = isWheel ? [XM - 1, YM - 6.6 - heightAt(t) * 4 * 0.45] : [reach(t, [STOP + 122, STOP + 146], [144.6, 164.5]), reach(t, [STOP + 122, STOP + 146], [142, 143.4])];
  const spot = LENS.r / zoom;
  const [dx, dy] = [LENS.x - tx, LENS.y - ty];
  const n = Math.hypot(dx, dy);
  const lead = `M${f2(tx + (dx / n) * spot * Math.min(1, open))} ${f2(ty + (dy / n) * spot * Math.min(1, open))} L${f2(LENS.x - (dx / n) * LENS.r * open)} ${f2(LENS.y - (dy / n) * LENS.r * open)}`;
  return (
    <g>
      <circle cx={f2(tx)} cy={f2(ty)} r={f2(spot * Math.min(1, open))} fill="none" stroke={PAPER} strokeWidth="3.6" opacity="0.9" /><path d={lead} stroke={PAPER} strokeWidth="3.6" opacity="0.9" /><circle cx={f2(tx)} cy={f2(ty)} r={f2(spot * Math.min(1, open))} fill="none" stroke={INK} strokeWidth="1.5" /><path d={lead} stroke={INK} strokeWidth="1.5" />
      <g transform={`translate(${LENS.x} ${LENS.y}) scale(${f4(open)})`}>
        <Own.g clipPath="url(#airport-lens)"><circle r={LENS.r} fill="#CFE6F7" /><g transform={`scale(${zoom}) translate(${f2(-tx)} ${f2(-ty)})`}><World t={t} zoom={zoom} /></g><path d={`M-33 -14 A36 36 0 0 1 -14 -33`} fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" opacity="0.75" /></Own.g>
        <circle r={LENS.r} fill="none" stroke={INK} strokeWidth="7" /><circle r={LENS.r} fill="none" stroke={YELLOW} strokeWidth="2.6" />
      </g>
    </g>
  );
};

/** The landing is filmed in slow motion, so that the eye can follow the runway; on the stand the film picks up again. */
const filmAt = (time: number) => 54 + 0.65 * time + 7 * Math.log(1 + Math.exp((time - 200) / 20));

export const AirportObject: Draw = ({ t: time }) => { const t = filmAt(time); return (
  <g opacity={ease(time, 0, 5)}>
    <defs>
      <Own.clipPath id="airport-land"><path d={LAND} /></Own.clipPath>
      <Own.clipPath id="airport-lens"><circle r={LENS.r} /></Own.clipPath>
      <Own.clipPath id="airport-hold"><path d="M83.6 -60 H400 V60 H83.6 Z" /></Own.clipPath>
    </defs>
    {/* rising sun and clouds float free */}
    <g transform={`translate(27 ${f2(44 - 6 * ease(t, 0, 500))})`}><g transform={`rotate(${f3(t * 0.12)})`}>{range(10).map((i) => <path key={i} d="M0 -14.5 V-18.5" stroke={YELLOW} strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 36})`} />)}</g><circle r="10.4" fill="#FFD23F" {...line} strokeWidth="2.6" /><path d="M-5.6 -3 A6.6 6.6 0 0 1 -1 -6.4" fill="none" stroke="#FFF3C4" strokeWidth="2" strokeLinecap="round" /></g>
    {CLOUDS.map(([x, y, s], i) => <Cloud key={i} x={x + 4 * Math.sin(t * 0.006 + i * 1.8)} y={y} s={s} />)}
    <World t={t} zoom={1} />
    <Magnifier t={t} />
  </g>
); };
