import React from "react";
import { CELLS, RIBS, WISPS, airAt, dialAt, heatAt, setAt, windowAt, wispAt, type Point } from "./heatingMotion";
import { BLUE, type Draw, INK, PAPER, RED, RED_D, YELLOW, back, d, ease, none, o } from "./objectStyle";

/**
 * Heating (energy bill, winter, flat): an old ribbed radiator on its own feet with a thermostat valve. The heat spreads
 * as simulated in heatingMotion.ts; the round window looks into the valve and its rim is the thermometer of the room.
 */
const LINE = 3.4;
const X0 = 84; // left edge of the first rib
const PITCH = 13;
const MID = X0 + (RIBS * PITCH) / 2;
const TOP = 90;
const HUB_TOP = 102;
const HUB_LOW = 165;
const LOW = 176;
const FLOOR = 185;
const HEAD_R = 21;
const COLD_AIR = "#8DBBF5";
const BRASS = "#D9B45B";
const NICKEL = "#C9D0DB";
const NICKEL_D = "#929CAD";
/** Colour of the paint by temperature, like a thermal picture: cream, amber, orange, red. */
const SCALE: [number, number[]][] = [[14, [226, 234, 244]], [24, [248, 243, 232]], [34, [255, 221, 160]], [44, [253, 170, 84]], [53, [240, 103, 48]], [61, [214, 42, 38]]];
const heatColor = (degrees: number) => {
  let i = 0;
  while (i < SCALE.length - 2 && degrees > SCALE[i + 1][0]) i++;
  const [[a, from], [b, to]] = [SCALE[i], SCALE[i + 1]];
  const k = Math.min(1, Math.max(0, (degrees - a) / (b - a)));
  return `rgb(${from.map((v, c) => Math.round(v + (to[c] - v) * k)).join(" ")})`;
};
const n1 = (v: number) => v.toFixed(1);
/** Closed outline of a ribbon from its centre line and half width. */
const ribbon = (points: Point[]) => {
  const side = (s: number) => points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return `${n1(p.x - (s * p.half * (b.y - a.y)) / len)} ${n1(p.y + (s * p.half * (b.x - a.x)) / len)}`;
  });
  return `M${[...side(1), ...side(-1).reverse()].join(" L")} Z`;
};
const RIB = (x: number) => `M${x + 1} ${TOP + 6} Q${x + 1} ${TOP} ${x + 6.5} ${TOP} Q${x + 12} ${TOP} ${x + 12} ${TOP + 6} V${HUB_TOP + 4} Q${x + 12} ${HUB_TOP + 8} ${x + 11} ${HUB_TOP + 12} V${HUB_LOW - 12} Q${x + 12} ${HUB_LOW - 8} ${x + 12} ${HUB_LOW - 4} V${LOW - 6} Q${x + 12} ${LOW} ${x + 6.5} ${LOW} Q${x + 1} ${LOW} ${x + 1} ${LOW - 6} V${HUB_LOW - 4} Q${x + 1} ${HUB_LOW - 8} ${x + 2} ${HUB_LOW - 12} V${HUB_TOP + 12} Q${x + 1} ${HUB_TOP + 8} ${x + 1} ${HUB_TOP + 4} Z`;
const SOCK = "M-6.5 -8 Q-6.5 -11 -3 -11 H3.4 Q6.5 -11 6.5 -8 V19 L12 25 Q15 31 9.6 33.4 Q4 35 0 31 L-4.6 26 Q-6.5 23 -6.5 19 Z";
const MARKS = ["✻", "1", "2", "3", "4", "5"];

