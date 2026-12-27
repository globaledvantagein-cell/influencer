import { blend, lamp, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_L, type Draw, GREEN_D, GREY, INK, PAPER, RED, RED_D, SKY, YELLOW, YELLOW_L, reach } from "./objectStyle";
import { Own } from "./ownIds";
import { type Dot, createView, cutTo, linePath, refine, roundRect } from "./paperShapes";
import { Line, Tube, Turned } from "./SolidParts";
import { type Ring, arcDots, createProfile, curveDots, cutProfile, turnedDots } from "./solidShapes";

/**
 * Laboratory: a test tube in its clamp tips and pours a yellow liquid into the conical flask on the stirrer; the little
 * bar turns, a funnel forms, the blue liquid turns green. Beside it a microscope whose stage moves gently into focus over
 * the lit slide. All glass is turned on one lathe, so liquid, scale and light follow its walls.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F1F4F9"];
const [BODY, BODY_D, BODY_L] = ["#EEF1F6", "#B9C2D1", "#FFFFFF"];
const [DARK, DARK_L] = ["#333947", "#69728A"];
const floor = createView({ tilt: 24, far: 640, at: [100, 184] });

/* the flask: neck, shoulder, cone, round foot */
const FX = 128;
const FLAT = 0.24;
const [LIP, NECK, BASE] = [80, 101, 156];
const FLASK: Ring[] = [[11.4, LIP], [10.2, LIP + 3], [10, NECK - 3], [11.4, NECK + 2], ...createProfile(NECK + 6, BASE - 7, (p) => 13.4 + 21.4 * p, 8), [35.6, BASE - 3.6], [34.6, BASE - 0.6], [32, BASE + 1]];
const LIQUID = FLASK.map(([r, y]): Ring => [r - 2.6, y - 0.6]);
const MARKS = [150, 143, 136, 129, 122];

/* the test tube, drawn round its own middle; its mouth is what pours */
const PIVOT: Dot = [160, 45];
const TUBE = "M-7 -22 V20 Q-7 27.4 0 27.4 Q7 27.4 7 20 V-22";

