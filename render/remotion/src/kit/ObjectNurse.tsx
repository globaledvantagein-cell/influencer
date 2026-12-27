import { blend, loop, puff, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, reach } from "./objectStyle";
import { Own } from "./ownIds";
import { type Dot, createView, ring, roundRect } from "./paperShapes";
import { Line, Tube, Turned } from "./SolidParts";
import { curveDots } from "./solidShapes";
import { ecgAt } from "./vitalSigns";

/**
 * Nursing: a heart that beats and shows its curve, the stethoscope that comes to rest on it, a drip with its bag, chamber,
 * clamp and tube on a stand with five feet, a strip of tablets and a thermometer. The heart beats once in two seconds, the
 * drops fall in the chamber at their own pace, the liquid in the bag moves a little.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F1F4F9"];
const HEART = "M0 38 C-8 30 -46 10 -46 -14 C-46 -30 -34 -38 -22 -38 C-11 -38 -3 -31 0 -23 C3 -31 11 -38 22 -38 C34 -38 46 -30 46 -14 C46 10 8 30 0 38 Z";
const HEART_AT: Dot = [108, 82];
const HEART_SIZE = 1.3;
const BEAT = 60;
const POLE = 27;
const FLUID = "#A9CDF6";

/* floor and what lies on it */
const floor = createView({ tilt: 24, far: 640, at: [100, 184] });
const strip = createView({ tilt: 38, far: 640, at: [82, 184], turn: -9 });
const FEET = [-164, -92, -20, 52, 124].map((a): Dot => { const r = (a * Math.PI) / 180; return [POLE + 1 + Math.sin(r) * 19, 176 + Math.cos(r) * 7.4]; });

