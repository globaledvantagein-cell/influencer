import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { soft, toAndFro } from "./calm";
import { growFrom } from "./solidShapes";

/**
 * Question: a signpost where two paths part. One board points to the right, one to the left, and the round sign with the
 * question mark turns a little from the one to the other. Post of wood with grain and a cap, boards bent from
 * sheet metal and held by clamps, the round sign on a steel tube that comes out of the post.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const WOOD = "#A9713F";
const WOOD_D = "#7B4D28";
const WOOD_L = "#CC9560";
const BLADES = [[30, 178, 0.7], [160, 176, 1], [172, 181, 0.8], [44, 182, 1]];
type BoardProps = { y: number; side: 1 | -1; fill: string; shade: string; light: string; ink: string; children: React.ReactNode };
/** A board that points away from the post; drawn to the right and mirrored for the left one, the sign on it is not. */
const Board: React.FC<BoardProps> = ({ y, side, fill, shade, light, ink, children }) => {
  const x = (u: number) => 100 + side * u;
  return (
    <g {...line}>
      <path d={`M${x(-15)} ${y} H${x(53)} L${x(75)} ${y + 16} L${x(53)} ${y + 32} H${x(-15)} Q${x(-18)} ${y + 32} ${x(-18)} ${y + 29} V${y + 3} Q${x(-18)} ${y} ${x(-15)} ${y} Z`} fill={fill} strokeWidth="5" />
      <path d={`M${x(-15.5)} ${y + 25} H${x(57.8)} L${x(52)} ${y + 29.5} H${x(-15.5)} Z`} fill={shade} stroke="none" />
      <path d={`M${x(-12)} ${y + 4.6} H${x(51)} L${x(66.6)} ${y + 16} L${x(51)} ${y + 27.4} H${x(-12)} Z`} fill="none" stroke={ink} strokeWidth="1.5" opacity="0.85" />
      <path d={`M${x(side > 0 ? 14 : 48)} ${y + 2.8} h34`} stroke={light} strokeWidth="1.6" />
      <circle cx={x(21)} cy={y + 16} r="8.2" fill={ink} strokeWidth="1.8" />
      <g transform={`translate(${x(21)} ${y + 16})`}>{children}</g>
      <path d={side > 0 ? `M${x(34)} ${y + 12.6} h17 M${x(34)} ${y + 19.4} h11` : `M${x(51)} ${y + 12.6} h17 M${x(45)} ${y + 19.4} h11`} stroke={ink} strokeWidth="3" />
      {/* clamp round the post */}
      <rect x="90.6" y={y + 9} width="18.8" height="14" rx="1.6" fill="#C3CBD8" strokeWidth="2.4" />
      <path d={`M104.4 ${y + 10.4} H108 V${y + 21.6} H104.4 Z`} fill="#8D97A8" stroke="none" />
      {[95.4, 104.6].map((cx) => <circle key={cx} cx={cx} cy={y + 16} r="1.9" fill={PAPER} strokeWidth="1.2" />)}
    </g>
  );
};

