import { blend, lamp, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW } from "./objectStyle";
import { type Dot, createTurn, createView, cutTo, layOn, ring, roundRect, straight } from "./paperShapes";
import { Line, Slab, Tube } from "./SolidParts";
import { curveDots } from "./solidShapes";
import { breathAt, ecgAt, pulseAt } from "./vitalSigns";

/**
 * Health care: an emergency bag with its pockets, zip and reflecting band, a stethoscope hung over the handle, and a
 * monitor on a stand. The bag comes first, the monitor lights up and draws heart, pulse and breath from left to right in
 * the colours the wards know them by; the clip for the finger hangs beside it, plaster and thermometer lie in front.
 */
const SCREEN = "#0F1D38";
const BEAT = 62;
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F1F4F9"];
const [CLOTH, CLOTH_D, CLOTH_L] = ["#24A05B", "#14693C", "#6FD09B"];
const SILVER = "#E7ECF3";
const [CYAN, LIME, WHITE] = ["#5BD6F0", "#54E39A", "#F2F5FA"];

const floor = createView({ tilt: 24, far: 640, at: [100, 184] });
const bagOn = createTurn({ at: [59, 141], yaw: 24, pitch: -13 });
const caseOn = createTurn({ at: [137, 62], yaw: -17, pitch: -7 });

/* the bag: front face and what is sewn on it */
const FRONT = roundRect(-39, -33, 39, 33, [13, 13, 6, 6], 7);
const POCKET = roundRect(-32, 2, 32, 30, [4, 4, 5, 5], 5);
const onBag = (dots: Dot[]) => dots.map(([x, y]) => bagOn(x, y));
const zip = [...straight([-35, -8], [35, -8], 30)];

/* the monitor: front, screen, three tracks */
const HOUSE = roundRect(-46, -34, 46, 34, 7, 6);
const GLASS = roundRect(-39.5, -27.5, 26.5, 21, 2.6, 4);
const [FROM, TO] = [-37, 8]; // where the curves run
const onCase = (dots: Dot[], z = 0) => dots.map(([x, y]) => caseOn(x, y, z));
const TRACKS = [
  { y: -13.6, size: 9.6, colour: LIME, at: (p: number) => ecgAt(p), word: "EKG" },
  { y: 1.6, size: 4.6, colour: CYAN, at: (p: number) => pulseAt(p), word: "SpO₂" },
  { y: 13.4, size: 4.4, colour: WHITE, at: (p: number) => breathAt(p / 3), word: "Atmung" },
];
const POINTS = 120;

