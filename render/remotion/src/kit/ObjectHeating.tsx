import React from "react";
import { CELLS, RIBS, WISPS, airAt, dialAt, heatAt, setAt, windowAt, wispAt, type Point } from "./heatingMotion";
import { BLUE, BLUE_D, type Draw, INK, PAPER, RED, RED_D, YELLOW, back, d, ease, none, o } from "./objectStyle";
import { Own } from "./ownIds";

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
const n1 = (v: number) => v.toFixed(2);
/** Closed outline of a ribbon from its centre line and half width. */
const ribbon = (points: Point[]) => {
  const side = (s: number) => points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return `${n1(p.x - (s * p.half * (b.y - a.y)) / len)} ${n1(p.y + (s * p.half * (b.x - a.x)) / len)}`;
  });
  return `M${[...side(1), ...side(-1).reverse()].join(" L")} Z`;
};
/** Rim of the round window, three degrees each: from cold blue to warm red. */
const ROOM_COLORS = [BLUE, "#4C8DF5", "#8DBBF5", "#F9C94E", "#F58A3A", RED, RED_D];
const RIB = (x: number) => `M${x + 1} ${TOP + 6} Q${x + 1} ${TOP} ${x + 6.5} ${TOP} Q${x + 12} ${TOP} ${x + 12} ${TOP + 6} V${HUB_TOP + 4} Q${x + 12} ${HUB_TOP + 8} ${x + 11} ${HUB_TOP + 12} V${HUB_LOW - 12} Q${x + 12} ${HUB_LOW - 8} ${x + 12} ${HUB_LOW - 4} V${LOW - 6} Q${x + 12} ${LOW} ${x + 6.5} ${LOW} Q${x + 1} ${LOW} ${x + 1} ${LOW - 6} V${HUB_LOW - 4} Q${x + 1} ${HUB_LOW - 8} ${x + 2} ${HUB_LOW - 12} V${HUB_TOP + 12} Q${x + 1} ${HUB_TOP + 8} ${x + 1} ${HUB_TOP + 4} Z`;
const SOCK = "M-6.5 -8 Q-6.5 -11 -3 -11 H3.4 Q6.5 -11 6.5 -8 V19 L12 25 Q15 31 9.6 33.4 Q4 35 0 31 L-4.6 26 Q-6.5 23 -6.5 19 Z";
/** The head: domed end, narrower grip with slots for the air, wide ring with the numbers. */
const BODY = `M11 ${HUB_TOP} Q11 ${HUB_TOP - 15} 22 ${HUB_TOP - 16.4} L40 ${HUB_TOP - 18} Q43 ${HUB_TOP - HEAD_R} 46 ${HUB_TOP - HEAD_R} H60 Q63 ${HUB_TOP - HEAD_R} 63 ${HUB_TOP - 17} V${HUB_TOP + 17} Q63 ${HUB_TOP + HEAD_R} 60 ${HUB_TOP + HEAD_R} H46 Q43 ${HUB_TOP + HEAD_R} 40 ${HUB_TOP + 18} L22 ${HUB_TOP + 16.4} Q11 ${HUB_TOP + 15} 11 ${HUB_TOP} Z`;
const MARKS = ["✻", "1", "2", "3", "4", "5"];