const Stand = ({ t }: { t: number }) => {
  const swing = Math.sin(t / 26) * 1.3 * soft(t, 4, 50);
  const drip = loop(t, 14, 50);
  const wave = Math.sin(t / 17) * 0.9;
  const bag = "M-11.4 6 Q-11.4 3 -8.4 3 H8.4 Q11.4 3 11.4 6 V38 Q11.4 46 4 48.4 H-4 Q-11.4 46 -11.4 38 Z";
  return (
    <>
      {/* five feet with castors, the far ones first */}
      {[...FEET].sort((a, b) => a[1] - b[1]).map(([x, y]) => (
        <g key={x}>
          <Tube dots={[[POLE, 173], [x, y]]} fill={STEEL} light={STEEL_L} width={3} line={1.6} />
          <rect x={x - 3.4} y={y} width="6.8" height="6" rx="2.4" fill={INK} /><circle cx={x} cy={y + 3.4} r="1.3" fill={GREY} />
        </g>
      ))}
      <Turned cx={POLE} profile={[[5, 168], [6.4, 174]]} flat={0.3} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={2.2} top={STEEL} />
      <Tube dots={[[POLE, 172], [POLE, 90]]} fill={STEEL} light={STEEL_L} width={5} line={1.9} cap="butt" />
      <Tube dots={[[POLE, 94], [POLE, 12]]} fill={STEEL} light={STEEL_L} width={3} line={1.7} />
      {/* clamp of the sliding tube */}
      <rect x={POLE - 5} y="88" width="10" height="9" rx="2" fill={BLUE} stroke={INK} strokeWidth="2" /><path d={`M${POLE + 5} 92.4 h5`} stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d={`M${POLE + 5.6} 92.4 h4`} stroke={BLUE_L} strokeWidth="1.4" strokeLinecap="round" />
      {/* two hooks on top */}
      <Tube dots={curveDots([[POLE - 15, 13], [POLE - 16.6, 17], [POLE - 13, 19], [POLE - 8, 12.6], [POLE, 10.4], [POLE + 8, 12.6], [POLE + 13, 19], [POLE + 16.6, 17], [POLE + 15, 13]])} fill={STEEL} light={STEEL_L} width={1.9} line={1.5} />
      <g transform={`translate(${POLE - 13} 18.6) rotate(${swing.toFixed(2)})`}>
        {/* the bag: welded edge with its eye, liquid with a level, scale, two ports */}
        <path d={bag} fill="#EEF5FD" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <ellipse cy="1.6" rx="3" ry="2.2" fill="#EEF5FD" stroke={INK} strokeWidth="1.7" />
        <path d={`M-9.6 ${15 + wave} Q-4.8 ${13.6 - wave} 0 ${15} T9.6 ${15 - wave} V38 Q9.6 44.4 3.6 46.6 H-3.6 Q-9.6 44.4 -9.6 38 Z`} fill={FLUID} />
        <path d="M5.4 16 H9.6 V38 Q9.6 44.4 3.6 46.6 H1 Q6.4 40 5.4 16 Z" fill={BLUE_L} opacity="0.6" />
        <rect x="-6" y="19" width="12" height="16" rx="1.2" fill={PAPER} stroke={INK} strokeWidth="1.2" />
        <path d="M-1.2 21 H1.2 V23.4 H3.6 V25.8 H1.2 V28.2 H-1.2 V25.8 H-3.6 V23.4 H-1.2 Z" fill={BLUE} />
        <path d="M-4 30.6 H4 M-4 32.8 H1.4" stroke={GREY} strokeWidth="1" strokeLinecap="round" />
        <path d="M7.4 20 h2 M8 24 h1.4 M7.4 28 h2 M8 32 h1.4 M7.4 36 h2" stroke={INK} strokeWidth="0.8" />
        <path d="M-8.4 9 V34" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-6 47.6 h3.4 v4 h-3.4 Z" fill={BLUE} stroke={INK} strokeWidth="1.3" />
        {/* spike and drip chamber: a drop grows, falls, makes a ring */}
        <path d="M0.6 48 h4.8 v3.6 h-4.8 Z" fill={PAPER} stroke={INK} strokeWidth="1.4" />
        <path d="M-0.8 51.6 H6.8 V66 Q6.8 69 3 69.6 Q-0.8 69 -0.8 66 Z" fill={PAPER} fillOpacity="0.9" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M0.2 62.6 Q3 61.8 5.8 62.6 V65.8 Q5.8 68 3 68.6 Q0.2 68 0.2 65.8 Z" fill={FLUID} />
        {drip > 0 && <path d={`M3 ${(52.4 + drip ** 2.4 * 8.6).toFixed(2)} q1.7 2.6 0 3.4 q-1.7 -0.8 0 -3.4 Z`} fill={BLUE} opacity={puff(drip, 0.4)} />}
        <path d="M0.8 54 V61" stroke={SKY} strokeWidth="1" strokeLinecap="round" />
      </g>
    </>
  );
};

/** The drip tube: from the chamber down in a soft bow, through the roller clamp, to the capped end on the floor. */
const DripTube = ({ t }: { t: number }) => {
  const sway = Math.sin(t / 26) * 1.2 * soft(t, 4, 50);
  const dots = curveDots([[POLE - 10 - sway * 1.4, 88], [POLE - 11, 108], [POLE - 6 + sway, 126], [POLE + 11 + sway, 138], [POLE + 14, 154], [POLE + 9, 166], [POLE + 13, 173], [POLE + 21, 170]], 9);
  return (
    <>
      <Tube dots={dots} fill={SKY} width={1.7} line={1.3} />
      <g transform={`translate(${(POLE + 12.6 + sway).toFixed(2)} 143) rotate(-8)`}>
        <path d="M-4 -7 H4 L3 7 H-3 Z" fill={PAPER} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><circle cx="0.6" cy="-2" r="2.7" fill={BLUE} stroke={INK} strokeWidth="1.2" /><path d="M0.6 -4 v4 M-1.2 -2 h3.6" stroke={BLUE_D} strokeWidth="0.7" />
      </g>
      <g transform={`translate(${POLE + 22} 169.4) rotate(-38)`}><rect x="-2" y="-2" width="9" height="4" rx="1.4" fill={GREEN} stroke={INK} strokeWidth="1.4" /></g>
    </>
  );
};