const Monitor = ({ t, live }: { t: number; live: number }) => {
  const now = Math.max(0, t - 26) / BEAT;
  const thump = swell(Math.min(1, (((now + 0.62) % 1) * 3)));
  return (
    <>
      {/* stand: pole, basket, four feet with castors */}
      {[[-17, 2], [17, 3], [-11, 13], [13, 14]].map(([dx, dy]) => (
        <g key={dx}><Tube dots={[[141, 168], [141 + dx, 168 + dy * 0.8]]} fill={STEEL} light={STEEL_L} width={3.4} line={1.7} cap="round" /><rect x={141 + dx - 3.4} y={168 + dy * 0.8} width="6.8" height="6" rx="2.4" fill={INK} /><circle cx={141 + dx} cy={171.4 + dy * 0.8} r="1.3" fill={GREY} /></g>
      ))}
      <Tube dots={[[141, 169], [141, 92]]} fill={STEEL} light={STEEL_L} width={5.4} line={2.1} cap="butt" />
      <path d="M126 122 H157 L154 138 H129 Z" fill={PAPER} fillOpacity="0.55" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M131.6 123 L133 137 M136.6 123 L137.4 137 M145.8 123 L145.2 137 M151 123 L149.8 137 M127 127.4 H156 M128 132.6 H155" stroke={INK} strokeWidth="1" />
      <path d="M125 121.6 H158" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M126 121.6 H157" stroke={STEEL_L} strokeWidth="1.3" strokeLinecap="round" />

      {/* cable to the finger clip, hooked over the corner of the case */}
      <Tube dots={curveDots([[179, 86], [186, 96], [189, 112], [184, 126], [176, 131], [173, 140]], 9)} fill="#4A505E" width={1.8} line={1.2} />
      <g transform={`translate(173 141) rotate(${(6 + Math.sin(t / 26) * 2).toFixed(2)})`}>
        <path d="M-5 0 Q-5.4 -2 -3.4 -2 H3.4 Q5.4 -2 5 0 L5.4 15 Q5 18.4 2 18.4 H-2 Q-5 18.4 -5.4 15 Z" fill={BLUE} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M-0.6 -1.4 V17" stroke={INK} strokeWidth="1.1" /><path d="M-3.4 2 V13" stroke={BLUE_L} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="2.4" cy="12" r="1.9" fill={blend(live * lamp(t, BEAT), "#7A1015", "#FF5A62")} stroke={INK} strokeWidth="0.8" />
      </g>

      {/* carrying handle, then the case */}
      <Tube dots={curveDots([caseOn(-17, -33, -6), caseOn(-15, -41, -6), caseOn(0, -43, -6), caseOn(15, -41, -6), caseOn(17, -33, -6)], 8)} fill={STEEL_D} light={STEEL_L} width={3.6} line={1.9} />
      <Slab on={caseOn} dots={HOUSE} back={-15} front={0} fill={PAPER_D} dark="#9FA9BB" light={PAPER} face={PAPER} line={4.4}>
        <Line dots={cutTo(roundRect(28.6, -34, 46, 34, 0), HOUSE).map(([x, y]) => caseOn(x, y))} fill="#EDF0F6" />
        <Line dots={onCase([[28.6, -34], [28.6, 34]])} isOpen stroke={PAPER_D} width={1.2} />
        <Line dots={onCase(GLASS)} fill={SCREEN} />
        <g opacity={live}>
          {/* fine grid */}
          <Line dots={onCase([[-37, -20.8], [24, -20.8]])} isOpen stroke="#24406F" width={0.6} />
          {[-28, -19, -10, -1, 8].map((x) => <Line key={x} dots={onCase([[x, -26], [x, 19.6]])} isOpen stroke="#1C3157" width={0.6} />)}
          {[-5.6, 8].map((y) => <Line key={y} dots={onCase([[-38, y], [25, y]])} isOpen stroke="#24406F" width={0.6} />)}
          {TRACKS.map(({ y, size, colour, at, word }) => {
            // the pen runs from left to right and wipes the old curve just before it writes the new one
            const pen = (now / 2) % 1;
            const round = Math.floor(now / 2);
            const spot = (p: number, turn: number) => caseOn(FROM + (TO - FROM) * p, y - (turn < 0 ? 0 : at((turn + p) * 2)) * size);
            const written = Array.from({ length: POINTS + 1 }, (_, i) => spot(Math.min(i / POINTS, pen), round));
            const old = Array.from({ length: POINTS + 1 }, (_, i) => spot(Math.min(1, Math.max(i / POINTS, pen + 0.07)), round - 1));
            const [hx, hy] = caseOn(FROM + (TO - FROM) * pen, y - at(now) * size);
            return (
              <g key={word}>
                <Line dots={written} isOpen stroke={colour} width={1.9} />
                {pen < 0.92 && <Line dots={old} isOpen stroke={colour} width={1.9} opacity={0.55} />}
                <circle cx={hx.toFixed(2)} cy={hy.toFixed(2)} r="1.7" fill={PAPER} />
                {/* name and a small bar instead of a number */}
                <g transform={layOn((u, v) => caseOn(u, v), 11, y - 2)}><text fontFamily="Barlow Condensed" fontWeight="700" fontSize="5" fill={colour}>{word}</text></g>
                <Line dots={onCase([[11.4, y + 1.6], [24, y + 1.6]])} isOpen stroke="#24406F" width={2.2} />
                <Line dots={onCase([[11.4, y + 1.6], [11.4 + 12.6 * (0.72 + 0.06 * Math.sin(t / 31 + y)), y + 1.6]])} isOpen stroke={colour} width={2.2} />
              </g>
            );
          })}
          <path d="M0 3.6 C-6 -0.6 -4.4 -4.4 -2.2 -4.4 C-0.8 -4.4 0 -3.2 0 -2.6 C0 -3.2 0.8 -4.4 2.2 -4.4 C4.4 -4.4 6 -0.6 0 3.6 Z" fill="#FF5A62" transform={`translate(${caseOn(23, -17.4).map((v) => v.toFixed(2)).join(" ")}) scale(${(0.5 + thump * 0.16).toFixed(3)})`} />
        </g>
        <Line dots={onCase([[-39.4, 6], [-24, -27.4], [-15, -27.4], [-36, 20.8], [-39.4, 18]])} fill={PAPER} opacity={0.08} />
        <Line dots={onCase(GLASS)} stroke={INK} width={2.4} />
        {/* lamps, keys, the wheel */}
        {[RED, YELLOW, GREEN].map((fill, i) => { const [x, y] = caseOn(-34 + i * 8, 27.6); return <circle key={fill} cx={x} cy={y} r="2.1" fill={i === 2 ? blend(live, GREEN_D, "#54E39A") : fill} stroke={INK} strokeWidth="1.1" />; })}
        {[0, 1, 2].map((i) => <Line key={i} dots={onCase(roundRect(-6 + i * 11, 25, 2.6 + i * 11, 30.4, 1.4, 3))} fill={i === 1 ? SKY : PAPER_D} stroke={INK} width={1.2} />)}
        <Line dots={onCase(ring(37.2, -15, 6, 28))} fill={PAPER_D} stroke={INK} width={1.8} />
        <Line dots={onCase(ring(36.6, -15.6, 3.8, 24))} fill={PAPER} stroke={GREY} width={0.9} />
        <Line dots={onCase([[37, -20], [37, -17]])} isOpen stroke={INK} width={1.3} />
        {[0, 1, 2, 3].map((i) => <Line key={i} dots={onCase([[32.6, 1 + i * 4], [41.6, 1 + i * 4]])} isOpen stroke={GREY} width={1.5} />)}
        {[[-39.4, -30.8], [38.6, -29], [-41.4, 27.6], [40, 28.6]].map(([x, y]) => <Line key={`${x}${y}`} dots={onCase(ring(x, y, 1, 10))} fill={GREY} />)}
      </Slab>
    </>
  );
};