/** The head seen from the side: turning it moves the numbers and the grooves up or down over the round body. */
const Head: React.FC<{ turn: number }> = ({ turn }) => (
  <g>
    <path d={BODY} fill={PAPER} {...o} strokeWidth={LINE} />
    <path d={`M12.6 ${HUB_TOP + 6} H61.4 V${HUB_TOP + 17} Q61.4 ${HUB_TOP + 19.4} 59 ${HUB_TOP + 19.4} H45 Q44 ${HUB_TOP + 16.4} 40 ${HUB_TOP + 16.4} L23 ${HUB_TOP + 14.6} Q14 ${HUB_TOP + 13.6} 12.6 ${HUB_TOP + 6} Z`} fill="#E3E8F1" {...none} />
    <path d={`M16.4 ${HUB_TOP + 11} Q30 ${HUB_TOP + 13} 40 ${HUB_TOP + 13} H61.4 V${HUB_TOP + 17} Q61.4 ${HUB_TOP + 19.4} 59 ${HUB_TOP + 19.4} H45 Q44 ${HUB_TOP + 16.4} 40 ${HUB_TOP + 16.4} L23 ${HUB_TOP + 14.6} Q18.6 ${HUB_TOP + 14} 16.4 ${HUB_TOP + 11} Z`} fill="#C6CEDC" {...none} />
    {Array.from({ length: 12 }, (_, i) => {
      const a = (((i * 30 - turn * 48 + 90) % 360) + 360) % 360 - 90;
      if (a > 76 || a < -76) return null;
      const y = Math.sin((a * Math.PI) / 180);
      const c = Math.cos((a * Math.PI) / 180);
      return <path key={i} d={`M${n1(19 - 2 * c)} ${n1(HUB_TOP + y * 13.4)} L38 ${n1(HUB_TOP + y * 16)}`} stroke={NICKEL_D} strokeWidth={0.6 + 3 * c} strokeLinecap="round" />;
    })}
    <path d={`M43.4 ${HUB_TOP - 19} V${HUB_TOP + 19}`} stroke={INK} strokeWidth="2.2" />
    {MARKS.map((mark, i) => {
      const a = ((i - turn) * 48 * Math.PI) / 180;
      const c = Math.cos(a);
      if (Math.abs(a) > 1.45) return null;
      return <g key={mark} transform={`translate(53 ${n1(HUB_TOP + Math.sin(a) * 19.4)}) scale(1 ${c.toFixed(4)})`}><text textAnchor="middle" y={i ? 6.2 : 6} fontFamily="Inter" fontWeight="800" fontSize={i ? 17 : 18} fill={i ? INK : BLUE} stroke="none">{mark}</text></g>;
    })}
  </g>
);

