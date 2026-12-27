import { BEGIN, GAUGE, GRIP_X, LINE_SPEED, LOOP, OPEN_AT, R, ROLLER_XS, ROPE_Y, STAY, TILT, TOWER_X, TYRES, TYRE_R, WHEEL_TURN, WHEEL_X, agesAt, doorAt, groundAt, leverAt, lineX, loadsAt, mod, placeAt, railAt, ropeAt, slipAt, slipLeft, soft, speedAt, swingAt, tickAt } from "./cableCarMotion";
import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * Valley station of a gondola lift, cut open. A cabin lets go of the running rope, is braked by a row of tyres, creeps
 * round the flat rope wheel with open doors, is sped up again and grips the rope. The whole
 * station stands free on its own piece of mountain meadow; the line climbs over a tower into a cloud, and there the cabins
 * come from and go to. Round windows show the grip from the side and cut through.
 */
const CAR = "#D8432F";
const CAR_D = "#A92F20";
const STEEL = "#C3CBD6";
const STEEL_D = "#7C8796";
const IRON = "#46505F";
const TYRE = "#2A2D33";
const SHELL = "#EDF0F2";
const SHELL_D = "#9FB0BC";
const SPRING = "#8B939C";
const LAMP_ON = "#35D07F";
const HAZARD = "#FFC53D";
const MOVING = "#3E7BD6"; // parts of the grip that move when it opens
const MOVING_L = "#9CC1F7";
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
const RAD = Math.PI / 180;
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };

/** A fir with four tiers, foot at (x, y). */
const fir = (x: number, y: number, h: number) => { const w = h * 0.24; const p = (dx: number, k: number) => `${f2(x + dx * w)} ${f2(y - h * k)}`; return `M${p(0, 1)} L${p(0.42, 0.74)} L${p(0.2, 0.75)} L${p(0.68, 0.5)} L${p(0.34, 0.51)} L${p(0.86, 0.27)} L${p(0.46, 0.28)} L${p(1, 0.06)} L${p(0.12, 0.08)} L${p(0.12, 0)} L${p(-0.12, 0)} L${p(-0.12, 0.08)} L${p(-1, 0.06)} L${p(-0.46, 0.28)} L${p(-0.86, 0.27)} L${p(-0.34, 0.51)} L${p(-0.68, 0.5)} L${p(-0.2, 0.75)} L${p(-0.42, 0.74)} Z`; };
/** Firs behind the line and at the right end of the meadow. */
const BACK_FIRS = [[182, 150, 50], [196, 153, 66], [232, 151, 62], [246, 148, 48]].map(([x, y, h]) => fir(x, y, h)).join(" ");
const FRONT_FIRS = [[250, 176, 42], [262, 170, 32]].map(([x, y, h]) => fir(x, y, h)).join(" ");
const MEADOW = "M-8 164 Q-11 150 6 146 H168 Q190 150 214 146 Q246 138 262 142 Q278 148 274 166 Q271 184 246 187 Q214 194 176 190 Q130 196 86 191 Q40 196 8 190 Q-6 186 -8 164 Z";
/** The cloud at the upper end: wide enough to hide a cabin whole. */
const CLOUD = "M242 106 C229 108 226 91 238 88 C231 73 246 62 256 68 C260 51 283 52 284 67 C297 65 301 82 291 87 C299 95 290 109 279 105 C273 114 258 114 254 107 C250 111 244 111 242 106 Z";
const [VIEW_X, VIEW_Y, SEEN] = [140.5, 54, 0.616]; // place and size of the station in the picture
const HIDDEN_X = 260; // here a cabin is behind the cloud

/* ------------------------------------------------------------------ the grip, large */
const spring = (x: number, top: number, bottom: number) => <g key={x}><path d={`M${x - 6} ${f2(top)} H${x + 6} V${bottom} H${x - 6} Z`} fill={INK} />{range(5).map((i) => { const pitch = (bottom - top) / 5; const y = bottom - pitch * (i + 0.5); const fat = Math.min(pitch - 0.7, 2.7); return <g key={i}><path d={`M${x - 5.2} ${f2(y + 0.45)} L${x + 5.2} ${f2(y - 0.45)}`} stroke={SPRING} strokeWidth={f2(fat)} strokeLinecap="round" /><path d={`M${x - 4} ${f2(y - 0.1)} l4.4 -0.4`} stroke={PAPER} strokeWidth="0.8" strokeLinecap="round" opacity="0.8" /></g>; })}</g>;

