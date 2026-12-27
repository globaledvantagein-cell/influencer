import React from "react";
import { blend, during, lamp, loop, puff, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { Own } from "./ownIds";
import { type Dot, createView, linePath, straight } from "./paperShapes";
import { Line, Tube, Turned } from "./SolidParts";
import { type Ring, arcDots, createProfile, curveDots, cutProfile, hullOf, turnedDots } from "./solidShapes";

/**
 * Coffee: two thin streams run from the double spout of an espresso machine into a stoneware cup, the crema rises to the
 * rim, the spout goes away. Next to it stands a slice of layer cake with a candle that lights up: the first day at work,
 * a break, a small thing to celebrate. Cup, saucer and spout are turned bodies, the slice is a true wedge with its layers.
 */
const [OAK, OAK_D, OAK_L] = ["#C98F55", "#9C6638", "#E5B77E"];
const [COFFEE, COFFEE_D, CREMA, CREMA_L] = ["#6B3F22", "#4A2914", "#C48A5C", "#E2B589"];
const [SPONGE, SPONGE_D, CRUMB] = ["#F6DDA6", "#DDB56C", "#D9AE63"];
const [ICING, ICING_D, ICING_L] = ["#FFB3BE", "#E98797", "#FFD6DC"];
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#EEF2F8"];

/* the cup */
const CX = 62;
const FLAT = 0.25;
const RIM: Ring = [35, 92];
const BOWL = createProfile(92, 156, (p) => 17 + 18 * (1 - p ** 2.6));
const FOOT: Ring[] = [[16.4, 156], [15.8, 158.6]];
const SAUCER: Ring[] = [[49, 161], [47, 164.6], [28, 170.6]];
const HEART = "M0 11 C-13 1 -11 -9 -5 -9 C-2 -9 -0.4 -7 0 -5 C0.4 -7 2 -9 5 -9 C11 -9 13 1 0 11 Z";
const inner = (level: number): Ring => [cutProfile(BOWL, level, 156)[0][0] - 3, level];

/* the slice of cake: tip on the left, its long side towards us, the round outside on the right */
const HIGH = 37;
const slice = createView({ tilt: 27, far: 640, at: [150.5, 169.5], zoom: 1.2 });
const [TIP, NEAR, FAR]: Dot[] = [[-27, -3], [18, -14], [23, 15]];
const round = (p: number): Dot => [NEAR[0] + (FAR[0] - NEAR[0]) * p + 3.6 * Math.sin(Math.PI * p), NEAR[1] + (FAR[1] - NEAR[1]) * p];
const BACK = Array.from({ length: 11 }, (_, i) => round(i / 10));
const long = (p: number): Dot => [TIP[0] + (NEAR[0] - TIP[0]) * p, TIP[1] + (NEAR[1] - TIP[1]) * p];
const band = (low: number, high: number) => [slice(...TIP, high), slice(...NEAR, high), slice(...NEAR, low), slice(...TIP, low)];
const crust = (low: number, high: number) => [...BACK.map(([x, y]) => slice(x, y, high)), ...[...BACK].reverse().map(([x, y]) => slice(x, y, low))];
const LAYERS: [low: number, high: number, front: string, side: string][] = [
  [0, 10, SPONGE, SPONGE_D], [10, 12.4, RED, RED_D], [12.4, 15.6, PAPER, PAPER_D], [15.6, 25, SPONGE, SPONGE_D], [25, 28.6, PAPER, PAPER_D], [28.6, HIGH, SPONGE, SPONGE_D],
];
const CRUMBS = [[0.12, 5], [0.24, 7.4], [0.38, 3.4], [0.5, 6.6], [0.66, 4.6], [0.8, 7], [0.93, 3.6], [0.18, 20], [0.33, 22.6], [0.47, 18.6], [0.6, 22], [0.74, 19.4], [0.88, 21.8]] as const;
const OUTLINE = hullOf([0, HIGH].flatMap((z) => [slice(...TIP, z), ...BACK.map(([x, y]) => slice(x, y, z))]));
const TOP = [slice(...TIP, HIGH), ...BACK.map(([x, y]) => slice(x, y, HIGH))];
/** The icing hangs over the edge in drops of different length. */
const DROPS = [4, 8.6, 5, 11, 6, 9.4, 4.6, 8];
const ICING_EDGE = [
  ...DROPS.flatMap((deep, i): Dot[] => Array.from({ length: 9 }, (_, k) => slice(...long((i + k / 9) / DROPS.length), HIGH - 3 - (deep - 3) * Math.sin((Math.PI * k) / 9) ** 1.4))),
  ...[6, 10, 5].flatMap((deep, i): Dot[] => Array.from({ length: 9 }, (_, k) => slice(...round(((i + k / 8) / 3) * 0.55), HIGH - 3 - (deep - 3) * Math.sin((Math.PI * k) / 8) ** 1.4))),
];
const CREAMS: Dot[] = [round(0.12), round(0.5), round(0.86)].map(([x, y]) => slice(x - 6, y, HIGH));
const CANDLE = slice(-4, -2, HIGH);
const SPRINKLES = [[-15, -2, BLUE, 20], [-9, -7, GREEN, -40], [3, -9, YELLOW, 65], [6, 4, BLUE, -15], [-1, 6, RED, 40], [8, -4, GREEN, 10]] as const;

const Cream = ({ at: [x, y], hasBerry }: { at: Dot; hasBerry: boolean }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
    <path d="M-7 1.4 Q-8.4 -3 -4.8 -4.4 Q-5 -8 -1.8 -8.6 Q-1.4 -11.6 1 -12.6 Q2.4 -10 2 -8.4 Q5.2 -7.4 4.8 -4.4 Q8.4 -3 7 1.4 Q0 4.6 -7 1.4 Z" fill={PAPER} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M-4.8 -4.2 Q0 -1.6 4.8 -4.4 M-1.8 -8.4 Q0.4 -7 2 -8.4 M-2 1.8 Q3 1.8 6 -1" fill="none" stroke={PAPER_D} strokeWidth="1.5" strokeLinecap="round" />
    {hasBerry && <><circle cx="0.4" cy="-11.6" r="5" fill={RED} stroke={INK} strokeWidth="2" /><path d="M1.6 -7.7 A4 4 0 0 0 4.3 -11.8 Q3.6 -9 1.6 -7.7 Z" fill={RED_D} /><path d="M-2.2 -12.6 q0.4 -1.8 2 -2.2" fill="none" stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" /><path d="M0.6 -16.4 Q1.6 -20 5 -21" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" /></>}
  </g>
);

const Table = () => (
  <>
    <path d="M12 157 H188 L196 181 H4 Z" fill={OAK} />
    <path d="M12 157 H40 L22 181 H4 Z" fill={OAK_L} opacity="0.5" />
    <path d="M30 164.4 H52 M96 160.6 H122 M178 162 H187 M10 176 H34 M84 177.6 H112 M172 178 H190" stroke={OAK_D} strokeWidth="1.3" strokeLinecap="round" />
    <path d="M4 181 H196 V187 Q196 190 193 190 H7 Q4 190 4 187 Z" fill={OAK_D} />
    <path d="M7 183.4 H193" stroke={OAK} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M12 157 H188 L196 181 V187 Q196 190 193 190 H7 Q4 190 4 187 V181 Z" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M5 181 H195" stroke={INK} strokeWidth="2" />
  </>
);

/** The double spout: filter holder with its two outlets and the wooden grip. */
const Spout = ({ drop }: { drop: number }) => (
  <>
    <Tube dots={[[82, 13], [100, 11.4]]} fill={STEEL} light={STEEL_L} width={4} line={2} cap="butt" />
    <path d="M100 5.6 Q118 3 128 5.4 Q133 7 133 10.6 Q133 14.2 128 15.4 Q118 17 100 16.4 Z" fill={OAK_D} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M104 8 Q118 5.6 127 7.8" fill="none" stroke={OAK_L} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M100 5.6 V16.4" stroke={STEEL_D} strokeWidth="3" />
    <Turned cx={CX} profile={[[22, 7], [22, 15], [18, 18]]} flat={0.2} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={3} top={STEEL_D} />
    <path d={`M${CX - 5} 21 H${CX + 5} V24 Q${CX + 6} 27 ${CX + 11} 28 V37 H${CX + 5} V32 Q${CX} 28.6 ${CX - 5} 32 V37 H${CX - 11} V28 Q${CX - 6} 27 ${CX - 5} 24 Z`} fill={STEEL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d={`M${CX - 9} 30 V35 M${CX + 7} 31 V35`} stroke={STEEL_L} strokeWidth="1.3" strokeLinecap="round" />
    {drop > 0 && drop < 1 && <path d={`M${CX + 8} ${38.4 + drop * 3} q2 3 0 4 q-2 -1 0 -4 Z`} fill={COFFEE} opacity={puff(drop, 0.4)} />}
  </>
);

/** The two streams; what is below the rim is drawn a second time inside the mouth of the cup. */
const Streams = ({ t, upper, lower }: { t: number; upper: number; lower: number }) => (
  <>
    {[-8, 8].map((x) => (
      <g key={x}>
        <Line dots={straight([CX + x, upper], [CX + x, lower], 4)} isOpen stroke={INK} width={5.2} />
        <Line dots={straight([CX + x, upper], [CX + x, lower], 4)} isOpen stroke={COFFEE} width={2.6} />
        <Line dots={straight([CX + x, upper], [CX + x, lower], 4)} isOpen stroke={CREMA} width={1.4} dash="5 7" shift={upper - t * 2.2} />
      </g>
    ))}
  </>
);

export const CoffeeObject: Draw = ({ t }) => {
  const cup = soft(t, 0, 21);
  const fill = soft(t, 18, 64);
  const cake = soft(t, 14, 40);
  const lit = soft(t, 40, 54);
  const live = soft(t, 54, 78);
  const away = soft(t, 74, 100);
  const level = 100 + (1 - fill) * 38;
  const [upper, lower] = [37 + soft(t, 54, 69) * (level - 38), 37 + soft(t, 12, 24) * (level - 38)];
  const flicker = Math.sin(t * 0.11) * 0.05 + Math.sin(t * 0.17) * 0.035;
  const [coffeeR, coffeeY] = inner(level);
  const swirl = t * 0.35 * soft(t, 20, 60);
  return (
    <>
      <Table />
      {/* contact shadows on the wood */}
      <ellipse cx={CX + 4} cy="170" rx={46 * cup} ry="7.4" fill={INK} opacity="0.2" />
      <ellipse cx="154" cy="176" rx={39 * cake} ry="6.6" fill={INK} opacity="0.2" />

      {/* steam behind the spout: three ribbons that rise, widen and thin out */}
      {live > 0 && [44, 62, 80].map((x, i) => {
        const p = loop(t + i * 34, 40, 102);
        const y = 84 - p * 46;
        const wide = 4 + p * 5;
        return p > 0 && <path key={x} d={`M${x} ${y} q${wide} -8 0 -16 q${-wide} -8 0 -16`} fill="none" stroke="#8C95A6" strokeWidth={5 - p * 3} strokeLinecap="round" opacity={live * puff(p, 0.35) * 0.45} />;
      })}

      <g transform={`translate(0 ${((1 - cup) * -46).toFixed(2)})`} opacity={soft(cup, 0, 0.35)}>
        {/* saucer with its well, biscuit and spoon */}
        <Turned cx={CX} profile={SAUCER} flat={FLAT} fill="#9AA5B8" dark="#7F8BA1" light="#B9C2D2" line={3.4} top={PAPER} />
        <Line dots={arcDots(CX, [44, 160.6], FLAT, -180, 176)} stroke={BLUE} width={2} />
        <Line dots={arcDots(CX, [25, 161.6], FLAT, -180, 176)} fill="#EDF0F6" stroke={PAPER_D} width={1.6} />
        <Line dots={arcDots(CX + 2, [22, 162.6], FLAT, -180, 176)} fill={INK} opacity={0.18} />
        {/* handle: a bent bar with its own light, joined to the bowl above and below */}
        <Tube dots={curveDots([[92, 103], [103, 100.6], [112, 106], [112.6, 118], [106, 129], [94, 135], [84, 137]])} fill={BLUE} light={BLUE_L} width={6.4} line={2.8} />
        <Turned cx={CX} profile={FOOT} flat={FLAT} fill={BLUE_D} dark={BLUE_D} light={BLUE} line={2.4} />
        <Turned cx={CX} profile={BOWL} flat={FLAT} fill={BLUE} dark={BLUE_D} light={BLUE_L} line={4.4}>
          {/* unglazed ring near the foot */}
          <Line dots={turnedDots(CX, cutProfile(BOWL, 149, 155), FLAT)} fill="#17418F" />
          <Line dots={turnedDots(CX, cutProfile(BOWL, 96, 97.6), FLAT, -88, 88)} fill="#17418F" opacity={0.55} />
          <g transform={`translate(${CX - 2} 126)`}>
            <path d={HEART} transform="scale(1.24)" fill={PAPER} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M9 -8 Q15 -3 4 9 Q9 0 9 -8 Z" fill={PAPER_D} />
          </g>
        </Turned>
        {/* the mouth: thick rim, inside wall, coffee with crema */}
        <Line dots={arcDots(CX, RIM, FLAT, -180, 176)} fill={BLUE_L} stroke={INK} width={4.4} />
        <Line dots={arcDots(CX, [32, 92.4], FLAT, -180, 176)} fill="#163D86" />
        <Own.clipPath id="coffee-mouth"><path d={linePath(arcDots(CX, [32, 92.4], FLAT, -180, 176))} /></Own.clipPath>
        <Own.g clipPath="url(#coffee-mouth)">
          <Line dots={arcDots(CX, [30, 97], FLAT, 90, 270)} isOpen stroke="#2458B4" width={5} />
          <Line dots={arcDots(CX, [coffeeR, coffeeY - 4], FLAT * 1.05, -180, 176)} fill={COFFEE} stroke={COFFEE_D} width={1.6} />
          <Line dots={arcDots(CX, [coffeeR * 0.92, coffeeY - 4], FLAT, -180, 176)} fill={CREMA} opacity={soft(fill, 0.2, 0.8)} />
          {/* the marbled skin of the crema, slowly turning */}
          {[0.8, 0.62, 0.44].map((r, i) => <Line key={r} dots={arcDots(CX, [coffeeR * r, coffeeY - 4], FLAT, -180, 180)} stroke={i % 2 ? COFFEE : CREMA_L} width={1.7} dash={`${16 - i * 4} ${7 + i * 3} ${6 + i} ${9 - i}`} shift={(i % 2 ? 1 : -1) * swirl} opacity={0.85 * fill} />)}
          <Line dots={arcDots(CX, [coffeeR * 0.2, coffeeY - 4], FLAT, -180, 176)} fill={CREMA_L} opacity={fill} />
          {[[-17, 1.4], [-11, 4], [14, 3], [19, -1.6], [6, -4.4]].map(([x, y]) => <circle key={x} cx={CX + x} cy={coffeeY - 4 + y} r="1" fill={CREMA_L} stroke={COFFEE} strokeWidth="0.5" opacity={fill} />)}
          {t > 12 && t < 69 && lower > 90 && <Streams t={t} upper={Math.max(90, upper)} lower={lower} />}
          {/* where the streams go in */}
          {t > 18 && t < 72 && [-8, 8].map((x) => <ellipse key={x} cx={CX + x} cy={coffeeY - 4} rx={3 + lamp(t, 16) * 1.4} ry={1.2} fill="none" stroke={CREMA_L} strokeWidth="1" opacity={during(t, 20, 71, 8, 8)} />)}
        </Own.g>
        <Line dots={arcDots(CX, [33.4, 91.6], FLAT, -160, -100)} isOpen stroke={PAPER} width={1.6} opacity={0.9} />
        {/* spoon on the saucer */}
        <path d="M60 172.4 Q38 171.4 24.6 163.6" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d="M60 172.4 Q38 171.4 24.6 163.6" fill="none" stroke={STEEL} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="67" cy="172.2" rx="9" ry="3.6" fill={STEEL} stroke={INK} strokeWidth="2" transform="rotate(-2 67 172)" />
        <ellipse cx="67.6" cy="172.4" rx="6" ry="1.8" fill={STEEL_D} transform="rotate(-2 67 172)" />
        <path d="M61.6 171 Q65 169.8 69 170.2" fill="none" stroke={PAPER} strokeWidth="1" strokeLinecap="round" />
      </g>

      {/* the pour, and the spout it comes from */}
      {t > 2 && t < 101 && (
        <g opacity={soft(t, 2, 14) * (1 - away)}>
          {t > 12 && t < 69 && upper < 91 && <Streams t={t} upper={upper} lower={Math.min(92, lower)} />}
          <g transform={`translate(0 ${((1 - soft(t, 2, 16)) * -5 - away * 5).toFixed(2)})`}><Spout drop={soft(t, 70, 84)} /></g>
        </g>
      )}

      {/* the cake on its plate */}
      <g transform={`translate(${((1 - cake) * 40).toFixed(2)} 0)`} opacity={soft(cake, 0.02, 0.4)}>
        <Turned cx={152} profile={[[42, 168], [40, 171], [24, 177]]} flat={0.27} fill="#9AA5B8" dark="#7F8BA1" light="#B9C2D2" line={3.4} top={PAPER} />
        <Line dots={arcDots(152, [38, 168], 0.27, -180, 176)} stroke={RED} width={1.6} dash="0.1 4.4" />
        <Line dots={arcDots(152, [31, 169.4], 0.27, -180, 176)} fill="#EDF0F6" stroke={PAPER_D} width={1.4} />
        <path d={linePath([slice(-28, -8), slice(18, -19), slice(28, -14), slice(27, 6)])} fill={INK} opacity="0.2" />
        {LAYERS.map(([low, high, front, side]) => <React.Fragment key={low}><Line dots={crust(low, high)} fill={side} stroke={side} width={0.6} /><Line dots={band(low, high)} fill={front} stroke={front} width={0.6} /></React.Fragment>)}
        {/* the cream lies in soft waves, the jam runs a little */}
        {[14, 26.8].map((z) => <Line key={z} dots={Array.from({ length: 41 }, (_, i) => slice(...long(i / 40), z - 1.5 + Math.sin(i * 0.9 + z) * 0.5))} isOpen stroke={PAPER_D} width={1} />)}
        {CRUMBS.map(([p, z], i) => { const [x, y] = slice(...long(p), z); return <ellipse key={i} cx={x} cy={y} rx={1.5 + (i % 3) * 0.4} ry="1" fill={i % 4 === 1 ? "#C99A4E" : CRUMB} />; })}
        {[0.14, 0.26, 0.2].map((p, i) => { const [x, y] = slice(...round(p), i * 7 + 5); return <ellipse key={p} cx={x} cy={y} rx="1" ry="1.3" fill="#C2964C" />; })}
        <Line dots={OUTLINE} stroke={INK} width={3.6} />
        <Line dots={[slice(...NEAR, 0), slice(...NEAR, HIGH)]} isOpen stroke={INK} width={1.8} />
        {/* icing: hangs down in drops, the top in one piece */}
        <Line dots={[...ICING_EDGE, ...[...BACK].reverse().map(([x, y]) => slice(x, y, HIGH)).slice(4), slice(...TIP, HIGH)]} fill={ICING} stroke={INK} width={2.4} />
        <Line dots={TOP} fill={ICING} />
        <Line dots={[slice(...FAR, HIGH), slice(...NEAR, HIGH), slice(8, -4, HIGH)]} fill={ICING_D} opacity={0.45} />
        <Line dots={[slice(-21, -2.6, HIGH), slice(12, -10.4, HIGH)]} isOpen stroke={ICING_L} width={2} />
        <Line dots={TOP} stroke={INK} width={3} />
        {SPRINKLES.map(([x, y, fillOf, a]) => { const [sx, sy] = slice(x, y, HIGH); return <path key={`${x}${y}`} d="M-1.7 0 H1.7" stroke={fillOf} strokeWidth="1.7" strokeLinecap="round" transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${a})`} />; })}
        {[...CREAMS].reverse().map((at, i) => <Cream key={i} at={at} hasBerry={i === 1} />)}
        {/* candle with a spiral stripe, a drop of wax and its flame */}
        <g transform={`translate(${CANDLE[0].toFixed(2)} ${CANDLE[1].toFixed(2)})`}>
          <ellipse cx="1.4" cy="0.6" rx="5.4" ry="2" fill={ICING_D} />
          {lit > 0 && [[17, 0.32], [11, 0.45]].map(([r, o]) => <circle key={r} cy="-42" r={(r + Math.sin(t / 19)) * lit} fill={YELLOW_L} opacity={o * lit} />)}
          <path d="M-3.2 0 V-30 Q-3.2 -31.6 0 -31.6 Q3.2 -31.6 3.2 -30 V0 Q0 1.8 -3.2 0 Z" fill={PAPER} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          {[-3, -10, -17, -24].map((y) => <path key={y} d={`M-2 ${y} Q0.6 ${y - 1.4} 2 ${y - 4.6} V${y - 2} Q0.8 ${y + 0.8} -2 ${y + 2.2} Z`} fill={BLUE} />)}
          <path d="M-3 -30.4 Q0 -28.8 3 -30.4 V-26 Q2.4 -24 1.6 -26 Q1 -28.4 0 -28 Q-1.6 -27 -3 -28.6 Z" fill={SKY} />
          <path d="M0 -31 Q0.4 -34 0.2 -36" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          {lit > 0 && (
            <>
              <g transform={`translate(0 -34) scale(${(lit * (1 + flicker)).toFixed(3)} ${(lit * (1 - flicker * 1.4)).toFixed(3)}) rotate(${(flicker * 46).toFixed(2)})`}>
                <path d="M0 1 Q-6.4 -2.6 -4 -9 Q-2 -13.4 0.4 -18 Q2.6 -13 4.2 -9 Q6.4 -2.6 0 1 Z" fill={YELLOW} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
                <path d="M0 -0.4 Q-3.6 -3.4 -0.2 -9.6 Q3.6 -3.4 0 -0.4 Z" fill={blend(lamp(t, 70), YELLOW_D, "#F08A24")} />
                <path d="M0 -0.6 Q-1.6 -2.4 0 -4.6 Q1.6 -2.4 0 -0.6 Z" fill={BLUE_L} />
              </g>
            </>
          )}
        </g>
      </g>
      {/* one bubble of the crema catches the light now and then */}
      {live > 0 && <circle cx={CX - 14} cy="95" r={1.6 * swell(loop(t, 80, 120) * 2.4)} fill={PAPER} opacity={0.9} />}
    </>
  );
};