/** Round window into the valve: liquid pushes the pin, the disc closes the seat, the spring pushes back. */
const ValveView: React.FC<{ t: number }> = ({ t }) => {
  const s = heatAt(t);
  const push = (1 - s.lift) * 7; // way of the pin
  const warmth = Math.min(1, Math.max(0, (s.sensor - 13) / 9));
  const liquid = `rgb(${Math.round(90 + warmth * 150)} ${Math.round(150 - warmth * 60)} ${Math.round(240 - warmth * 180)})`;
  const wall = -12.5 + push;
  const disc = 10 + push; // right face; the seat is at 17
  const fold = (k: number) => n1(-23 + ((wall + 23) * k) / 6);
  // rim: 6 to 28 degrees over 270 degrees of the circle, open at the bottom
  const spot = (degrees: number, r: number) => { const a = ((-225 + ((degrees - 6) / 22) * 270) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const arc = (to: number) => { const [[ax, ay], [bx, by]] = [spot(6, 30.2), spot(to, 30.2)]; return `M${n1(ax)} ${n1(ay)} A30.2 30.2 0 ${(to - 6) / 22 > 2 / 3 ? 1 : 0} 1 ${n1(bx)} ${n1(by)}`; };
  const want = -225 + ((setAt(t) - 6) / 22) * 270;
  return (
    <g>
      <circle r="34" fill={PAPER} {...o} strokeWidth={LINE} />
      <path d={arc(28)} fill="none" stroke="#D8DFEA" strokeWidth="4.6" strokeLinecap="round" />
      {Array.from({ length: 22 }, (_, i) => {
        const [from, to] = [6 + i, Math.min(7.3 + i, s.room)];
        if (to <= from) return null;
        const [[ax, ay], [bx, by]] = [spot(from, 30.2), spot(to, 30.2)];
        return <path key={i} d={`M${n1(ax)} ${n1(ay)} A30.2 30.2 0 0 1 ${n1(bx)} ${n1(by)}`} fill="none" stroke={ROOM_COLORS[Math.min(ROOM_COLORS.length - 1, Math.floor(i / 3))]} strokeWidth="4.6" />;
      })}
      <circle r="27" fill="#EAF0F8" {...o} strokeWidth="2.2" />
      <Own.clipPath id="heating-view"><circle r="25.9" /></Own.clipPath>
      <Own.g clipPath="url(#heating-view)">
        {/* channel: up from below, through the seat, out to the radiator */}
        <path d="M5 -9 H18 V9 H17 V30 H5 Z" fill={heatColor(s.pipe)} />
        <path d="M18 -9 H30 V9 H18 Z" fill={heatColor(s.top[0])} />
        {[0, 1, 2, 3].map((i) => { const q = ((s.phase + i) % 4) / 4; return <circle key={i} cx={8.4 + (i % 2) * 3.8} cy={27 - q * 17} r="1.7" fill={PAPER} opacity={0.95 * Math.sin(Math.PI * q)} />; })}
        {[0, 1].map((i) => { const q = ((s.phase + i * 2) % 4) / 4; return <circle key={i} cx={18 + q * 8} cy={i * 3 - 1.5} r="1.7" fill={PAPER} opacity={0.95 * Math.sin(Math.PI * q)} />; })}
        <path d="M3 -30 V-3.6 M3 3.6 V30 M3 -11.5 H30 M30 11.5 H19 V30" fill="none" stroke={INK} strokeWidth="7" />
        <path d="M3 -30 V-5 M3 5 V30 M3 -11.5 H30 M30 11.5 H19 V30" fill="none" stroke={BRASS} strokeWidth="3.6" />
        <path d="M19 -10 V-4.6 M19 4.6 V10" stroke={INK} strokeWidth="4.6" />
        <path d="M19 -10.4 V-6 M19 6 V10.4" stroke={BRASS} strokeWidth="2" />
        {/* spring round the pin, pressed together when the valve closes */}
        <path d={`M${n1(wall)} 0 H${n1(disc)}`} stroke={INK} strokeWidth="4.4" />
        <path d={`M${n1(wall)} 0 H${n1(disc)}`} stroke={NICKEL} strokeWidth="2" />
        <path d={`M${n1(wall + 1)} -6 ${[1, 2, 3, 4, 5].map((k) => `L${n1(wall + 1 + ((-1.4 - wall) * k) / 5)} ${k % 2 ? 6 : -6}`).join(" ")}`} fill="none" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
        <rect x={disc - 3.6} y="-7" width="3.8" height="14" rx="1.2" fill="#3B4252" stroke={INK} strokeWidth="1.4" />
        {/* capsule with the liquid */}
        <path d={`M-34 -15 H-23 L${fold(1)} -11.4 L${fold(2)} -15 L${fold(3)} -11.4 L${fold(4)} -15 L${fold(5)} -11.4 L${fold(6)} -14 V14 L${fold(5)} 11.4 L${fold(4)} 15 L${fold(3)} 11.4 L${fold(2)} 15 L${fold(1)} 11.4 L-23 15 H-34 Z`} fill={liquid} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d={`M-22 -7 H${n1(wall - 3.4)}`} stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </Own.g>
      <g transform={`rotate(${n1(want)})`}><path d="M27.4 0 L36 -4.4 V4.4 Z" fill={YELLOW} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /></g>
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
  const sway = (i: number) => (0.5 + air * 1.6 + cold * 2) * (Math.sin(t / 17 + i * 1.7) + 0.4 * Math.sin(t / 13 + i));
  return (
    <>
      <defs>
        {s.ribs.map((cells, i) => (
          <Own.linearGradient key={i} id={`heating-rib-${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={TOP} y2={LOW}>
            <stop offset="0.1" stopColor={heatColor(s.top[i])} />
            {cells.map((c, j) => <stop key={j} offset={0.16 + ((j + 0.5) / CELLS) * 0.82} stopColor={heatColor(c)} />)}
          </Own.linearGradient>
        ))}
      </defs>
      {/* warm air */}
      {Array.from({ length: WISPS }, (_, n) => {
        const w = wispAt(n, t, MID);
        if (!w || w.power < 0.08) return null;
        const points = w.points.map((p) => ({ ...p, y: TOP - 5 - p.y }));
        return <path key={n} d={ribbon(points)} {...none} fill={n % 3 === 0 ? "#F9B53C" : n % 3 === 1 ? "#F58A3A" : "#EE5F3A"} opacity={Math.min(1, (w.power - 0.08) * 1.5)} />;
      })}
      <g transform={`translate(0 ${n1(rise)})`} opacity={ease(t, 0, 5)}>
        {/* floor boards */}
        <path d="M22 180 H186 Q193 180 192 185 Q191 192 182 192 H30 Q12 192 13 186 Q14 180 22 180 Z" fill="#D9A066" {...o} strokeWidth={LINE} />
        <path d="M16 186.4 H190 M58 181.6 V186 M116 181.6 V186 M164 181.6 V186 M38 187 V190.6 M92 187 V190.6 M142 187 V190.6" stroke="#A9713E" strokeWidth="1.6" />
        {/* felt slippers */}
        {[[43, -1.6], [33, 1]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M-19 181 V177.4 Q-19 175 -16.4 175 H2 V181 Z" fill="#E8C9A0" {...d} strokeWidth={2.6} />
            <path d="M-6 181 L-3.4 168.6 Q-2.6 165.8 1 166.2 Q17 168 19 177 Q19.8 181 16.6 181 Z" fill={RED} {...d} strokeWidth={2.6} />
            <path d="M3 180 Q14 178.6 17.6 175.6 Q19 179.7 16.4 179.7 Z" fill={RED_D} {...none} />
            <path d="M-4.6 178 L-2.4 168.4" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
            <path d="M-4.6 178 L-2.4 168.4" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
            <path d="M-19 182 H17.6" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          </g>
        ))}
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
              <Own.path d={RIB(x)} fill={`url(#heating-rib-${i})`} {...d} strokeWidth={2.8} />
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
        <text x="116.5" y="110" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="8.4" fill={INK} stroke="none">{count}</text>
        <path d="M111 117 H122" stroke={NICKEL_D} strokeWidth="1.8" strokeLinecap="round" />
        {/* wool socks */}
        {[153, 172].map((x, i) => (
          <g key={x} transform={`rotate(${n1(sway(i))} ${x} ${TOP - 1})`}>
            <g transform={`translate(${x} ${TOP + 4})`}>
              <path d={SOCK} fill={BLUE} {...d} />
              <path d="M3.4 -5 H5 V19 L10.6 25.4 Q12.8 30 9 31.8 Q8.6 27 3.4 22 Z" fill={BLUE_D} {...none} />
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
      <g transform={`translate(70 ${HUB_TOP - 8}) scale(${Math.max(0, view).toFixed(4)}) translate(-70 ${8 - HUB_TOP})`} opacity={ease(t, 4, 9)}>
        <path d={`M50.6 74 L70.6 ${HUB_TOP - 7.6} L64.6 66.6 Z`} fill={PAPER} {...o} strokeWidth={LINE} />
        <g transform="translate(42 43)"><ValveView t={t} /></g>
      </g>
      {/* open window: cold air runs along the floor and past the head, with snow in it */}
      {cold > 0 && [0, 1, 2].map((i) => {
        const points = Array.from({ length: 15 }, (_, k) => { const u = k / 14; return { x: 8 + u * 52, y: 131 + i * 12 + 4 * Math.sin((u * 1.1 - t / 34 + i * 0.3) * Math.PI * 2), half: 2.6 * Math.sin(Math.PI * u) ** 0.8 }; });
        return <path key={i} d={ribbon(points)} fill={COLD_AIR} opacity={cold} />;
      })}
      {cold > 0 && Array.from({ length: 7 }, (_, i) => {
        const q = (((t - 290) / 46 + i * 0.29) % 1 + 1) % 1;
        const size = 4.4 * Math.sin(Math.PI * q) ** 0.6 * cold;
        return <g key={i} transform={`translate(${n1(10 + q * 50)} ${n1(127 + ((i * 17) % 36) + 5 * q + 2 * Math.sin(q * 7 + i))}) rotate(${n1(q * 140 + i * 30)}) scale(${(size / 4.4).toFixed(4)})`}><path d="M0 -4.4 V4.4 M-3.8 -2.2 L3.8 2.2 M-3.8 2.2 L3.8 -2.2" stroke={BLUE} strokeWidth="1.8" strokeLinecap="round" /></g>;
      })}
    </>
  );
};
