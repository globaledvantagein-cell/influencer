import React from "react";
import { blend, lamp, loop, puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, SKY, YELLOW, YELLOW_D, YELLOW_L, reach } from "./objectStyle";
import { type Dot, createTurn, createView, linePath, ring, roundRect } from "./paperShapes";
import { Line, Slab, Tube } from "./SolidParts";
import { curveDots, growFrom, hullOf } from "./solidShapes";

/**
 * Wi-Fi: a router seen from its back, where the sockets are. The network plug slides into the blue socket until its latch
 * snaps in, the lamps on the lid come on one after the other from power to radio, the aerials unfold, waves go out and the
 * phone next to it wakes up. Housing, plug and phone are drawn in true perspective; the cable has two real ends.
 */
const NAVY = "#14264A";
const [CASE, CASE_D, CASE_L] = ["#E9EDF4", "#BFC7D5", "#FFFFFF"];
const [CLEAR, CLEAR_D] = ["#DCEBF7", "#A9BFD6"];
const [BLACK, BLACK_L] = ["#2B303B", "#5C6474"];

/* the router: x to the right, y away from us, z up */
const view = createView({ tilt: 30, far: 700, at: [103, 174] });
const [HALF, DEEP, HIGH] = [63, 62, 27];
const LID = roundRect(-HALF, -DEEP, HALF, 0, [15, 15, 5, 5], 7); // seen from above: v = -y
const lid = (u: number, v: number) => view(u, -v, HIGH);
const floor = (u: number, v: number) => view(u, -v, 3);
const rear = (x: number, z: number) => view(x, 0, z);
const BODY = hullOf([...LID.map(([u, v]) => lid(u, v)), ...LID.map(([u, v]) => floor(u, v))]);
const REAR = [rear(-HALF + 3, HIGH), rear(HALF - 3, HIGH), rear(HALF - 3, 3), rear(-HALF + 3, 3)];
const SEAM = [rear(-HALF + 1, HIGH - 3.4), rear(HALF - 1, HIGH - 3.4)];
const SLOTS = Array.from({ length: 17 }, (_, i) => [lid((i - 8) * 5.6, -53), lid((i - 8) * 5.6, -34)]);

/* sockets in the back wall: x of the middle, colour */
const SOCKETS: [x: number, fill: string][] = [[-26, BLUE], [-8, YELLOW], [4.6, YELLOW], [17.2, YELLOW], [29.8, YELLOW]];
/** The opening of a network socket: a wide hole with the notch for the latch on top. */
const hole = (x: number): Dot[] => ([[-4.6, 16.4], [-2.2, 16.4], [-2.2, 18.8], [2.2, 18.8], [2.2, 16.4], [4.6, 16.4], [4.6, 9.4], [-4.6, 9.4]] as Dot[]).map(([u, z]) => rear(x + u, z));
const plate = (x: number, half: number, low: number, high: number) => roundRect(x - half, -high, x + half, -low, 1.2, 3).map(([u, v]) => rear(u, -v));
const PLUG_X = SOCKETS[0][0];

/* the wall box at the left where the line comes in */
const BOX: Dot[] = roundRect(-10, -12, 10, 12, 2.6, 4);
const boxOn = createTurn({ at: [19, 157], yaw: 24, pitch: -10 });
const phoneOn = createTurn({ at: [181, 157], yaw: -20, pitch: -8, roll: 7 });
const PHONE = roundRect(-10.6, -21, 10.6, 21, 3.8, 5);
const SCREEN = roundRect(-8.8, -19, 8.8, 19, 2.4, 4);

const AERIALS: [x: number, lean: number][] = [[-56, -13], [-46, -4], [46, 4], [56, 13]];

