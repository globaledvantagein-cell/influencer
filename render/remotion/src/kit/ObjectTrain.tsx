import { random } from "remotion";
import { blend, roll, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, cutTo, ring } from "./paperShapes";
import { Line } from "./SolidParts";
import { curveDots } from "./solidShapes";

/**
 * Train: the head of a fast electric train, from the side. The bogies stand on the rails, the body comes down onto them,
 * lamps go on seat row by seat row, the pantograph unfolds until its strip lies against the contact wire, then the train
 * runs: masts, droppers, hills and sleepers go past, the wheels turn at the speed of the rail.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F4F6FA"];
const [DARK, DARK_L] = ["#2B2F38", "#5B6272"];
const [STONE, STONE_D, STONE_L] = ["#B3A893", "#8C806B", "#D3CAB7"];
const f = (n: number) => n.toFixed(2);
const wrap = (v: number, m: number) => ((v % m) + m) % m;
const bend = (a: Dot, b: Dot, c: Dot, e: Dot, parts = 14): Dot[] => Array.from({ length: parts }, (_, i) => { const p = (i + 1) / parts; const q = 1 - p; return [0, 1].map((n) => q ** 3 * a[n] + 3 * q * q * p * b[n] + 3 * q * p * p * c[n] + p ** 3 * e[n]) as unknown as Dot; });

const [RAIL, WIRE] = [163, 40];
/* the body, clockwise; the long nose is one soft curve from the roof to the coupler */
const NOSE: Dot[] = [[106, 82], ...bend([106, 82], [136, 82], [154, 92], [171, 108]), ...bend([171, 108], [182, 118], [193, 128], [193, 137]), ...bend([193, 137], [193, 145], [188, 148], [180, 148], 8)];
const BODY: Dot[] = [[11, 82], ...NOSE, [11, 148]];
const strip = (y0: number, y1: number, x0 = -10, x1 = 220) => cutTo([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], BODY);
const LIGHT_EDGE = curveDots([[14, 85.4], [104, 85.4], [130, 88], [150, 97.4], [166, 109]], 6);
/** The stripe runs level along the body and swings down into the nose. */
const swoop = (up: number, low: number): Dot[] => cutTo([[-10, up], [120, up], ...bend([120, up], [150, up], [166, up + 4], [200, up + 17], 12), ...bend([200, low + 17], [164, low + 4], [148, low], [120, low], 12), [-10, low]], BODY);
const SCREEN: Dot[] = [[126, 87], ...bend([126, 87], [140, 88], [152, 95], [163, 105.4], 10), ...bend([163, 105.4], [154, 107.4], [146, 107.4], [138, 106.4], 8), ...bend([138, 106.4], [131, 104], [128, 96], [126, 87], 8)];
const WINDOWS = [17, 35, 53, 91, 107];