/** Tablets in their strip: foil with two rows of round blisters, two are used. */
const TABLETS = Array.from({ length: 10 }, (_, i): Dot => [-15 + (i % 5) * 7.5, 4.6 + Math.floor(i / 5) * 8]);
const Tablets = () => {
  const sheet = roundRect(-20, -17, 20, 0, 2.6, 4);
  const on = ([u, v]: Dot, z = 0) => strip(u, -v, z);
  return (
    <>
      <Line dots={sheet.map(([u, v]) => strip(u + 1.6, -v - 1.6))} fill={INK} opacity={0.22} />
      <Line dots={sheet.map((p) => on(p))} fill={STEEL} stroke={INK} width={2.6} />
      <Line dots={roundRect(-18.6, -15.6, 18.6, -1.4, 1.8, 3).map((p) => on(p))} stroke={STEEL_L} width={0.9} dash="1.4 1.4" />
      {TABLETS.map(([u, y], i) => {
        const isUsed = i === 1 || i === 5;
        return (
          <g key={i}>
            <Line dots={ring(u, -y, 3, 18).map((p) => on(p))} fill={isUsed ? STEEL_D : i % 2 ? YELLOW : RED} stroke={INK} width={1.1} />
            <Line dots={ring(u, -y, 2.5, 18).map((p) => on(p, isUsed ? 0 : 1.8))} fill={isUsed ? "#A7B0BF" : i % 2 ? "#FFE08A" : "#F0686E"} stroke={isUsed ? "none" : INK} width={0.7} />
            {!isUsed && <Line dots={[on([u - 1.4, -y - 0.6], 1.8), on([u - 0.2, -y - 1.5], 1.8)]} isOpen stroke={PAPER} width={0.8} />}
          </g>
        );
      })}
    </>
  );
};

