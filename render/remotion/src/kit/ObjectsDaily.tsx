import { EdgeFade } from "./EdgeFade";
import { blend, puff, soft } from "./calm";
import { swell } from "./motion";
import { CalculatorObject } from "./ObjectCalculator";
import { HealthcardObject } from "./ObjectHealthcard";
import { PfandObject } from "./ObjectPfand";
import { WasherObject } from "./ObjectWasher";
import { BLUE, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, RED, SKY, YELLOW, YELLOW_D, YELLOW_L, d, ease, none, o,} from "./objectStyle";
import { Own } from "./ownIds";
import { WifiObject } from "./ObjectWifi";
import { RecyclingObject } from "./ObjectRecycling";
import { ChristmasObject } from "./ObjectChristmas";
import { CartObject } from "./ObjectCart";

/**
 * Everyday Germany: the things a newcomer meets in the first weeks. Machines run, doors open, things sink in;
 * every loop is continuous, so an object is alive for as long as its scene lasts.
 */
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const CRUST = "#C47A35";
const CRUST_D = "#93551E";
const CRUST_L = "#EDB46C";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const ORANGE = "#F08A3C";

const Ground = () => <path d="M4 186 H196" {...o} />;

/** A thrown thing: straight in x, a falling arc of height `h` in y. */
const arc = (p: number, a: [number, number], b: [number, number], h: number): [number, number] => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p - 4 * h * p * (1 - p)];

/**
 * Bakery: a big pretzel swings on its chain over the stall, warm rolls float out of the oven onto the tray, steam rises
 * and the striped awning ripples.
 */