const Bag = () => (
  <>
    {/* far strap of the handle, body, near strap */}
    <Tube dots={curveDots([bagOn(-15, -30, -20), bagOn(-13, -47, -17), bagOn(0, -51, -16), bagOn(13, -47, -17), bagOn(15, -30, -20)], 8)} fill={CLOTH_D} width={4} line={2} />
    <Slab on={bagOn} dots={FRONT} back={-27} front={0} fill={CLOTH} dark={CLOTH_D} light={CLOTH_L} line={4.6}>
      <Line dots={cutTo(roundRect(24, -33, 39, 33, 0), FRONT).map(([x, y]) => bagOn(x, y))} fill={CLOTH_D} opacity={0.45} />
      <Line dots={onBag([[-35.6, -14], [-35.6, -21], [-27, -29.6], [-6, -29.6]])} isOpen stroke={CLOTH_L} width={2} />
      {/* reflecting band right round the bag */}
      <Line dots={cutTo(roundRect(-39, -4, 39, 3, 0), FRONT).map(([x, y]) => bagOn(x, y))} fill={SILVER} />
      <Line dots={onBag([[-39, -0.4], [39, -0.4]])} isOpen stroke={YELLOW} width={2.4} cap="butt" />
      {/* zip of the main part: teeth on a dark band, slider with its tag */}
      <Line dots={onBag(zip)} isOpen stroke={INK} width={3.6} cap="butt" />
      <Line dots={onBag(zip)} isOpen stroke={STEEL_L} width={1.8} dash="1 1.1" cap="butt" />
      {/* front pocket with its own seam */}
      <Line dots={onBag(POCKET)} fill={CLOTH} stroke={INK} width={2.2} />
      <Line dots={cutTo(roundRect(18, 2, 32, 30, 0), POCKET).map(([x, y]) => bagOn(x, y))} fill={CLOTH_D} opacity={0.5} />
      <Line dots={onBag(roundRect(-29.6, 4.6, 29.6, 27.6, [2.6, 2.6, 3.6, 3.6], 5))} stroke={CLOTH_L} width={0.9} dash="2.2 1.8" />
      <g transform={layOn((u, v) => bagOn(u, v), 13.4, 26.2)}><rect x="-15" y="-6.6" width="30" height="8.8" rx="1.4" fill={SILVER} stroke={INK} strokeWidth="1.2" /><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="800" fontSize="7.6" fill={RED_D} textLength="25" lengthAdjust="spacingAndGlyphs">NOTFALL</text></g>
      {/* badge with the cross */}
      <Line dots={onBag(ring(-12, 9, 15, 40))} fill={PAPER} stroke={INK} width={2.6} />
      <Line dots={onBag(ring(-12, 9, 12.4, 40))} stroke={CLOTH} width={1} />
      <Line dots={onBag(([[-3, -9], [3, -9], [3, -3], [9, -3], [9, 3], [3, 3], [3, 9], [-3, 9], [-3, 3], [-9, 3], [-9, -3], [-3, -3]] as Dot[]).map(([x, y]) => [x - 12, y + 9]))} fill={CLOTH} stroke={INK} width={1.5} />
    </Slab>
    <Line dots={[bagOn(-39, -4), bagOn(-39, 3), bagOn(-39, 3, -27), bagOn(-39, -4, -27)]} fill="#C3CBD8" />
    <Line dots={[bagOn(-39, -0.4), bagOn(-39, -0.4, -27)]} isOpen stroke="#D9A21C" width={2.4} cap="butt" />
    <Line dots={[bagOn(-39, 3), bagOn(-39, -8)]} isOpen stroke={INK} width={2.9} />
    <Line dots={[bagOn(-39, 5, -27), bagOn(-39, -6, -27)]} isOpen stroke={INK} width={4} />
    <g transform={`translate(${bagOn(28, -8).map((v) => v.toFixed(2)).join(" ")})`}><rect x="-2.6" y="-3" width="5.2" height="6" rx="1.4" fill={STEEL} stroke={INK} strokeWidth="1.4" /><path d="M0 2.4 V8" stroke={INK} strokeWidth="3.4" strokeLinecap="round" /><path d="M0 3 V7.6" stroke={YELLOW} strokeWidth="1.4" strokeLinecap="round" /></g>
    <Tube dots={curveDots([bagOn(-15, -24, 0), bagOn(-14, -42, -4), bagOn(0, -46.6, -5), bagOn(14, -42, -4), bagOn(15, -24, 0)], 8)} fill={CLOTH} light={CLOTH_L} width={4} line={2} />
    <Line dots={curveDots([bagOn(-7, -45.6, -4), bagOn(0, -46.8, -5), bagOn(7, -45.6, -4)], 6)} isOpen stroke={INK} width={8.6} />
    <Line dots={curveDots([bagOn(-7, -45.6, -4), bagOn(0, -46.8, -5), bagOn(7, -45.6, -4)], 6)} isOpen stroke="#3B414E" width={5} />
    {[-15, 15].map((x) => { const [px, py] = bagOn(x, -23, 0); return <g key={x} transform={`translate(${px.toFixed(2)} ${py.toFixed(2)})`}><rect x="-3.4" y="-4" width="6.8" height="7" rx="1" fill={CLOTH_D} stroke={INK} strokeWidth="1.4" /><path d="M-1.8 -2.4 L1.8 1.4 M1.8 -2.4 L-1.8 1.4" stroke={CLOTH_L} strokeWidth="0.8" /></g>; })}
  </>
);

