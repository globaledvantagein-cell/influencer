import { BLUE, BLUE_D, type Draw, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { soft } from "./calm";
import { swell } from "./motion";

/**
 * Alarm clock with two bells: the hands turn to five o'clock, the hammer goes to and fro between the bells and the sound
 * spreads; after that the second hand goes round quietly. A drum of sheet steel with a chromed rim, turned feet, bells on
 * their posts, a carrying bow over them, figures on the dial, a small dial for the alarm, glass with a light on it.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const [CX, CY] = [100, 110];
const at = (angle: number, r: number): [number, number] => [CX + Math.sin((angle * Math.PI) / 180) * r, CY - Math.cos((angle * Math.PI) / 180) * r];
const mark = (angle: number, from: number, to: number) => { const [a, b] = [at(angle, from), at(angle, to)]; return `M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)}`; };
const MINUTES = Array.from({ length: 60 }, (_, i) => i).filter((i) => i % 5).map((i) => mark(i * 6, 51.4, 53.6)).join(" ");
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const Bell = ({ side, swing }: { side: 1 | -1; swing: number }) => (
  <g transform={`translate(${CX + side * 43} 44) rotate(${(side * 33 + swing).toFixed(3)})`} {...line}>
    <path d="M0 4 V16" strokeWidth="7" /><path d="M0 4 V16" stroke={STEEL} strokeWidth="2.4" />
    <path d="M-23 3 Q-23 -21 0 -21 Q23 -21 23 3 Q0 9 -23 3 Z" fill={YELLOW} strokeWidth="4.6" />
    <path d="M7 -19 Q20.6 -15 20.8 2 Q16 4 10 4.8 Q15 -9 7 -19 Z" fill={YELLOW_D} stroke="none" />
    <path d="M-15.4 -4 Q-14 -13.6 -5.4 -16" fill="none" stroke={YELLOW_L} strokeWidth="3.4" />
    <path d="M-22.4 -1.6 Q0 4 22.4 -1.6" fill="none" strokeWidth="1.7" />
    <circle cy="-22.4" r="3.4" fill={STEEL} strokeWidth="2.4" />
  </g>
);

export const ClockObject: Draw = ({ t }) => {
  const p = soft(t, 4, 56);
  const ringing = swell((t - 50) / 50);
  const nod = Math.sin(((t - 50) / 25) * Math.PI) * ringing;
  const sound = swell((t - 54) / 44);
  const seconds = (t / 30) * 6; // one full round takes a minute
  return (
    <g transform={`rotate(${(nod * 1.2).toFixed(3)} 100 188)`}>
      {/* carrying bow and hammer, behind the bells */}
      <path d="M72 26 Q72 6 100 6 Q128 6 128 26" fill="none" {...line} strokeWidth="8.4" /><path d="M72 26 Q72 6 100 6 Q128 6 128 26" fill="none" stroke={STEEL} strokeWidth="3.4" strokeLinecap="round" />
      <g transform={`rotate(${(nod * 20).toFixed(3)} 100 48)`} {...line}>
        <path d="M100 48 V24" strokeWidth="6" /><path d="M100 48 V26" stroke={STEEL} strokeWidth="1.8" />
        <rect x="92.4" y="17.4" width="15.2" height="10" rx="3.4" fill={STEEL_D} strokeWidth="3" /><path d="M96 20.4 h6" stroke={PAPER} strokeWidth="1.6" />
      </g>
      {/* turned feet */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${CX + side * 44} 164) rotate(${side * -34})`} {...line}>
          <path d="M-5 -6 H5 L3.6 16 Q7.6 18 7.6 22 Q7.6 27 0 27 Q-7.6 27 -7.6 22 Q-7.6 18 -3.6 16 Z" fill={STEEL} strokeWidth="4" />
          <path d="M1.4 -6 H4 L2.4 16.6 Q5.6 18.6 5.6 22 Q5.4 25 1 25.2 Z" fill={STEEL_D} stroke="none" /><path d="M-3.6 16 H3.6" strokeWidth="1.8" />
        </g>
      ))}
      <Bell side={-1} swing={nod * 2} /><Bell side={1} swing={nod * 2} />
      {/* drum: red steel, chromed rim, white dial */}
      <circle cx={CX} cy={CY} r="71" fill={RED} {...line} strokeWidth="5" />
      <path d="M126 44 A71 71 0 0 1 126 176 A82 82 0 0 0 126 44 Z" fill={RED_D} transform="translate(-1.8 0)" />
      <path d="M40.6 84 A65 65 0 0 1 72 51.4" fill="none" stroke="#FF8A8F" strokeWidth="4" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r="60.6" fill={STEEL} {...line} strokeWidth="2.6" />
      <path d="M44 128 A59 59 0 0 0 128 162" fill="none" stroke={STEEL_D} strokeWidth="3" /><path d="M52 76 A59 59 0 0 1 92 51.6" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r="56.4" fill={PAPER} {...line} strokeWidth="2.6" />
      <path d="M46.6 100 A54.4 54.4 0 0 1 153.4 100 A57 57 0 0 0 46.6 100 Z" fill={INK} opacity="0.1" />
      <path d={MINUTES} stroke={GREY} strokeWidth="1.2" strokeLinecap="round" />
      {HOURS.map((hour) => { const [x, y] = at(hour * 30, 40.4); return (
        <g key={hour}>
          <path d={mark(hour * 30, 49.4, 53.4)} stroke={INK} strokeWidth={hour % 3 ? 2.6 : 4} strokeLinecap="round" />
          <text x={x} y={y + 4.7} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={hour % 3 ? 12 : 14.6} fill={INK}>{hour}</text>
        </g>
      ); })}
      {/* small dial for the alarm: its red hand points at five */}
      <g transform={`translate(${CX} 130)`}>
        <circle r="9" fill={PAPER_D} stroke={INK} strokeWidth="1.5" />
        {[0, 90, 180, 270].map((angle) => <path key={angle} d="M0 -7.4 V-5.8" stroke={INK} strokeWidth="1.2" transform={`rotate(${angle})`} />)}
        <path d="M0 1.6 V-6" stroke={RED} strokeWidth="1.8" strokeLinecap="round" transform="rotate(150)" /><circle r="1.4" fill={INK} />
      </g>
      {/* hands with their shadow */}
      {[[p * 360, 1], [-210 + p * 360, 0]].map(([angle, isLong]) => (
        <g key={isLong}>
          <path d={isLong ? "M-2 9 L-2.6 -34 L0 -43 L2.6 -34 L2 9 Z" : "M-2.4 8 L-4 -19 L0 -29 L4 -19 L2.4 8 Z"} fill={INK} opacity="0.13" transform={`translate(${CX + 2} ${CY + 3}) rotate(${(angle as number).toFixed(3)})`} />
          <path d={isLong ? "M-2 9 L-2.6 -34 L0 -43 L2.6 -34 L2 9 Z" : "M-2.4 8 L-4 -19 L0 -29 L4 -19 L2.4 8 Z"} fill={isLong ? INK : BLUE} {...line} strokeWidth={isLong ? 1.6 : 2.4} transform={`translate(${CX} ${CY}) rotate(${(angle as number).toFixed(3)})`} />
          {!isLong && <path d="M0 6 L0 -27 L3 -19 L1.6 7 Z" fill={BLUE_D} transform={`translate(${CX} ${CY}) rotate(${(angle as number).toFixed(3)})`} />}
        </g>
      ))}
      <g transform={`translate(${CX} ${CY}) rotate(${seconds.toFixed(3)})`}><path d="M0 13 V-46" stroke={RED} strokeWidth="1.5" strokeLinecap="round" /><circle cy="11" r="2.2" fill={RED} /></g>
      <circle cx={CX} cy={CY} r="4.6" fill={YELLOW} {...line} strokeWidth="2.4" /><circle cx={CX - 1.1} cy={CY - 1.2} r="1.1" fill={YELLOW_L} />
      {/* light on the glass */}
      <path d="M70 156 L118 58 A55 55 0 0 1 134 66.4 L86 164.2 A56 56 0 0 1 70 156 Z M92 166.4 L139.6 70 A55 55 0 0 1 143 73 L97 166.6 Z" fill="#CFE0FB" opacity="0.28" />
      {/* sound */}
      {[-1, 1].map((side) => (
        <g key={side} fill="none" {...line} strokeWidth="3" opacity={sound} transform={`translate(${(side * (sound * 3 - 3)).toFixed(3)} ${(2 - sound * 2).toFixed(3)})`}>
          <path d={`M${CX + side * 75} 24 l${side * 7} -7 M${CX + side * 81} 38 l${side * 10} -3 M${CX + side * 82} 53 l${side * 9.6} 1.6`} />
        </g>
      ))}
    </g>
  );
};