const BakeryObject: Draw = ({ t }) => {
  const swing = Math.sin(t / 20) * 5.5;
  const PRETZEL = "M0 25 C-34 22 -42 -14 -21 -21 C-4 -26 6 -2 15 19 M0 25 C34 22 42 -14 21 -21 C4 -26 -6 -2 -15 19";
  const LOOP = 26;
  const k = Math.max(0, t - 16);
  const loaf = (x: number, y: number, w: number, at: number) => {
    const p = soft(t, at, at + 22);
    return (
      <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${p})`}>
        <path d={`M${-w} 0 Q${-w - 1} -12 0 -12.4 Q${w + 1} -12 ${w} 0 Z`} fill={CRUST} {...d} />
        <path d={`M${w * 0.3} -11.6 Q${w - 1} -10 ${w - 1.6} -1.6 H${w * 0.4} Q${w * 0.8} -6 ${w * 0.3} -11.6 Z`} fill={CRUST_D} {...none} />
        {[-0.5, 0, 0.5].map((q) => (
          <path key={q} d={`M${w * q - 3} -9 q4 2 4 6`} fill="none" stroke={CRUST_L} strokeWidth="2.6" strokeLinecap="round" />
        ))}
      </g>
    );
  };
  const roll = (
    <>
      <path d="M-9 4 Q-10 -7 0 -7.4 Q10 -7 9 4 Q0 7 -9 4 Z" fill={CRUST_L} {...d} strokeWidth={2.6} />
      <path d="M3 -6.4 Q8.4 -5 7.6 3 Q4 4.6 1 4.8 Q6 0 3 -6.4 Z" fill={CRUST} {...none} />
      <path d="M-4 -3 Q0 -5.4 4 -3" fill="none" stroke={CRUST_D} strokeWidth="1.8" strokeLinecap="round" />
    </>
  );
  return (
    <>
      {/* stall: back wall, posts, shelves */}
      <rect x="20" y="66" width="160" height="82" fill="#F6E3C4" {...o} strokeWidth={4} />
      <path d="M22 88 H178 V93 H22 Z" fill={WOOD} {...d} strokeWidth={2.4} />
      {loaf(44, 88, 13, 4)}
      {loaf(76, 88, 15, 9)}
      {/* oven with a glowing window */}
      <rect x="112" y="96" width="60" height="46" rx="4" fill={STEEL} {...d} />
      <rect x="118" y="108" width="48" height="26" rx="3" fill="#4A1C0E" {...d} strokeWidth={2.4} />
      {[0, 1, 2, 3, 4].map((i) => {
        const h = 9 + Math.sin(t / 7 + i * 1.7) * 3;
        return <path key={i} d={`M${122 + i * 9} 133 q-2 ${-h * 0.6} 3 ${-h} q5 ${h * 0.4} 3 ${h} Z`} fill={i % 2 ? YELLOW : ORANGE} />;
      })}
      {[122, 132, 142].map((x, i) => (
        <circle key={x} cx={x} cy="102" r="2.4" fill={i === 1 ? RED : PAPER} stroke={INK} strokeWidth="1.4" />
      ))}
      <path d="M152 102 h12" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      {loaf(100, 88, 9, 14)}
      {/* basket with baguettes */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`rotate(${-14 + i * 13 + Math.sin(t / 21 + i) * 0.8} 52 144)`} opacity={ease(t, 6 + i * 4, 22 + i * 4)}>
          <rect x="46" y="98" width="11" height="46" rx="5.5" fill={CRUST} {...d} strokeWidth={2.6} />
          <path d="M48.6 106 l5 4 M48.6 115 l5 4 M48.6 124 l5 4" stroke={CRUST_L} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M32 126 H72 L67 148 H37 Z" fill={WOOD} {...d} />
      <path d="M35 133 H70 M37 140 H68 M42 127 L45 147 M52 127 V147 M62 127 L59 147" stroke={WOOD_D} strokeWidth="2" />
      {/* counter with the tray */}
      <rect x="10" y="148" width="180" height="37" rx="3" fill={WOOD} {...o} />
      <path d="M176 151 H187 V182 H176 Z" fill={WOOD_D} {...none} />
      {[46, 82, 118, 154].map((x) => (
        <path key={x} d={`M${x} 160 V182`} stroke={WOOD_D} strokeWidth="2.6" />
      ))}
      <rect x="4" y="145" width="192" height="10" rx="3" fill={WOOD_L} {...o} strokeWidth={4} />
      <path d="M82 145 Q82 140 87 140 H183 Q188 140 188 145 Z" fill={GREY} {...d} />
      {/* rolls: one after another they float from the oven to their place on the tray */}
      {[0, 1, 2, 3].map((i) => {
        const lap = soft(k, i * LOOP, i * LOOP + 42);
        const [x, y] = arc(lap, [142, 122], [96 + i * 20, 135], 26);
        return lap > 0 ? (
          <g key={i} transform={`translate(${x} ${y}) rotate(${(1 - lap) * -70}) scale(${0.6 + lap * 0.4})`} opacity={soft(k, i * LOOP + 4, i * LOOP + 16)}>{roll}</g>
        ) : null;
      })}
      {[0, 1, 2].map((i) => {
        const p = ((t + i * 26) % 78) / 78;
        return <path key={i} d={`M${104 + i * 22} ${126 - p * 18} q5 -5 0 -10 t0 -10`} fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" opacity={swell(p) * 0.95 * ease(t, 44, 66)} />;
      })}
      {/* awning */}
      <g transform={`translate(0 ${(1 - soft(t, 0, 28)) * -26})`}>
        <path d="M22 44 H178 L192 70 H8 Z" fill={RED} {...o} strokeWidth={4} />
        {[1, 3, 5, 7].map((i) => (
          <path key={i} d={`M${22 + i * 19.5} 46 h19.5 L${8 + (i + 1) * 23} 70 h-23 Z`} fill={PAPER} {...none} />
        ))}
        <path d="M22 44 H178 L192 70 H8 Z" fill="none" {...o} strokeWidth={4} />
        {Array.from({ length: 8 }, (_, i) => {
          const h = 9 + Math.sin(t / 13 - i * 0.7) * 1.5;
          return <path key={i} d={`M${8 + i * 23} 69 h23 v3 Q${8 + i * 23 + 11.5} ${74 + h * 1.4} ${8 + i * 23} 72 Z`} fill={i % 2 ? PAPER : RED} {...d} />;
        })}
        <path d="M8 70 H192" {...d} />
      </g>
      {/* the pretzel sign */}
      <path d="M60 46 V6 H140 V46" fill="none" {...o} strokeWidth={7.4} /><path d="M60 46 V6 H140 V46" fill="none" stroke={GREY} strokeWidth="2.6" strokeLinejoin="round" />
      <g transform={`rotate(${swing} 100 6) translate(100 35) scale(0.72)`}>
        <path d="M-17 -24 V-37 M17 -24 V-37" {...d} strokeWidth={4.4} /><path d="M-17 -25 V-36 M17 -25 V-36" stroke={GREY} strokeWidth="1.8" strokeDasharray="2.4 2" />
        <path d={PRETZEL} fill="none" stroke={INK} strokeWidth="17" strokeLinecap="round" />
        <path d={PRETZEL} fill="none" stroke={CRUST} strokeWidth="10" strokeLinecap="round" />
        <path d={PRETZEL} fill="none" stroke={CRUST_D} strokeWidth="3" strokeLinecap="round" transform="translate(1.4 3)" opacity="0.8" />
        <path d="M-29 -4 Q-30 -13 -20 -16.4 M12 -14 Q18 -19.6 25 -15" fill="none" stroke={CRUST_L} strokeWidth="2.8" strokeLinecap="round" />
        {[[-24, 8], [-14, 18], [0, 24], [14, 18], [25, 7], [-6, -10], [8, -8]].map(([x, y], i) => (
          <rect key={i} x={x - 1.6} y={y - 1.6} width="3.2" height="3.2" fill={PAPER} stroke={INK} strokeWidth="0.8" transform={`rotate(${i * 37} ${x} ${y})`} />
        ))}
      </g>
      <Ground />
    </>
  );
};

/**
 * Car on the Autobahn: a small hatchback cruises along. Wheels turn, the body rides on its springs, trees and a blue
 * motorway sign glide past in layers at their own speed, and the headlamps come on.
 */
const CarObject: Draw = ({ t }) => {
  const arrive = soft(t, 0, 44);
  const s = t * 2.3;
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  const ride = Math.sin(t / 9) * 0.4 + Math.sin(t / 16) * 0.7;
  const pitch = Math.sin(t / 16 + 0.6) * 0.4;
  const light = soft(t, 46, 68);
  const signX = wrap(330 - s * 0.62, 330) - 60;
  return (
    <>
      <EdgeFade id="daily-road" y={-20} height={206} fade={34}><g opacity={ease(t, 0, 18)}>
        {/* hills, wind turbine, trees, sign */}
        {[0, 1, 2].map((i) => {
          const x = wrap(i * 130 + 60 - s * 0.07, 390) - 190;
          return <path key={i} d={`M${x} 150 Q${x + 40} ${104 + (i % 2) * 12} ${x + 90} 128 T${x + 190} 150 Z`} fill={i % 2 ? "#A5D9B6" : "#8FCBA4"} />;
        })}
        {[0, 1].map((i) => {
          const x = wrap(60 + i * 140 - s * 0.12, 280) - 40;
          return (
            <g key={i}>
              <path d={`M${x} 140 V${64 + i * 14}`} stroke={GREY} strokeWidth="4" strokeLinecap="round" />
              {[0, 120, 240].map((a) => (
                <path key={a} d="M-1.6 0 L0 -30 L2.6 0 Z" fill={PAPER} stroke={GREY} strokeWidth="1.8" strokeLinejoin="round" transform={`translate(${x} ${64 + i * 14}) rotate(${a + t * 1.6 + i * 40})`} />
              ))}
              <circle cx={x} cy={64 + i * 14} r="3" fill={GREY} />
            </g>
          );
        })}
        {[0, 1, 2, 3, 4].map((i) => {
          const x = wrap(i * 56 - s * 0.34, 280) - 30;
          return (
            <g key={i}>
              <path d={`M${x} 152 V136`} {...d} strokeWidth={4} />
              <path d={i % 2 ? `M${x} 98 L${x + 15} 138 H${x - 15} Z` : `M${x} 106 Q${x + 18} 108 ${x + 14} 128 Q${x + 10} 140 ${x} 140 Q${x - 10} 140 ${x - 14} 128 Q${x - 18} 108 ${x} 106 Z`} fill={i % 2 ? GREEN_D : GREEN} {...d} strokeWidth={2.6} />
            </g>
          );
        })}
        <g transform={`translate(${signX} 0)`}>
          <path d="M8 152 V84 M52 152 V84" {...o} strokeWidth={6} />
          <rect x="-4" y="46" width="68" height="42" rx="4" fill={BLUE} {...o} strokeWidth={4} />
          <rect x="0" y="50" width="60" height="34" rx="2" fill="none" stroke={PAPER} strokeWidth="1.8" />
          <path d="M16 79 L20 56 M28 79 L25 56 M12.6 61 H32 M14 66.6 H31" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
          <path d="M46 78 V58 M39.6 65 L46 57 L52.4 65" fill="none" stroke={PAPER} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {/* guard rail */}
        <path d="M0 148 H200" {...o} strokeWidth={9} />
        <path d="M0 148 H200" stroke={STEEL} strokeWidth="4.4" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${wrap(i * 42 - s, 252) - 20} 150 v12`} {...d} strokeWidth={4} />
        ))}
        {/* road */}
        <rect x="0" y="158" width="200" height="30" fill="#5A6172" />
        <path d="M0 159 H200" stroke={PAPER} strokeWidth="2.6" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${wrap(i * 66 - s * 1.35, 264) - 40} 181 h30`} stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
        ))}
      </g></EdgeFade>
      <path d="M4 187 H196" {...o} />
      {/* the car */}
      <g transform={`translate(${(1 - arrive) * -120} 0)`}>
        <ellipse cx="100" cy="175" rx="74" ry="5" fill={INK} opacity="0.3" />
        <g transform={`translate(0 ${ride}) rotate(${pitch} 100 160)`}>
          <Own.linearGradient id="daily-beam"><stop offset="0" stopColor={YELLOW_L} /><stop offset="0.45" stopColor={YELLOW_L} stopOpacity="0.55" /><stop offset="1" stopColor={YELLOW_L} stopOpacity="0" /></Own.linearGradient>
          <Own.path d="M172 143 L214 132 V162 L172 151 Z" fill="url(#daily-beam)" opacity={light * (0.55 + Math.sin(t / 14) * 0.05)} />
          <path d="M24 158 Q18 158 19 148 L22 134 Q24 127 32 125 L46 121 L62 98 Q66 92 74 92 H114 Q122 92 128 98 L148 119 L168 125 Q178 128 179 138 L180 152 Q180 158 174 158 Z" fill={YELLOW} {...o} />
          <path d="M22 146 Q60 152 100 148 T179 144 L179.4 152 Q179 155.6 174 155.6 H24 Q20.6 155 22 146 Z" fill={YELLOW_D} {...none} />
          <path d="M30 129 Q38 126 48 124.6" fill="none" stroke={YELLOW_L} strokeWidth="3" strokeLinecap="round" />
          {/* windows with passing reflections */}
          <path d="M58 120 L70 101 Q72 98.6 76 98.6 H92 V120 Z" fill={SKY} {...d} />
          <path d="M98 98.6 H112 Q117 98.6 121 102 L138 120 H98 Z" fill={SKY} {...d} />
          <Own.clipPath id="daily-glass">
            <path d="M60 119 L71 102 Q73 100 76 100 H90.6 V119 Z M99.4 100 H112 Q116 100 120 103 L135 119 H99.4 Z" />
          </Own.clipPath>
          <Own.g clipPath="url(#daily-glass)">
            {[0, 1].map((i) => (
              <path key={i} d={`M${wrap(i * 60 - s * 0.4, 120) + 30} 96 l-14 28 h9 l14 -28 Z`} fill={PAPER} opacity="0.8" />
            ))}
            <path d="M74 120 V110 Q74 105 79 105 Q84 105 84 110 V120 Z M106 120 V110 Q106 105 111 105 Q116 105 116 110 V120 Z" fill={INK} opacity="0.45" />
          </Own.g>
          {/* door lines, handles, mirror, side strip */}
          <path d="M95 98 V152 M58 122 Q54 138 60 152 M139 122 Q141 138 134 152" fill="none" {...d} strokeWidth={2.2} />
          <path d="M80 130 h9 M103 130 h9" {...d} strokeWidth={3.6} />
          <path d="M128 118 Q128 111 135 111 Q139 112 138 118 Z" fill={YELLOW} {...d} strokeWidth={2.6} />
          <path d="M26 144 H176" stroke={INK} strokeWidth="2.6" opacity="0.8" />
          {/* lamps, bumper, plate, aerial */}
          <path d="M165 128 Q176 130 177 138 L168 138 Q163 134 165 128 Z" fill={blend(light, PAPER, YELLOW_L)} {...d} strokeWidth={2.6} />
          <path d="M21 134 Q22 129 29 128 V139 H20 Z" fill={RED} {...d} strokeWidth={2.6} />
          <path d="M168 150 H182 M16 151 H30" {...o} strokeWidth={6} />
          <path d={`M70 92 Q${66 + Math.sin(t / 8) * 1} 80 ${58 + Math.sin(t / 8) * 1.6} 74`} fill="none" {...d} strokeWidth={2.4} />
          {/* arches */}
          {[54, 146].map((x) => (
            <path key={x} d={`M${x - 20} 158 A20 20 0 0 1 ${x + 20} 158 Z`} fill={INK} />
          ))}
        </g>
        {[54, 146].map((x) => (
          <g key={x} transform={`translate(${x} 160)`}>
            <circle r="16" fill={INK} />
            <circle r="16" fill="none" stroke="#4A505E" strokeWidth="1.6" strokeDasharray="3 4" transform={`rotate(${s * 3.4})`} />
            <circle r="9.6" fill={STEEL} stroke={INK} strokeWidth="2" />
            <g transform={`rotate(${s * 3.4})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <path key={a} d="M-1.8 -2 L-2.8 -8.6 H2.8 L1.8 -2 Z" fill={STEEL_D} stroke={INK} strokeWidth="1" transform={`rotate(${a})`} />
              ))}
            </g>
            <circle r="2.8" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
          </g>
        ))}
        {[0, 1, 2].map((i) => {
          const p = ((t + i * 15) % 45) / 45;
          return <circle key={i} cx={13 - p * 17} cy={155 - p * 7} r={2.4 + p * 4} fill={PAPER} {...d} strokeWidth={1.8} opacity={puff(p, 0.25) * 0.85} />;
        })}
      </g>
    </>
  );
};

export const DAILY_OBJECTS: Record<string, Draw> = {
  calculator: CalculatorObject,
  healthcard: HealthcardObject,
  pfand: PfandObject,
  bakery: BakeryObject,
  cart: CartObject,
  washer: WasherObject,
  car: CarObject,
  christmas: ChristmasObject,
  wifi: WifiObject,
  recycling: RecyclingObject,
};