/** Seen from the side of the rope, five times the size of the station. Rope axis at y 10. */
const GripSide = ({ a, leaving }: { a: number; leaving: boolean }) => {
  const press = leverAt(a);
  const gx = placeAt(a).x;
  const at = (x: number) => (x - gx) * 5; // a fixed place of the station, seen from the grip
  const run = leaving ? -slipLeft(a) : -slipAt(a);
  const speed = speedAt(a);
  const past = (LINE_SPEED - speed) * 5; // rope past the jaw, per frame
  const strands = 1 - 0.88 * soft((past - 2.4) / 3);
  const stripY = (x: number) => -30.4 + 7.5 * (x <= GRIP_X ? 1 : soft((GRIP_X + 8 * LINE_SPEED - x) / (8 * LINE_SPEED)));
  const strip = range(15).map((i) => GRIP_X + 13.4 - i).map((x) => `L${f2(at(x))} ${f2(stripY(x))}`).join(" ");
  const top = -21 + 4 * press;
  const still = 0.55 - 0.4 * soft(speed / 0.8);
  return (
    <g>
      <rect x="-40" y="-40" width="80" height="80" fill="#D5E6F5" />
      <path d="M-40 -40 H40 V-36 H-40 Z" fill="#9DB4C9" />
      {/* running rail behind the rope, and the strip that presses the lever: both stand still, so they pass by */}
      <path d={`M-60 3 H${f2(Math.min(60, at(173)))} l3 1.6 v2.6 H-60 Z`} fill={STEEL_D} {...line} strokeWidth="1.3" /><path d={range(9).map((i) => `M${f2(mod(at(0) + i * 20, 180) - 90)} 5 h2`).join(" ")} stroke={PAPER} strokeWidth="1.4" opacity={at(173) > 60 ? f2(still) : 0} />
      <path d={`M${f2(at(GRIP_X + 13.4))} -46 ${strip} L-60 -22.9 V-46 Z`} fill={HAZARD} {...line} strokeWidth="1.5" /><path d={`M${f2(at(GRIP_X + 13.4))} -46 ${strip} L-60 -22.9`} fill="none" stroke={STEEL} strokeWidth="2.2" /><path d={`M${f2(at(GRIP_X + 13.4))} -46 ${strip} L-60 -22.9`} fill="none" stroke={INK} strokeWidth="0.7" />
      <path d="M-4.6 14 L-3.6 44 H3.6 L4.6 14 Z" fill={STEEL} {...line} strokeWidth="1.8" />
      {/* the rope: six strands; at high speed only a blur with a few worn marks is seen */}
      <path d="M-44 10 H44" stroke={INK} strokeWidth="7.4" /><path d="M-44 10 H44" stroke="#D7DDE5" strokeWidth="5" /><path d={range(9).map((i) => `M${f2(-60 + i * 15 + mod(run * 5, 15))} 12.6 l5 -5.2 M${f2(-52.5 + i * 15 + mod(run * 5, 15))} 12.6 l5 -5.2`).join(" ")} fill="none" stroke="#6C7685" strokeWidth="1.5" opacity={f2(strands)} /><path d="M-44 12 H44" stroke="#8D97A5" strokeWidth="1.2" opacity="0.7" /><path d={range(4).map((i) => `M${f2(-80 + i * 45 + mod(run * 5, 45))} 10.4 h${f2(4 + past * 1.4)}`).join(" ")} stroke="#5B6472" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
      <g transform={`translate(0 ${f2(-1.5 * railAt(a))})`}>
        {/* running rollers, black slopes for the tower rollers, ribbed plate */}
        {[-20, 20].map((x) => <g key={x} transform={`translate(${x} -1.5)`}><circle r="6" fill={SHELL} {...line} strokeWidth="1.5" /><g transform={`rotate(${f3(((leaving ? gx : -gx) * 5 / 6) / RAD)})`}><circle r="2.4" fill={STEEL_D} stroke={INK} strokeWidth="0.8" /><path d="M0 -3 V-4.8" stroke={SHELL_D} strokeWidth="1.4" /></g></g>)}
        <path d="M-41 9.6 L-12 3.4 H12 L41 9.6 L40 7.4 L13 0.6 H-13 L-40 7.4 Z" fill={TYRE} {...line} strokeWidth="1.6" /><path d="M-34 6 L-13 1.8 M13 1.8 L34 6" stroke="#6B7280" strokeWidth="0.9" />
        <path d="M-27 -2 L-22 -6.4 H22 L27 -2 L20 0.4 H-20 Z" fill={TYRE} {...line} strokeWidth="1.5" /><path d={range(14).map((i) => `M${-19.5 + i * 3} -5.4 v3.4`).join(" ")} stroke="#6B7280" strokeWidth="0.8" />
        {/* springs, lever with its roller */}
        {spring(-10, top + 1.4, -6.4)}{spring(10, top + 1.4, -6.4)}
        <path d={`M-4 -1 L-3.4 ${f2(-25 + 7.5 * press)} H3.4 L4 -1 Z`} fill={MOVING} {...line} strokeWidth="1.5" /><path d={`M-1.6 -3 L-1.4 ${f2(-20 + 7.5 * press)}`} stroke={MOVING_L} strokeWidth="1.1" strokeLinecap="round" />
        <path d={`M-16.5 ${f2(top - 2)} H16.5 V${f2(top + 1.4)} H-16.5 Z`} fill={MOVING} {...line} strokeWidth="1.4" />
        <g transform={`translate(0 ${f2(-25 + 7.5 * press)})`}><circle r="5" fill={SHELL} {...line} strokeWidth="1.5" /><circle r="1.6" fill={STEEL_D} stroke={INK} strokeWidth="0.8" /></g>
        {/* jaw: the front cheek swings down and lets the rope run */}
        <path d="M-10.6 3 Q0 0.6 10.6 3 V8 H-10.6 Z" fill={STEEL_D} {...line} strokeWidth="1.5" />
        <g transform={`translate(0 ${f2(6.4 * press)})`}><path d="M-10.6 7 H10.6 V12.6 Q10.6 15 8 15 H-8 Q-10.6 15 -10.6 12.6 Z" fill={MOVING} {...line} strokeWidth="1.6" /><path d="M-8.4 9 H8.4" stroke={MOVING_L} strokeWidth="1.1" strokeLinecap="round" /><circle cx="-6" cy="12" r="0.9" fill={INK} /><circle cx="6" cy="12" r="0.9" fill={INK} /></g>
      </g>
    </g>
  );
};

/** Cut through, looking along the rope: a clothes peg. Pressing the lever down opens the left jaw. */
const GripCut = ({ a }: { a: number }) => {
  const press = leverAt(a);
  const turn = 30 * press;
  const tipAt = (r: number, deg: number) => [Math.cos((deg - 30 + turn) * RAD) * r, Math.sin((deg - 30 + turn) * RAD) * r - 6];
  const [sx, sy] = tipAt(7.4, 0);
  const [rx, ry] = tipAt(14.6, 0);
  const foot = 5.4;
  return (
    <g>
      <rect x="-24" y="-24" width="48" height="48" fill="#F3E3C6" />
      <g transform={`translate(-1.6 ${f2(1 - 1 * railAt(a))})`}>
        <path d="M3 -1 L4 5.6 H13.6 V8.4 H8.6 L7 13 Q13 14 13.6 26 H8.6 Q8 17 2 16 L3.4 9 Q5.4 5 2.4 2 Z" fill={STEEL_D} {...line} strokeWidth="1.5" />
        {/* spring between lever and body, 25 % shorter when pressed */}
        {range(5).map((i) => { const k = i / 4; const [x, y] = [8.6 + (sx + 0.6 - 8.6) * k, foot + (sy + 2.4 - foot) * k]; return <g key={i}><path d={`M${f2(x - 2.7)} ${f2(y + 0.4)} L${f2(x + 2.7)} ${f2(y - 0.4)}`} {...line} strokeWidth="2.7" /><path d={`M${f2(x - 2.7)} ${f2(y + 0.4)} L${f2(x + 2.7)} ${f2(y - 0.4)}`} stroke="#E8ECF1" strokeWidth="1.3" strokeLinecap="round" /></g>; })}
        <g transform={`translate(0 -6) rotate(${f3(turn)})`}>
          <path d="M-2.4 -2.6 L13 -9.4 L14.2 -7 L2.6 -0.6 Q-1.4 3 -3.4 8 Q-4.8 13 -1.4 17 L0.2 19.4 Q-4.4 20.4 -6.8 15 Q-9 6 -5 -0.8 Z" fill={MOVING} {...line} strokeWidth="1.5" /><circle r="1.6" fill={INK} />
        </g>
        <circle cx={f2(rx)} cy={f2(ry)} r="3.4" fill={SHELL} {...line} strokeWidth="1.4" /><circle cx={f2(rx)} cy={f2(ry)} r="0.9" fill={INK} />
      </g>
      <path d={`M${f2(8.4)} ${f2(-13.8 - 5 + 7.9 * press)} h9 v-3 h-9 Z`} fill={HAZARD} {...line} strokeWidth="1.3" opacity={f2(soft((a + 11) / 3) * (1 - soft((a - STAY - 8) / 3)))} />
      <g transform="translate(-1.4 6)"><circle r="4.7" fill={INK} /><circle r="1.4" fill={STEEL} />{range(6).map((i) => <circle key={i} cx={f2(Math.cos(i * 60 * RAD) * 2.9)} cy={f2(Math.sin(i * 60 * RAD) * 2.9)} r="1.3" fill={STEEL} />)}</g>
    </g>
  );
};