export const NurseObject: Draw = ({ t }) => {
  const beats = Math.max(0, t - 26) / BEAT;
  const p = beats % 1;
  const lub = t < 26 ? 0 : swell(Math.min(1, Math.max(0, (p - 0.3) * 4.2))) + swell(Math.min(1, Math.max(0, (p - 0.5) * 4.2))) * 0.55;
  const grow = soft(t, 2, 22);
  const press = reach(t, [14, 34], [0, 1]);
  const [cx, cy]: Dot = [150 - press * 18 + Math.sin(t / 20) * 0.5, 142 - press * 24 + lub * 0.7];
  const live = soft(t, 26, 44);
  const curve = Array.from({ length: 141 }, (_, i): Dot => [-50 + (i / 140) * 100, -2 - ecgAt(beats + 0.75 - (1 - i / 140) * 1.5) * 21]);
  const sway = Math.sin(t / 24) * 1.4;
  const tubing = curveDots([[176, 86], [181, 108], [184 + sway, 132], [175 + sway, 152], [cx + 26, cy + 38], [cx + 16, cy + 28], [cx + 9, cy + 15]], 10);
  const readout = soft(t, 34, 90);
  return (
    <>
      {/* floor of the ward */}
      <Line dots={[floor(-97, 0), floor(97, 0), floor(88, 58), floor(-88, 58)]} fill="#D9E8E4" />
      <Line dots={[floor(-97, 0), floor(-60, 0), floor(-54, 58), floor(-88, 58)]} fill="#E8F2EF" />
      {[-60, -20, 20, 60].map((x) => <Line key={x} dots={[floor(x, 0), floor(x * 0.93, 58)]} isOpen stroke="#A9C6BF" width={1.2} />)}
      <Line dots={[floor(-92, 28), floor(92, 28)]} isOpen stroke="#A9C6BF" width={1.2} />
      <path d="M3 184 H197 V188 Q197 190.6 194 190.6 H6 Q3 190.6 3 188 Z" fill="#8FB3AA" />
      <Line dots={[floor(-97, 0), [3, 188], [6, 190.6], [194, 190.6], [197, 188], floor(97, 0), floor(88, 58), floor(-88, 58)]} stroke={INK} width={4} />
      <path d="M3.6 184 H196.4" stroke={INK} strokeWidth="1.8" />

      <g transform={`translate(0 ${((1 - soft(t, 0, 20)) * -10).toFixed(2)})`} opacity={soft(t, 0, 12)}>
        <ellipse cx={POLE + 4} cy="180" rx="22" ry="5" fill={INK} opacity="0.18" />
        <Stand t={t} />
        <DripTube t={t} />
      </g>

      {/* the heart: echo of the beat, then the body with its soft rounding */}
      <g transform={`translate(${HEART_AT[0]} ${HEART_AT[1]}) scale(${(grow * HEART_SIZE).toFixed(4)})`}>
        {t > 30 && [0.34, 0.5].map((from) => { const q = Math.min(1, Math.max(0, (p - from) / 0.5)); return q > 0 && q < 1 && <path key={from} d={HEART} fill={RED} opacity={puff(q, 0.3) * 0.2} transform={`scale(${(1.05 + q * 0.13).toFixed(4)})`} />; })}
        <g transform={`scale(${(1 + lub * 0.045).toFixed(4)})`}>
          <Own.clipPath id="nurse-heart"><path d={HEART} /></Own.clipPath>
          <path d={HEART} fill={RED} />
          <Own.g clipPath="url(#nurse-heart)">
            <path d="M22 -40 C60 -40 60 -4 40 16 C30 28 12 36 -2 42 L4 34 C26 18 40 4 36 -14 C34 -28 26 -36 16 -37 Z" fill={RED_D} />
            <ellipse cx="-26" cy="-20" rx="16" ry="14" fill="#EE4A50" transform="rotate(-30 -26 -20)" />
            <ellipse cx="17" cy="-26" rx="10" ry="7" fill="#EE4A50" transform="rotate(20 17 -26)" />
            <path d="M0 -22 Q-0.6 -13 -4 -8 M0 -22 Q1 -15 3.6 -11" fill="none" stroke={RED_D} strokeWidth="2.4" strokeLinecap="round" />
            {/* the curve runs through it: soft glow, white line, a bright spot at its head */}
            {live > 0 && <g opacity={live}><Line dots={curve} isOpen stroke="#FF9BA0" width={6.4} opacity={0.4} /><Line dots={curve} isOpen stroke={PAPER} width={3} /></g>}
          </Own.g>
          <path d="M-38.6 -12 Q-39 -28 -25 -32.4" fill="none" stroke="#FFB4B7" strokeWidth="4.4" strokeLinecap="round" />
          <circle cx="-37" cy="-4.6" r="2" fill="#FFB4B7" />
          <path d={HEART} fill="none" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
        </g>
      </g>

      {/* stethoscope: ear tips, steel tubes with their spring, one tube of rubber, chest piece */}
      <g opacity={soft(t, 8, 22)}>
        <Tube dots={curveDots([[161, 27], [156, 34], [155, 50], [163, 68], [174, 80]])} fill={STEEL} light={STEEL_L} width={2.6} line={1.7} />
        <Tube dots={curveDots([[188, 27], [192.4, 34], [193, 50], [186, 68], [178, 80]])} fill={STEEL} light={STEEL_L} width={2.6} line={1.7} />
        <path d="M162 66 Q176 58 189 66" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d="M162 66 Q176 58 189 66" fill="none" stroke={STEEL_D} strokeWidth="1.5" strokeLinecap="round" />
        {[[162, 24.6, 50], [187, 24.6, -50]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M-3 3.4 Q-4.6 -3.4 0 -5 Q4.6 -3.4 3 3.4 Q0 5 -3 3.4 Z" fill="#3B414E" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" /><path d="M-1.6 0.6 Q-2 -2 0 -3" fill="none" stroke={GREY} strokeWidth="1" strokeLinecap="round" /></g>)}
        <path d="M171 76 Q176 72.6 181 76 L179.6 90 H172.6 Z" fill={BLUE_D} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <Tube dots={tubing} fill={BLUE} light={BLUE_L} width={5} line={2.1} />
        <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(-31)`}>
          <path d="M-3 11 H3 V20 H-3 Z" fill={STEEL} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" /><path d="M-1.6 12 V19" stroke={PAPER} strokeWidth="1" />
        </g>
        <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${(1 - lub * 0.03).toFixed(4)})`}>
          <ellipse cx="2" cy="2.6" rx="14.4" ry="14" fill={INK} opacity="0.3" />
          <circle r="13.6" fill={STEEL_D} stroke={INK} strokeWidth="3" />
          <circle r="11.6" cx="-0.5" cy="-0.6" fill={STEEL} />
          <path d="M-9.6 -5.6 A11.2 11.2 0 0 1 4.4 -10.4" fill="none" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" />
          <circle r="8.8" fill="#3B414E" stroke={INK} strokeWidth="1.2" />
          <circle r="7.2" fill="#F5F7FA" stroke={GREY} strokeWidth="0.8" />
          <path d="M-5.4 3.8 A6.6 6.6 0 0 1 -4.4 -4.8 L0 0 Z" fill={PAPER_D} /><path d="M5.4 -3.8 A6.6 6.6 0 0 1 4.4 4.8 L0 0 Z" fill={PAPER_D} />
          <circle r="4.4" fill="none" stroke={GREY} strokeWidth="0.7" /><circle r="1.4" fill={GREY} />
        </g>
      </g>

      {/* tablets and the thermometer in front */}
      <g transform={`translate(${((1 - soft(t, 14, 34)) * -8).toFixed(2)} 0)`} opacity={soft(t, 14, 26)}><Tablets /></g>
      <g transform={`translate(${((1 - soft(t, 18, 38)) * 12).toFixed(2)} 0)`} opacity={soft(t, 18, 30)}>
        <g transform="translate(143 175) rotate(-7)">
          <path d="M-29 4.6 H26 L30 7 H-24 Z" fill={INK} opacity="0.2" />
          <path d="M-30 -1.8 Q-32.6 0 -30 1.8 L-15 3 V-3 Z" fill={STEEL} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M-29 -0.6 L-17 -1.4" stroke={PAPER} strokeWidth="1" strokeLinecap="round" />
          <path d="M-17 -3.6 L-6 -6.4 H22 Q28 -6.4 28 0 Q28 6.4 22 6.4 H-6 L-17 3.6 Z" fill={PAPER} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M-15 2 L-5.4 4.6 H22 Q26 4.6 26.4 1.6 H-5.4 L-15 0.6 Z" fill={PAPER_D} />
          <rect x="-4" y="-3.8" width="17" height="7.4" rx="1.4" fill={blend(readout, "#AEBBAF", "#CFE3C4")} stroke={INK} strokeWidth="1.4" />
          <path d={`M-1.6 1.2 H${(-1.6 + readout * 8).toFixed(2)}`} stroke={GREEN_D} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-1.6 -1.4 h1.4 M1.4 -1.4 h1.4 M4.4 -1.4 h1.4" stroke={INK} strokeWidth="0.8" /><circle cx="8.8" cy="-1.6" r="0.7" fill="none" stroke={INK} strokeWidth="0.6" /><path d="M11.6 -2 Q9.9 -2.4 9.9 -0.6 Q9.9 1 11.6 0.6" fill="none" stroke={INK} strokeWidth="0.7" />
          <circle cx="20" cy="-0.6" r="2.8" fill={YELLOW} stroke={INK} strokeWidth="1.4" /><path d="M18.6 -1.4 Q19 -2.4 20 -2.4" fill="none" stroke={YELLOW_D} strokeWidth="0.8" />
        </g>
      </g>
    </>
  );
};