/** The head seen from the side: turning it moves the numbers and the grooves up or down over the round body. */
const Head: React.FC<{ turn: number }> = ({ turn }) => (
  <g>
    <path d={`M12 ${HUB_TOP - 15} Q12 ${HUB_TOP - 19} 17 ${HUB_TOP - 19.4} L42 ${HUB_TOP - HEAD_R} H60 Q63 ${HUB_TOP - HEAD_R} 63 ${HUB_TOP - 17} V${HUB_TOP + 17} Q63 ${HUB_TOP + HEAD_R} 60 ${HUB_TOP + HEAD_R} H42 L17 ${HUB_TOP + 19.4} Q12 ${HUB_TOP + 19} 12 ${HUB_TOP + 15} Z`} fill={PAPER} {...o} strokeWidth={LINE} />
    <path d={`M13.7 ${HUB_TOP + 7} H61.3 V${HUB_TOP + 17} Q61.3 ${HUB_TOP + 19.3} 59 ${HUB_TOP + 19.3} H42 L17 ${HUB_TOP + 17.7} Q13.7 ${HUB_TOP + 17.4} 13.7 ${HUB_TOP + 14} Z`} fill="#D5DCE8" {...none} />
    {Array.from({ length: 18 }, (_, i) => {
      const a = (((i * 20 - turn * 48 + 90) % 360) + 360) % 360 - 90;
      if (a > 74 || a < -74) return null;
      const y = Math.sin((a * Math.PI) / 180);
      return <path key={i} d={`M18.5 ${n1(HUB_TOP + y * 18)} L36.5 ${n1(HUB_TOP + y * 19)}`} stroke={INK} strokeWidth={0.8 + 1.7 * Math.cos((a * Math.PI) / 180)} strokeLinecap="round" />;
    })}
    <path d={`M41.4 ${HUB_TOP - 20} V${HUB_TOP + 20}`} stroke={INK} strokeWidth="1.8" />
    {MARKS.map((mark, i) => {
      const a = ((i - turn) * 48 * Math.PI) / 180;
      const c = Math.cos(a);
      if (Math.abs(a) > 1.45) return null;
      return <g key={mark} transform={`translate(51.8 ${n1(HUB_TOP + Math.sin(a) * 19.4)}) scale(1 ${c.toFixed(3)})`}><text textAnchor="middle" y={i ? 6.2 : 6} fontFamily="Inter" fontWeight="800" fontSize={i ? 17 : 18} fill={i ? INK : BLUE} stroke="none">{mark}</text></g>;
    })}
  </g>
);

