import { EdgeFade } from "./EdgeFade";
import { blend, lamp, loop, puff, soft } from "./calm";
import { swell } from "./motion";
import { PfandObject } from "./ObjectPfand";
import { WasherObject } from "./ObjectWasher";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, beat, d, ease, none, o, reach } from "./objectStyle";

/**
 * Everyday Germany: the things a newcomer meets in the first weeks. Machines run, doors open, things sink in;
 * every loop is continuous, so an object is alive for as long as its scene lasts.
 */
const NAVY = "#16264A";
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
const Twinkle = ({ x, y, r, p }: { x: number; y: number; r: number; p: number }) => {
  const s = swell(p);
  return s < 0.03 ? null : <path d="M0 -10 Q1.4 -1.4 10 0 Q1.4 1.4 0 10 Q-1.4 1.4 -10 0 Q-1.4 -1.4 0 -10 Z" fill={PAPER} {...d} strokeWidth={2.4} transform={`translate(${x} ${y}) rotate(${p * 45}) scale(${(s * r) / 10})`} />;
};

/**
 * Calculator (tax, net pay, costs): keys go down one after another, the sum appears on the display, the drive wheels
 * turn and the result is printed on a paper roll that curls up out of the top.
 */
const CalculatorObject: Draw = ({ t }) => {
  const LOOP = 200;
  const c = t < 8 ? -99 : (t - 8) % LOOP;
  const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", "%", "=", "+"];
  const presses: [string, number][] = [["7", 14], ["×", 26], ["8", 38], ["=", 52]];
  const typed = ["7", "7×", "7×8", "56"][presses.filter(([, at]) => c >= at).length - 1] ?? "";
  const feed = reach(c, [58, 76, 80, 98, 102, 126], [0, 11, 11, 24, 24, 42]);
  const isTorn = c > 168;
  const fly = soft(c, 168, 198);
  const curl = Math.sin(t / 19) * 2;
  return (
    <>
      <Ground />
      {/* paper strip, then the printer it comes from */}
      <g transform={isTorn ? `translate(${fly * 26} ${-fly * 18}) rotate(${fly * 24} 100 30)` : undefined} opacity={1 - fly}>
        {feed > 1 && (
          <>
            <path d={`M76 60 V${60 - feed} Q${88 + curl} ${55 - feed} 100 ${59 - feed} T124 ${58 - feed} V60 Z`} fill={PAPER} {...d} />
            <clipPath id="daily-strip">
              <rect x="77" y={60 - feed} width="46" height={feed} />
            </clipPath>
            <g clipPath="url(#daily-strip)" fontFamily="Barlow Condensed" fontWeight="700" fontSize="12" fill={INK} textAnchor="end">
              <text x="117" y={73 - feed}>7 × 8</text>
              <path d={`M84 ${77 - feed} H118`} stroke={GREY} strokeWidth="1.6" />
              <text x="117" y={90 - feed} fill={RED}>= 56</text>
              <path d={`M84 ${96 - feed} h12 M84 ${100 - feed} h20`} stroke={GREY} strokeWidth="2" strokeLinecap="round" />
            </g>
          </>
        )}
      </g>
      <g>
        {[62, 138].map((x) => (
          <g key={x} transform={`translate(${x} 57) rotate(${feed * 8.2})`}>
            <circle r="7" fill={GREY} {...d} />
            <path d="M-4 0 H4 M0 -4 V4" stroke={INK} strokeWidth="1.8" />
          </g>
        ))}
        <path d="M66 52 H134 L138 66 H62 Z" fill={STEEL} {...d} />
        <path d="M72 59 H128" {...o} strokeWidth={4} />
        {/* case */}
        <rect x="44" y="62" width="112" height="122" rx="13" fill={NAVY} {...o} />
        <path d="M144 65 Q153 65 153 75 V171 Q153 181 143 181 H138 Q146 170 144 65 Z" fill="#0D1830" {...none} />
        <path d="M50 80 Q50 68 60 67.6 H92" fill="none" stroke="#3B5488" strokeWidth="3" strokeLinecap="round" />
        {/* display */}
        <rect x="53" y="73" width="94" height="28" rx="5" fill="#CFE8D5" {...d} />
        <path d="M56 78 H144" stroke="#A9CDB4" strokeWidth="4" />
        <text x="141" y="96" textAnchor="end" fontFamily="Barlow Condensed" fontWeight="700" fontSize="24" fill={INK} opacity={1 - soft(c, 182, 198)}>
          {typed}
        </text>
        <path d="M60 94 h7" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity={lamp(t, 40)} />
        <text x="59" y="88" fontFamily="Inter" fontWeight="700" fontSize="8" fill={GREEN_D}>€</text>
        {/* keys, each with a travel of its own */}
        {keys.map((key, i) => {
          const at = presses.find(([k]) => k === key)?.[1];
          const down = at === undefined || c < 0 ? 0 : swell((c - at + 9) / 18);
          const x = 53 + (i % 4) * 24;
          const y = 107 + Math.floor(i / 4) * 18.4;
          const isOp = i % 4 === 3;
          const [fill, shade] = key === "=" ? [RED, RED_D] : isOp ? [YELLOW, YELLOW_D] : key === "%" ? [BLUE_L, BLUE] : [PAPER, PAPER_D];
          const inP = soft(t, i * 0.8, 18 + i * 0.8);
          return (
            <g key={key} opacity={Math.min(1, inP * 3)}>
              <rect x={x} y={y + 2.6} width="21.4" height="13.4" rx="3.6" fill={shade} {...d} strokeWidth={2.6} />
              <g transform={`translate(0 ${down * 2.6 - (1 - inP) * 6})`}>
                <rect x={x} y={y} width="21.4" height="13" rx="3.6" fill={fill} {...d} strokeWidth={2.6} />
                <text x={x + 10.7} y={y + 10.6} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="12" fill={key === "=" ? PAPER : INK}>
                  {key}
                </text>
              </g>
              {down > 0 && <rect x={x - 2.4} y={y - 1} width="26.2" height="19" rx="5.6" fill="none" stroke={YELLOW_L} strokeWidth="2" opacity={down} />}
            </g>
          );
        })}
      </g>
      {/* coins beside it, one more after every sum */}
      {[0, 1, 2].map((i) => {
        const p = soft(t, 4 + i * 5, 28 + i * 5);
        return (
          <g key={i} transform={`translate(0 ${(1 - p) * -40})`} opacity={soft(p, 0, 0.5)}>
            <path d={`M8 ${172 - i * 8} v8 a15 5 0 0 0 30 0 v-8 Z`} fill={YELLOW_D} {...d} />
            <ellipse cx="23" cy={172 - i * 8} rx="15" ry="5" fill={YELLOW} {...d} />
          </g>
        );
      })}
      <g transform={`translate(23 ${136 + Math.sin(t / 18) * 2.4}) scale(${Math.max(0.08, Math.abs(Math.cos(t / 28)))} 1)`} opacity={ease(t, 24, 40)}>
        <circle r="13" fill={YELLOW} {...d} />
        <path d="M4 -4.6 A6 6 0 1 0 4 4.6 M-7 -1.8 H2 M-7 1.8 H1" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      {/* pencil leaning on the other side */}
      <g transform="rotate(12 176 184)">
        <path d="M171 178 V112 L176 100 L181 112 V178 Q181 183 176 183 Q171 183 171 178 Z" fill={GREEN} {...d} />
        <path d="M177.6 112 V180 Q180 180 180 177 V112 Z" fill={GREEN_D} {...none} />
        <path d="M171 112 L176 100 L181 112 Z" fill="#F4D6AE" {...d} />
        <path d="M174.4 104 L176 100 L177.6 104 Z" fill={INK} />
        <path d="M171 172 H181" stroke={INK} strokeWidth="2.6" />
        <path d="M171.8 173.6 H180.2 V178 Q180 182 176 182 Q172 182 171.8 178 Z" fill="#FF8A8F" />
      </g>
    </>
  );
};

