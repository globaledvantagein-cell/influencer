import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { loop, soft } from "./calm";
import { swell } from "./motion";
import { Shape } from "./PaperParts";
import { type Dot, type Place, lightStripe, linePath, straight } from "./paperShapes";

/**
 * Graduation cap on its diploma: the tassel swings slowly to rest, the ends of the ribbon stir, now and then a light goes
 * over the cloth. A stiff board covered with cloth and stitched round its edge, with a visible thickness, on a skull band
 * with a seam; a covered button in the middle; a cord that lies on the board and bends over its corner; a tassel with a
 * bound head. The diploma is rolled paper: its layers show as a spiral at the end, a wax seal sits on the ribbon.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const plain: Place = (u, v) => [u, v];
const [BACK, RIGHT, FRONT, LEFT]: Dot[] = [[100, 34], [190, 76], [100, 121], [10, 76]];
const BOARD = [BACK, RIGHT, FRONT, LEFT];
const MID: Dot = [100, 77];
const inset = (k: number): Dot[] => BOARD.map(([x, y]): Dot => [MID[0] + (x - MID[0]) * k, MID[1] + (y - MID[1]) * k]);
const THICK = 4.6;
const CORNER: Dot = [168, 87]; // here the cord goes over the edge
const STRANDS = [-6, -4, -2, 0, 2, 4, 6];

export const CapObject: Draw = ({ t }) => {
  const sway = Math.sin(t / 14) * (3.4 + 8 * (1 - soft(t, 0, 130)));
  const flutter = Math.sin(t / 15 + 1) * 2.6;
  const way = Math.min(1, loop(t, 60, 150) * 3);
  return (
    <>
      {/* diploma: a roll of paper with its spiral end, ribbon with seal */}
      <g transform="rotate(-11 100 162)" {...line}>
        <path d="M38 147 H160 Q168 147 168 160 Q168 173 160 173 H38 Q28 173 28 160 Q28 147 38 147 Z" fill={PAPER} strokeWidth="5" />
        <path d="M36 165.4 H161 Q163 169 159.4 170.6 H38 Q33 170.6 31.6 165.4 Z" fill={PAPER_D} stroke="none" />
        <path d="M38 150.8 H84 M112 150.8 H140" stroke="#EEF1F7" strokeWidth="2.6" /><path d="M44 160.4 H80 M116 160.4 H150" stroke="#C9D1DF" strokeWidth="1.4" />
        <ellipse cx="162" cy="160" rx="8" ry="13" fill={PAPER} strokeWidth="3" />
        <path d="M162 151 Q167.6 152.4 167.4 160 Q167 168.6 162 168.4 Q157 168 157.4 160 Q157.8 153.8 161.6 154 Q165 154.6 164.8 160 Q164.6 165 161.8 164.6 Q159.6 164 160 160 Q160.4 157.6 162 158" fill="none" strokeWidth="1.3" />
        <path d="M94 174 L87 194 L95 190 L99.4 196.6 L103 176 Z" fill={RED_D} strokeWidth="2.8" transform={`rotate(${flutter.toFixed(3)} 98 174)`} />
        <path d="M100 174 L106 195.6 L111 188.6 L118.4 191 L108 173 Z" fill={RED} strokeWidth="2.8" transform={`rotate(${(-flutter).toFixed(3)} 104 174)`} />
        <path d="M91 145.6 H107 Q109 160 107 174.4 H91 Q93 160 91 145.6 Z" fill={RED} strokeWidth="3" /><path d="M102.6 147.4 H105.4 Q107 160 105.4 172.6 H102.6 Q104.4 160 102.6 147.4 Z" fill={RED_D} stroke="none" />
        <circle cx="99.6" cy="163" r="8.6" fill={YELLOW} strokeWidth="2.6" /><circle cx="99.6" cy="163" r="5.4" fill="none" stroke={YELLOW_D} strokeWidth="1.4" /><path d="M95 160.6 q1.4 -3 4 -3.4" fill="none" stroke={YELLOW_L} strokeWidth="1.6" />
      </g>
      {/* skull band under the board */}
      <g {...line}>
        <path d="M54 92 V121 Q60 141 100 141 Q140 141 146 121 V92 Z" fill="#2B3350" strokeWidth="5" />
        <path d="M100 121 L143.6 99 V121 Q138 136 112 138 Q124 128 124 110 Z" fill="#1C2338" stroke="none" />
        <path d="M58 116 Q66 132.6 100 132.6 Q134 132.6 142 116" fill="none" stroke="#6C7795" strokeWidth="1.8" strokeDasharray="4 3.4" />
        <path d="M58.6 104 Q59 112 62 117" fill="none" stroke="#6C7795" strokeWidth="2.6" />
        <path d="M56.4 99.4 L100 121 L143.6 99.4 V105 Q128 121 100 129 Q72 121 56.4 105 Z" fill={INK} opacity="0.35" stroke="none" />
      </g>
      {/* board: thickness, cloth, seam, light and dark half */}
      <path d={linePath([LEFT, BACK, RIGHT, [RIGHT[0], RIGHT[1] + THICK], [FRONT[0], FRONT[1] + THICK], [LEFT[0], LEFT[1] + THICK]])} fill={BLUE_D} {...line} strokeWidth="5" />
      <path d={linePath([LEFT, FRONT, [FRONT[0], FRONT[1] + THICK], [LEFT[0], LEFT[1] + THICK]])} fill="#1A49A5" /><path d={linePath([FRONT, RIGHT, [RIGHT[0], RIGHT[1] + THICK], [FRONT[0], FRONT[1] + THICK]])} fill="#12397F" />
      <path d={linePath(BOARD)} fill={BLUE} />
      <path d={linePath([MID, RIGHT, FRONT])} fill={BLUE_D} />
      <path d={linePath(BOARD)} fill="none" {...line} strokeWidth="2.6" />
      <path d={linePath(inset(0.9))} fill="none" stroke={BLUE_L} strokeWidth="1.5" strokeDasharray="4.4 3.6" strokeLinecap="round" />
      <path d={linePath(straight([44, 71], [92, 48.6], 1), true)} stroke={BLUE_L} strokeWidth="3.4" strokeLinecap="round" />
      {way > 0 && way < 1 && <Shape on={plain} dots={lightStripe(BOARD, way, 24, 30)} fill={PAPER} opacity={0.2 * swell(way)} />}
      {/* cord on the board, over the corner, tassel hanging straight down */}
      <path d={`M102 80 Q142 78 ${CORNER[0]} ${CORNER[1] + 2}`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" opacity="0.2" transform="translate(-1 3)" />
      <path d={`M100 77 Q142 74 ${CORNER[0]} ${CORNER[1]}`} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" /><path d={`M100 77 Q142 74 ${CORNER[0]} ${CORNER[1]}`} fill="none" stroke={YELLOW} strokeWidth="2.8" strokeLinecap="round" />
      <path d={`M104 77 Q142 74 ${CORNER[0] - 1} ${CORNER[1] - 0.4}`} fill="none" stroke={YELLOW_D} strokeWidth="2.8" strokeDasharray="1.4 3" />
      <g transform={`translate(${CORNER[0]} ${CORNER[1]}) rotate(${sway.toFixed(3)})`} {...line}>
        <path d="M0 0 V30" strokeWidth="6" /><path d="M0 0 V30" stroke={YELLOW} strokeWidth="2.8" /><path d="M0 2 V28" stroke={YELLOW_D} strokeWidth="2.8" strokeDasharray="1.4 3" strokeLinecap="butt" />
        <path d={`M-6 38 Q-9.6 52 -8.6 66 L${STRANDS.map((x, i) => `${(x * 1.26).toFixed(1)} ${i % 2 ? 69.4 : 66.6}`).join(" L")} L8.6 66 Q9.6 52 6 38 Z`} fill={YELLOW} strokeWidth="3.2" />
        {STRANDS.slice(1, 6).map((x) => <path key={x} d={`M${x * 0.8} 42 Q${x * 1.3} 54 ${x * 1.24} 65`} fill="none" stroke={x > 1 ? "#A97C10" : YELLOW_D} strokeWidth="1.3" />)}
        <rect x="-6.4" y="35.4" width="12.8" height="6" rx="1.8" fill={RED} strokeWidth="2.4" /><path d="M-4 37.4 h5" stroke="#FF8A8F" strokeWidth="1.3" />
        <circle cy="31" r="5.6" fill={YELLOW} strokeWidth="2.8" /><path d="M-2.6 29.6 q0.6 -1.8 2.4 -2" fill="none" stroke={YELLOW_L} strokeWidth="1.5" />
      </g>
      {/* covered button */}
      <ellipse cx="100" cy="77.6" rx="8.4" ry="5.8" fill={YELLOW_D} {...line} strokeWidth="2.8" /><ellipse cx="100" cy="75.6" rx="8.4" ry="5.4" fill={YELLOW} {...line} strokeWidth="2.4" /><path d="M95.6 74.6 q1.6 -2 4.4 -2.2" fill="none" stroke={YELLOW_L} strokeWidth="1.8" strokeLinecap="round" />
    </>
  );
};