const Aerial = ({ x, lean, t, order }: { x: number; lean: number; t: number; order: number }) => {
  const up = soft(t, 2 + order * 3, 26 + order * 3);
  const [jx, jy] = rear(x, 17);
  const angle = lean * up + (1 - up) * (lean < 0 ? -34 : 34) + Math.sin(t / 26 + order * 1.7) * 0.5;
  return (
    <>
      {/* knuckle that is screwed on, then the hinge */}
      <rect x={jx - 3.6} y={jy - 2} width="7.2" height="7" rx="1.6" fill={BLACK_L} stroke={INK} strokeWidth="2" />
      <path d={`M${jx - 1.4} ${jy - 1} v5 M${jx + 1.4} ${jy - 1} v5`} stroke={INK} strokeWidth="0.9" />
      <g transform={`translate(${jx.toFixed(2)} ${(jy - 3).toFixed(2)}) rotate(${angle.toFixed(2)})`}>
        <path d="M-3.8 1 V-60 Q-3.8 -65 0 -65 Q3.8 -65 3.8 -60 V1 Q3.8 3.6 0 3.6 Q-3.8 3.6 -3.8 1 Z" fill={BLACK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M0.8 -63 Q2.6 -62.4 2.6 -60 V1 Q2.6 2 1.4 2.2 Z" fill="#171A21" />
        <path d="M-2.2 -58 V-8" stroke={BLACK_L} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M-3 -5 H3 M-3 -7 H3" stroke={BLACK_L} strokeWidth="0.8" />
        <circle r="1.5" cy="-0.4" fill={GREY} stroke={INK} strokeWidth="0.9" />
      </g>
    </>
  );
};

/** The small signs beside the lamps: power, line, radio, network, telephone. */
const SIGNS = ["M0 -2.6 V0 M-1.8 -1.6 A2.6 2.6 0 1 0 1.8 -1.6", "M-2.6 0 A2.6 2.6 0 1 0 2.6 0 A2.6 2.6 0 1 0 -2.6 0 M-2.6 0 H2.6 M0 -2.6 Q-1.8 0 0 2.6 Q1.8 0 0 -2.6", "M-3 -0.6 A4.2 4.2 0 0 1 3 -0.6 M-1.6 0.9 A2.2 2.2 0 0 1 1.6 0.9 M0 2.2 V2.3", "M0 -2.4 V0 M-2.6 2.4 V0 H2.6 V2.4", "M-2 -2.4 Q-2.6 2.4 2.4 2 L2 0.4 L0.6 0.8 Q-0.8 0 -0.8 -1.2 L-0.2 -2.2 Z"];

export const WifiObject: Draw = ({ t }) => {
  const ON = 28;
  const plug = reach(t, [4, 28], [1, 0]); // 1 = still away from the socket
  const isOn = soft(t, ON, ON + 14);
  const reached = soft(t, ON + 32, ON + 50);
  const [px, py] = rear(PLUG_X, 13);
  const [dx, dy] = [-6 * plug, 13 * plug]; // it comes straight out of the back wall, towards us
  const cable = curveDots([[25, 164], [31, 172], [40, 178.6], [54 + dx * 0.4, 181 + dy * 0.05], [px + dx - 3, py + dy + 13], [px + dx, py + dy + 7]], 9);
  return (
    <>
      {/* desk */}
      <path d="M8 152 H192 L197 183 H3 Z" fill="#D6A468" />
      <path d="M8 152 H40 L28 183 H3 Z" fill="#E7BE88" opacity="0.7" />
      <path d="M12 158 H34 M150 156 H172 M8 178 H22 M112 180.4 H150 M166 176 H190" stroke="#A9743F" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M3 183 H197 V187 Q197 190 194 190 H6 Q3 190 3 187 Z" fill="#A9743F" />
      <path d="M8 152 H192 L197 183 V187 Q197 190 194 190 H6 Q3 190 3 187 V183 Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M4 183 H196" stroke={INK} strokeWidth="2" />

      {/* waves: rings that go out from the sign, then the sign itself, its arcs lighting up in turn */}
      {[0, 1, 2].map((i) => {
        const p = loop(t, ON + 34 + i * 30, 90);
        const r = 38 + p * 26;
        return p > 0 && <path key={i} d={`M${100 - r * 0.77} ${66 - r * 0.64} A${r} ${r} 0 0 1 ${100 + r * 0.77} ${66 - r * 0.64}`} fill="none" stroke={BLUE_L} strokeWidth={4.4 * (1 - p) + 0.8} strokeLinecap="round" opacity={puff(p, 0.25) * 0.7} />;
      })}
      <g transform="translate(100 66)">
        {[13, 25, 37].map((r, i) => {
          const arc = `M${-r * 0.77} ${-r * 0.64} A${r} ${r} 0 0 1 ${r * 0.77} ${-r * 0.64}`;
          return (
            <g key={r} {...growFrom(soft(t, ON + 8 + i * 6, ON + 24 + i * 6), 0, 0)}>
              <path d={arc} fill="none" stroke={INK} strokeWidth="11.4" strokeLinecap="round" />
              <path d={arc} fill="none" stroke={blend(lamp(t - i * 11, 66), BLUE_L, BLUE)} strokeWidth="6.4" strokeLinecap="round" />
              <path d={`M${-r * 0.7} ${-r * 0.76 - 0.6} A${r + 1} ${r + 1} 0 0 1 ${r * 0.1} ${-r - 1}`} fill="none" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
            </g>
          );
        })}
        <g {...growFrom(soft(t, ON + 2, ON + 16), 0, 0)}><circle r="6" fill={BLUE} stroke={INK} strokeWidth="2.6" /><path d="M-3 -1.6 Q-2.2 -3.4 -0.4 -3.6" fill="none" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" /></g>
      </g>

      {/* wall box with the line: the far end of the cable */}
      <ellipse cx="22" cy="172" rx="15" ry="3.4" fill={INK} opacity="0.2" />
      <Slab on={boxOn} dots={BOX} back={-9} front={0} fill={PAPER_D} dark={CASE_D} light={PAPER} face={PAPER} line={3.4}>
        <Line dots={roundRect(-7, -9, 7, 3, 1.4, 3).map(([x, y]) => boxOn(x, y))} fill="#F2F4F8" stroke={GREY} width={1.2} />
        {[-3.4, 3.4].map((x) => <Line key={x} dots={roundRect(x - 2.4, -5.6, x + 2.4, -0.6, 0.5, 2).map(([a, b]) => boxOn(a, b))} fill={INK} />)}
        <Line dots={ring(0, 7.4, 1.4, 14).map(([x, y]) => boxOn(x, y))} fill={GREY} stroke={INK} width={0.9} />
      </Slab>

      {/* housing: shadow, sides, lid with its slots and lamps, back wall */}
      <Line dots={[[-HALF - 1, 5], [HALF + 5, 5], [HALF + 6, -DEEP], [-HALF + 8, -DEEP]].map(([u, v]) => view(u, -v))} fill={INK} opacity={0.2} />
      <Line dots={BODY} fill={CASE_D} />
      <Line dots={LID.map(([u, v]) => lid(u, v))} fill={CASE_L} />
      <Line dots={[lid(18, -DEEP), lid(HALF - 15, -DEEP), ...LID.slice(8, 16).map(([u, v]) => lid(u, v)), lid(HALF, 0), lid(-2, 0)]} fill={CASE} />
      <Line dots={LID.map(([u, v]) => lid(u, v))} stroke={INK} width={2.2} />
      {SLOTS.map((dots, i) => <React.Fragment key={i}><Line dots={dots} isOpen stroke={INK} width={2.6} /><Line dots={dots.map(([x, y]): Dot => [x + 0.5, y])} isOpen stroke={BLACK_L} width={0.9} /></React.Fragment>)}
      {/* lamp strip: a dark window in the lid, a lamp and its sign for each */}
      <Line dots={roundRect(-31, -26, 31, -5, 3.4, 4).map(([u, v]) => lid(u, v))} fill={NAVY} stroke={INK} width={1.8} />
      {SIGNS.map((sign, i) => {
        const on = soft(t, ON + i * 5, ON + 14 + i * 5);
        const [x, y] = lid(-23 + i * 11.5, -9.6);
        const [sx, sy] = lid(-23 + i * 11.5, -18.4);
        const glow = i === 2 || i === 3 ? lamp(t + i * 23, 52 + i * 9) : 1;
        return (
          <g key={i}>
            {on > 0 && <ellipse cx={x} cy={y} rx={4.6} ry={2.4} fill="#7ED6A3" opacity={on * glow * 0.35} />}
            <ellipse cx={x} cy={y} rx="2.7" ry="1.4" fill={blend(on, "#2A4175", blend(glow, GREEN_D, "#8FF0B8"))} />
            <path d={sign} transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)}) scale(1.05 0.8)`} fill="none" stroke={blend(on, "#4D66A0", SKY)} strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}
      <Line dots={REAR} fill={CASE} />
      <Line dots={[rear(HALF - 15, HIGH), rear(HALF - 3, HIGH), rear(HALF - 3, 3), rear(HALF - 9, 3)]} fill={CASE_D} opacity={0.8} />
      <Line dots={SEAM} isOpen stroke={CASE_D} width={1.4} />
      <Line dots={BODY} stroke={INK} width={4.4} />
      {[-HALF + 10, HALF - 10].map((x) => { const [fx, fy] = rear(x, 1.4); return <path key={x} d={`M${fx - 5} ${fy - 0.6} H${fx + 5} L${fx + 4} ${fy + 2.6} H${fx - 4} Z`} fill={INK} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />; })}
      {/* sockets: coloured frames, the hole with its eight contacts, a lamp above each */}
      <Line dots={plate(PLUG_X, 7, 7.6, 20.6)} fill={BLUE} stroke={INK} width={1.7} />
      <Line dots={plate(10.9, 26, 7.6, 20.6)} fill={YELLOW} stroke={INK} width={1.7} />
      <Line dots={[rear(PLUG_X - 5.6, 19.6), rear(PLUG_X + 5.6, 19.6)]} isOpen stroke={BLUE_L} width={1} />
      <Line dots={[rear(-13.6, 19.6), rear(35.4, 19.6)]} isOpen stroke={YELLOW_L} width={1} />
      {SOCKETS.map(([x], i) => (
        <g key={x}>
          <Line dots={hole(x)} fill={INK} stroke={INK} width={0.8} />
          <path d={Array.from({ length: 5 }, (_, k) => { const [cx, cy] = rear(x - 3 + k * 1.5, 11.2); return `M${cx.toFixed(2)} ${cy.toFixed(2)} v2.2`; }).join(" ")} stroke={YELLOW_D} strokeWidth="0.7" />
          {i > 1 && <Line dots={[rear(x - 6.3, 8.4), rear(x - 6.3, 20)]} isOpen stroke={YELLOW_D} width={0.9} />}
        </g>
      ))}
      {/* push button, reset hole and the round power socket */}
      <Line dots={plate(-37.6, 2.4, 11, 17)} fill={PAPER} stroke={INK} width={1.3} />
      <Line dots={ring(39.4, -14, 2.5, 20).map(([u, v]) => rear(u, -v))} fill={INK} />
      <Line dots={ring(39.4, -14, 0.9, 12).map(([u, v]) => rear(u, -v))} fill={GREY} />
      {AERIALS.map(([x, lean], i) => <Aerial key={x} x={x} lean={lean} t={t} order={i} />)}

      {/* the cable and its plug: clear housing with gold contacts, the latch on top, a boot at the back */}
      <g transform="translate(1.6 3.6)"><Line dots={cable} isOpen stroke={INK} width={5} opacity={0.18} /></g>
      <Tube dots={cable} fill={YELLOW} light={YELLOW_L} width={3.4} line={1.7} />
      {isOn > 0 && <Line dots={cable} isOpen stroke={PAPER} width={1.4} dash="3 13" shift={-t * 0.7} opacity={isOn * 0.85} />}
      <g transform={`translate(${(px + dx).toFixed(2)} ${(py + dy).toFixed(2)}) scale(${(1 + plug * 0.16).toFixed(3)})`}>
        {/* the part that goes into the socket is only seen while it is outside */}
        {plug > 0.03 && <g opacity={Math.min(1, plug * 5)}><path d="M-4.4 -9 H4.4 V1 H-4.4 Z" fill={CLEAR} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" /><path d="M-3 -8 V-4.6 M-1.5 -8 V-4.6 M0 -8 V-4.6 M1.5 -8 V-4.6 M3 -8 V-4.6" stroke={YELLOW_D} strokeWidth="0.8" /></g>}
        <path d="M-5 -3.4 H5 V3 L3.4 7.6 H-3.4 L-5 3 Z" fill={CLEAR} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M2 -2.4 H4 V2.8 L2.8 6.4 H1 Z" fill={CLEAR_D} />
        <path d={`M-1.7 -5.4 H1.7 L1.5 ${1.6 - plug * 1.4} H-1.5 Z`} fill={PAPER} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M-3.4 5.2 H3.4 L2.8 10.4 H-2.8 Z" fill={YELLOW} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M-2.6 7 H2.6 M-2.4 8.8 H2.4" stroke={YELLOW_D} strokeWidth="0.9" />
      </g>
      {/* the latch snaps in: three short rays */}
      {t > ON - 3 && t < ON + 26 && [-52, 0, 52].map((a) => { const p = (t - ON + 3) / 29; return <path key={a} d={`M0 ${-11 - soft(p, 0, 1) * 5} V${-14 - soft(p, 0, 1) * 7}`} stroke={YELLOW_D} strokeWidth="2.4" strokeLinecap="round" opacity={puff(p, 0.35)} transform={`translate(${px} ${py + 2}) rotate(${a})`} />; })}

      {/* phone, leaning, woken by the wave */}
      <g {...growFrom(soft(t, 4, 20), 183, 179)}>
        <ellipse cx="183" cy="179" rx="12" ry="2.8" fill={INK} opacity="0.2" />
        <Slab on={phoneOn} dots={PHONE} back={-3.4} front={0} fill={BLACK} dark={INK} light={BLACK_L} face={INK} line={3}>
          <Line dots={SCREEN.map(([x, y]) => phoneOn(x, y))} fill={blend(reached, "#222B44", SKY)} />
          {reached > 0 && (
            <g opacity={reached}>
              <Line dots={roundRect(-8.8, -19, 8.8, -10.6, [2.4, 2.4, 0, 0], 4).map(([x, y]) => phoneOn(x, y))} fill={BLUE} />
              {[0, 1, 2].map((i) => <Line key={i} dots={[phoneOn(-6, -4 + i * 4.4), phoneOn(6 - i * 2.6, -4 + i * 4.4)]} isOpen stroke={i ? GREY : BLUE_D} width={i ? 1.4 : 1.9} />)}
              <Line dots={roundRect(-6, 10, 6, 15.4, 2, 4).map(([x, y]) => phoneOn(x, y))} fill={GREEN} />
              <Line dots={[phoneOn(-1.9, 12.8), phoneOn(-0.5, 14.1), phoneOn(2.1, 11.4)]} isOpen stroke={PAPER} width={1.3} />
              {/* the sign of the radio net, small in the bar */}
              {[1.8, 3.6].map((r) => <Line key={r} dots={Array.from({ length: 7 }, (_, i) => { const a = ((-45 + i * 15) * Math.PI) / 180; return phoneOn(Math.sin(a) * r, -12.6 - Math.cos(a) * r); })} isOpen stroke={PAPER} width={1.1} />)}
            </g>
          )}
          <path d={linePath([phoneOn(-1.8, -17.6), phoneOn(1.8, -17.6)], true)} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </Slab>
      </g>
    </>
  );
};