/** Round window into the valve: liquid pushes the pin, the disc closes the seat, the spring pushes back. */
const ValveView: React.FC<{ t: number }> = ({ t }) => {
  const s = heatAt(t);
  const push = (1 - s.lift) * 7; // way of the pin
  const warmth = Math.min(1, Math.max(0, (s.sensor - 13) / 9));
  const liquid = `rgb(${Math.round(90 + warmth * 150)} ${Math.round(150 - warmth * 60)} ${Math.round(240 - warmth * 180)})`;
  const wall = -8 + push;
  const disc = 7.4 + push; // right face; the seat is at 14.4
  // rim: 6 to 28 degrees over 270 degrees of the circle, open at the bottom
  const spot = (degrees: number, r: number) => { const a = ((-225 + ((degrees - 6) / 22) * 270) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const arc = (to: number) => { const [[ax, ay], [bx, by]] = [spot(6, 29.4), spot(to, 29.4)]; return `M${n1(ax)} ${n1(ay)} A29.4 29.4 0 ${(to - 6) / 22 > 2 / 3 ? 1 : 0} 1 ${n1(bx)} ${n1(by)}`; };
  const want = ((-225 + ((setAt(t) - 6) / 22) * 270) * 180) / 180;
  return (
    <g>
      <circle r="34" fill={PAPER} {...o} strokeWidth={LINE} />
      <path d={arc(28)} fill="none" stroke="#D8DFEA" strokeWidth="5" strokeLinecap="round" />
      <path d={arc(Math.max(6.2, s.room))} fill="none" stroke={s.room < 17 ? BLUE : RED} strokeWidth="5" strokeLinecap="round" />
      <circle r="25" fill="#EAF0F8" {...o} strokeWidth="2.4" />
      <clipPath id="heating-view"><circle r="23.8" /></clipPath>
      <g clipPath="url(#heating-view)">
        {/* channel: up from below, through the seat, out to the radiator */}
        <path d="M2 -9 H30 V9 H14 V30 H2 Z" fill={heatColor(s.pipe)} />
        <path d="M14.4 -9 H30 V9 H14.4 Z" fill={heatColor(s.top[0])} />
        {[0, 1, 2, 3].map((i) => { const q = ((s.phase + i) % 4) / 4; const y = 25 - q * 17; return <circle key={i} cx={5.2 + (i % 2) * 4.4} cy={y} r="1.5" fill={PAPER} opacity={0.9 * Math.sin(Math.PI * q)} />; })}
        {[0, 1, 2].map((i) => { const q = ((s.phase + i * 1.33) % 4) / 4; return <circle key={i} cx={16 + q * 9} cy={(i - 1) * 3} r="1.5" fill={PAPER} opacity={0.9 * Math.sin(Math.PI * q)} />; })}
        <path d="M0 -26 V-3.4 M0 3.4 V30 M0 -11 H30 M16 11 H30 M16 11 V30" fill="none" stroke={INK} strokeWidth="7" />
        <path d="M0 -26 V-4.4 M0 4.4 V30 M0 -11 H30 M16 11 H30 M16 11 V30" fill="none" stroke={BRASS} strokeWidth="3.8" />
        <path d="M15.6 -9 V-5 M15.6 5 V9" stroke={INK} strokeWidth="3.4" />
        {/* spring round the pin, pressed together when the valve closes */}
        <path d={`M${n1(wall)} 0 H${n1(disc)}`} stroke={INK} strokeWidth="4.4" />
        <path d={`M${n1(wall)} 0 H${n1(disc)}`} stroke={NICKEL} strokeWidth="2" />
        <rect x={disc - 3.6} y="-6.6" width="3.6" height="13.2" rx="1.2" fill="#3B4252" stroke={INK} strokeWidth="1.4" />
        {/* capsule with the liquid */}
        <path d={`M-30 -14 H-19 L${n1(-19 + (wall + 19) / 6)} -10.6 L${n1(-19 + (wall + 19) / 3)} -14 L${n1(-19 + (wall + 19) / 2)} -10.6 L${n1(-19 + ((wall + 19) * 2) / 3)} -14 L${n1(-19 + ((wall + 19) * 5) / 6)} -10.6 L${n1(wall)} -13 V13 L${n1(-19 + ((wall + 19) * 5) / 6)} 10.6 L${n1(-19 + ((wall + 19) * 2) / 3)} 14 L${n1(-19 + (wall + 19) / 2)} 10.6 L${n1(-19 + (wall + 19) / 3)} 14 L${n1(-19 + (wall + 19) / 6)} 10.6 L-19 14 H-30 Z`} fill={liquid} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d={`M-21 -7 H${n1(wall - 4)}`} stroke={PAPER} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </g>
      <g transform={`rotate(${n1(want)})`}><path d="M25.8 0 L34.6 -4.4 V4.4 Z" fill={YELLOW} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /></g>
    </g>
  );
};

export const HeatingObject: Draw = ({ t }) => {
  const s = heatAt(t);
  const air = airAt(t);
  const cold = windowAt(t);
  const rise = (1 - back(t, 0, 13)) * 40;
  const view = back(t, 4, 17);
  const count = `${Math.floor(217 + s.units)}`.padStart(4, "0");
  const sway = (i: number) => (0.5 + air * 1.6 + cold * 2) * (Math.sin(t / 17 + i * 1.7) + 0.4 * Math.sin(t / 9.1 + i));
  return (
    <>
      <defs>
        {s.ribs.map((cells, i) => (
          <linearGradient key={i} id={`heating-rib-${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={TOP} y2={LOW}>
            <stop offset="0.1" stopColor={heatColor(s.top[i])} />
            {cells.map((c, j) => <stop key={j} offset={0.16 + ((j + 0.5) / CELLS) * 0.82} stopColor={heatColor(c)} />)}
          </linearGradient>
        ))}
      </defs>
      {/* warm air */}
      {Array.from({ length: WISPS }, (_, n) => {
        const w = wispAt(n, t, MID);
        if (!w || w.power < 0.08) return null;
        const points = w.points.map((p) => ({ ...p, y: TOP - 5 - p.y }));
        return <path key={n} d={ribbon(points)} fill={n % 3 === 0 ? "#F9B53C" : n % 3 === 1 ? "#F58A3A" : "#EE5F3A"} opacity={Math.min(1, w.power * 1.3)} />;
      })}
      <g transform={`translate(0 ${n1(rise)})`} opacity={ease(t, 0, 5)}>
        {/* floor boards */}
        <path d="M22 180 H186 Q193 180 192 185 Q191 192 182 192 H30 Q12 192 13 186 Q14 180 22 180 Z" fill="#D9A066" {...o} strokeWidth={LINE} />
        <path d="M16 186.4 H190 M58 181.6 V186 M116 181.6 V186 M164 181.6 V186 M38 187 V190.6 M92 187 V190.6 M142 187 V190.6" stroke="#A9713E" strokeWidth="1.6" />
        {/* pipes: hot one up to the valve, return from the lower corner */}
        <path d={`M72 ${HUB_TOP} V${FLOOR - 1} M${X0 + 4} ${HUB_LOW} H81 V${FLOOR - 1}`} fill="none" stroke={INK} strokeWidth="9" />
        <path d={`M72 ${HUB_TOP} V${FLOOR - 2}`} stroke={heatColor(s.pipe)} strokeWidth="4.4" />
        <path d={`M${X0 + 4} ${HUB_LOW} H81 V${FLOOR - 2}`} fill="none" stroke={heatColor(s.ribs[0][CELLS - 1])} strokeWidth="4.4" />
        <path d={`M65 ${FLOOR} Q65 181 69 181 H84 Q88 181 88 ${FLOOR} Z`} fill={PAPER} {...d} strokeWidth={2.4} />
        {/* radiator */}
        {[X0 + PITCH + 1, X0 + PITCH * 6 + 1].map((x) => <path key={x} d={`M${x + 1} ${LOW - 4} L${x - 1.4} ${FLOOR} H${x + 12.4} L${x + 10} ${LOW - 4} Z`} fill={heatColor(s.ribs[1][CELLS - 1])} {...d} strokeWidth={2.8} />)}
        <path d={`M${X0 + 6} ${HUB_TOP - 6} H${X0 + RIBS * PITCH - 6} V${LOW - 5} H${X0 + 6} Z`} fill="#5A3A3A" {...none} />
        {s.ribs.map((_, i) => {
          const x = X0 + i * PITCH;
          return (
            <g key={i}>
              <path d={RIB(x)} fill={`url(#heating-rib-${i})`} {...d} strokeWidth={2.8} />
              <path d={`M${x + 9.4} ${TOP + 5} V${LOW - 6}`} stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.16" />
              <path d={`M${x + 4} ${TOP + 5.6} V${HUB_LOW - 16}`} stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
            </g>
          );
        })}
        <circle cx={X0 + RIBS * PITCH - 0.4} cy={HUB_TOP} r="4" fill={BRASS} {...d} strokeWidth={2.4} />
        <circle cx={X0 + RIBS * PITCH - 0.4} cy={HUB_LOW} r="4" fill={NICKEL} {...d} strokeWidth={2.4} />
        {/* heat cost allocator at three quarters of the height */}
        <rect x="105.5" y="97" width="22" height="31" rx="3" fill={PAPER} {...d} />
        <path d="M107.4 122 H125.6 V124.6 Q125.6 126.2 124 126.2 H109 Q107.4 126.2 107.4 124.6 Z" fill="#D5DCE8" {...none} />
        <rect x="108" y="101" width="17" height="11.4" rx="1.4" fill="#C5D3BC" stroke={INK} strokeWidth="1.6" />
        <text x="116.5" y="110" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="9" fill={INK} stroke="none">{count}</text>
        <path d="M111 117 H122" stroke={NICKEL_D} strokeWidth="1.8" strokeLinecap="round" />
        {/* wool socks */}
        {[153, 172].map((x, i) => (
          <g key={x} transform={`rotate(${n1(sway(i))} ${x} ${TOP - 1})`}>
            <g transform={`translate(${x} ${TOP + 4})`}>
              <path d={SOCK} fill={RED} {...d} />
              <path d="M3.4 -5 H5 V19 L10.6 25.4 Q12.8 30 9 31.8 Q8.6 27 3.4 22 Z" fill={RED_D} {...none} />
              <path d="M-5 -4 H5 M-5 13 H5" stroke={PAPER} strokeWidth="2.4" />
              <path d="M-4.6 7 L-2.3 2 L0 7 L2.3 2 L4.6 7" fill="none" stroke={PAPER} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              <path d="M5.4 32 Q5 27.4 10.8 25.6 Q13 30 9 32.2 Z" fill={PAPER} {...none} />
            </g>
          </g>
        ))}
        {/* valve and head */}
        <path d={`M64 ${HUB_TOP + 8} V${HUB_TOP - 8} H80 L86 ${HUB_TOP - 5} V${HUB_TOP + 5} L80 ${HUB_TOP + 8} Z`} fill={NICKEL} {...d} />
        <path d={`M65.6 ${HUB_TOP + 3} H84 V${HUB_TOP + 4.4} L79.6 ${HUB_TOP + 6.4} H65.6 Z`} fill={NICKEL_D} {...none} />
        <path d={`M76.6 ${HUB_TOP - 7} V${HUB_TOP + 7}`} stroke={INK} strokeWidth="1.8" />
        <rect x="66.4" y={HUB_TOP + 8} width="11.2" height="8" rx="1.6" fill={NICKEL} {...d} strokeWidth={2.4} />
        <Head turn={dialAt(t)} />
        <path d={`M62.6 ${HUB_TOP} L70 ${HUB_TOP - 4.6} V${HUB_TOP + 4.6} Z`} fill={YELLOW} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      </g>
      {/* window into the valve, tied to it by a wedge */}
      <g transform={`translate(70 ${HUB_TOP - 8}) scale(${Math.max(0, view).toFixed(3)}) translate(-70 ${8 - HUB_TOP})`} opacity={ease(t, 4, 9)}>
        <path d={`M54 70 L71 ${HUB_TOP - 7} L71 58 Z`} fill={PAPER} {...o} strokeWidth={LINE} />
        <g transform="translate(42 43)"><ValveView t={t} /></g>
      </g>
      {/* open window: cold air runs along the floor and past the head, with snow in it */}
      {cold > 0 && [0, 1, 2].map((i) => {
        const points = Array.from({ length: 15 }, (_, k) => { const u = k / 14; return { x: 8 + u * 52, y: 134 + i * 13 + 4 * Math.sin((u * 1.1 - t / 34 + i * 0.3) * Math.PI * 2), half: 2.6 * Math.sin(Math.PI * u) ** 0.8 }; });
        return <path key={i} d={ribbon(points)} fill={COLD_AIR} opacity={cold} />;
      })}
      {cold > 0 && Array.from({ length: 7 }, (_, i) => {
        const q = (((t - 290) / 46 + i * 0.29) % 1 + 1) % 1;
        const size = 4.4 * Math.sin(Math.PI * q) ** 0.6 * cold;
        return <g key={i} transform={`translate(${n1(10 + q * 50)} ${n1(130 + ((i * 17) % 41) + 5 * q + 2 * Math.sin(q * 7 + i))}) rotate(${n1(q * 140 + i * 30)}) scale(${(size / 4.4).toFixed(2)})`}><path d="M0 -4.4 V4.4 M-3.8 -2.2 L3.8 2.2 M-3.8 2.2 L3.8 -2.2" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" /></g>;
      })}
    </>
  );
};