export const QuestionObject: Draw = ({ t }) => {
  const arrive = (y: number, at: number) => { const p = soft(t, at, at + 26); return growFrom(p, 100, y); }; // each board grows out of the post
  const doubt = (toAndFro(t, 58) - 0.5) * 2 * soft(t, 20, 60); // to the one side, to the other
  const lift = soft(t, 10, 34);
  const stir = Math.sin(t / 17) * 5;
  return (
    <>
      {/* a small hill with the two paths that part behind the post */}
      <g {...line}>
        <path d="M14 183 Q30 166 100 164.6 Q170 166 186 183 Q176 191 100 191.4 Q24 191 14 183 Z" fill={GREEN} strokeWidth="5" />
        <path d="M17.6 184.4 Q58 187.6 100 187.6 Q142 187.6 182.4 184.4 Q172 189 100 189.2 Q28 189 17.6 184.4 Z" fill={GREEN_D} stroke="none" />
        <path d="M86 189 Q94 178 76 173.4 Q62 170.4 48 169.4 L58 167.8 Q84 168.4 100 172.6 Q116 168.4 142 167.8 L152 169.4 Q138 170.4 124 173.4 Q106 178 114 189 Z" fill="#F0DDB4" strokeWidth="2" />
        <path d="M91 186.4 h6 M104 186 h4" stroke="#CDB37F" strokeWidth="1.6" />
        {BLADES.map(([x, y, size], i) => (
          <path key={x} d={`M${x - 4 * size} ${y} l${(-1.4 + stir * 0.1).toFixed(2)} ${-6 * size} M${x} ${y} l${(stir * 0.14).toFixed(2)} ${-9 * size} M${x + 4 * size} ${y} l${(1.4 + stir * 0.1).toFixed(2)} ${-6 * size}`} stroke={i % 2 ? GREEN_D : "#0F5F36"} strokeWidth="2.2" />
        ))}
        <path d="M130 184 q1 -5 7 -5 t7 5 Z" fill="#C3CBD8" strokeWidth="2" /><path d="M134 181.6 q2 -1.4 4 -1.2" stroke={PAPER} strokeWidth="1.3" fill="none" />
      </g>
      <ellipse cx="103" cy="181.4" rx="14" ry="3" fill={INK} opacity="0.2" />
      {/* tube of the round sign, going down into the post */}
      <g transform={`translate(0 ${((1 - lift) * 12).toFixed(3)})`}>
        <path d="M100 58 V78" {...line} strokeWidth="9" /><path d="M99 58 V79" stroke="#C3CBD8" strokeWidth="3.4" /><path d="M101.8 58 V79" stroke="#8D97A8" strokeWidth="1.6" />
      </g>
      {/* post */}
      <g {...line}>
        <path d="M92 77 H108 V180 Q100 183.4 92 180 Z" fill={WOOD} strokeWidth="5" />
        <path d="M103.2 79 H105.6 V179.8 L103.2 180.2 Z" fill={WOOD_D} stroke="none" />
        <path d="M95.6 158 V176" stroke={WOOD_L} strokeWidth="1.8" /><path d="M99.6 156 q1.4 5 0 9 t0.4 12" fill="none" stroke={WOOD_D} strokeWidth="1.2" />
        <path d="M88.6 77.6 Q88.6 72.4 93 72 H107 Q111.4 72.4 111.4 77.6 Z" fill={WOOD_L} strokeWidth="3.4" />
      </g>
      <g {...arrive(98, 6)}><Board y={82} side={1} fill={BLUE} shade={BLUE_D} light={BLUE_L} ink={PAPER}><path d="M-5 0.6 L0 -4.4 L5 0.6 M-3.4 0 V4.4 H3.4 V0" fill="none" stroke={INK} strokeWidth="1.8" /></Board></g>
      <g {...arrive(137, 12)}><Board y={121} side={-1} fill={YELLOW} shade={YELLOW_D} light={YELLOW_L} ink={INK}><path d="M-5 -2 H5 V4.2 H-5 Z M-2 -2.2 V-4.6 H2 V-2.2 M-5 1 H5" fill="none" stroke={YELLOW} strokeWidth="1.7" /></Board></g>
      {/* round sign: rim, field, light, question mark */}
      <g transform={`translate(${(doubt * 1.4).toFixed(3)} ${((1 - lift) * 12).toFixed(3)}) rotate(${(doubt * 7).toFixed(3)} 100 62)`} {...line}>
        <circle cx="100" cy="36" r="29" fill={PAPER} strokeWidth="5" />
        <circle cx="100" cy="36" r="24.6" fill={RED} strokeWidth="1.8" />
        <path d="M109 13.1 A24.6 24.6 0 0 1 109 58.9 A31 31 0 0 0 109 13.1 Z" fill={RED_D} stroke="none" />
        <path d="M80.6 30 Q83.4 20.4 91.6 16.6" fill="none" stroke="#FF8A8F" strokeWidth="3.2" />
        {[["11", INK], ["6.6", PAPER]].map(([width, colour]) => <path key={width} d="M90.4 30.6 Q90.4 21.4 100 21.4 Q110 21.4 110 30.4 Q110 36.4 103.8 38.8 Q100 40.4 100 44 M100 53.4 h0.1" fill="none" stroke={colour} strokeWidth={width} />)}
      </g>
    </>
  );
};