/** The stethoscope lies over the handle: both ear tubes behind, the chest piece hangs in front of the bag. */
const Stethoscope = ({ swing }: { swing: number }) => {
  const [hx, hy] = bagOn(-24, -30, 0);
  return (
    <>
      <Tube dots={curveDots([[hx - 15, hy - 36], [hx - 19, hy - 28], [hx - 16, hy - 14], [hx - 5, hy - 3]], 8)} fill={STEEL} light={STEEL_L} width={2.2} line={1.6} />
      <Tube dots={curveDots([[hx + 7, hy - 38], [hx + 12, hy - 30], [hx + 9, hy - 15], [hx - 1, hy - 3]], 8)} fill={STEEL} light={STEEL_L} width={2.2} line={1.6} />
      <path d={`M${hx - 15.6} ${hy - 16} Q${hx - 3} ${hy - 23} ${hx + 9} ${hy - 17}`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d={`M${hx - 15.6} ${hy - 16} Q${hx - 3} ${hy - 23} ${hx + 9} ${hy - 17}`} fill="none" stroke={STEEL_D} strokeWidth="1.3" strokeLinecap="round" />
      {[[hx - 14, hy - 38, 40], [hx + 6, hy - 40, -40]].map(([x, y, a]) => <g key={a} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M-2.6 3 Q-4 -3 0 -4.4 Q4 -3 2.6 3 Q0 4.4 -2.6 3 Z" fill="#3B414E" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><path d="M-1.4 0.4 Q-1.7 -1.8 0 -2.6" fill="none" stroke={GREY} strokeWidth="0.9" strokeLinecap="round" /></g>)}
      <g transform={`rotate(${swing.toFixed(2)} ${hx - 3} ${hy})`}>
        <Tube dots={curveDots([[hx - 3, hy - 4], [hx - 4, hy + 10], [hx - 8, hy + 24], [hx - 8, hy + 36]], 8)} fill={BLUE} light={BLUE_L} width={4.2} line={1.9} />
        <g transform={`translate(${hx - 8} ${hy + 45})`}>
          <path d="M-2.4 -11 H2.4 V-5 H-2.4 Z" fill={STEEL} stroke={INK} strokeWidth="1.6" />
          <ellipse cx="1.6" cy="2" rx="10" ry="9.8" fill={INK} opacity="0.3" />
          <circle r="9.4" fill={STEEL_D} stroke={INK} strokeWidth="2.6" /><circle r="7.8" cx="-0.4" cy="-0.4" fill={STEEL} /><path d="M-6.4 -3.6 A7.4 7.4 0 0 1 2.8 -6.9" fill="none" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" />
          <circle r="5.8" fill="#3B414E" stroke={INK} strokeWidth="1" /><circle r="4.6" fill="#F5F7FA" /><path d="M-3.4 2.6 A4.3 4.3 0 0 1 -2.8 -3.2 L0 0 Z M3.4 -2.6 A4.3 4.3 0 0 1 2.8 3.2 L0 0 Z" fill={PAPER_D} /><circle r="1" fill={GREY} />
        </g>
      </g>
      <path d={`M${hx - 7.4} ${hy - 8} H${hx + 1} L${hx - 0.4} ${hy + 3} H${hx - 6} Z`} fill="#1554C0" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </>
  );
};

export const MedicalObject: Draw = ({ t }) => {
  const bag = soft(t, 0, 20);
  const monitor = soft(t, 7, 28);
  const scope = soft(t, 18, 40);
  const small = soft(t, 28, 47);
  const live = soft(t, 26, 42);
  const warm = soft(t, 42, 84);
  return (
    <>
      <Line dots={[floor(-97, 0), floor(97, 0), floor(88, 58), floor(-88, 58)]} fill="#D7E3F1" />
      <Line dots={[floor(-97, 0), floor(-60, 0), floor(-54, 58), floor(-88, 58)]} fill="#E8EFF8" />
      {[-60, -20, 20, 60].map((x) => <Line key={x} dots={[floor(x, 0), floor(x * 0.93, 58)]} isOpen stroke="#A9BBD2" width={1.2} />)}
      <Line dots={[floor(-92, 28), floor(92, 28)]} isOpen stroke="#A9BBD2" width={1.2} />
      <path d="M3 184 H197 V188 Q197 190.6 194 190.6 H6 Q3 190.6 3 188 Z" fill="#8CA0BC" />
      <Line dots={[floor(-97, 0), [3, 188], [6, 190.6], [194, 190.6], [197, 188], floor(97, 0), floor(88, 58), floor(-88, 58)]} stroke={INK} width={4} />
      <path d="M3.6 184 H196.4" stroke={INK} strokeWidth="1.8" />

      <g transform={`translate(${((1 - monitor) * 22).toFixed(2)} 0)`} opacity={soft(monitor, 0, 0.4)}>
        <ellipse cx="145" cy="178" rx="26" ry="5" fill={INK} opacity="0.18" />
        <Monitor t={t} live={live} />
      </g>
      <g transform={`translate(0 ${((1 - bag) * -12).toFixed(2)})`} opacity={soft(bag, 0, 0.4)}>
        <Line dots={[floor(-88, 3), floor(-2, 4), floor(16, 26), floor(-60, 30)]} fill={INK} opacity={0.22} />
        <Bag />
      </g>
      <g transform={`translate(0 ${((1 - scope) * -18).toFixed(2)})`} opacity={soft(scope, 0, 0.4)}><Stethoscope swing={Math.sin(t / 24) * 2 * scope} /></g>

      {/* thermometer and plaster */}
      {small > 0 && (
        <g opacity={small}>
          <g transform={`translate(${(158 + (1 - small) * 10).toFixed(2)} 180.6) rotate(-6)`}>
            <path d="M-25 4 H24 L26 6 H-20 Z" fill={INK} opacity="0.2" />
            <path d="M-21 -2.6 L-13 -4.4 H20 Q24.4 -4.4 24.4 0 Q24.4 4.4 20 4.4 H-13 L-21 2.6 Q-27 3.4 -27 0 Q-27 -3.4 -21 -2.6 Z" fill={PAPER} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M-13 1.4 H22.4 Q22 2.8 20 2.8 H-13 Z" fill={PAPER_D} />
            <path d={`M-23.4 0 H${(-15 + warm * 24).toFixed(2)}`} stroke={RED} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M-10 -3 v2 M-6 -3 v1.2 M-2 -3 v2 M2 -3 v1.2 M6 -3 v2 M10 -3 v1.2 M14 -3 v2 M18 -3 v1.2" stroke={INK} strokeWidth="0.9" />
          </g>
          <g transform={`translate(${(114 + (1 - small) * 6).toFixed(2)} 180) rotate(9)`}>
            <path d="M-14 4.6 H14 L15 6.4 H-10 Z" fill={INK} opacity="0.2" />
            <rect x="-15.6" y="-4.8" width="31.2" height="9.6" rx="4.8" fill="#F0C49A" stroke={INK} strokeWidth="2.4" />
            <path d="M-13.4 2 Q-12 3.4 -10.8 3.4 H10.8 Q12.4 3.4 13.4 2 Z" fill="#D9A474" />
            <rect x="-5" y="-4" width="10" height="8" rx="0.6" fill={PAPER} stroke={INK} strokeWidth="1.3" />
            <path d="M-3.4 -2 H3.4 M-3.4 0 H3.4 M-3.4 2 H3.4" stroke={PAPER_D} strokeWidth="0.8" />
            {[-12, -8.6, 8.6, 12].map((x) => <g key={x}><circle cx={x} cy="-1.7" r="0.7" fill={INK} /><circle cx={x} cy="1.3" r="0.7" fill={INK} /></g>)}
          </g>
        </g>
      )}
    </>
  );
};