const Mast = ({ x }: { x: number }) => (
  <g transform={`translate(${f(x)} 0)`}>
    <path d="M-2.6 164 L-1.8 15 H1.8 L2.6 164 Z" fill={STEEL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d={Array.from({ length: 9 }, (_, i) => `M-1.4 ${24 + i * 15} L1.6 ${31 + i * 15}`).join(" ")} stroke={STEEL_D} strokeWidth="1" />
    <path d="M1.4 24 H15 M1.6 46 L15 25 M7.6 36.4 L20 39" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" /><path d="M1.4 24 H15 M1.6 46 L15 25 M7.6 36.4 L20 39" fill="none" stroke={STEEL_L} strokeWidth="1" strokeLinecap="round" />
    {/* insulators */}
    {[[5, 24, 0], [4.6, 41.2, -57]].map(([ix, y, a]) => <g key={y} transform={`translate(${ix} ${y}) rotate(${a})`}>{[-2, 0, 2].map((k) => <ellipse key={k} cx={k} rx="0.9" ry="2.5" fill="#B4532F" stroke={INK} strokeWidth="0.7" />)}</g>)}
    <path d="M-4.6 163 H4.6 V158 H-4.6 Z" fill={STONE_L} stroke={INK} strokeWidth="1.6" />
  </g>
);
const STONES = Array.from({ length: 34 }, (_, i) => ({ x: random(`stone-${i}`) * 200, y: 174 + random(`stone-y-${i}`) * 9, r: 1.5 + random(`stone-r-${i}`) * 1.3, tone: [STONE_L, STONE_D, "#C5BBA6"][i % 3] }));

/** A bogie: frame, two wheels with axle box and coil spring, air spring in the middle, brake. */
const Bogie = ({ x, turn }: { x: number; turn: number }) => (
  <g transform={`translate(${x} 0)`}>
    {[-12.5, 12.5].map((wx) => (
      <g key={wx} transform={`translate(${wx} 153)`}>
        <circle r="9.4" fill={DARK_L} stroke={INK} strokeWidth="2.6" /><circle r="7.4" fill="none" stroke={STEEL} strokeWidth="1" /><circle r="5.2" fill={STEEL_D} stroke={INK} strokeWidth="1" />
        <path d="M-5 0 H5 M0 -5 V5" stroke={INK} strokeWidth="1.2" transform={`rotate(${f((turn * 180) / Math.PI)})`} /><circle r="2.8" fill={STEEL} stroke={INK} strokeWidth="1.2" /><circle r="0.9" fill={INK} />
      </g>
    ))}
    <g transform="translate(0 4.8)">
    <path d="M-24 143 H24 L25 147 H17 L14.6 150.4 H10.4 L8 148.4 H-8 L-10.4 150.4 H-14.6 L-17 147 H-25 Z" fill={DARK} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" /><path d="M-22 144.6 H22" stroke={DARK_L} strokeWidth="1.3" strokeLinecap="round" />
    {[-19.6, -5.4, 5.4, 19.6].map((sx) => <path key={sx} d={`M${sx - 2} 140 h4 M${sx - 2} 142.2 h4 M${sx - 2} 144.4 h4`} stroke={STEEL_L} strokeWidth="1.1" strokeLinecap="round" />)}
    <path d="M-3.6 150 H3.6 V156 H-3.6 Z" fill={DARK_L} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" /><path d="M-2 153 H2" stroke={INK} strokeWidth="0.9" />
    </g>
  </g>
);

/** Single-arm pantograph: lower arm, elbow, upper arm, head with its two strips; joints stay the same length. */
const [FOOT_X, FOOT_Y, LOWER, UPPER] = [38, 75, 21, 23.6];
const Pantograph = ({ raise }: { raise: number }) => {
  const headY = 70.6 - raise * (70.6 - WIRE - 2.2);
  const headX = 45 - raise * 2;
  const [dx, dy] = [headX - FOOT_X, headY - FOOT_Y];
  const far = Math.hypot(dx, dy);
  const open = Math.acos(Math.min(1, Math.max(-1, (LOWER * LOWER + far * far - UPPER * UPPER) / (2 * LOWER * far))));
  const angle = Math.atan2(dy, dx) + open;
  const elbow: Dot = [FOOT_X + Math.cos(angle) * LOWER, Math.min(77, FOOT_Y + Math.sin(angle) * LOWER)];
  const arm = (a: Dot, b: Dot, width: number, fill: string) => <><Line dots={[a, b]} isOpen stroke={INK} width={width + 2.4} /><Line dots={[a, b]} isOpen stroke={fill} width={width} /></>;
  return (
    <>
      {[29, 47, 57].map((x) => <g key={x}>{[0, 2.4].map((k) => <ellipse key={k} cx={x} cy={80.6 - k} rx="2.8" ry="1.2" fill="#B4532F" stroke={INK} strokeWidth="0.8" />)}</g>)}
      <path d="M25 76.6 H61" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M26 76.4 H60" stroke={STEEL} strokeWidth="1.5" strokeLinecap="round" />
      {arm([FOOT_X - 5, FOOT_Y + 1], [elbow[0] - 2.6, elbow[1] + 1.4], 0.8, STEEL_D)}
      {arm([FOOT_X, FOOT_Y], elbow, 2.6, RED)}
      {arm(elbow, [headX, headY + 2], 1.7, RED)}
      <circle cx={FOOT_X} cy={FOOT_Y} r="2.8" fill={STEEL} stroke={INK} strokeWidth="1.4" /><circle cx={elbow[0]} cy={elbow[1]} r="2.5" fill={STEEL} stroke={INK} strokeWidth="1.4" />
      <g transform={`translate(${f(headX)} ${f(headY)})`}><path d="M-13 4.4 Q-11 0 -7.4 0 H7.4 Q11 0 13 4.4" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M-13 4.4 Q-11 0 -7.4 0 H7.4 Q11 0 13 4.4" fill="none" stroke={STEEL} strokeWidth="1.2" strokeLinecap="round" /><path d="M-6.6 -0.4 H6.6" stroke={DARK} strokeWidth="2" strokeLinecap="round" /></g>
    </>
  );
};

/** One window: lamp, two seat backs, a table between them, blind and a glint. */
const Window = ({ x, on }: { x: number; on: number }) => (
  <g transform={`translate(${x} 0)`}>
    <rect y="97.4" width="14.4" height="14.6" rx="2.2" fill={blend(on, BLUE_D, YELLOW_L)} stroke={INK} strokeWidth="1.4" />
    <path d="M1.2 99.6 H13.2" stroke={blend(on, "#123F8E", PAPER)} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M1 111.2 V105 Q1 103 2.8 103 Q4.6 103 4.6 105 V111.2 Z M13.4 111.2 V105 Q13.4 103 11.6 103 Q9.8 103 9.8 105 V111.2 Z" fill={blend(on, "#123F8E", BLUE)} stroke={INK} strokeWidth="0.8" /><path d="M1.6 105.4 Q1.8 104 2.8 104 M10.4 105.4 Q10.6 104 11.6 104" fill="none" stroke={PAPER} strokeWidth="0.8" />
    <path d="M5.6 108.4 H8.8 M7.2 108.4 V111.4" stroke={INK} strokeWidth="1" strokeLinecap="round" />
    <path d="M9.6 98.4 L4 107" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
  </g>
);

export const TrainObject: Draw = ({ t }) => {
  const bogies = soft(t, 0, 19);
  const land = soft(t, 6, 28);
  const raise = soft(t, 26, 52);
  const lines = soft(t, 12, 30);
  const live = soft(t, 40, 59);
  const gone = roll(t, 38, 60) * 1.05;
  const bob = Math.sin(t / 14) * 0.35 * live;
  const turn = -gone / 9.4;
  const SPAN = 212; // from mast to mast
  const mastX = wrap(150 - gone, SPAN) - 6;
  const sagAt = (x: number) => { const p = wrap(x - mastX - 15, SPAN) / SPAN; return 24 + 9.4 * 4 * p * (1 - p); };
  const near = (x: number, edge = 9) => soft(x, 4, 4 + edge) * (1 - soft(x, 196 - edge, 196));
  return (
    <>
      {/* hills far away go by slowly */}
      <g opacity={bogies}>
        <Line dots={Array.from({ length: 49 }, (_, i): Dot => { const x = 6 + (i * 188) / 48; const high = 34 + 9 * Math.sin((x + gone * 0.12) / 31) + 5 * Math.sin((x + gone * 0.12) / 13.7 + 1); return [x, 160 - high * soft(x, 2, 40) * (1 - soft(x, 160, 198))]; })} fill="#CFE6D8" />
      </g>
      {/* overhead line: mast, carrying cable, droppers, contact wire */}
      <g opacity={lines}>
        {near(mastX, 14) > 0 && <g opacity={near(mastX, 14)}><Mast x={mastX} /></g>}
        <Line dots={Array.from({ length: 94 }, (_, i): Dot => [6 + i * 2, sagAt(6 + i * 2)])} isOpen stroke={INK} width={1.7} />
        {Array.from({ length: 9 }, (_, i) => { const x = wrap(mastX + 15 + 12 + i * (SPAN / 9), SPAN) - 4; const seen = near(x); return seen > 0 && <g key={i} opacity={seen}><path d={`M${f(x)} ${f(sagAt(x))} V${WIRE}`} stroke={INK} strokeWidth="1.1" /><rect x={x - 1.3} y={WIRE - 2.4} width="2.6" height="2.4" fill={STEEL} stroke={INK} strokeWidth="0.7" /></g>; })}
        <path d={`M5 ${WIRE} H192`} stroke={INK} strokeWidth="3.2" strokeLinecap="round" /><path d={`M6 ${WIRE - 0.4} H191.4`} stroke="#D98A4E" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* track: bed of stones, sleepers, rail on its fastenings */}
      <g opacity={soft(t, 0, 10)}>
        <path d="M13 171 H187 L197 187 Q197.6 190.4 194 190.4 H6 Q2.4 190.4 3 187 Z" fill={STONE} />
        {STONES.map(({ x, y, r, tone }, i) => { const at = wrap(x - gone, 200); const side = (y - 171) * 0.62; const seen = near(at, 12) * soft(at, 11 - side, 18 - side) * (1 - soft(at, 182 + side, 189 + side)); return seen > 0 && <path key={i} d={`M${-r} 0.6 L${f(-r * 0.4)} ${f(-r * 0.7)} L${f(r * 0.7)} ${f(-r * 0.6)} L${r} 0.7 Z`} transform={`translate(${f(at)} ${f(y)})`} fill={tone} stroke={STONE_D} strokeWidth="0.7" strokeLinejoin="round" opacity={seen} />; })}
        <path d="M5 185.6 H195 L195.6 187.6 Q195.8 189 194 189 H6 Q4.2 189 4.4 187.6 Z" fill={STONE_D} />
        {Array.from({ length: 11 }, (_, i) => { const x = wrap(i * 18 - gone, 198) + 1; const seen = soft(x, 14, 24) * (1 - soft(x, 176, 186)); return seen > 0 && <g key={i} transform={`translate(${f(x)} 0)`} opacity={seen}><path d="M-5.4 168.6 H5.4 L6 174.4 H-6 Z" fill={PAPER_D} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><path d="M-4.4 170.2 H3.6" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" /><path d="M-3 168.8 V166.8 H3 V168.8" fill={DARK_L} stroke={INK} strokeWidth="1" /></g>; })}
        <path d="M13 171 H187 L197 187 Q197.6 190.4 194 190.4 H6 Q2.4 190.4 3 187 Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d={`M9 ${RAIL + 2.4} H191`} stroke={INK} strokeWidth="7" strokeLinecap="round" /><path d={`M9 ${RAIL + 1.4} H191`} stroke={STEEL_L} strokeWidth="1.7" strokeLinecap="round" /><path d={`M9 ${RAIL + 4} H191`} stroke="#A0725A" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      <g transform={`translate(0 ${f((1 - bogies) * -8)})`} opacity={soft(bogies, 0, 0.5)}><Bogie x={41} turn={turn} /><Bogie x={136} turn={turn} /></g>

      <g transform={`translate(0 ${f((1 - land) * -18 + bob)})`} opacity={soft(land, 0, 0.45)}>
        <Pantograph raise={raise} />
        {/* roof: cooling unit, cable, aerial */}
        <path d="M71 83 V77.4 Q71 75.4 73 75.4 H97 Q99 75.4 99.6 77 L101.4 83 Z" fill={STEEL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><path d="M74 79.6 H88 M74 77.6 H88" stroke={STEEL_D} strokeWidth="1" strokeLinecap="round" /><path d="M91 80.6 L97.6 80.6" stroke={STEEL_L} strokeWidth="1.4" strokeLinecap="round" />
        <path d="M57 76.4 Q64 73.4 71.6 78" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" /><path d="M107 82.4 L109 76.6 H112 L113.6 82.6 Z" fill={DARK} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        {/* bellows to the next carriage */}
        <path d="M5.6 87 H11 V145 H5.6 Q4.6 145 4.6 144 V88 Q4.6 87 5.6 87 Z" fill={DARK} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><path d="M7 89.6 V142.6 M9.2 89.6 V142.6" stroke={DARK_L} strokeWidth="0.9" />

        <Line dots={BODY} stroke={INK} width={7} /><Line dots={BODY} fill={PAPER} />
        <Line dots={strip(82, 88.6)} fill={STEEL} /><Line dots={LIGHT_EDGE} isOpen stroke={PAPER} width={1.7} />
        <Line dots={strip(138.6, 150)} fill={PAPER_D} />
        <Line dots={cutTo([[168, 118], [220, 118], [220, 150], [150, 150]], BODY)} fill={PAPER_D} opacity={0.75} />
        <Line dots={swoop(117.4, 124.4)} fill={RED} /><Line dots={swoop(122.2, 124.4)} fill={RED_D} /><Line dots={swoop(126.4, 127.7)} fill={BLUE} />
        {/* dark band with the windows, then the window of the cab */}
        <path d="M12 94.6 H123.4 Q127.6 104 133.4 109.6 Q134.6 114.6 129 114.6 H12 Z" fill={DARK} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        {WINDOWS.map((x, i) => <Window key={x} x={x} on={soft(t, 16 + i * 3, 30 + i * 3)} />)}
        <Line dots={SCREEN} fill="#1D2A44" stroke={INK} width={2.6} />
        <path d="M133 91 Q144 93 153.6 101 L146.6 103.4 Q139 97 133 91 Z" fill="#4F78B8" /><path d="M136 91.6 Q147 94 156 102" fill="none" stroke={BLUE_L} strokeWidth="1.5" strokeLinecap="round" /><path d="M159 105 L149.4 98.4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" /><path d="M153.6 104.4 L146 99.4" stroke={STEEL_L} strokeWidth="0.8" strokeLinecap="round" />

        {/* door: two leaves, windows, button that glows, step */}
        <rect x="69.6" y="92" width="19.6" height="47" rx="2.6" fill={PAPER} stroke={INK} strokeWidth="2.4" />
        <path d="M70.8 117.4 H88 V122.2 H70.8 Z" fill={RED} /><path d="M70.8 122.2 H88 V124.4 H70.8 Z" fill={RED_D} /><path d="M70.8 126.4 H88 V127.7 H70.8 Z" fill={BLUE} /><path d="M70.8 134 H88 V136.4 Q88 137.8 86.6 137.8 H72.2 Q70.8 137.8 70.8 136.4 Z" fill={PAPER_D} />
        <path d="M79.4 93 V138" stroke={INK} strokeWidth="1.3" />
        {[72, 81.4].map((x) => <g key={x}><rect x={x} y="96" width="5.4" height="17.6" rx="1.6" fill={blend(live, SKY, "#FFF3C4")} stroke={INK} strokeWidth="1.3" /><path d={`M${x + 3.8} 97.8 L${x + 1.6} 103`} stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" /></g>)}
        <circle cx="66.6" cy="117.4" r="1.7" fill={blend(live, GREEN_D, GREEN)} stroke={INK} strokeWidth="1" /><path d="M91.4 104 V130" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /><path d="M91.4 104.6 V129.4" stroke={YELLOW} strokeWidth="1" strokeLinecap="round" />
        <path d="M68 141 H90.6" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M68.6 140.8 H90" stroke={STEEL} strokeWidth="1.5" strokeLinecap="round" />
        {/* small sign beside the door, seams, vents, hatches */}
        <rect x="55" y="130" width="9" height="5.4" rx="1" fill={BLUE} stroke={INK} strokeWidth="0.9" /><path d="M58 131.2 V133 H61 V134" fill="none" stroke={PAPER} strokeWidth="1" strokeLinecap="round" />
        <path d="M30 139 V147 M52 139 V147 M104 139 V147 M124 139 V147 M150 139 V147 M126.8 114 V147" stroke={INK} strokeWidth="0.9" opacity="0.55" />
        <path d="M107 141.4 H121 M107 143.6 H121 M107 145.8 H121" stroke={STEEL_D} strokeWidth="1.1" strokeLinecap="round" /><rect x="15" y="140.6" width="10" height="5" rx="1" fill="none" stroke={STEEL_D} strokeWidth="1.1" />
        <Line dots={cutTo([[173, 100], [174.4, 100], [181.4, 150], [180, 150]], BODY)} fill={STEEL_D} />
        <path d="M183 137.6 H192" stroke={INK} strokeWidth="1.6" strokeLinecap="round" /><path d="M160 143.4 H187" stroke={DARK} strokeWidth="2.6" strokeLinecap="round" />
        {/* head lamps: a white one, a warm one */}
        <Line dots={[[171.4, 116.4], [181, 121.4], [184.6, 126], [180, 126.4], [173.6, 122.6]]} fill={DARK} stroke={INK} width={1.8} />
        <Line dots={ring(176.4, 120.8, 2, 14)} fill={blend(live, STEEL, YELLOW_L)} stroke={blend(live, STEEL_D, YELLOW_D)} width={0.8} /><Line dots={ring(181, 124, 1.4, 12)} fill={blend(live, STEEL_D, PAPER)} />
        <Line dots={BODY} stroke={INK} width={3.4} />
      </g>
    </>
  );
};