const INSIDE = refine(roundRect(-5.2, -21, 5.2, 25.6, [0, 0, 5.2, 5.2], 8), 2);
/** What the liquid fills in the tilted tube: its surface stays level, its amount (area) is `amount`. */
const findLiquid = (angle: number, amount: number): Dot[] => {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const below = (y: number) => cutTo(INSIDE.map(([u, v]): Dot => [u * cos - v * sin, u * sin + v * cos]), [[-60, y], [60, y], [60, 60], [-60, 60]]);
  const areaOf = (dots: Dot[]) => Math.abs(dots.reduce((sum, p, i) => { const q = dots[(i + 1) % dots.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  let [low, high] = [-40, 40];
  for (let i = 0; i < 22; i++) { const y = (low + high) / 2; if (areaOf(below(y)) > amount) low = y; else high = y; }
  return below(low).map(([x, y]): Dot => [x * cos + y * sin, y * cos - x * sin]);
};

const Microscope = ({ t }: { t: number }) => {
  const focus = Math.sin(t / 30);
  const lift = focus * 1.5; // the stage goes up and down, as on real ones; the tube stands still
  const light = 0.62 + 0.18 * lamp(t, 180);
  return (
    <>
      <ellipse cx="44" cy="178" rx="40" ry="6" fill={INK} opacity="0.2" />
      {/* foot with its lamp */}
      <path d="M8 170 Q8 163 15 163 H68 Q78 163 78 172 V177 Q78 180 75 180 H11 Q8 180 8 177 Z" fill={BODY} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
      <path d="M10 173.4 H76 V177 Q76 178 75 178 H11 Q10 178 10 177 Z" fill={BODY_D} /><path d="M14 166 H44" stroke={BODY_L} strokeWidth="2" strokeLinecap="round" />
      <circle cx="66" cy="172" r="2.6" fill={blend(soft(t, 18, 34), "#5B2A2A", "#54E39A")} stroke={INK} strokeWidth="1.2" /><path d="M50 172 h7" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      {/* arm: one bent beam from the foot to the head */}
      <path d="M58 165 H74 Q82 138 74 110 Q70 97 58 92 L52 102 Q60 108 62 118 Q66 142 58 165 Z" fill={BODY} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
      <path d="M69 163 H73 Q80 138 72.4 111 Q69 100 60 95 Q68 104 70 116 Q74 140 69 163 Z" fill={BODY_D} /><path d="M62.6 160 Q68 138 64.4 118" fill="none" stroke={BODY_L} strokeWidth="2" strokeLinecap="round" />
      {/* light from the lamp through condenser and slide */}
      <g opacity={soft(t, 18, 34)}><path d={`M27 162 L31 ${(142 + lift).toFixed(2)} H41 L45 162 Z`} fill={YELLOW_L} opacity={light} /><path d={`M34 ${(134 + lift).toFixed(2)} L35 125 H37 L38 ${(134 + lift).toFixed(2)} Z`} fill={YELLOW_L} opacity={light} /></g>
      <path d="M25 163 Q25 158.6 29 158.6 H43 Q47 158.6 47 163 Z" fill={DARK} stroke={INK} strokeWidth="2.2" /><ellipse cx="36" cy="159.4" rx="7" ry="1.8" fill={YELLOW_L} stroke={INK} strokeWidth="1" />
      {/* stage with condenser, slide and clips */}
      <g transform={`translate(0 ${lift.toFixed(2)})`}>
        <path d="M30 141 H42 L40.6 149 H31.4 Z" fill={DARK} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d="M33.4 143 L34 147.4" stroke={DARK_L} strokeWidth="1.1" strokeLinecap="round" />
        <rect x="58" y="134.6" width="10" height="7.4" fill={DARK} stroke={INK} strokeWidth="2" />
        <path d="M13 135 H61 V141 H13 Z" fill={DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M15 136.8 H57" stroke={DARK_L} strokeWidth="1.1" strokeLinecap="round" />
        <rect x="22" y="132" width="28" height="3" rx="0.6" fill={SKY} stroke={INK} strokeWidth="1.3" /><rect x="33" y="132.3" width="6" height="2" fill="#E86FA0" /><rect x="22.6" y="132.4" width="5" height="2.2" fill={PAPER} />
        <path d="M18 134.8 V131 Q18 129.4 20 129.6 L25.4 131.6 M54 134.8 V131 Q54 129.4 52 129.6 L46.6 131.6" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        <path d="M22 141 V152" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M22 143 V151" stroke={STEEL} strokeWidth="1.4" strokeLinecap="round" /><rect x="18.6" y="149" width="6.8" height="4.6" rx="1.2" fill={DARK} stroke={INK} strokeWidth="1.4" />
      </g>
      {/* revolving nosepiece with three objectives: each power has the colour of its ring */}
      {[[-26, YELLOW, 11], [30, BLUE_L, 17]].map(([a, ring, long]) => (
        <g key={a} transform={`translate(37 104) rotate(${a})`}><path d={`M-4 2 H4 V${Number(long) - 3} L2.4 ${long} H-2.4 L-4 ${Number(long) - 3} Z`} fill={STEEL_D} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d={`M-3.4 ${Number(long) - 5.4} H3.4`} stroke={String(ring)} strokeWidth="2" /></g>
      ))}
      <g transform="translate(36 105)"><path d="M-5 0 H5 V12 L3.2 18.4 H-3.2 L-5 12 Z" fill={STEEL} stroke={INK} strokeWidth="2.3" strokeLinejoin="round" /><path d="M1.8 1 H4 V11.6 L2.6 17 H1.4 Z" fill={STEEL_D} /><path d="M-4 9.4 H4" stroke={RED} strokeWidth="2.2" /><path d="M-3 2 V7" stroke={STEEL_L} strokeWidth="1.3" strokeLinecap="round" /><path d="M-2 18.6 H2" stroke={SKY} strokeWidth="1.6" /></g>
      <path d="M22 98 H52 L48 106.4 Q37 110 26 106.4 Z" fill={DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M27 100.4 H40" stroke={DARK_L} strokeWidth="1.4" strokeLinecap="round" />
      {/* head and the leaning eyepiece */}
      <path d="M17 88 Q16 80 25 77 L52 79 Q64 81 64 92 Q64 99 57 99 H24 Q18 99 17 88 Z" fill={BODY} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
      <path d="M52 81.4 Q61.8 83.4 61.8 92 Q61.8 96.8 57 96.8 H45 Q54 92 52 81.4 Z" fill={BODY_D} />
      <g transform="translate(27 84) rotate(-38)">
        <path d="M-8 4 H8 V-18 H-8 Z" fill={BODY} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" /><path d="M3 2 H6.4 V-16.4 H3 Z" fill={BODY_D} /><path d="M-5 0 V-15" stroke={BODY_L} strokeWidth="2" strokeLinecap="round" />
        <path d="M-6.4 -18 H6.4 V-28 H-6.4 Z" fill={STEEL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M2.6 -19.4 H5 V-27 H2.6 Z" fill={STEEL_D} /><path d="M-6 -22.6 H6" stroke={BLUE} strokeWidth="1.8" />
        <path d="M-8.4 -28 H8.4 L7.4 -34.6 Q0 -37 -7.4 -34.6 Z" fill={DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M-5.6 -29.8 L-5 -33.2" stroke={DARK_L} strokeWidth="1.4" strokeLinecap="round" />
      </g>
      {/* coarse and fine drive, turning with the stage */}
      <circle cx="70" cy="150" r="9" fill={DARK} stroke={INK} strokeWidth="2.6" />
      <g transform={`rotate(${(focus * 70).toFixed(2)} 70 150)`}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M70 142.4 V144.6" stroke={DARK_L} strokeWidth="1.2" transform={`rotate(${i * 30} 70 150)`} />)}<circle cx="70" cy="150" r="4.6" fill={STEEL} stroke={INK} strokeWidth="1.6" /><path d="M70 146.6 V149" stroke={INK} strokeWidth="1.4" strokeLinecap="round" /></g>
    </>
  );
};

export const ScientistObject: Draw = ({ t }) => {
  const START = 26;
  const pour = reach(t, [6, 32, 72, 104], [0, 1, 1, 0]);
  const fill = soft(t, START + 6, 86);
  const isGreen = soft(t, 48, 92);
  const level = 139 - fill * 18;
  const spin = soft(t, 14, 60);
  const liquid = blend(isGreen, "#5C9CF5", "#2FB56C");
  const deep = blend(isGreen, "#2F6FD2", GREEN_D);
  const [surface] = cutProfile(LIQUID, level, BASE);
  const flow = soft(t, START, START + 10) * (1 - soft(t, 70, 80));
  const angle = -8 - pour * 80;
  const a = (angle * Math.PI) / 180;
  // the lip of the tube, from there the stream falls into the neck
  const lip: Dot = [PIVOT[0] + -6.4 * Math.cos(a) + 22 * Math.sin(a), PIVOT[1] - 6.4 * Math.sin(a) - 22 * Math.cos(a)];
  const head = soft(t, START, START + 12);
  const stream = curveDots([lip, [lip[0] - 5, lip[1] + 3.4], [FX + 2, lip[1] + 14], [FX, lip[1] + 14 + (level - lip[1] - 14) * head]], 8);
  const outline = turnedDots(FX, FLASK, FLAT);
  return (
    <>
      {/* bench: light top, dark edge */}
      <Line dots={[floor(-97, 0), floor(97, 0), floor(88, 58), floor(-88, 58)]} fill="#DCE1EA" />
      <Line dots={[floor(-97, 0), floor(-50, 0), floor(-58, 58), floor(-88, 58)]} fill="#EDF0F5" />
      <Line dots={[floor(-90, 40), floor(90, 40)]} isOpen stroke="#B4BDCC" width={1.1} />
      <path d="M3 184 H197 V188 Q197 190.6 194 190.6 H6 Q3 190.6 3 188 Z" fill={STEEL_D} />
      <Line dots={[floor(-97, 0), [3, 188], [6, 190.6], [194, 190.6], [197, 188], floor(97, 0), floor(88, 58), floor(-88, 58)]} stroke={INK} width={4} />
      <path d="M3.6 184 H196.4" stroke={INK} strokeWidth="1.8" />

      {/* stand with rod, boss and clamp */}
      <g opacity={soft(t, 0, 12)}>
        <path d="M150 168 L190 168 L195 175 H153 Z" fill={DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M153 175 H195 V177.4 H153 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d="M155 170.2 H176" stroke={DARK_L} strokeWidth="1.3" strokeLinecap="round" />
        <Tube dots={[[185, 170], [185, 12]]} fill={STEEL} light={STEEL_L} width={3.4} line={1.9} />
      </g>

      <g transform={`translate(${((1 - soft(t, 4, 22)) * -12).toFixed(2)} 0)`} opacity={soft(t, 4, 15)}><Microscope t={t} /></g>

      {/* stirrer: plate, housing with its knob, lamp and scale */}
      <g opacity={soft(t, 0, 12)}>
        <ellipse cx={FX + 2} cy="180" rx="42" ry="5" fill={INK} opacity="0.2" />
        <path d="M90 164 H166 L170 178 Q170 181 167 181 H89 Q86 181 86 178 Z" fill={BODY} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M156 166 H164.4 L168 178 Q168 179 167 179 H158 Z" fill={BODY_D} /><path d="M92 167 H120" stroke={BODY_L} strokeWidth="1.8" strokeLinecap="round" />
        <Turned cx={FX} profile={[[40, 158], [40, 162]]} flat={0.2} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={3} top={STEEL_L} />
        <Line dots={arcDots(FX, [36, 158], 0.2, -180, 176)} stroke={STEEL} width={1.2} />
        <circle cx={FX + 14} cy="174.4" r="4.4" fill={DARK} stroke={INK} strokeWidth="1.7" /><path d="M0 -3.4 V-0.8" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" transform={`translate(${FX + 14} 174.4) rotate(${-130 + spin * 170})`} />
        {[-130, -85, -40, 5, 50].map((q) => <path key={q} d="M0 -5.8 V-7" stroke={INK} strokeWidth="0.9" transform={`translate(${FX + 14} 174.4) rotate(${q})`} />)}
        <circle cx={FX - 24} cy="174.4" r="1.9" fill={blend(spin, "#5B2A2A", "#FF9F3F")} stroke={INK} strokeWidth="1" /><rect x={FX - 17} y="171.8" width="17" height="5" rx="1" fill="#1B2A20" stroke={INK} strokeWidth="1" />
        <path d={`M${FX - 14.6} 174.4 h${(2 + spin * 10).toFixed(2)}`} stroke="#54E39A" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* the flask */}
      <g transform={`translate(0 ${((1 - soft(t, 0, 18)) * -8).toFixed(2)})`} opacity={soft(t, 0, 12)}>
        <Line dots={outline} fill="#EAF3FB" opacity={0.62} />
        <Line dots={arcDots(FX, FLASK[0], FLAT, 90, 270)} isOpen stroke={INK} width={2} />
        {/* liquid: body, darker right side, bottom, the turning funnel */}
        <Line dots={turnedDots(FX, cutProfile(LIQUID, level, BASE), FLAT)} fill={liquid} />
        <Line dots={turnedDots(FX, cutProfile(LIQUID, level, BASE), FLAT, 40, 90)} fill={deep} opacity={0.7} />
        <Line dots={turnedDots(FX, cutProfile(LIQUID, level, BASE), FLAT, -72, -52)} fill={PAPER} opacity={0.3} />
        <Own.clipPath id="scientist-liquid"><path d={linePath(turnedDots(FX, cutProfile(LIQUID, level, BASE), FLAT))} /></Own.clipPath>
        <Own.g clipPath="url(#scientist-liquid)">
          {/* bar of the stirrer: seen from the side it gets long and short */}
          <g transform={`translate(${FX} ${BASE + 3})`}><path d={`M${(-10 * Math.cos((t / 26) * Math.PI)).toFixed(2)} 0 L${(10 * Math.cos((t / 26) * Math.PI)).toFixed(2)} 0`} stroke={INK} strokeWidth="5" strokeLinecap="round" /><path d={`M${(-10 * Math.cos((t / 26) * Math.PI)).toFixed(2)} 0 L${(10 * Math.cos((t / 26) * Math.PI)).toFixed(2)} 0`} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" /></g>
          <path d={`M${FX - 9} ${level + 2} Q${FX - 1.6} ${level + 7} ${FX} ${(level + 5 + spin * 19).toFixed(2)} Q${FX + 1.6} ${level + 7} ${FX + 9} ${level + 2} Z`} fill={PAPER} opacity={0.32 * spin} />
          {Array.from({ length: 9 }, (_, i) => {
            const p = ((t * (0.4 + (i % 3) * 0.1) + i * 13) % 46) / 46;
            const y = 156 - p * (156 - level - 5);
            const [half] = cutProfile(LIQUID, Math.min(BASE - 1, Math.max(LIP, y)), BASE)[0];
            return <circle key={i} cx={(FX + Math.sin(i * 2.4 + p * 2.6) * half * 0.74).toFixed(2)} cy={(y + 2).toFixed(2)} r={1.1 + (i % 3) * 0.6} fill={PAPER} fillOpacity="0.5" stroke={PAPER} strokeWidth="0.8" opacity={isGreen * swell(p)} />;
          })}
        </Own.g>
        <Line dots={arcDots(FX, surface, FLAT, -180, 176)} fill={blend(0.45, liquid, "#FFFFFF")} stroke={deep} width={1.3} />
        {[0.72, 0.48, 0.26].map((r, i) => <Line key={r} dots={arcDots(FX, [surface[0] * r, level + (3 - r * 3) * spin], FLAT, -180, 180)} stroke={i === 1 ? PAPER : deep} width={1.3} dash={`${14 - i * 3} ${8 + i * 2}`} shift={-t * (0.5 + i * 0.22)} opacity={spin * 0.85} />)}
        {/* the stream, inside the neck too */}
        {flow > 0 && <g opacity={flow}><Line dots={stream} isOpen stroke={INK} width={5.4} /><Line dots={stream} isOpen stroke={YELLOW} width={3} /></g>}
        {/* scale and the field to write on */}
        {MARKS.map((y, i) => { const row = cutProfile(FLASK, y, BASE)[0]; return <Line key={y} dots={arcDots(FX, row, FLAT, 14, i % 2 ? 24 : 32, 6)} isOpen stroke={INK} width={1.2} />; })}
        <Line dots={turnedDots(FX, cutProfile(FLASK, 128, 142), FLAT, -26, 6)} fill={PAPER} stroke={INK} width={1.1} opacity={0.92} />
        <Line dots={arcDots(FX, cutProfile(FLASK, 133, BASE)[0], FLAT, -20, 0, 8)} isOpen stroke={GREY} width={1.1} />
        <Line dots={arcDots(FX, cutProfile(FLASK, 137, BASE)[0], FLAT, -20, -8, 8)} isOpen stroke={GREY} width={1.1} />
        {/* light on the glass, wall, lip */}
        <Line dots={turnedDots(FX, cutProfile(FLASK, NECK + 10, BASE - 8), FLAT, -66, -58)} fill={PAPER} opacity={0.95} />
        <Line dots={turnedDots(FX, cutProfile(FLASK, LIP + 4, NECK - 2), FLAT, -56, -38)} fill={PAPER} opacity={0.95} />
        <Line dots={turnedDots(FX, cutProfile(FLASK, LIP + 4, BASE - 6), FLAT, 66, 78)} fill={INK} opacity={0.1} />
        <Line dots={outline} stroke={INK} width={3.8} />
        <Line dots={arcDots(FX, FLASK[0], FLAT, -180, 176)} stroke={INK} width={3} />
        <Line dots={arcDots(FX, [11.4, LIP], FLAT, -80, -20)} isOpen stroke={PAPER} width={1.1} />
      </g>

      {/* clamp and the tube that pours */}
      <g opacity={soft(t, 2, 14)}>
        <path d={`M185 45 H${PIVOT[0] + 8}`} stroke={INK} strokeWidth="6.4" strokeLinecap="round" /><path d={`M184 45 H${PIVOT[0] + 8}`} stroke={STEEL} strokeWidth="2.6" strokeLinecap="round" />
        <rect x="179.6" y="38.6" width="11" height="13" rx="2.4" fill={RED} stroke={INK} strokeWidth="2.4" /><path d="M187 41 V49.4" stroke={RED_D} strokeWidth="2.6" strokeLinecap="round" /><path d="M190.6 45 H192.4" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
        <g transform={`translate(${PIVOT[0]} ${PIVOT[1]}) rotate(${angle.toFixed(2)})`}>
          <path d={TUBE} fill="#EAF3FB" fillOpacity="0.85" />
          <Line dots={findLiquid(a, 300 - fill * 245)} fill={YELLOW} stroke="#C98B0A" width={0.9} />
          <path d="M-3.4 -18 V18" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
          <path d={TUBE} fill="none" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M-8.6 -22 Q0 -19.4 8.6 -22 Q0 -24.8 -8.6 -22 Z" fill="#EAF3FB" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          {/* jaws of the clamp with cork in between */}
          <path d="M-9.4 -4.4 H9.4 V4.4 H-9.4 Z" fill={DARK} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d="M-7 -2 H5" stroke={DARK_L} strokeWidth="1.2" strokeLinecap="round" /><circle cx="6" cy="1.4" r="1.2" fill={STEEL} />
        </g>
      </g>
    </>
  );
};