export const CableCarObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const f = mod(Math.max(0, t), LOOP);
  const zoom = SEEN;
  const bold = 1.1; // thin things keep a readable width
  const loads = loadsAt(f);
  const near = (x: number) => ropeAt(x, loads.near);
  const far = (x: number) => ropeAt(x, loads.far) - GAUGE * TILT;
  const right = HIDDEN_X;
  const cabins = agesAt(f).map((a) => ({ a, ...placeAt(a) })).filter((c) => c.x < right).sort((p, q) => q.z - p.z);
  const wind = Math.sin((f / LOOP) * 2 * Math.PI * 5);
  const wave = (n: number, shift = 0) => Math.sin((f / LOOP) * 2 * Math.PI * n + shift);
  const screen = (x: number, y: number) => [100 + (x - VIEW_X) * zoom, 100 + (y - VIEW_Y) * zoom];

  const Cabin = ({ a, x, z, heading }: { a: number; x: number; z: number; heading: number }) => {
    const cos = Math.cos(heading * RAD);
    const sin = Math.sin(heading * RAD);
    const c = Math.abs(cos);
    const side = 19 * c;
    const end = 14 * sin;
    const w = side + end;
    const sideX = heading <= 90 ? -w / 2 : w / 2 - side;
    const endX = heading <= 90 ? w / 2 - end : -w / 2;
    const door = doorAt(a);
    const outer = heading <= 90;
    const mid = sideX + side / 2;
    const y = (z > R ? ropeAt(x, loads.far) : ropeAt(x, loads.near)) - z * TILT + tickAt(a) - 0.3 * railAt(a);
    const press = leverAt(a);
    const lean = swingAt(a) * cos;
    const id = `cablecar-body-${Math.round(a - f + 2000)}`;
    const reach = Math.max(0.3, c);
    const glass = "#BFE3F5";
    /** Empty wooden bench: long flat boards only, nothing that could be taken for a passenger. */
    const bench = <path d={`M${f2(sideX + 1.5 * c)} 34.6 H${f2(sideX + side - 1.5 * c)} M${f2(sideX + 1.5 * c)} 32.4 H${f2(sideX + side - 1.5 * c)}`} stroke="#A9713F" strokeWidth="1.3" />;
    /** A flat crate of flowers on the floor, under the window line: seen only through the open door. */
    const crate = <g transform={`translate(${f2(mid)} 0) scale(${f4(c)} 1)`}><path d="M-3.4 38.8 H3.4 V41 H-3.4 Z" fill="#C98D55" stroke={INK} strokeWidth="0.6" />{range(5).map((i) => <circle key={i} cx={-2.6 + i * 1.3} cy={38.2 - (i % 2) * 0.4} r="0.75" fill={i % 2 ? HAZARD : "#E86A8A"} stroke={INK} strokeWidth="0.25" />)}</g>;
    return (
      <g transform={`translate(${f2(x)} ${f2(y)}) scale(${(1 - 0.06 * (z / GAUGE)).toFixed(4)}) rotate(${f3(lean)})`}>
        <defs><Own.clipPath id={id}><rect x={f2(-w / 2)} y="20" width={f2(w)} height="22" rx="4.4" /></Own.clipPath></defs>
        {/* hanger: curves round the rope, away from the wheel */}
        <path d={`M0 1 C${f2(-sin * 7)} 3 ${f2(-sin * 7)} 11 0 15 V19`} fill="none" {...line} strokeWidth={3 * bold} /><path d={`M0 1 C${f2(-sin * 7)} 3 ${f2(-sin * 7)} 11 0 15 V19`} fill="none" stroke={STEEL} strokeWidth={1.5 * bold} strokeLinecap="round" />
        <path d={`M${f2(-1.4 - 4 * c)} 19.4 L-1.6 15.4 H1.6 L${f2(1.4 + 4 * c)} 19.4 Z`} fill={IRON} {...line} strokeWidth="1" />
        <rect x={f2(-w / 2)} y="20" width={f2(w)} height="22" rx="4.4" fill={CAR} {...line} strokeWidth={2.2 * bold} />
        <Own.g clipPath={`url(#${id})`}>
          <rect x={f2(sideX)} y="36.6" width={f2(side)} height="2" fill={SHELL_D} />
          {side > 3 && <g>
            <rect x={f2(sideX + 1.5 * c)} y="22.8" width={f2(side - 3 * c)} height="12.6" rx="1.8" fill={glass} stroke={INK} strokeWidth="0.9" />
            {bench}
            {outer && door > 0.01 && <g><rect x={f2(mid - 5 * c * door)} y="21.6" width={f2(10 * c * door)} height="19.8" fill="#FFF1D0" /><rect x={f2(mid - 5 * c * door)} y="35.6" width={f2(10 * c * door)} height="5.8" fill="#C9A277" />{bench}{crate}</g>}
            {outer && [-1, 1].map((s) => { const x0 = mid + s * 5 * c * door + (s < 0 ? -5 * c : 0); return <g key={s}><rect x={f2(x0)} y="21.4" width={f2(5 * c)} height="20.2" rx={f2(0.8 * c)} fill="none" stroke={INK} strokeWidth="1" /><path d={`M${f2(x0 + 0.4 * c)} 35.8 h${f2(4.2 * c)} v5.4 h${f2(-4.2 * c)} Z`} fill={CAR} /><path d={`M${f2(x0 + 1.2 * c)} 34.6 v5 M${f2(x0 + 2.5 * c)} 34.6 v5 M${f2(x0 + 3.8 * c)} 34.6 v5 M${f2(x0 + 0.6 * c)} 39.4 h${f2(3.8 * c)}`} stroke={IRON} strokeWidth="0.75" /></g>; })}
            <path d={`M${f2(sideX + 3.4 * c)} 33.6 L${f2(sideX + 6.4 * c)} 23.6 M${f2(sideX + side - 3.6 * c)} 30 L${f2(sideX + side - 2.4 * c)} 25.6`} stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
            <path d={`M${f2(sideX + side - 3.9 * c)} 34.8 v-3.4 q${f2(1 * c)} -1.6 ${f2(1.9 * c)} -0.6 v4 Z`} fill={PAPER} opacity="0.6" />
          </g>}
          {end > 1.2 && <g><rect x={f2(endX)} y="20" width={f2(end)} height="22" fill={CAR_D} /><rect x={f2(endX)} y="36.6" width={f2(end)} height="2" fill={STEEL_D} /><rect x={f2(endX + 1.6 * sin)} y="22.8" width={f2(end - 3.2 * sin)} height="12.6" rx={f2(1.8 * sin)} fill="#9CCBE4" stroke={INK} strokeWidth="0.9" /><path d={`M${f2(endX + 1.8 * sin)} 34.4 h${f2(end - 3.6 * sin)}`} stroke="#8A5A3A" strokeWidth="1.7" /><path d={`M${f2(endX + 4 * sin)} 32 L${f2(endX + 6.4 * sin)} 24.6`} stroke={PAPER} strokeWidth="1" strokeLinecap="round" opacity="0.7" /></g>}
          {end > 1.2 && side > 1.2 && <path d={`M${f2(heading <= 90 ? endX : sideX)} 20 V42`} stroke={INK} strokeWidth="0.9" />}
        </Own.g>
        <path d={`M${f2(-w / 2 + 3.4)} 21.4 H${f2(w / 2 - 3.4)}`} stroke="#F2826F" strokeWidth="1" strokeLinecap="round" />
        {/* door lever on the roof */}
        <path d="M0 0 V-2.6" transform={`translate(${f2(5 * c)} 19.6) rotate(${f3(-50 + 90 * door)})`} stroke={HAZARD} strokeWidth="1.1" strokeLinecap="round" />
        {/* grip: slopes, jaw, springs, lever roller, running rollers */}
        <g transform={`scale(${f4(reach)} 1)`}>
          <path d="M-8 -0.1 L-2.4 -1.3 H2.4 L8 -0.1 L2.4 -2 H-2.4 Z" fill={TYRE} {...line} strokeWidth="0.8" />
          <path d={`M-1.9 ${f2(-4.2 + 0.8 * press)} V-1.6 M1.9 ${f2(-4.2 + 0.8 * press)} V-1.6`} stroke={INK} strokeWidth="2.1" /><path d={`M-1.9 ${f2(-4.2 + 0.8 * press)} V-1.6 M1.9 ${f2(-4.2 + 0.8 * press)} V-1.6`} stroke={STEEL} strokeWidth="1.3" strokeDasharray="0.45 0.3" />
          <path d={`M-3.4 ${f2(-4.4 + 0.8 * press)} H3.4`} stroke={INK} strokeWidth="1.1" strokeLinecap="round" /><circle cy={f2(-5 + 1.5 * press)} r="1.1" fill={PAPER} stroke={INK} strokeWidth="0.7" />
          {[-4, 4].map((v) => <circle key={v} cx={v} cy="-1.7" r="1.15" fill={PAPER} stroke={INK} strokeWidth="0.7" />)}
          <path d={`M-2.1 -0.9 H2.1 V${f2(1.2 + press)} H-2.1 Z`} fill={STEEL} {...line} strokeWidth="0.8" />
        </g>
      </g>
    );
  };

  const tyres = (z: number) => (
    <g transform={`translate(0 ${f2(-z * TILT)})`}>
      <path d={`M48 91.6 H150`} stroke={INK} strokeWidth="1.6" />{TYRES.map((q, i) => { const blur = soft((q.turn - 14) / 10); const turn = (z ? 1 : -1) * q.turn * f; return <g key={i} transform={`translate(${f2(q.x)} 91.6)`}><circle r={TYRE_R} fill={TYRE} stroke={INK} strokeWidth="0.7" /><circle r="1.3" fill={HAZARD} stroke={INK} strokeWidth="0.5" /><g opacity={f2(1 - blur)} transform={`rotate(${f3(turn)})`}>{range(5).map((k) => <path key={k} d="M0 -1.4 V-2.4" stroke="#8D97A5" strokeWidth="0.6" transform={`rotate(${k * 72})`} />)}</g><circle r="1.9" fill="none" stroke="#6B7280" strokeWidth="0.6" opacity={f2(blur)} /></g>; })}
    </g>
  );
  /** Rope outside and inside the station, with worn places that travel along so that its speed can be seen. */
  const rope = (at: (x: number) => number, dir: number) => {
    const xs = [WHEEL_X, 100, 150, ...range(120).map((i) => 160 + i * 6).filter((x) => x < right + 6)];
    const path = `M${xs.map((x) => `${x} ${f2(at(x))}`).join(" L")}`;
    const spot = (way: number) => (way < 0 ? GRIP_X + way : lineX(way));
    const marks = range(24).map((i) => -105 + mod(i * 35 + dir * LINE_SPEED * f, 700)).filter((way) => spot(way) < right && spot(way) > WHEEL_X);
    return <g><path d={path} fill="none" stroke={INK} strokeWidth={f2(2.5 * bold)} strokeLinejoin="round" /><path d={path} fill="none" stroke="#F1F4F7" strokeWidth={f2(1.25 * bold)} strokeLinejoin="round" /><path d={marks.map((way) => { const [p, q] = [spot(way), spot(way + 7)]; return `M${f2(p)} ${f2(at(p))} L${f2(q)} ${f2(at(q))}`; }).join(" ")} stroke="#77818F" strokeWidth={f2(1.25 * bold)} /></g>;
  };
  /** Four rollers on rocker beams: they carry the rope at the tower. */
  const battery = (at: (x: number) => number) => { const seat = ROLLER_XS.map((x) => at(x) + 3.2); const m = (i: number, j: number) => [(ROLLER_XS[i] + ROLLER_XS[j]) / 2, (seat[i] + seat[j]) / 2]; const bar = (p: number[], q: number[], w: number, k: string) => <g key={k}><path d={`M${f2(p[0])} ${f2(p[1])} L${f2(q[0])} ${f2(q[1])}`} {...line} strokeWidth={w + 1.4} /><path d={`M${f2(p[0])} ${f2(p[1])} L${f2(q[0])} ${f2(q[1])}`} stroke={STEEL_D} strokeWidth={w} strokeLinecap="round" /></g>; const down = (p: number[], dy: number) => [p[0], p[1] + dy]; return <g>{bar(down(m(0, 1), 3), down(m(2, 3), 3), 2.2, "b")}{[0, 2].map((i) => bar([ROLLER_XS[i], seat[i]], [ROLLER_XS[i + 1], seat[i + 1]], 1.3, `c${i}`))}{ROLLER_XS.map((x, i) => <g key={x}><circle cx={x} cy={f2(seat[i])} r="2.7" fill={TYRE} {...line} strokeWidth="0.9" /><circle cx={x} cy={f2(seat[i])} r="1.2" fill={STEEL} /></g>)}</g>; };
  const shadows = cabins.map((c) => { const inside = c.x < 168; return <ellipse key={c.a} cx={f2(c.x)} cy={f2((inside ? 147 : groundAt(c.x) + 3) - c.z * TILT)} rx={inside ? 10 : 13} ry={inside ? 2.4 : 3.6} fill={INK} opacity="0.2" />; });
  const spoke = f * WHEEL_TURN;
  const rim = (deg: number, r: number) => `${f2(Math.cos(deg * RAD) * r)} ${f2(Math.sin(deg * RAD) * r * TILT)}`;
  const wheelY = ROPE_Y - R * TILT;
  const coming = f - OPEN_AT;
  const going = f + STAY - 234;
  const showIn = soft((f - 58) / 24) * (1 - soft((f - 146) / 24));
  const showOut = soft((f - 200) / 24) * (1 - soft((f - 262) / 24));
  const lampOn = soft((f - 240) / 14) * (1 - soft((f - 326) / 20));
  const loop = (r: number) => `M${GRIP_X + 6} ${f2(147 + (r - R) * TILT)} H${WHEEL_X} A${f2(r)} ${f2(r * TILT)} 0 0 1 ${WHEEL_X} ${f2(147 - (R + r) * TILT)} H${GRIP_X + 6}`; // line on the floor beside the track

  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.clipPath id="cablecar-side"><circle r="35.5" /></Own.clipPath>
        <Own.clipPath id="cablecar-cut"><circle r="20.5" /></Own.clipPath>
        <Own.linearGradient id="cablecar-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={PAPER} /><stop offset="0.55" stopColor={SHELL} /><stop offset="1" stopColor={SHELL_D} /></Own.linearGradient>
      </defs>
      <g>
        {/* sun and small clouds */}
        <circle cx="176" cy="36" r="10" fill="#FFD75E" {...line} strokeWidth="2.6" />{range(10).map((i) => <path key={i} d="M0 -13.6 V-17.2" stroke="#F2A81D" strokeWidth="2.6" strokeLinecap="round" transform={`translate(176 36) rotate(${f3(i * 36 + (f / LOOP) * 72)})`} />)}
        {[[36, 60, 0.8], [140, 30, 0.6]].map(([x, y, s], i) => <path key={i} d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" transform={`translate(${f2(x + 4 * wave(1, i * 2))} ${y}) scale(${s})`} fill={PAPER} {...line} strokeWidth={2.4 / s} />)}
        <g transform={`translate(${f2(100 - VIEW_X * zoom)} ${f2(100 - VIEW_Y * zoom)}) scale(${zoom})`}>
          {/* snow mountains */}
          <g {...line}><path d="M-2 152 L30 88 L44 98 L86 18 L104 42 L118 30 L142 66 L182 -24 L198 -2 L208 -12 L264 150 Z" fill="#8FA9C8" strokeWidth="3.8" /><path d="M86 18 L104 42 L118 30 L142 66 L131 70 L121 59 L111 72 L102 60 L92 72 L82 58 L72 66 L62 62 Z M182 -24 L198 -2 L208 -12 L229 48 L217 42 L209 53 L199 36 L189 50 L179 34 L166 46 L154 40 Z M30 88 L44 98 L38 108 L31 102 L22 104 Z" fill={PAPER} strokeWidth="2" /><path d="M182 -24 L188 10 L180 34 M208 -12 L210 22 M86 18 L90 46 M154 66 L160 92 L150 112 M214 70 L222 96 M96 90 L104 112" fill="none" stroke="#6F8BAC" strokeWidth="2" /></g>
          {/* meadow with firs */}
          <path d={BACK_FIRS} fill="#3F8262" {...line} strokeWidth="2.2" />
          <path d={MEADOW} transform="translate(0 7)" fill="#8A6246" {...line} strokeWidth="6" /><path d={MEADOW} fill="#86BE5E" {...line} strokeWidth="4" /><path d="M176 168 Q214 176 262 158" fill="none" stroke="#A9D07C" strokeWidth="3" strokeLinecap="round" />

          {/* glass back wall and control room */}
          <path d="M10 74 H152 V130 H10 Z" fill="#E7F2F8" opacity="0.62" /><path d="M10 74 V129 M31 74 V129 M66 74 V129 M152 74 V129 M10 100 H86" stroke={SHELL_D} strokeWidth="1.3" /><path d="M14 122 L27 80 M36 124 L49 82" stroke={PAPER} strokeWidth="2.4" opacity="0.7" />
          <path d="M88 101 H144 V130 H88 Z" fill={SHELL} {...line} strokeWidth="1.8" /><path d="M85.6 98.6 H146.4 V102.4 H85.6 Z" fill={SHELL_D} {...line} strokeWidth="1.4" /><path d="M92 105.6 H126 V120 H92 Z" fill="#FFE7A8" {...line} strokeWidth="1.4" /><path d="M103.3 105.6 V120 M114.6 105.6 V120" stroke={INK} strokeWidth="1.1" /><path d="M95 120 V115.6 H112 V120 Z" fill={IRON} stroke={INK} strokeWidth="0.7" /><path d="M97 117.4 h3 M102 117.4 h3 M107 117.4 h3" stroke="#6FD3E8" strokeWidth="1.5" /><path d="M131 107 H140 V130 H131 Z" fill="#7CA9C6" {...line} strokeWidth="1.3" /><circle cx="138" cy="119" r="0.8" fill={INK} />

          {/* platform floor with the yellow line on both sides of the track */}
          <path d="M4 131 Q4 126 12 126 H160 L170 152 H-2 Q-4 142 4 131 Z" fill="#C9D0D6" {...line} strokeWidth="2" /><path d="M-2 152 H170 V158 H-2 Z" fill={SHELL_D} {...line} strokeWidth="2" />
          <path d={loop(R + 9)} fill="none" stroke={HAZARD} strokeWidth="1.5" /><path d={loop(R - 9)} fill="none" stroke={HAZARD} strokeWidth="1.5" /><path d="M30 156 V152 M62 156 V152 M94 156 V152 M126 156 V152 M158 156 V152" stroke={INK} strokeWidth="0.8" opacity="0.5" />
          {shadows}

          {/* far track */}
          <path d={`M${WHEEL_X} ${f2(103.4 - GAUGE * TILT)} H171`} stroke={INK} strokeWidth="2" /><path d={`M${WHEEL_X} ${f2(103.4 - GAUGE * TILT)} H171`} stroke={IRON} strokeWidth="0.9" />
          {range(5).map((i) => <path key={i} d={`M${54 + i * 23} 72 V${f2(91 - GAUGE * TILT)}`} stroke={IRON} strokeWidth="1.8" />)}
          {tyres(GAUGE)}{rope(far, 1)}
          {cabins.filter((c) => c.z > R).map((c) => <Cabin key={c.a} {...c} />)}

          {/* tower between the two ropes: far rollers, mast, near rollers */}
          {battery(far)}
          <g transform={`translate(${TOWER_X} 0)`}>
            <path d="M-10 164 L-4.6 92 M10 164 L4.6 92" {...line} strokeWidth="4.8" /><path d="M-10 164 L-4.6 92 M10 164 L4.6 92" stroke={STEEL} strokeWidth="2.4" strokeLinecap="round" />
            <path d={range(6).map((i) => { const g = (k: number) => 10 - 0.9 * k; const y = (k: number) => 162 - k * 11.6; return `M${f2(-g(i))} ${f2(y(i))} L${f2(g(i + 1))} ${f2(y(i + 1))} M${f2(g(i))} ${f2(y(i))} L${f2(-g(i + 1))} ${f2(y(i + 1))} M${f2(-g(i + 1))} ${f2(y(i + 1))} H${f2(g(i + 1))}`; }).join(" ")} stroke={IRON} strokeWidth="1.6" />
            <path d="M-16 168 H16 V160 H-16 Z" fill={SHELL_D} {...line} strokeWidth="2.2" /><path d="M-7 70 H7 L8.6 92 H-8.6 Z" fill={STEEL} {...line} strokeWidth="2" /><path d="M-3.6 74 V88 M3.6 74 V88" stroke={STEEL_D} strokeWidth="1.4" />
          </g>
          {battery(near)}

          {/* posts, spare grip on its hook, lamp */}
          {[82, 134].map((x) => <g key={x}><path d={`M${x - 4.4} 70 H${x + 4.4} L${x + 7} 141 H${x - 7} Z`} fill={SHELL} {...line} strokeWidth="1.9" /><path d={`M${x + 1.6} 72 H${x + 3.4} L${x + 5.8} 140 H${x + 2.6} Z`} fill={SHELL_D} /></g>)}
          <path d="M80 110 h3.4 v3" fill="none" stroke={INK} strokeWidth="1.1" /><g transform={`rotate(${f3(1.2 * wave(6))} 82 111)`}><path d="M78.6 116 H85.4 M80.4 114 V119 M83.6 114 V119 M82 112 V123" stroke={IRON} strokeWidth="1.6" strokeLinecap="round" /></g>
          <g transform={`rotate(${f3(wave(5))} 108 72)`}><path d="M108 72 V79" stroke={INK} strokeWidth="1" /><path d="M103.6 82 Q108 76 112.4 82 Z" fill={HAZARD} {...line} strokeWidth="1.1" /><path d="M105 82.6 L98 98 H118 L111 82.6 Z" fill="#FFF3C4" opacity="0.22" /></g>

          {/* motor and gearbox on a yellow frame, below the wheel */}
          <path d="M34 140 L38 116 H66 L70 140 M37 128 H68" fill="none" {...line} strokeWidth="4" /><path d="M34 140 L38 116 H66 L70 140 M37 128 H68" fill="none" stroke={HAZARD} strokeWidth="1.9" strokeLinejoin="round" />
          <path d={`M43.8 ${f2(wheelY)} H48.2 V106 H43.8 Z`} fill={STEEL} {...line} strokeWidth="1.3" /><path d={`M${f2(44.6 + mod(spoke / 60, 1) * 2.6)} ${f2(wheelY + 3)} V105`} stroke={PAPER} strokeWidth="0.8" opacity="0.8" />
          <path d="M39 105 H53 V116 H39 Z" fill="#5E7E9C" {...line} strokeWidth="1.5" /><path d="M41 108 H51 M41 110.6 H51 M41 113.2 H51" stroke="#3F5B75" strokeWidth="0.9" /><path d="M53 109 h3.4 v4 h-3.4 Z" fill={STEEL_D} stroke={INK} strokeWidth="0.9" /><path d="M56.4 105.6 H67 Q69 105.6 69 107.6 V114 Q69 116 67 116 H56.4 Z" fill={IRON} {...line} strokeWidth="1.5" /><path d="M58.4 108 H66 M58.4 110.4 H66 M58.4 112.8 H66" stroke="#76839A" strokeWidth="0.9" />

          {/* the rope wheel lies flat */}
          <g transform={`translate(${WHEEL_X} ${f2(wheelY)})`}>
            <path d={`M${-R} 0 V2.4 A${R} ${f2(R * TILT)} 0 0 0 ${R} 2.4 V0`} fill={IRON} {...line} strokeWidth="1.6" /><path fillRule="evenodd" d={`M${-R} 0 A${R} ${f2(R * TILT)} 0 1 1 ${R} 0 A${R} ${f2(R * TILT)} 0 1 1 ${-R} 0 Z M${f2(-R + 4.4)} 0 A${f2(R - 4.4)} ${f2((R - 4.4) * TILT)} 0 1 0 ${f2(R - 4.4)} 0 A${f2(R - 4.4)} ${f2((R - 4.4) * TILT)} 0 1 0 ${f2(-R + 4.4)} 0 Z`} fill={STEEL_D} {...line} strokeWidth="1.3" />
            {range(6).map((i) => <g key={i}><path d={`M0 0 L${rim(spoke + i * 60, R - 3)}`} {...line} strokeWidth="3" /><path d={`M0 0 L${rim(spoke + i * 60, R - 3)}`} stroke={STEEL} strokeWidth="1.5" /></g>)}<ellipse rx={f2(R - 2)} ry={f2((R - 2) * TILT)} fill="none" stroke={STEEL} strokeWidth="1" /><ellipse rx="5" ry="1.9" fill={HAZARD} {...line} strokeWidth="1.2" />
            <path d={`M0 ${f2(R * TILT)} A${f2(R + 0.6)} ${f2(R * TILT)} 0 0 1 0 ${f2(-R * TILT)}`} fill="none" stroke={INK} strokeWidth="2.5" /><path d={`M0 ${f2(R * TILT)} A${f2(R + 0.6)} ${f2(R * TILT)} 0 0 1 0 ${f2(-R * TILT)}`} fill="none" stroke="#F1F4F7" strokeWidth="1.25" />
            {range(3).map((i) => { const g = mod(90 + spoke + i * 84, 252); return g < 90 || g > 262 ? null : <path key={i} d={`M${rim(g, R + 0.4)} L${rim(Math.min(270, g + 14), R + 0.4)}`} stroke="#77818F" strokeWidth="1.25" />; })}
            {range(7).map((i) => { const g = (100 + i * 26.5) * RAD; return <ellipse key={i} cx={f2(Math.cos(g) * R)} cy={f2(Math.sin(g) * R * TILT - 8.4)} rx={f2(0.9 + 1.6 * Math.abs(Math.sin(g)))} ry="2.5" fill={TYRE} stroke={INK} strokeWidth="0.7" />; })}{range(7).map((i) => { const g = (100 + i * 26.5) * RAD; return <ellipse key={i} cx={f2(Math.cos(g) * R)} cy={f2(Math.sin(g) * R * TILT - 8.4)} rx={f2(0.4 + 0.9 * Math.abs(Math.sin(g)))} ry="1.3" fill={HAZARD} stroke={INK} strokeWidth="0.5" />; })}
          </g>

          {/* near track: rail, tyres, rope */}
          {range(5).map((i) => <path key={i} d={`M${54 + i * 23} 72 V91.4`} stroke={INK} strokeWidth="2.6" />)}{range(5).map((i) => <path key={i} d={`M${54 + i * 23} 72 V91.4`} stroke={STEEL_D} strokeWidth="1.2" />)}
          <path d={`M${WHEEL_X} 103.4 H171`} stroke={INK} strokeWidth="2.2" /><path d={`M${WHEEL_X} 103.4 H171`} stroke={IRON} strokeWidth="1" /><path d="M96 102.9 h9 M118 102.9 h12 M70 102.9 h6" stroke={INK} strokeWidth="0.6" opacity="0.6" />
          <path d={`M163.4 92.6 C158 92.6 156 94.6 150 94.6`} fill="none" stroke={INK} strokeWidth="2" /><path d={`M163.4 92.6 C158 92.6 156 94.6 150 94.6`} fill="none" stroke={HAZARD} strokeWidth="1" />
          {tyres(0)}{rope(near, -1)}
          <path d="M42 115.4 H57" stroke={INK} strokeWidth="2" strokeLinecap="round" /><path d="M42 115.4 H57" stroke={HAZARD} strokeWidth="1" strokeLinecap="round" />
          {cabins.filter((c) => c.z <= R).map((c) => <Cabin key={c.a} {...c} />)}

          {/* rollers that hold the rope down where it bends up to the tower */}
          <path d={`M160 ${f2(near(160) - 6)} L188 ${f2(near(188) - 6)}`} {...line} strokeWidth="2.6" /><path d={`M160 ${f2(near(160) - 6)} L188 ${f2(near(188) - 6)}`} stroke={STEEL_D} strokeWidth="1.2" />{range(4).map((i) => { const x = 161 + i * 8.6; return <g key={i}><circle cx={x} cy={f2(near(x) - 3)} r="2" fill={TYRE} {...line} strokeWidth="0.9" /><circle cx={x} cy={f2(near(x) - 3)} r="0.8" fill={STEEL} /></g>; })}
          {/* a drop of black grease from the rollers */}
          {(() => { const p = mod(f, 140); const fall = Math.max(0, p - 60); const y = near(176) + 1.4 + (0.109 / 2) * fall * fall; return y > 166 ? null : <ellipse cx="176" cy={f2(y)} rx="0.7" ry={f2(0.4 + 0.9 * soft(p / 60))} fill={INK} />; })()}
          <path d="M166 72 L186 88" {...line} strokeWidth="3" /><path d="M166 72 L186 88" stroke={STEEL} strokeWidth="1.3" />

          {/* roof shell */}
          <Own.path d="M0 74 C-2 61 12 54.6 40 52 L122 47.4 C152 46 172 56 177 74 Z" fill="url(#cablecar-shell)" {...line} strokeWidth="2.8" /><path d="M0.6 70.6 H176 L177 74 H0 Z" fill={IRON} stroke={INK} strokeWidth="1" /><path d="M22 54.6 Q17 62 17 70 M48 51.8 Q44 61 44 70 M75 50.4 Q72 60 72 70 M102 48.8 Q100 60 100 70 M128 47.6 Q129 59 130 70 M151 50.6 Q156 60 158 70" fill="none" stroke="#B4C1CB" strokeWidth="1.3" /><path d="M10 62 Q20 57.4 42 55.4 L118 51" fill="none" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
          <path d="M34 65 H146" stroke={CAR} strokeWidth="2.4" strokeLinecap="round" />
          {/* checking lamp: the grip holds */}
          <path d="M160.6 74 h7 v6.4 h-7 Z" fill={IRON} {...line} strokeWidth="1.2" /><circle cx="164.1" cy="77.2" r="1.9" fill="#39505A" stroke={INK} strokeWidth="0.6" /><g opacity={f2(lampOn)}><circle cx="164.1" cy="77.2" r="5" fill={LAMP_ON} opacity="0.35" /><circle cx="164.1" cy="77.2" r="1.9" fill={LAMP_ON} stroke={INK} strokeWidth="0.6" /></g>
          {/* wind bag and weather vane */}
          <path d="M28 53.6 V29" stroke={INK} strokeWidth="1.6" strokeLinecap="round" /><g transform={`translate(28 30) rotate(${f3(24 + 7 * wind)})`}>{range(4).map((i) => <path key={i} d={`M${i * 5} ${-2.8 + i * 0.35} L${i * 5 + 5} ${-2.45 + i * 0.35} V${2.45 - i * 0.35} L${i * 5} ${2.8 - i * 0.35} Z`} fill={i % 2 ? PAPER : CAR} {...line} strokeWidth="1" transform={`rotate(${f3(3 * wave(10, -i))} ${i * 5} 0)`} />)}</g>
          <path d="M120 47.6 V31" stroke={INK} strokeWidth="1.4" /><g transform={`translate(120 32) scale(${f4(0.75 + 0.25 * wave(3))} 1)`}><path d="M-7 0 H8 M8 -2 L11 0 L8 2 Z M-7 -2.6 L-3 0 L-7 2.6 Z" fill={IRON} stroke={INK} strokeWidth="1" /></g>

          {/* fence and flowers in front, two cows on the meadow */}
          <path d={`M-2 166 H30 M-2 171 H30 ${range(5).map((i) => `M${-1 + i * 7.6} 162 V176`).join(" ")}`} stroke={INK} strokeWidth="3" strokeLinecap="round" /><path d={`M-2 166 H30 M-2 171 H30 ${range(5).map((i) => `M${-1 + i * 7.6} 162 V176`).join(" ")}`} stroke="#C98D55" strokeWidth="1.5" strokeLinecap="round" />
          {range(34).map((i) => { const x = 34 + i * 6.6 + hash(i) * 5; return <path key={i} d={`M${f2(x)} ${f2(167 + hash(i + 11) * 17)} l1.2 -3.6 l1.2 3.4 l1.6 -2.8`} fill="none" stroke="#4F8F3F" strokeWidth="1" strokeLinecap="round" />; })}
          {range(20).map((i) => { const [gx, gy] = [[46, 176], [66, 183], [122, 177], [156, 173]][i % 4]; return <g key={i} transform={`translate(${f2(gx + (hash(i) - 0.5) * 17)} ${f2(gy + (hash(i + 30) - 0.5) * 8)}) rotate(${f3(4 * wave(5, i))})`}><path d="M0 0.6 V-4 M0 -0.6 q2 -0.4 2.2 -2" fill="none" stroke="#3F7F3C" strokeWidth="0.9" /><circle cy="-4.8" r={f2(1.1 + 0.6 * hash(i + 4))} fill={["#FFFFFF", "#E86A8A", HAZARD, "#7B6BE0"][i % 4]} stroke={INK} strokeWidth="0.4" /><circle cy="-4.8" r="0.5" fill={i % 4 === 2 ? "#A4553A" : HAZARD} /></g>; })}
          <g transform="translate(92 176)"><path d="M-13 -6 H13 L11.6 3 H-11.6 Z" fill="#A9713F" {...line} strokeWidth="1.6" /><path d="M-12 -2 H12" stroke="#7E5029" strokeWidth="0.9" /><path d="M-11.6 -5.4 H11.6 V-4 H-11.6 Z" fill="#7FC4E8" /><path d={`M${f2(-7 + wave(9))} -4.7 h5 M${f2(3 - wave(9))} -4.7 h4`} stroke={PAPER} strokeWidth="0.7" /><path d="M14.6 3 V-14 H9.4" fill="none" {...line} strokeWidth="3.2" /><path d="M14.6 3 V-14 H9.4" fill="none" stroke="#C98D55" strokeWidth="1.5" /><path d="M9 -13 Q6.8 -12 6.6 -5" fill="none" stroke="#BFE3F5" strokeWidth="1.5" strokeLinecap="round" /><path d="M9 -13 Q6.8 -12 6.6 -5" fill="none" stroke={PAPER} strokeWidth="0.8" strokeDasharray="2 2" strokeDashoffset={f2(-mod(f * 0.8, 4))} /></g>
          {[[186, 12, 1, 0], [232, 22, -1, 2]].map(([x, dy, s, p]) => { const graze = 12 * wave(3, p); return <g key={x} transform={`translate(${x} ${f2(groundAt(x) + dy)}) scale(${s} 1)`}><path d="M-7 -6 V0 M-4.4 -6 V0 M4 -6 V0 M6.4 -6 V0" stroke={INK} strokeWidth="1.8" /><path d="M-8.6 -12 H7 Q9 -11 8 -5.4 H-8 Q-9.6 -8 -8.6 -12 Z" fill="#B9764A" {...line} strokeWidth="1.3" /><path d="M-4 -11.6 q4 3 2 6 h-3 Z M3 -11.4 h3 v4 Z" fill={PAPER} /><g transform={`rotate(${f3(18 + graze)} 8 -10)`}><path d="M7 -13 L14 -12 L14.6 -9 L8 -8 Z" fill="#B9764A" {...line} strokeWidth="1.2" /><path d="M8.6 -13 l-1 -2.6 M10.4 -13 l0.8 -2.4" stroke={INK} strokeWidth="0.9" /></g><path d={`M-8.6 -11 q-3 2 ${f2(-1.4 + 1.4 * wave(8, p))} 7`} fill="none" stroke={INK} strokeWidth="1" /><circle cx="8.8" cy="-5" r="1.3" fill={HAZARD} stroke={INK} strokeWidth="0.6" /></g>; })}
          <path d={FRONT_FIRS} fill="#2F6B4F" {...line} strokeWidth="2.2" />
          {/* the cloud that swallows the line */}
          <g transform={`translate(${f2(HIDDEN_X + 0.9 * wave(2))} ${f2(110 + 0.8 * wave(3))}) scale(0.92 1.16) translate(-264 -110)`}><path d={CLOUD} fill={PAPER} {...line} strokeWidth="4" /><path d="M246 98 Q252 103 258 99 M270 101 Q278 101 281 95 M262 74 Q267 66 275 68" fill="none" stroke="#C6D3E4" strokeWidth="3" strokeLinecap="round" /></g>
        </g>

        {/* round windows: the grip from the side and cut through */}
        {[{ show: showIn, a: coming, leaving: false }, { show: showOut, a: going, leaving: true }].map(({ show, a, leaving }, i) => { if (show < 0.02) return null; const p = placeAt(a); const [sx, sy] = screen(p.x, (leaving ? far(p.x) : near(p.x)) - 2); const dist = Math.hypot(sx - 50, sy - 50); return (
          <g key={i} opacity={f2(Math.min(1, show * 1.5))}>
            <circle cx={f2(sx)} cy={f2(sy)} r={f2(8.5 * zoom)} fill="none" stroke={INK} strokeWidth="2.6" /><circle cx={f2(sx)} cy={f2(sy)} r={f2(8.5 * zoom)} fill="none" stroke={HAZARD} strokeWidth="1.3" />
            <path d={`M50 50 L${f2(sx - ((sx - 50) / dist) * 9.4 * zoom)} ${f2(sy - ((sy - 50) / dist) * 9.4 * zoom)}`} stroke={INK} strokeWidth="2.8" /><path d={`M50 50 L${f2(sx - ((sx - 50) / dist) * 9.4 * zoom)} ${f2(sy - ((sy - 50) / dist) * 9.4 * zoom)}`} stroke={HAZARD} strokeWidth="1.3" />
            <g transform={`translate(50 50) scale(${f4(0.4 + 0.6 * show)})`}><Own.g clipPath="url(#cablecar-side)"><GripSide a={a} leaving={leaving} /></Own.g><circle r="35.5" fill="none" stroke={INK} strokeWidth="4.6" /><circle r="35.5" fill="none" stroke={HAZARD} strokeWidth="1.8" /></g>
            <g transform={`translate(102 34) scale(${f4(0.3 + 0.7 * show)})`}><Own.g clipPath="url(#cablecar-cut)"><GripCut a={a} /></Own.g><circle r="20.5" fill="none" stroke={INK} strokeWidth="4" /><circle r="20.5" fill="none" stroke={HAZARD} strokeWidth="1.6" /></g>
          </g>
        ); })}
      </g>
    </g>
  );
};