/**
 * Health card: slides into the reader at the doctor's. The slot light turns from amber to green, a pulse line runs
 * over the screen, a tick confirms it, and the heart beside it keeps beating.
 */
const HealthcardObject: Draw = ({ t }) => {
  const IN = 42;
  const down = reach(t, [4, IN], [0, 44]);
  const read = soft(t, IN - 4, IN + 12); // the reader has seen the card
  const ok = soft(t, 72, 92);
  const PULSE = 68;
  const run = loop(t, IN, PULSE);
  const throb = (at: number) => swell((run * PULSE - at) / 22);
  const thump = 1 + throb(14) * 0.08 + throb(28) * 0.05;
  const light = blend(read, blend(lamp(t, 36), YELLOW, YELLOW_D), GREEN);
  return (
    <>
      <Ground />
      {/* the card, its lower part hidden in the slot */}
      <clipPath id="daily-slot">
        <rect x="0" y="-60" width="200" height="154" />
      </clipPath>
      <g clipPath="url(#daily-slot)">
        <g transform={`translate(0 ${down}) rotate(${(1 - soft(t, 0, 24)) * -7} 100 60)`}>
          <rect x="44" y="6" width="112" height="72" rx="8" fill={PAPER} {...o} />
          <path d="M46.5 30 V14 Q46.5 8.5 52 8.5 H148 Q153.5 8.5 153.5 14 V30 Q124 40 96 30 T46.5 30 Z" fill="#2FA7A0" {...none} />
          <path d="M120 8.5 H148 Q153.5 8.5 153.5 14 V30 Q140 34.4 128 34 Q134 20 120 8.5 Z" fill="#1F7F7A" {...none} />
          <path d="M52 17 h30 M52 24 h18" stroke={PAPER} strokeWidth="3.6" strokeLinecap="round" />
          <g transform="translate(139 20)">
            <circle r="7.6" fill={PAPER} {...d} strokeWidth={2} />
            <path d="M0 -4.4 V4.4 M-4.4 0 H4.4" stroke={RED} strokeWidth="3.2" />
          </g>
          {/* chip with its contact fields */}
          <rect x="54" y="42" width="24" height="19" rx="3.4" fill={YELLOW} {...d} strokeWidth={2.6} />
          <path d="M54 48 H62 V55 H54 M78 48 H70 V55 H78 M62 42 V48 M70 42 V48 M62 55 V61 M70 55 V61" fill="none" stroke={YELLOW_D} strokeWidth="1.7" />
          {/* holder */}
          <rect x="124" y="40" width="22" height="26" rx="2.6" fill={SKY} {...d} strokeWidth={2.4} />
          <circle cx="135" cy="49" r="4.6" fill={BLUE} />
          <path d="M126.4 64.6 Q135 50 143.6 64.6 Z" fill={BLUE} />
          <path d="M86 46 h30 M86 54 h22 M86 62 h27" stroke={GREY} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M48 74 H152" stroke={PAPER_D} strokeWidth="3" />
          <rect x="44" y="6" width="112" height="72" rx="8" fill="none" {...o} />
        </g>
      </g>
      {/* reader */}
      <path d="M34 94 H166 Q174 94 175 102 L182 176 Q183 184 175 184 H25 Q17 184 18 176 L25 102 Q26 94 34 94 Z" fill={STEEL} {...o} />
      <path d="M158 97 H166 Q171.6 97 172.4 103 L179.4 176 Q180 181.4 174 181.4 H162 Q168 140 158 97 Z" fill={STEEL_D} {...none} />
      <path d="M31 112 L32.4 102 Q33 99.4 36 99.4 H60" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
      <path d="M40 95 H160" {...o} strokeWidth={9} />
      <path d="M44 95 H156" stroke={light} strokeWidth="2.6" strokeLinecap="round" />
      {/* screen */}
      <rect x="38" y="107" width="86" height="46" rx="5" fill={NAVY} {...d} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M40 ${116 + i * 10} H122`} stroke="#2A4175" strokeWidth="1" />
      ))}
      <clipPath id="daily-pulse">
        <rect x="40" y="108" width={82 * run} height="44" />
      </clipPath>
      <path d="M40 131 H60 L65 122 L71 144 L79 113 L86 138 L90 131 H122" fill="none" stroke="#7ED6A3" strokeWidth="3.6" strokeLinejoin="round" clipPath="url(#daily-pulse)" opacity={(1 - ok * 0.75) * (1 - soft(run, 0.75, 1))} />
      {run > 0 && ok < 1 && <circle cx={40 + 82 * run} cy="131" r="3" fill={PAPER} opacity={(1 - ok) * puff(run, 0.15)} />}
      {read < 1 && [0, 1, 2].map((i) => <circle key={i} cx={69 + i * 12} cy="130" r="3.4" fill={blend(swell(((t / 42 + 1 - i / 3) % 1) * 1.5), "#2A4175", YELLOW)} opacity={1 - read} />)}
      {ok > 0.02 && (
        <g transform={`translate(81 130) scale(${ok})`}>
          <circle r="16" fill={GREEN} {...d} />
          <path d="M-7 0.5 L-2 6 L8 -6" fill="none" stroke={PAPER} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - soft(t, 82, 98)} />
        </g>
      )}
      {/* keypad */}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={132 + (i % 3) * 11.4} y={108 + Math.floor(i / 3) * 10.6} width="8.8" height="7.6" rx="2" fill={PAPER} stroke={INK} strokeWidth="1.8" />
      ))}
      <rect x="132" y="141" width="14.6" height="9.6" rx="2.4" fill={RED} stroke={INK} strokeWidth="1.8" />
      <rect x="150" y="141" width="14.6" height="9.6" rx="2.4" fill={blend(read, GREEN, "#7ED6A3")} stroke={INK} strokeWidth="1.8" />
      {/* heart on the case, and rings when it beats */}
      <g transform="translate(52 170)">
        {run > 0 && <path d="M0 8 C-13 -1 -8 -10 0 -4.4 C8 -10 13 -1 0 8 Z" fill="none" stroke={RED} strokeWidth="1.8" opacity={puff(run, 0.3)} transform={`scale(${1 + run * 1.2})`} />}
        <path d="M0 8 C-13 -1 -8 -10 0 -4.4 C8 -10 13 -1 0 8 Z" fill={RED} {...d} strokeWidth={2.4} transform={`scale(${thump})`} />
      </g>
      <path d="M70 169 h44 M70 175 h28" stroke={STEEL_D} strokeWidth="3" strokeLinecap="round" />
    </>
  );
};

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
      <path d="M82 4 H118" {...o} strokeWidth={6} />
      <g transform={`rotate(${swing} 100 5) translate(100 29) scale(0.86)`}>
        <path d="M-16 -20 L-10 -28 M16 -20 L10 -28" {...d} strokeDasharray="1 4" strokeWidth={3.6} />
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
 * Shopping cart: rolls in, groceries sink into it one by one and the basket dips a little under each, a coin sits in
 * the lock. When it is full it rolls on, wheels turning and everything inside swaying.
 */
const CartObject: Draw = ({ t }) => {
  const roll = soft(t, 0, 32);
  const FULL = 82;
  const go = Math.max(0, t - FULL);
  const speed = soft(t, FULL, FULL + 40);
  const dist = (go - 24 * (1 - Math.exp(-go / 24))) * 1.6 + (1 - roll) * -70;
  const starts = [12, 21, 30, 39, 48, 57]; // when each of the groceries comes, and how long it sinks
  const SINK = 26;
  const dip = starts.reduce((v, at) => v + swell((t - at - SINK + 9) / 26), 0);
  const jig = (i: number) => Math.sin(t / 10 + i * 1.7) * 0.6 * speed;
  const put = (i: number, x: number, y: number, rot: number, child: React.ReactNode) => {
    const p = soft(t, starts[i], starts[i] + SINK);
    return p > 0 ? (
      <g key={i} transform={`translate(${x} ${y - (1 - p) * 54 + jig(i)}) rotate(${rot + (1 - p) * 24 * (i % 2 ? 1 : -1) + jig(i) * 1.5})`} opacity={soft(p, 0, 0.45)}>
        {child}
      </g>
    ) : null;
  };
  const wrap = (v: number, m: number) => ((v % m) + m) % m;
  return (
    <>
      <Ground />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = wrap(i * 44 - dist, 220) - 14;
        const seen = soft(x, 4, 24) * (1 - soft(x, 162, 182));
        return seen > 0 ? <path key={i} d={`M${x} 191 h14`} stroke={GREY} strokeWidth="2.6" strokeLinecap="round" opacity={seen} /> : null;
      })}
      <g transform={`translate(${(1 - roll) * -70} 0)`} opacity={soft(t, 0, 16)}>
        <g transform={`translate(0 ${dip * 1.3})`}>
          {/* groceries, back to front */}
          {put(0, 88, 62, -8, (
            <>
              <path d="M-13 32 V-10 L-7 -22 H7 L13 -10 V32 Z" fill={PAPER} {...d} />
              <path d="M-13 -10 H13 M-7 -22 V-27 H7 V-22" fill="none" {...d} strokeWidth={2.4} />
              <path d="M5 -9 H11.6 V31 H5 Z M3 -20.6 H6.4 L11 -11 H5 Z" fill={PAPER_D} {...none} />
              <path d="M-13 6 Q-5 0 0 6 T13 6 V20 H-13 Z" fill={BLUE} stroke={INK} strokeWidth="1.8" />
              <path d="M-7 -4 h12" stroke={BLUE_D} strokeWidth="3" strokeLinecap="round" />
            </>
          ))}
          {put(1, 118, 58, 14, (
            <>
              <path d="M-7 34 V-24 Q-7 -32 0 -32 Q7 -32 7 -24 V34 Z" fill={CRUST} {...d} />
              <path d="M-4 -20 l8 6 M-4 -8 l8 6 M-4 4 l8 6" stroke={CRUST_L} strokeWidth="3" strokeLinecap="round" />
              <path d="M-9 6 H9 V34 H-9 Z" fill={PAPER} {...d} />
              <path d="M-4 16 h8 M-4 22 h5" stroke={RED} strokeWidth="2.4" strokeLinecap="round" />
            </>
          ))}
          {put(2, 142, 70, 24, (
            <>
              <path d="M-4 -13 Q-10 -24 -16 -25 M0 -14 Q0 -26 3 -31 M4 -13 Q11 -20 17 -20" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
              <path d="M-4 -13 Q-10 -24 -16 -25 M0 -14 Q0 -26 3 -31 M4 -13 Q11 -20 17 -20" fill="none" stroke={GREEN} strokeWidth="3.4" strokeLinecap="round" />
              <path d="M-7.6 -13 Q0 -17 7.6 -13 Q8 6 0 28 Q-8 6 -7.6 -13 Z" fill={ORANGE} {...d} />
              <path d="M-5 -5 h5 M1 3 h4 M-3.4 9 h4" stroke="#C9641C" strokeWidth="2" strokeLinecap="round" />
            </>
          ))}
          {put(3, 104, 86, 0, (
            <>
              <path d="M-19 9 L17 -9 V9 Z" fill={YELLOW} {...d} />
              <path d="M-19 9 H17 V16 H-19 Z" fill={YELLOW_L} {...d} />
              <circle cx="6" cy="3" r="2.8" fill={YELLOW_D} />
              <circle cx="-4" cy="6.4" r="1.8" fill={YELLOW_D} />
              <circle cx="11" cy="12" r="1.8" fill={YELLOW_D} />
            </>
          ))}
          {put(4, 138, 88, -10, (
            <>
              <path d="M0 -11 Q-3 -13 -7 -12 Q-15 -9 -13 2 Q-10 14 -3 13 Q0 11.6 3 13 Q10 14 13 2 Q15 -9 7 -12 Q3 -13 0 -11 Z" fill={RED} {...d} />
              <path d="M6 -10.6 Q12.6 -8 11 2 Q9 11 3.6 11.4 Q9 0 6 -10.6 Z" fill={RED_D} {...none} />
              <path d="M0 -11 Q0 -16 3 -19" fill="none" {...d} strokeWidth={2.4} />
              <path d="M2 -15 q7 -5 10 -1 q-4 5 -10 1 Z" fill={GREEN} stroke={INK} strokeWidth="1.6" />
            </>
          ))}
          {put(5, 76, 88, 8, (
            <>
              <path d="M-9 -14 H9 V14 H-9 Z" fill={GREEN} {...d} />
              <ellipse cx="0" cy="-14" rx="9" ry="3.4" fill={STEEL} {...d} strokeWidth={2.4} />
              <path d="M-9 -4 H9 V7 H-9 Z" fill={PAPER} stroke={INK} strokeWidth="1.8" />
              <circle cx="0" cy="1.4" r="3.4" fill={RED} />
              <ellipse cx="0" cy="14" rx="9" ry="3" fill={STEEL} {...d} strokeWidth={2.4} />
            </>
          ))}
          {/* wire basket in front */}
          <path d="M52 78 H176 L160 130 H70 Z" fill={SKY} fillOpacity="0.4" {...none} />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <path key={i} d={`M${62 + i * 13} 79 L${76 + i * 9.7} 129`} stroke={INK} strokeWidth="2.4" />
          ))}
          {[92, 105, 118].map((y, i) => (
            <path key={y} d={`M${56.6 + i * 4.6} ${y} H${171.6 - i * 4}`} stroke={INK} strokeWidth="2.4" />
          ))}
          <path d="M52 78 H176 L160 130 H70 Z" fill="none" {...o} />
          <path d="M55 78 H173" stroke={STEEL} strokeWidth="1.8" />
          {/* handle, coin lock */}
          <path d="M53 79 L42 56 H24" fill="none" {...o} strokeWidth={8} />
          <path d="M52 77 L41 56" stroke={STEEL} strokeWidth="2.8" />
          <path d="M42 56 H22" {...o} strokeWidth={12} />
          <path d="M42 56 H22" stroke={RED} strokeWidth="6.4" strokeLinecap="round" />
          <rect x="34" y="58" width="15" height="12" rx="2.4" fill={YELLOW} {...d} strokeWidth={2.6} transform="rotate(-6 41 64)" />
          <g transform={`translate(${30 + (1 - soft(t, 10, 32)) * -14} 66)`} opacity={ease(t, 8, 22)}>
            <circle r="5.4" fill={YELLOW_D} {...d} strokeWidth={2} />
            <path d="M-2 0 H2" stroke={INK} strokeWidth="1.6" />
          </g>
        </g>
        {/* chassis and wheels */}
        <path d="M72 130 L64 156 H158 M150 130 L160 156 M64 156 Q58 156 56 150" fill="none" {...o} strokeWidth={6} />
        <path d="M65 156 H157" stroke={STEEL} strokeWidth="2" />
        {[74, 150].map((x) => (
          <g key={x}>
            <path d={`M${x - 7} 172 V160 H${x + 7} V172`} fill={GREY} {...d} />
            <g transform={`translate(${x} 175) rotate(${(dist / 9) * 57.3})`}>
              <circle r="9" fill={INK} />
              <circle r="4.6" fill={PAPER_D} />
              <path d="M-4.4 0 H4.4 M0 -4.4 V4.4" stroke={INK} strokeWidth="1.5" />
            </g>
          </g>
        ))}
      </g>
      {speed > 0 && [0, 1, 2].map((i) => { const p = (t / 26 + i * 0.37) % 1; return <path key={i} d={`M${22 - p * 20} ${100 + i * 22} h${12 + i * 3}`} stroke={INK} strokeWidth="2.8" strokeLinecap="round" opacity={speed * 0.6 * puff(p, 0.4)} />; })}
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
          <linearGradient id="daily-beam"><stop offset="0" stopColor={YELLOW_L} /><stop offset="0.45" stopColor={YELLOW_L} stopOpacity="0.55" /><stop offset="1" stopColor={YELLOW_L} stopOpacity="0" /></linearGradient>
          <path d="M172 143 L214 132 V162 L172 151 Z" fill="url(#daily-beam)" opacity={light * (0.55 + Math.sin(t / 14) * 0.05)} />
          <path d="M24 158 Q18 158 19 148 L22 134 Q24 127 32 125 L46 121 L62 98 Q66 92 74 92 H114 Q122 92 128 98 L148 119 L168 125 Q178 128 179 138 L180 152 Q180 158 174 158 Z" fill={YELLOW} {...o} />
          <path d="M22 146 Q60 152 100 148 T179 144 L179.4 152 Q179 155.6 174 155.6 H24 Q20.6 155 22 146 Z" fill={YELLOW_D} {...none} />
          <path d="M30 129 Q38 126 48 124.6" fill="none" stroke={YELLOW_L} strokeWidth="3" strokeLinecap="round" />
          {/* windows with passing reflections */}
          <path d="M58 120 L70 101 Q72 98.6 76 98.6 H92 V120 Z" fill={SKY} {...d} />
          <path d="M98 98.6 H112 Q117 98.6 121 102 L138 120 H98 Z" fill={SKY} {...d} />
          <clipPath id="daily-glass">
            <path d="M60 119 L71 102 Q73 100 76 100 H90.6 V119 Z M99.4 100 H112 Q116 100 120 103 L135 119 H99.4 Z" />
          </clipPath>
          <g clipPath="url(#daily-glass)">
            {[0, 1].map((i) => (
              <path key={i} d={`M${wrap(i * 60 - s * 0.4, 120) + 30} 96 l-14 28 h9 l14 -28 Z`} fill={PAPER} opacity="0.8" />
            ))}
            <path d="M74 120 V110 Q74 105 79 105 Q84 105 84 110 V120 Z M106 120 V110 Q106 105 111 105 Q116 105 116 110 V120 Z" fill={INK} opacity="0.45" />
          </g>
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

/**
 * Christmas: the tree grows tier by tier, a garland winds round it, baubles sink on and sway, the lights glow in turn
 * and the star comes on. Presents settle under it, one opens a little, and snow keeps falling.
 */
const ChristmasObject: Draw = ({ t }) => {
  const star = soft(t, 44, 70);
  const tiers: [number, number, number][] = [[164, 62, 48], [128, 50, 42], [94, 37, 38]];
  const lid = t < 84 ? 0 : lamp(t - 84, 110) ** 2 * 8;
  const balls: [number, number, string][] = [[58, 156, RED], [96, 160, YELLOW], [126, 158, BLUE], [74, 122, YELLOW], [116, 124, RED], [84, 92, BLUE], [106, 90, RED], [40, 164, BLUE_L]];
  return (
    <>
      {/* snow behind */}
      {Array.from({ length: 16 }, (_, i) => {
        const p = ((t * (0.6 + (i % 4) * 0.16) + i * 23) % 150) / 150;
        return <circle key={i} cx={8 + ((i * 37) % 184) + Math.sin(t / 16 + i) * 5} cy={2 + p * 180} r={1.8 + (i % 3) * 0.9} fill={PAPER} stroke={GREY} strokeWidth="1.2" opacity={Math.min(1, p * 8, (1 - p) * 8) * ease(t, 4, 14)} />;
      })}
      {/* trunk in its stand */}
      <path d="M84 160 H104 V180 H84 Z" fill="#8A5A3A" {...o} strokeWidth={4} />
      <path d="M97 164 H102 V178 H97 Z" fill="#6B4127" {...none} />
      <path d="M72 177 H116 L112 186 H76 Z" fill={RED} {...d} />
      {/* tiers with drooping branches */}
      {tiers.map(([y, w, h], i) => {
        const p = soft(t, i * 7, 26 + i * 7);
        const sway = Math.sin(t / 27 + i * 0.6) * 0.8 * (i + 1);
        const n = 5 - i;
        const step = (w * 2) / n;
        const hem = Array.from({ length: n }, (_, k) => `q${-step / 2} ${11} ${-step} ${k === n - 1 ? 0 : 0}`).join(" ");
        return (
          <g key={i} transform={`translate(94 ${y}) rotate(${sway}) scale(${p})`}>
            <path d={`M0 ${-h} Q${w * 0.35} ${-h * 0.35} ${w} 0 ${hem} Q${-w * 0.35} ${-h * 0.35} 0 ${-h} Z`} fill={GREEN} {...o} strokeWidth={4} />
            <path d={`M3 ${-h + 7} Q${w * 0.4} ${-h * 0.3} ${w - 5} 1.6 q${-step / 2} 8 ${-step + 3} 1 Q${w * 0.3} ${-h * 0.3} 3 ${-h + 7} Z`} fill={GREEN_D} {...none} />
            {[-0.55, -0.15, 0.3].map((q, k) => (
              <path key={k} d={`M${w * q - 5} ${-h * (0.2 + (k % 2) * 0.16)} q5 4 10 0`} fill="none" stroke="#7ED6A3" strokeWidth="2.2" strokeLinecap="round" />
            ))}
            <path d={`M${-w + 5} -2.6 Q${-w * 0.4} ${-h * 0.3} ${-w * 0.2} ${-h * 0.52}`} fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" opacity="0.9" />
          </g>
        );
      })}
      {/* garland drawn round the tree, lights chasing along it */}
      {["M50 150 Q96 176 142 146", "M60 118 Q96 140 130 114", "M71 88 Q96 104 118 84"].map((path, i) => (
        <path key={path} d={path} fill="none" stroke={YELLOW} strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 6" opacity={ease(t, 28 + i * 6, 46 + i * 6)} />
      ))}
      {[[60, 154], [78, 161], [98, 163], [118, 158], [134, 150], [70, 123], [86, 129], [104, 129], [120, 121], [79, 93], [95, 97], [111, 91]].map(([x, y], i) => {
        const on = lamp(t - i * 7, 64);
        return (
          <g key={i} opacity={ease(t, 30 + i * 1.5, 46 + i * 1.5)}>
            <circle cx={x} cy={y} r={3 + on * 4} fill={YELLOW_L} opacity={on * 0.45} />
            <circle cx={x} cy={y} r="2.5" fill={blend(on, ORANGE, YELLOW_L)} stroke={INK} strokeWidth="1.1" />
          </g>
        );
      })}
      {balls.map(([x, y, fill], i) => {
        const p = soft(t, 24 + i * 3, 46 + i * 3);
        return (
          <g key={i} transform={`translate(${x} ${y - (1 - p) * 26}) rotate(${Math.sin(t / 18 + i * 1.4) * 6})`} opacity={soft(p, 0, 0.6)}>
            <path d="M0 0 V4" {...d} strokeWidth={2} />
            <circle cy="10" r="6.4" fill={fill} {...d} strokeWidth={2.6} />
            <path d="M-3.4 8.4 Q-2.4 5.8 0 5.6" fill="none" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="-2" y="2" width="4" height="2.8" fill={YELLOW} stroke={INK} strokeWidth="1" />
          </g>
        );
      })}
      {/* star */}
      <g transform={`translate(94 48) scale(${star})`}>
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M0 -17 V${-22 - Math.sin(t / 14 + i * 1.6) * 2.2}`} stroke={YELLOW} strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 45 + t * 0.6})`} />
        ))}
        <polygon points={Array.from({ length: 10 }, (_, i) => `${(Math.sin((i * Math.PI) / 5) * (i % 2 ? 6 : 14)).toFixed(1)},${(-Math.cos((i * Math.PI) / 5) * (i % 2 ? 6 : 14)).toFixed(1)}`).join(" ")} fill={YELLOW} {...o} strokeWidth={4} />
        <path d="M0 -12 L3 -4 L0 0 Z M12 -4 L5 1.6 L0 0 Z M7 10 L0 5.6 L0 0 Z" fill={YELLOW_D} {...none} />
      </g>
      <Ground />
      {/* snow on the ground, presents */}
      <path d="M8 185 Q24 175 44 181 T80 184 Z M116 185 Q150 174 192 185 Z" fill={PAPER} {...d} strokeWidth={2.6} />
      {([[20, 32, 24, RED, YELLOW, 40], [148, 38, 32, BLUE, PAPER, 46], [120, 24, 20, YELLOW, RED, 52]] as const).map(([x, w, h, fill, ribbon, at], i) => {
        const p = soft(t, at, at + 26);
        const open = i === 1 ? lid : 0;
        return (
          <g key={i} transform={`translate(0 ${(1 - p) * -44})`} opacity={soft(p, 0, 0.5)}>
            {open > 0 && <Twinkle x={x + w / 2} y={184 - h - 12 - open} r={9} p={open / 16} />}
            <rect x={x} y={184 - h} width={w} height={h} fill={fill} {...d} />
            <path d={`M${x + w - 6} ${186 - h} H${x + w - 1.6} V182 H${x + w - 6} Z`} fill={INK} opacity="0.2" />
            <path d={`M${x + w / 2} ${184 - h} V184`} stroke={ribbon} strokeWidth="5.4" />
            <g transform={`translate(0 ${-open}) rotate(${-open * 1.6} ${x} ${184 - h})`}>
              <rect x={x - 2.4} y={178 - h} width={w + 4.8} height="8" rx="1.4" fill={fill} {...d} />
              <path d={`M${x + w / 2} ${178 - h} v8`} stroke={ribbon} strokeWidth="5.4" />
              <path d={`M${x + w / 2} ${178 - h} q-12 -12 -11 -3 q2 5 11 3 q12 -12 11 -3 q-2 5 -11 3 Z`} fill={ribbon} {...d} strokeWidth={2.4} />
            </g>
          </g>
        );
      })}
    </>
  );
};

/**
 * Wi-Fi: the internet contract that finally works. The plug slides in, the lamps come on one by one, waves leave the
 * aerials, and the phone lights up when the first wave reaches it; the lamps keep glowing in turn.
 */
const WifiObject: Draw = ({ t }) => {
  const plug = reach(t, [4, 30], [-26, 0]);
  const ON = 28;
  const isOn = soft(t, ON, ON + 14);
  const reached = soft(t, ON + 32, ON + 50);
  const led = (i: number) => blend(soft(t, ON + i * 5, ON + 14 + i * 5), "#2A4175", i ? blend(lamp(t + i * 23, 46 + i * 6), GREEN_D, "#7ED6A3") : "#7ED6A3");
  return (
    <>
      <Ground />
      {/* waves, with the sign's three arcs lighting up in turn */}
      {[0, 1, 2, 3].map((i) => {
          const p = loop(t, ON + 10 + i * 22, 88);
          const r = 14 + p * 78;
          return p > 0 ? <path key={i} d={`M${100 - r * 0.8} ${84 - r * 0.6} A${r} ${r} 0 0 1 ${100 + r * 0.8} ${84 - r * 0.6}`} fill="none" stroke={BLUE_L} strokeWidth={5 * (1 - p) + 1} strokeLinecap="round" opacity={puff(p, 0.25) * 0.8} /> : null;
        })}
      <g transform="translate(100 60)">
        {[11, 22, 33].map((r, i) => {
          return (
            <g key={r} opacity={ease(t, ON + 10 + i * 6, ON + 26 + i * 6)}>
              <path d={`M${-r * 0.77} ${-r * 0.64} A${r} ${r} 0 0 1 ${r * 0.77} ${-r * 0.64}`} fill="none" {...o} strokeWidth={10} />
              <path d={`M${-r * 0.77} ${-r * 0.64} A${r} ${r} 0 0 1 ${r * 0.77} ${-r * 0.64}`} fill="none" stroke={blend(lamp(t - i * 11, 66), BLUE_L, BLUE)} strokeWidth="5" strokeLinecap="round" />
            </g>
          );
        })}
        <circle r="5.6" fill={BLUE} {...d} opacity={ease(t, ON + 4, ON + 18)} />
      </g>
      {/* aerials */}
      {[[68, -9], [100, 0], [132, 9]].map(([x, a], i) => (
        <g key={x} transform={`rotate(${a * soft(t, 2 + i * 4, 26 + i * 4) + Math.sin(t / 24 + i) * 0.7} ${x} 132)`}>
          <path d={`M${x} 132 V${82 + Math.abs(a) * 0.6}`} {...o} strokeWidth={11} />
          <path d={`M${x} 130 V${84 + Math.abs(a) * 0.6}`} stroke={GREY} strokeWidth="5" strokeLinecap="round" />
          <path d={`M${x - 1.4} 122 V${88 + Math.abs(a) * 0.6}`} stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx={x} cy="131" r="6" fill={STEEL_D} {...d} strokeWidth={2.6} />
        </g>
      ))}
      {/* router body */}
      <path d="M56 134 H144 Q150 134 152 140 L157 164 Q158 172 150 172 H50 Q42 172 43 164 L48 140 Q50 134 56 134 Z" fill={PAPER} {...o} />
      <path d="M45 158 H155 L156 165 Q156 169.6 150 169.6 H50 Q44 169.6 44.6 165 Z" fill={PAPER_D} {...none} />
      <path d="M56 139 H98" stroke={SKY} strokeWidth="3" strokeLinecap="round" />
      <rect x="58" y="146" width="84" height="13" rx="6.5" fill={NAVY} {...d} strokeWidth={2.6} />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={69 + i * 15.4} cy="152.5" r="3.2" fill={led(i)} />
      ))}
      <path d="M58 172 v5 M142 172 v5" {...o} strokeWidth={8} />
      <path d="M60 181 H140" stroke={INK} strokeWidth="2" opacity="0.2" />
      {/* cable and plug */}
      <path d={`M8 128 Q8 152 ${22 + plug} 153`} fill="none" {...o} strokeWidth={6} />
      <path d={`M8 128 Q8 152 ${22 + plug} 153`} fill="none" stroke={YELLOW} strokeWidth="2.2" opacity={1 - isOn} />
      <path d={`M8 128 Q8 152 ${22 + plug} 153`} fill="none" stroke={YELLOW} strokeWidth="2.2" strokeDasharray="5 4" strokeDashoffset={-t * 0.6} opacity={isOn} />
      <path d={`M${20 + plug} 147 H${34 + plug} V159 H${20 + plug} Z`} fill={YELLOW} {...d} />
      <path d={`M${34 + plug} 150 h9 M${34 + plug} 156 h9`} {...d} strokeWidth={3.4} />
      {t > ON - 2 && t < ON + 32 && [-40, -10, 20].map((a) => <path key={a} d={`M${-7 - ease(t, ON - 2, ON + 32) * 5} 0 H${-11 - ease(t, ON - 2, ON + 32) * 8}`} stroke={YELLOW} strokeWidth="3.6" strokeLinecap="round" opacity={puff((t - ON + 2) / 34, 0.35)} transform={`translate(42 146) rotate(${a + 50})`} />)}
      {/* phone and laptop, woken by the wave */}
      <g transform={`translate(176 160) rotate(${8 + Math.sin(t / 22) * 1.2})`} opacity={ease(t, 4, 18)}>
        <rect x="-11" y="-24" width="22" height="42" rx="4.4" fill={INK} {...d} />
        <rect x="-8" y="-20" width="16" height="33" rx="1.6" fill={blend(reached, "#2A3350", SKY)} />
        <g opacity={reached}>
          <rect x="-6" y="-17" width="12" height="7" rx="1.4" fill={BLUE} />
          <path d="M-5 -5 h9 M-5 0 h6" stroke={GREY} strokeWidth="2" strokeLinecap="round" />
          <circle cx="0" cy="7" r="3.4" fill={GREEN} />
        </g>
      </g>
      <Twinkle x={186} y={122} r={8} p={beat(t, ON + 44, 100, 48)} />
      <Twinkle x={26} y={104} r={7} p={beat(t, ON + 84, 100, 48)} />
    </>
  );
};

/**
 * Recycling: Germany's four bins. Every kind of rubbish floats to its own colour: packaging to yellow, paper to blue,
 * peel to brown, the rest to black. The lid opens in time, takes it, and closes softly.
 */
const RecyclingObject: Draw = ({ t }) => {
  const LOOP = 224;
  const EACH = 42; // from one piece of rubbish to the next
  const FLY = 40;
  const c = t < 12 ? -1 : (t - 12) % LOOP;
  const bins: { fill: string; shade: string; light: string }[] = [
    { fill: YELLOW, shade: YELLOW_D, light: YELLOW_L },
    { fill: BLUE, shade: BLUE_D, light: BLUE_L },
    { fill: "#9A6238", shade: "#744523", light: "#C08A5C" },
    { fill: "#3A3F4B", shade: "#24272F", light: "#6A7282" },
  ];
  const items = [
    // yellow: a yoghurt pot
    <g key="pot">
      <path d="M-10 -9 H10 L7 12 H-7 Z" fill={PAPER} {...d} strokeWidth={2.6} />
      <path d="M-8.8 -2 H8.8 L7.8 6 H-7.8 Z" fill={RED} />
      <path d="M-11 -9 H11 M9 -11 L16 -16" {...d} strokeWidth={3.4} />
      <ellipse cx="0" cy="-10" rx="10" ry="2.6" fill={STEEL} {...d} strokeWidth={2} />
    </g>,
    // blue: a newspaper
    <g key="news">
      <rect x="-13" y="-10" width="26" height="21" rx="1.6" fill={PAPER} {...d} strokeWidth={2.6} />
      <path d="M-9 -5 H9" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      <rect x="-9" y="-1" width="8" height="8" fill={BLUE_L} />
      <path d="M2.4 0.4 h7 M2.4 3.6 h7 M2.4 6.8 h4" stroke={GREY} strokeWidth="1.7" strokeLinecap="round" />
    </g>,
    // brown: a banana peel
    <g key="peel">
      <path d="M-2 -13 H3 L4 -5 Q15 -1 16 11 Q8 9 4 2 Q4 12 -1 15 Q-5 9 -3 1 Q-8 8 -16 9 Q-14 -2 -3 -5 Z" fill={YELLOW} {...d} strokeWidth={2.6} />
      <path d="M2 -4 Q3 4 0 11 M5 -3 Q11 0 13 7" fill="none" stroke={YELLOW_D} strokeWidth="2" strokeLinecap="round" />
      <path d="M-2 -13 H3 L3.4 -9 H-2 Z" fill={INK} />
    </g>,
    // black: a broken mug
    <g key="mug">
      <path d="M-9 -9 L-4 -5 L0 -10 L4 -4 L9 -8 V7 Q9 11 5 11 H-5 Q-9 11 -9 7 Z" fill="#7ED6A3" {...d} strokeWidth={2.6} />
      <path d="M9 -3 Q16 -3 16 1.6 Q16 6 9 6" fill="none" {...d} strokeWidth={3.4} />
      <path d="M-2 -4 L1 2 L-3 7" fill="none" stroke={INK} strokeWidth="1.6" />
    </g>,
  ];
  return (
    <>
      <Ground />
      {/* bins come up from behind the ground line; rubbish disappears behind the front of the bin */}
      <clipPath id="daily-bins">
        <rect x="-10" y="-20" width="220" height="207" />
      </clipPath>
      <clipPath id="daily-throw">
        <rect x="-10" y="-20" width="220" height="127" />
      </clipPath>
      <g clipPath="url(#daily-bins)">
      {bins.map(({ fill, shade, light }, i) => {
        const at = i * EACH;
        const x = 29 + i * 47.4;
        const inP = soft(t, i * 4, 26 + i * 4);
        const lid = reach(c, [at + 2, at + 22, at + 36, at + 62], [0, 1, 1, 0]);
        const gulp = swell((c - at - FLY + 6) / 30);
        return (
          <g key={fill} transform={`translate(${x} ${186 + (1 - inP) * 70}) scale(${1 + gulp * 0.02} ${1 - gulp * 0.02})`} opacity={soft(inP, 0, 0.4)}>
            {/* lid, hinged at the back */}
            <g transform={`rotate(${-lid * 104} -21 -83)`}>
              <path d="M-23 -83 Q-22 -91 -14 -91 H14 Q22 -91 24 -83 Z" fill={fill} {...o} strokeWidth={4} />
              <path d="M8 -88.6 H13 Q19 -88.6 20.6 -84.6 H8 Z" fill={shade} {...none} />
              <path d="M-15 -87 H2" stroke={light} strokeWidth="2.6" strokeLinecap="round" />
            </g>
            {lid > 0 && <path d="M-20 -82 H20 L19 -76 H-19 Z" fill={INK} opacity={soft(lid, 0, 0.3)} />}
            {/* body with ribs, label, wheel */}
            <path d="M-20.6 -81 H20.6 L16 -8 Q15.6 -3 11 -3 H-11 Q-15.6 -3 -16 -8 Z" fill={fill} {...o} strokeWidth={4} />
            <path d="M11 -79 H18.6 L14.4 -9 Q14 -5 10.6 -5 H6 Q12 -30 11 -79 Z" fill={shade} {...none} />
            <path d="M-15.4 -74 L-12 -12" stroke={light} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M-22 -80 H22" {...o} strokeWidth={6} />
            <path d="M-21 -80 H21" stroke={shade} strokeWidth="2.2" />
            <circle cy="-46" r="12" fill={PAPER} {...d} strokeWidth={2.6} />
            {i === 0 && <path d="M-3 -52 H3 V-49 L4.6 -46 V-39.6 H-4.6 V-46 L-3 -49 Z" fill={YELLOW_D} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />}
            {i === 1 && <path d="M-5.4 -52.4 H3 L6 -49.4 V-39.6 H-5.4 Z M-2.6 -47.4 h5.4 M-2.6 -43.6 h5.4" fill={SKY} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />}
            {i === 2 && <path d="M0 -39 V-46 M0 -45 Q-7.4 -45 -6.6 -52 Q0 -52 0 -45 Q0 -51 6.6 -50 Q7 -44 0 -45" fill={GREEN} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />}
            {i === 3 && <path d="M-5 -49.6 H5 L4 -39.6 H-4 Z M-6.6 -50 H6.6 M-2 -52.4 H2 M-1.6 -47 V-42 M1.6 -47 V-42" fill={GREY} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />}
            <path d="M-9 -22 h18 M-8 -16 h16" stroke={shade} strokeWidth="2.6" strokeLinecap="round" />
            {[-11, 11].map((k) => (
              <g key={k}>
                <circle cx={k} cy="-3.6" r="5" fill={INK} />
                <circle cx={k} cy="-3.6" r="1.8" fill={GREY} />
              </g>
            ))}
          </g>
        );
      })}
      </g>
      {/* the rubbish on its way */}
      <g clipPath="url(#daily-throw)">
      {items.map((item, i) => {
        const at = i * EACH;
        if (c < at || c >= at + FLY) return null;
        const p = soft(c, at, at + FLY);
        const x = 29 + i * 47.4;
        const [px, py] = arc(p, [i < 2 ? x + 62 : x - 62, 46], [x, 118], 30);

        return (
          <g key={i} transform={`translate(${px} ${py}) rotate(${(1 - p) * (i % 2 ? -110 : 110)}) scale(${(0.6 + 0.4 * soft(p, 0, 0.3)) * (1 - 0.7 * soft(p, 0.7, 1))})`} opacity={soft(c, at, at + 12)}>
            {item}
          </g>
        );
      })}
      </g>
      {/* a green tick over the bin that got the right thing */}
      {bins.map((_, i) => {
        const q = reach(c, [i * EACH + 40, i * EACH + 58, i * EACH + 72, i * EACH + 94], [0, 1, 1, 0]);
        return q > 0.02 ? (
          <g key={i} transform={`translate(${29 + i * 47.4} ${82 - q * 6}) scale(${q})`}>
            <circle r="10" fill={GREEN} {...d} />
            <path d="M-4.4 0.3 L-1.2 3.8 L5 -3.8" fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null;
      })}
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
