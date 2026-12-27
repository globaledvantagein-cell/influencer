import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { blend, lamp, soft } from "./calm";
import { type Dot, linePath } from "./paperShapes";

/**
 * Office block: a tower of pale stone with four storeys and a lower glass wing beside it. Windows light up floor by
 * floor, blinds hang at different heights, the flag on the roof waves, the sliding door at the entrance opens under its
 * yellow awning. Cornice and sills stand out, the roof carries a cooling unit and an aerial, two trimmed trees stand outside.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const WALL = "#F4F1EA";
const WALL_D = "#DAD6CB";
const JOINT = "#C2BDB0";
const BLINDS = [5, 9, 3, 7, 0, 11, 4, 8, 6, 0, 10, 5]; // how far each blind is let down
const Tree: React.FC<{ x: number; stir: number }> = ({ x, stir }) => (
  <g {...line}>
    <path d={`M${x} 176 V158`} strokeWidth="5" /><path d={`M${x} 172 V160`} stroke="#A65E33" strokeWidth="2" />
    <g transform={`rotate(${stir.toFixed(3)} ${x} 164)`}>
      <circle cx={x} cy="151" r="10.4" fill={GREEN} strokeWidth="3.4" />
      <path d={`M${x + 3.4} 142.6 A9 9 0 0 1 ${x - 3} 159.4 A12 12 0 0 0 ${x + 3.4} 142.6 Z`} fill={GREEN_D} stroke="none" />
      <path d={`M${x - 6} 149 q0.6 -4 4 -5.4`} fill="none" stroke="#7ED6A3" strokeWidth="1.8" />
    </g>
    <path d={`M${x - 6.6} 172 H${x + 6.6} L${x + 5} 181 H${x - 5} Z`} fill="#A65E33" strokeWidth="2.6" /><path d={`M${x - 6.2} 175 H${x + 6.2}`} strokeWidth="1.2" />
  </g>
);

export const BuildingObject: Draw = ({ t }) => {
  const cloth = (from: number): Dot[] => Array.from({ length: 8 }, (_, k): Dot => { const p = k / 7; return [88 + p * 25, from + Math.sin(t / 10 - p * 4.4) * 2 * p + p * 0.8]; });
  const open = soft(t, 40, 62) * (1 - 0.45 * lamp(Math.max(0, t - 62), 190));
  const stir = Math.sin(t / 19) * 1.6;
  return (
    <>
      {/* roof of the tower: flag, aerial, cooling unit */}
      <g {...line}>
        <path d="M88 26 V7" strokeWidth="4.4" /><path d="M88 25 V8" stroke="#C3CBD8" strokeWidth="1.4" />
        <path d={linePath([...cloth(8), ...cloth(19).reverse()])} fill={RED} strokeWidth="2.8" />
        <path d={linePath([...cloth(15.2), ...cloth(17.8).reverse()])} fill={RED_D} stroke="none" />
        <circle cx="88" cy="6.4" r="2.4" fill={YELLOW} strokeWidth="1.6" />
        <path d="M46 24 V9 M41 12.4 H51 M42.6 16.6 H49.4" strokeWidth="2.2" />
        <rect x="58" y="14" width="19" height="11" rx="1.4" fill={GREY} strokeWidth="2.8" />
        <path d="M61.4 17.4 H73.6 M61.4 20.6 H73.6" strokeWidth="1.3" />
      </g>
      {/* glass wing: panes from edge to edge, light across them, its own roof */}
      <g {...line}>
        <rect x="122" y="84" width="60" height="98" fill={BLUE} strokeWidth="5" />
        {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => {
          const on = soft(t, 24 + r * 6 + c * 4, 42 + r * 6 + c * 4) * ((r * 2 + c) % 5 === 1 ? 0 : 1);
          return <rect key={`${r}${c}`} x={134 + c * 15.4} y={93 + r * 17.4} width="13" height="14" fill={blend(on, c === 2 ? "#A9C4F5" : SKY, c === 2 ? "#F2B52E" : YELLOW)} strokeWidth="1.7" />;
        }))}
        {[0, 1, 2].map((r) => <path key={r} d={`M136.4 ${104 + r * 17.4} L143.4 ${95.4 + r * 17.4}`} stroke={PAPER} strokeWidth="1.5" opacity="0.7" />)}
        <path d="M134 164.4 H178.4" stroke={BLUE_D} strokeWidth="4" strokeLinecap="butt" />
        <rect x="150" y="169" width="22" height="13" fill={BLUE_L} strokeWidth="1.8" /><path d="M161 169 V182" strokeWidth="1.6" />
        <path d="M150 77 V70 H168 V77" fill={GREY} strokeWidth="2.8" /><path d="M154 73.4 H164" strokeWidth="1.3" />
        <rect x="118" y="78" width="68" height="8" rx="2" fill={PAPER_D} strokeWidth="4" />
      </g>
      {/* tower: front, shaded side part, courses of stone at the foot */}
      <rect x="30" y="28" width="100" height="154" fill={WALL} {...line} strokeWidth="5" />
      <rect x="116.4" y="30.5" width="11.1" height="149" fill={WALL_D} />
      <path d="M32.5 150 H127.5 M32.5 159.6 H56 M104 159.6 H127.5 M32.5 169.2 H56 M104 169.2 H127.5 M44 150 V159.6 M52 159.6 V169.2 M40 169.2 V179.5 M116 150 V159.6 M109 159.6 V169.2 M120 169.2 V179.5" stroke={JOINT} strokeWidth="1.4" />
      {[0, 1, 2, 3].map((r) => (
        <g key={r}>
          {r > 0 && <path d={`M32.5 ${38.4 + r * 25.8} H127.5`} stroke={JOINT} strokeWidth="1.4" />}
          {[0, 1, 2].map((c) => {
            const on = soft(t, 6 + (3 - r) * 8 + c * 3, 24 + (3 - r) * 8 + c * 3);
            const [x, y] = [39 + c * 27, 42.6 + r * 25.8];
            const blind = BLINDS[r * 3 + c];
            return (
              <g key={c} {...line}>
                <rect x={x} y={y} width="19" height="16.6" fill={blend(on, SKY, YELLOW)} strokeWidth="2.4" />
                <path d={`M${x + 1.4} ${y + 15.4} L${x + 8} ${y + 7} V${y + 15.4} Z M${x + 11.4} ${y + 15.4} L${x + 17.6} ${y + 7} V${y + 15.4} Z`} fill={blend(on, PAPER, YELLOW_L)} stroke="none" />
                {blind > 0 && <><rect x={x + 1.2} y={y + 1.2} width="16.6" height={blind} fill={PAPER} stroke="none" /><path d={Array.from({ length: Math.floor(blind / 2.6) }, (_, k) => `M${x + 1.2} ${y + 3 + k * 2.6} h16.6`).join(" ")} stroke="#C9D1DF" strokeWidth="0.9" /></>}
                <path d={`M${x + 9.5} ${y} v16.6`} strokeWidth="1.8" strokeLinecap="butt" />
                <rect x={x} y={y} width="19" height="16.6" fill="none" strokeWidth="2.4" />
                <rect x={x - 2.4} y={y + 16.6} width="23.8" height="3.4" rx="1" fill={PAPER} strokeWidth="1.8" />
              </g>
            );
          })}
        </g>
      ))}
      {/* cornice in two steps */}
      <g {...line}>
        <rect x="30" y="29" width="100" height="6.4" fill={PAPER_D} strokeWidth="2.6" />
        <path d={Array.from({ length: 11 }, (_, i) => `M${36 + i * 8.8} 31.8 v1.2`).join(" ")} strokeWidth="1.8" />
        <rect x="25" y="22" width="110" height="8" rx="2" fill="#5E6878" strokeWidth="4.4" />
        <path d="M30 25.4 H96" stroke="#9AA3B2" strokeWidth="1.8" />
      </g>
      {/* entrance: lit hall, two sliding panes, steps, awning */}
      <g {...line}>
        <rect x="60" y="158" width="40" height="24" fill={INK} strokeWidth="3.6" />
        <rect x="61" y="158" width="38" height="22" fill={blend(soft(t, 8, 30), "#2B3350", YELLOW_L)} stroke="none" />
        <path d="M80 158 v3" strokeWidth="1.8" /><circle cx="80" cy="162.6" r="2" fill={YELLOW} strokeWidth="1.2" /><path d="M74 180 v-6 h12 v6" fill="#A65E33" strokeWidth="1.8" />
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${(side * open * 10).toFixed(3)} 0)`}>
            <rect x={side < 0 ? 62 : 80} y="157" width="18" height="23" fill={BLUE_L} fillOpacity="0.86" strokeWidth="2.2" />
            <path d={side < 0 ? "M66 175 L74 163" : "M84 175 L92 163"} stroke={PAPER} strokeWidth="1.8" opacity="0.8" />
            <path d={`M${80 + side * 3.4} 167 v6`} strokeWidth="1.8" />
          </g>
        ))}
        {/* the panes slide behind the wall */}
        <path d="M49.4 156 H59.4 V179.6 H49.4 Z M100.6 156 H110.6 V179.6 H100.6 Z" fill={WALL} stroke="none" />
        <path d="M49 159.6 H58 M102 159.6 H111 M49 169.2 H58 M102 169.2 H111 M52 159.6 V169.2 M109 159.6 V169.2" stroke={JOINT} strokeWidth="1.4" />
        <path d="M59.4 156 V181 M100.6 156 V181" strokeWidth="3.2" />
        <rect x="53" y="179" width="54" height="5" rx="1.6" fill={GREY} strokeWidth="2.6" />
        <path d={`M58 145.6 H102 L110 157.4 ${Array.from({ length: 6 }, () => "q-5 5.4 -10 0").join(" ")} Z`} fill={YELLOW} strokeWidth="3.6" />
        {[1, 3, 5].map((i) => { const [a, b, c, e] = [58 + i * 7.33, 58 + (i + 1) * 7.33, 50 + (i + 1) * 10, 50 + i * 10]; return <path key={i} d={`M${a} 147.4 H${b} L${c} 157.4 q-5 3.4 -10 0 L${e} 157.4 Z`} fill={PAPER} stroke="none" />; })}
        <path d="M57.4 146.4 H102.6 L104 148.6 H56 Z" fill={YELLOW_D} stroke="none" />
        <path d={`M58 145.6 H102 L110 157.4 ${Array.from({ length: 6 }, () => "q-5 5.4 -10 0").join(" ")} Z`} fill="none" strokeWidth="3.6" />
      </g>
      <Tree x={41} stir={stir} /><Tree x={119.4} stir={-stir} />
      <path d="M8 183.4 H193" {...line} strokeWidth="5" />
    </>
  );
};
