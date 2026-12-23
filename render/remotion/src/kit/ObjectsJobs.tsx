import { cogPath } from "./ObjectsWork";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, back, beat, d, ease, none, o, reach, settle } from "./objectStyle";

/**
 * Jobs, told by their tools: no people. Each scene is the workplace of one job and the tools do the work themselves
 * (the spanner turns, the pan tosses, the chalk writes). Every loop is continuous, so it runs as long as its scene.
 */
const NAVY = "#16264A";
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const BRICK = "#C8553D";
const BRICK_D = "#9E3C28";
const BRICK_L = "#EE9A85";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const ORANGE = "#F08A3C";
const MINT = "#7ED6A3";

const Ground = () => <path d="M4 186 H196" {...o} />;
const part = (c: number, at: number, len: number) => Math.min(1, Math.max(0, (c - at) / len));
const Spark = ({ x, y, r, p, color = YELLOW }: { x: number; y: number; r: number; p: number; color?: string }) =>
  p <= 0 || p >= 1 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${p * 50})`} opacity={1 - p ** 3}>
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M0 ${-r * (0.25 + p * 0.5)} V${-r * (0.45 + p * (i % 2 ? 0.5 : 0.8))}`} stroke={color} strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 45})`} />
      ))}
    </g>
  );
const Steam = ({ t, x, y, s = 1, from = 8 }: { t: number; x: number; y: number; s?: number; from?: number }) => (
  <>
    {[0, 1, 2].map((i) => {
      const p = ((t + i * 16) % 48) / 48;
      const w = Math.sin(t / 7 + i * 2) * 3;
      return <path key={i} d={`M${x + (i - 1) * 8 * s} ${y - p * 20 * s} q${4 * s + w} ${-5 * s} 0 ${-10 * s} t0 ${-10 * s}`} fill="none" stroke={GREY} strokeWidth={3 * s} strokeLinecap="round" opacity={Math.sin(p * Math.PI) * 0.85 * ease(t, from, from + 16)} />;
    })}
  </>
);
const Tick = ({ x, y, r, p, draw }: { x: number; y: number; r: number; p: number; draw: number }) =>
  p <= 0.02 ? null : (
    <g transform={`translate(${x} ${y}) scale(${(p * r) / 14})`}>
      <circle r="14" fill={GREEN} {...d} />
      <path d="M-8.6 -5 Q-6 -10 -1 -10.6" fill="none" stroke={MINT} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-6 0.5 L-1.5 5.5 L7 -5" fill="none" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
    </g>
  );
/** A safety helmet lying on its brim; origin = middle of the brim. */
const Helmet = ({ fill, shade, light }: { fill: string; shade: string; light: string }) => (
  <g>
    <path d="M-20 -3 Q-21 -26 0 -26 Q21 -26 20 -3 Z" fill={fill} {...o} strokeWidth={4} />
    <path d="M9 -23.6 Q18 -19 18 -5 H9 Q13 -16 9 -23.6 Z" fill={shade} {...none} />
    <path d="M-5 -26 Q-6 -14 -5 -4 M5 -26 Q6 -14 5 -4" fill="none" stroke={shade} strokeWidth="2.4" />
    <path d="M-14 -11 Q-13 -18 -8 -20.6" fill="none" stroke={light} strokeWidth="3" strokeLinecap="round" />
    <path d="M-26 -3 Q0 -9 26 -3 Q27 1 22 1 H-22 Q-27 1 -26 -3 Z" fill={fill} {...o} strokeWidth={4} />
  </g>
);

/**
 * Developer: a desk at work. Code writes itself line by line and scrolls up without end, the keys go down as it types,
 * the mouse glides, the fan of the tower spins, and a green tick pops up each time the tests pass.
 */
const DeveloperObject: Draw = ({ t }) => {
  const typed = Math.max(0, (t - 14) / 10);
  const row = Math.floor(typed);
  const scroll = Math.max(0, typed - 5.4) * 10;
  const tint = [BLUE_L, YELLOW, MINT, "#FF8A8F", PAPER];
  const parts = (n: number) => [11 + ((n * 7) % 12), 16 + ((n * 5) % 17), 9 + ((n * 11) % 15)];
  const up = back(t, 2, 15);
  const pass = beat(t, 66, 100, 46);
  const pop = pass > 0 ? Math.min(back(pass * 46, 0, 9), 1 - reach(pass * 46, [35, 46], [0, 1])) : 0;
  const mouse = Math.sin(t / 17) * 4;
  return (
    <>
      <Ground />
      <g transform={`translate(86 140) scale(${up}) translate(-86 -140)`}>
        <path d="M76 116 H98 L102 138 H72 Z" fill={GREY} {...d} />
        <path d="M76 116 H98 L99 122 H75 Z" fill={STEEL_D} {...none} />
        <rect x="58" y="134" width="58" height="7" rx="3.5" fill={STEEL} {...d} />
        <rect x="14" y="18" width="146" height="100" rx="9" fill={INK} {...o} />
        <rect x="21" y="25" width="132" height="84" rx="3" fill={NAVY} />
        <rect x="21" y="25" width="132" height="12" fill="#24386A" />
        {[RED, YELLOW, GREEN].map((c, i) => <circle key={c} cx={29 + i * 8} cy="31" r="2.5" fill={c} />)}
        <rect x="56" y="27.6" width="38" height="9.4" rx="2" fill={NAVY} />
        <path d="M62 32.4 h22" stroke={BLUE_L} strokeWidth="2.6" strokeLinecap="round" />
        {/* file tree */}
        <rect x="21" y="37" width="25" height="72" fill="#1C2F5A" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} opacity={ease(t, 8 + i * 2, 14 + i * 2)}>
            <rect x={26 + (i % 3 ? 4 : 0)} y={43 + i * 10} width="4" height="4" rx="1" fill={i % 3 ? BLUE_L : YELLOW} />
            <path d={`M${33 + (i % 3 ? 4 : 0)} ${45 + i * 10} h${[9, 5, 6, 8, 4, 6][i]}`} stroke={i === row % 6 ? PAPER : "#5A6E9E"} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
        <clipPath id="job-code">
          <rect x="47" y="38" width="105" height="70" />
        </clipPath>
        <g clipPath="url(#job-code)">
          <g transform={`translate(0 ${-scroll})`}>
            {Array.from({ length: 9 }, (_, k) => row - 8 + k).filter((n) => n >= 0).map((n) => {
              const p = Math.min(1, typed - n);
              const indent = [0, 7, 14, 14, 7, 0][n % 6];
              const y = 46 + n * 10;
              const all = parts(n);
              const total = all.reduce((v, w) => v + w, 0);
              let x = 60 + indent;
              let left = p * total;
              return (
                <g key={n} strokeLinecap="round" strokeWidth="4">
                  {n === row && <rect x="47" y={y - 5} width="106" height="10" fill="#24386A" />}
                  <path d={`M52 ${y} h2`} stroke="#5A6E9E" strokeWidth="2.6" />
                  {all.map((w, i) => {
                    const len = Math.min(w, Math.max(0, left));
                    left -= w;
                    const from = x;
                    x += w + 6;
                    return len > 0.3 ? <path key={i} d={`M${from} ${y} h${len}`} stroke={tint[(n * 3 + i) % 5]} /> : null;
                  })}
                  {n === row && t % 14 < 9 && <path d={`M${Math.min(149, 64 + indent + p * (total + 12))} ${y - 3.4} v6.8`} stroke={PAPER} strokeWidth="2.4" />}
                </g>
              );
            })}
          </g>
        </g>
        <path d="M30 104 L62 38 h16 L46 104 Z" fill={PAPER} opacity="0.05" />
        <circle cx="87" cy="113.6" r="1.8" fill={MINT} />
      </g>
      <Tick x={152} y={26} r={17} p={pop} draw={ease(pass * 46, 5, 14)} />
      {/* tower with a turning fan */}
      <g transform={`translate(0 ${(1 - back(t, 6, 18)) * 60})`} opacity={ease(t, 6, 10)}>
        <rect x="164" y="76" width="31" height="76" rx="4" fill="#3A3F4B" {...o} strokeWidth={4} />
        <circle cx="179.5" cy="97" r="11.5" fill={INK} stroke={BLUE_L} strokeWidth="2" />
        <g transform={`rotate(${t * 19} 179.5 97)`}>
          {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M179.5 97 Q183 91 180 87.4 Q176.4 89 179.5 97 Z" fill={BLUE_L} transform={`rotate(${a} 179.5 97)`} />)}
        </g>
        <path d="M170 117 H189 M170 123 H189" stroke={STEEL_D} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="173" cy="141" r="3" fill={t % 20 < 12 ? MINT : GREEN_D} />
        <circle cx="186" cy="141" r="3.6" fill={PAPER} stroke={INK} strokeWidth="1.4" />
      </g>
      {/* desk */}
      <path d="M14 162 V185 M186 162 V185" {...o} strokeWidth={8} />
      <path d="M14 163 V184 M186 163 V184" stroke={GREY} strokeWidth="3" />
      <path d="M20 163 H180 V178 H20 Z" fill={WOOD_D} {...d} />
      <path d="M30 170 H120" stroke={WOOD} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <rect x="4" y="151" width="192" height="12" rx="3" fill={WOOD} {...o} strokeWidth={4} />
      <path d="M8 159 H192" stroke={WOOD_D} strokeWidth="3" />
      {/* keyboard: every key has its own beat */}
      <g opacity={ease(t, 8, 13)}>
        <path d="M34 153 L40 137 H126 L132 153 Z" fill={PAPER_D} {...o} strokeWidth={4} />
        {[0, 1, 2].map((r) =>
          Array.from({ length: 10 }, (_, k) => {
            const isDown = t > 14 && (Math.floor(t / 3) * 7 + 3) % 30 === r * 10 + k;
            return <rect key={`${r}${k}`} x={44 + k * 8 - r * 1.2} y={139.6 + r * 4.2 + (isDown ? 1 : 0)} width="6.2" height="3" rx="0.9" fill={isDown ? YELLOW : PAPER} stroke={INK} strokeWidth="0.9" />;
          }),
        )}
        <path d={`M${146 + mouse} 153 v-4 q0 -8 7 -8 q7 0 7 8 v4 Z`} fill={PAPER} {...d} />
        <path d={`M${153 + mouse} 142 v4`} {...d} strokeWidth={2} />
      </g>
      <Steam t={t} x={18} y={126} s={0.7} />
      <path d="M10 132 H27 V147 Q27 151 23 151 H14 Q10 151 10 147 Z M10 136 Q3 136 3 141 Q3 146 10 146" fill={YELLOW} {...d} />
      <path d="M22.4 135 V147" stroke={YELLOW_D} strokeWidth="3.4" strokeLinecap="round" />
    </>
  );
};

/**
 * Nurse: a big heart is listened to. It gives a real double beat (lub-dub) that sends rings out, a pulse line runs
 * over it, the stethoscope lifts, lands again on the beat, and drops fall in the drip beside it.
 */
const NurseObject: Draw = ({ t }) => {
  const c = (t - 24) % 34;
  const bump = (at: number, len: number) => (t < 24 ? 0 : Math.sin(part(c, at, len) * Math.PI));
  const lub = bump(0, 9) + bump(10, 8) * 0.6;
  const grow = back(t, 4, 18);
  const press = reach(t, [14, 28], [0, 1]);
  const drum: [number, number] = [152 - press * 32 + Math.sin(t / 13) * 0.8, 160 - press * 32 + lub * 0.8];
  const HEART = "M0 36 C-50 6 -44 -34 -18 -34 C-7 -34 -1 -26 0 -20 C1 -26 7 -34 18 -34 C44 -34 50 6 0 36 Z";
  const drip = ((t - 10) % 30) / 30;
  return (
    <>
      <Ground />
      {/* drip stand */}
      <g transform={`translate(0 ${(1 - back(t, 2, 14)) * 50})`} opacity={ease(t, 2, 7)}>
        <path d="M24 184 V14 M12 14 H36 M12 14 v6 M36 14 v6" fill="none" {...o} strokeWidth={6} />
        <path d="M24 182 V15" stroke={STEEL} strokeWidth="2.4" />
        <path d="M10 184 H38" {...o} strokeWidth={7} />
        <g transform={`rotate(${Math.sin(t / 15) * 2.4} 24 20)`}>
          <path d="M12 24 H36 V60 Q36 70 24 72 Q12 70 12 60 Z" fill={SKY} {...o} strokeWidth={4} />
          <path d={`M14 ${40 + Math.sin(t / 9)} Q19 ${38 - Math.sin(t / 9)} 24 40 T34 40 V60 Q34 68 24 70 Q14 68 14 60 Z`} fill={BLUE_L} />
          <path d="M16.6 28 V52" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M28 46 h5 M28 52 h5 M28 58 h4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M20 72 H28 V88 Q28 92 24 92 Q20 92 20 88 Z" fill={PAPER} {...d} strokeWidth={2.6} />
          <path d={`M24 ${75 + drip * 11} q2.4 4 0 5 q-2.4 -1 0 -5 Z`} fill={BLUE} opacity={drip < 0.9 ? 1 : 0} />
          <path d="M21.6 88 h4.8" stroke={BLUE_L} strokeWidth="3" />
        </g>
        <path d={`M24 92 C24 120 ${44 + Math.sin(t / 14) * 2} 120 44 146 S30 168 46 178`} fill="none" {...o} strokeWidth={5} />
        <path d={`M24 92 C24 120 ${44 + Math.sin(t / 14) * 2} 120 44 146 S30 168 46 178`} fill="none" stroke={SKY} strokeWidth="1.8" />
      </g>
      {/* heart */}
      <g transform={`translate(110 86) scale(${grow * 1.42})`}>
        {t >= 24 && [0, 7].map((lag) => {
          const p = part(c, lag, 25);
          return p > 0 && p < 1 ? <path key={lag} d={HEART} fill="none" stroke={RED} strokeWidth={2.6 / (1 + p * 0.4)} opacity={(1 - p) * 0.6} transform={`scale(${1.05 + p * 0.24})`} /> : null;
        })}
        <g transform={`scale(${1 + lub * 0.065})`}>
          <path d={HEART} fill={RED} {...o} strokeWidth={3.8} />
          <path d="M18 -32 C41 -32 46 5 1 33.6 C24 10 32 -14 18 -32 Z" fill={RED_D} {...none} />
          <path d="M-33 -10 Q-33 -25 -20 -27" fill="none" stroke="#FF8A8F" strokeWidth="5.4" strokeLinecap="round" />
          <circle cx="-31" cy="-1" r="2.4" fill="#FF8A8F" />
          <clipPath id="job-heart"><path d={HEART} /></clipPath>
          <g clipPath="url(#job-heart)">
            <path d="M-46 -2 H-20 L-14 -11 L-6 13 L3 -22 L10 7 L14 -2 H46" fill="none" stroke={PAPER} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="0.55 0.6" strokeDashoffset={0.55 - (((t - 24) / 34) % 1.15)} opacity={t > 24 ? 1 : 0} />
          </g>
        </g>
      </g>
      {/* stethoscope: ear pieces, binaural, tube, drum */}
      <g fill="none" strokeLinecap="round" opacity={ease(t, 8, 13)}>
        {[[9, INK], [4, BLUE]].map(([w, color]) => (
          <path key={w} d={`M192 40 C197 62 186 78 178 92 M164 40 C159 62 170 78 178 92 M178 92 C182 122 ${192 + Math.sin(t / 12) * 2} 152 172 166 C150 180 ${drum[0] + 26} ${drum[1] + 34} ${drum[0] + 9} ${drum[1] + 11}`} stroke={color as string} strokeWidth={w as number} />
        ))}
        <path d="M170 74 Q178 84 186 74" {...d} strokeWidth={3.4} />
        {[164, 192].map((x) => <circle key={x} cx={x} cy="37" r="4.6" fill={GREY} {...d} />)}
      </g>
      <g transform={`translate(${drum[0]} ${drum[1]}) rotate(-38) scale(${1 - lub * 0.04})`} opacity={ease(t, 8, 13)}>
        <path d="M-5 10 V18 H5 V10 Z" fill={GREY} {...d} />
        <circle r="13.6" fill={STEEL} {...o} strokeWidth={4} />
        <circle r="8" fill={PAPER} stroke={INK} strokeWidth="2" />
        <path d="M-9.6 -4 Q-7 -9 -2 -10" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* pills and a thermometer on the ground */}
      <g transform={`translate(0 ${(1 - back(t, 16, 27)) * -20})`} opacity={ease(t, 16, 20)}>
        <g transform="rotate(-14 84 174)">
          <rect x="64" y="169" width="40" height="11" rx="5.5" fill={PAPER} {...d} />
          <path d={`M71 174.5 h${8 + ease(t, 28, 60) * 16}`} stroke={RED} strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="69" cy="174.5" r="4" fill={RED} />
          <path d="M80 170.4 v2.6 M86 170.4 v2.6 M92 170.4 v2.6" stroke={INK} strokeWidth="1.3" />
        </g>
        {[[122, 178, YELLOW, 18], [142, 179, BLUE_L, -24]].map(([x, y, fill, a]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${(a as number) + settle(t, 26, 24, 14, 0.6)})`}>
            <rect x="-10" y="-5" width="20" height="10" rx="5" fill={PAPER} {...d} />
            <path d="M0 -4 H-5 a4 4 0 0 0 0 8 H0 Z" fill={fill as string} />
            <path d="M0 -5 V5" stroke={INK} strokeWidth="1.8" />
          </g>
        ))}
      </g>
    </>
  );
};

/**
 * Chef: a kitchen range at full tilt. The pan dips and flicks on its own, vegetables fly, tumble and land in it, the
 * flames lick, the pot boils until its lid rattles, and the ladles swing under the hood that draws the steam in.
 */
const ChefObject: Draw = ({ t }) => {
  const LOOP = 46;
  const c = t < 18 ? 0 : (t - 18) % LOOP;
  const dip = reach(c, [0, 8, 14, 22, 30, 36, 42], [0, 5, -9, 0, 0, 4, 0]);
  const angle = reach(c, [0, 8, 14, 22, 30, 36, 42], [0, 5, -12, 0, 0, 3, 0]);
  const veg: [string, string][] = [
    [RED, "M-7 0 A7 7 0 0 1 7 0 L5 4 A6 6 0 0 1 -5 4 Z"],
    [GREEN, "M-6 -5 H6 V5 H-6 Z"],
    [YELLOW, "M0 -7 L7 5 H-7 Z"],
    [ORANGE, "M-6 0 A6 6 0 1 1 6 0 A6 6 0 1 1 -6 0 Z"],
    [GREEN, "M-7 3 Q-7 -6 0 -6 Q7 -6 7 3 Z"],
    [RED, "M-5 -6 H5 V6 H-5 Z"],
    [ORANGE, "M-7 -2 L6 -5 L7 2 L-5 5 Z"],
  ];
  const rattle = Math.sin(t * 1.3) * Math.max(0, Math.sin(t / 8)) * 3.4 * ease(t, 20, 36);
  return (
    <>
      {/* hood with its lamp, rail and swinging tools */}
      <g transform={`translate(0 ${(1 - back(t, 0, 13)) * -40})`}>
        <path d="M82 -2 H118 V14 L158 34 H42 L82 14 Z" fill={STEEL} {...o} />
        <path d="M108 0 H116 V15.6 L150 32 H126 Q112 22 108 14 Z" fill={STEEL_D} {...none} />
        <rect x="36" y="32" width="128" height="9" rx="3" fill={GREY} {...o} strokeWidth={4} />
        <path d="M50 30 L84 14.6" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
        {[[52, 0], [66, 1], [80, 2]].map(([x, k]) => (
          <g key={x} transform={`rotate(${Math.sin(t / 11 + k * 0.9) * 5 + settle(t, 10 + k * 2, 40, 20, 0.35)} ${x} 43)`}>
            <path d={`M${x} 43 V62`} {...o} strokeWidth={5} />
            <path d={`M${x} 44 V62`} stroke={STEEL} strokeWidth="1.8" />
            {k === 0 && <path d={`M${x - 7} 62 H${x + 7} Q${x + 7} 73 ${x} 73 Q${x - 7} 73 ${x - 7} 62 Z`} fill={STEEL} {...d} />}
            {k === 1 && <path d={`M${x - 5} 61 H${x + 5} L${x + 6} 76 H${x - 6} Z M${x - 2} 65 V73 M${x + 2} 65 V73`} fill={STEEL} {...d} strokeWidth={2.4} />}
            {k === 2 && <path d={`M${x} 60 Q${x - 9} 66 ${x} 78 Q${x + 9} 66 ${x} 60 M${x} 60 V78`} fill="none" {...d} strokeWidth={2.4} />}
          </g>
        ))}
      </g>
      {/* pot */}
      <Steam t={t} x={44} y={104} s={1} from={14} />
      <g opacity={ease(t, 4, 9)}>
        <g transform={`translate(0 ${-Math.abs(rattle)}) rotate(${rattle * 1.3} 44 112)`}>
          <path d="M14 113 Q15 101 44 101 Q73 101 74 113 Z" fill={STEEL} {...o} strokeWidth={4} />
          <path d="M24 108 Q30 104 40 104" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="44" cy="97" r="4.8" fill={RED} {...d} />
        </g>
        <path d="M16 114 H72 V141 Q72 149 64 149 H24 Q16 149 16 141 Z" fill={BLUE} {...o} strokeWidth={4} />
        <path d="M60 116 H70 V141 Q70 147 64 147 H55 Q60 138 60 116 Z" fill={BLUE_D} {...none} />
        <path d="M23 121 V138" stroke={BLUE_L} strokeWidth="4" strokeLinecap="round" />
        <path d="M15 123 H7 V131 H15 M73 123 H81 V131 H73" fill="none" {...d} strokeWidth={4} />
      </g>
      {/* range: rails, knobs, oven window with a roast */}
      <rect x="5" y="153" width="190" height="33" rx="4" fill={STEEL} {...o} strokeWidth={4} />
      <path d="M8 180 H192" stroke={STEEL_D} strokeWidth="6" />
      <path d="M8 157 H130" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
      {[24, 48, 146, 170].map((x, i) => (
        <g key={x} transform={`translate(${x} 168) rotate(${i === 1 || i === 2 ? 60 * ease(t, 8, 14) : -20 + Math.sin(t / 20) * 5})`}>
          <circle r="7" fill={INK} />
          <path d="M0 0 V-5.6" stroke={YELLOW} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}
      <rect x="70" y="161" width="58" height="17" rx="3" fill="#4A1C0E" {...d} />
      <path d={`M76 175 q3 ${-8 - Math.sin(t * 0.5) * 2} 6 0 q3 ${-10 - Math.sin(t * 0.6) * 2} 6 0 M104 175 q3 ${-9 - Math.sin(t * 0.55) * 2} 6 0 q3 ${-7 - Math.sin(t * 0.45) * 2} 6 0`} fill={ORANGE} stroke={YELLOW} strokeWidth="1.4" />
      <path d="M12 152 H76 M104 152 H184" {...o} strokeWidth={6} />
      {/* flames */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const h = (11 + Math.sin(t * 0.7 + i * 1.9) * 3.8 + Math.sin(t * 0.37 + i) * 2) * ease(t, 10, 18);
        const x = 119 + i * 10;
        return (
          <g key={i}>
            <path d={`M${x - 5.6} 151 Q${x - 7} ${151 - h * 0.6} ${x + Math.sin(t * 0.4 + i) * 2} ${151 - h * 1.35} Q${x + 7} ${151 - h * 0.6} ${x + 5.6} 151 Z`} fill={ORANGE} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <path d={`M${x - 2.6} 151 Q${x - 3} ${151 - h * 0.4} ${x} ${151 - h * 0.7} Q${x + 3} ${151 - h * 0.4} ${x + 2.6} 151 Z`} fill={YELLOW} />
          </g>
        );
      })}
      {veg.map(([fill, path], i) => {
        const p = part(c, 12 + i * 0.8, 21 + (i % 3) * 2.5);
        const h = 4 * p * (1 - p) * (62 + ((i * 13) % 22));
        const x = 122 + i * 7.4 + Math.sin(p * Math.PI) * (i - 3) * 3;
        return (
          <g key={i} transform={`translate(${x} ${128 + dip - (i % 2) * 3 - h}) rotate(${p * 360 * (i % 2 ? 1 : -1) + i * 40})`} opacity={ease(t, 10 + i, 14 + i)}>
            <path d={path} fill={fill} {...d} strokeWidth={2.6} />
          </g>
        );
      })}
      <g transform={`translate(0 ${dip}) rotate(${angle} 190 134)`} opacity={ease(t, 6, 11)}>
        <path d="M176 130 L198 122" {...o} strokeWidth={10} />
        <path d="M177 130 L197 122.6" stroke={WOOD} strokeWidth="4" strokeLinecap="round" />
        <path d="M108 128 H180 L171 145 H117 Z" fill="#3A3F4B" {...o} strokeWidth={4} />
        <path d="M168 130 H177 L169.6 143 H160 Z" fill={INK} {...none} />
        <path d="M120 137 H146" stroke={GREY} strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  );
};

/**
 * Electrician: an open fuse box. The screwdriver turns the last screw with sparks at its tip, the breakers flip up one
 * after another, current runs along the cables, and the lamp on top lights with rays that keep breathing.
 */
const ElectricianObject: Draw = ({ t }) => {
  const ON = 54;
  const isOn = t >= ON;
  const work = reach(t, [10, 24], [0, 1]);
  const isTurning = t > 22;
  const turn = isTurning ? Math.sin(t / 3.4) * 40 : 0;
  const glow = isOn ? 0.75 : t > ON - 8 && t % 4 < 2 ? 0.5 : 0;
  return (
    <>
      <Ground />
      {/* lamp and its cable */}
      <path d="M108 52 V42" {...o} strokeWidth={10} />
      <path d="M108 52 V42" stroke={GREY} strokeWidth="3.6" />
      <g transform={`translate(108 24) scale(${back(t, 8, 20) * 0.98})`}>
        {isOn && Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M0 ${-25 - (i % 2) * 2} V${-29 - (i % 2) * 2 - Math.sin(t / 7 + i) * 1.8}`} stroke={YELLOW} strokeWidth="4.4" strokeLinecap="round" transform={`rotate(${(i - 4) * 29}) scale(${ease(t, ON, ON + 8)})`} />
        ))}
        <path d="M-8 13 Q-9 7 -14 2 Q-20 -8 -13 -16 Q-6 -22 0 -21 Q6 -22 13 -16 Q20 -8 14 2 Q9 7 8 13 Z" fill={glow > 0 ? YELLOW : PAPER} {...o} strokeWidth={4} />
        <path d="M8 -17.5 Q18 -9 12 1 Q8 6 6.5 11 H2 Q10 -4 8 -17.5 Z" fill={glow > 0 ? YELLOW_D : PAPER_D} {...none} />
        <path d="M-4 12 L-6 -3 L-2 1 L0 -4 L2 1 L6 -3 L4 12" fill="none" stroke={glow > 0 ? PAPER : INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M-10.5 -8 Q-10 -14 -5 -16" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
        <rect x="-8" y="13" width="16" height="9" rx="2" fill={STEEL} {...d} />
      </g>
      {/* box, open door on the right */}
      <g transform={`translate(108 116) scale(${back(t, 2, 15)}) translate(-108 -116)`}>
        <path d="M160 54 L191 64 V178 L160 182 Z" fill={STEEL} {...o} strokeWidth={4} />
        <path d="M167 66 L184 71 V120 L167 122 Z" fill={PAPER} {...d} strokeWidth={2.4} />
        <path d="M171 78 l9 2 M171 87 l9 1.6 M171 96 l9 1 M171 105 l6 0.6" stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M176 134 L170 148 H176 L172 160 L184 143 H177 L181 133 Z" fill={YELLOW} {...d} strokeWidth={2.4} />
        <rect x="54" y="52" width="108" height="132" rx="6" fill={STEEL} {...o} />
        <path d="M57.6 60 V176" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
        <rect x="63" y="61" width="90" height="114" rx="3" fill={NAVY} {...d} />
        {/* terminal strip: three wires, the first screw being turned */}
        {[["M76 124 Q70 104 78 86", ORANGE], ["M108 124 Q102 104 108 86", BLUE_L], ["M138 124 Q146 104 138 86", GREEN]].map(([path, color], i) => (
          <g key={path}>
            <path d={path} fill="none" stroke={INK} strokeWidth="8" />
            <path d={path} fill="none" stroke={color} strokeWidth="4" />
            {t > ON + i * 4 && <path d={path} fill="none" stroke={YELLOW_L} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 9" strokeDashoffset={t * 1.4} />}
          </g>
        ))}
        <rect x="68" y="71" width="80" height="19" rx="3" fill={GREY} {...d} />
        {[78, 108, 138].map((x) => (
          <g key={x} transform={`translate(${x} 80.5) rotate(${x === 78 ? turn : 30})`}>
            <circle r="6" fill={PAPER} stroke={INK} strokeWidth="1.8" />
            <path d="M-3.8 0 H3.8" stroke={INK} strokeWidth="2.2" />
          </g>
        ))}
        {/* breakers */}
        <path d="M66 124 H150" stroke={YELLOW_D} strokeWidth="3.4" strokeDasharray="7 4" strokeDashoffset={isOn ? -t * 0.9 : 0} />
        {[0, 1, 2, 3].map((i) => {
          const up = back(t, 26 + i * 7, 33 + i * 7);
          const kick = Math.sin(part(t, 26 + i * 7, 9) * Math.PI) * -1.6;
          return (
            <g key={i} transform={`translate(${77.6 + i * 20.4} ${149 + kick})`}>
              <rect x="-8" y="-19" width="16" height="38" rx="2.6" fill={PAPER} {...d} strokeWidth={2.6} />
              <path d="M4 -17 H6.6 V17 H4 Z" fill={PAPER_D} />
              <rect x="-4.4" y={3 - up * 15} width="8.8" height="11" rx="2" fill={up > 0.5 ? GREEN : RED} stroke={INK} strokeWidth="1.9" />
              <circle cx="-3.4" cy="-14.6" r="1.4" fill={up > 0.5 ? MINT : "#5C1216"} />
            </g>
          );
        })}
      </g>
      {/* screwdriver, working on its own: drawn along its axis, tip at the origin */}
      <g transform={`translate(${78 - (1 - work) * 40} ${80 + (1 - work) * 30 + (isTurning ? Math.sin(t / 3.4) * 0.7 : 0)}) rotate(${128 - (1 - work) * 40})`} opacity={ease(t, 9, 14)}>
        <path d="M0 0 H34" {...o} strokeWidth={8} />
        <path d="M1 0 H34" stroke={STEEL} strokeWidth="3" strokeLinecap="round" />
        <path d="M32 -9 H40 Q44 -11 50 -11 H70 Q78 -11 78 0 Q78 11 70 11 H50 Q44 11 40 9 H32 Z" fill={RED} {...o} strokeWidth={4} />
        {[-6, -2, 2, 6].map((k) => {
          const y = ((k + turn / 7 + 80) % 16) - 8;
          return <path key={k} d={`M46 ${y} H72`} stroke={y > 3 ? "#7E0F14" : RED_D} strokeWidth="2.4" strokeLinecap="round" opacity={Math.abs(y) < 8 ? 1 : 0} />;
        })}
        <path d="M50 -7.4 H68" stroke="#FF8A8F" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <Spark x={78} y={80} r={20} p={isTurning ? ((t - 22) % 16) / 16 : 0} />
      <Spark x={78} y={80} r={14} p={isTurning ? ((t - 15) % 16) / 16 : 0} color={PAPER} />
      <g transform={`translate(28 ${184 - (1 - back(t, 14, 26)) * 60}) rotate(${settle(t, 24, 24, 9, 0.5)})`} opacity={ease(t, 14, 18)}>
        <Helmet fill={YELLOW} shade={YELLOW_D} light={YELLOW_L} />
      </g>
    </>
  );
};

/**
 * Engineer: a spanner turns a big gear in even strokes; every stroke drives the small gears round the other way. Behind
 * them the blueprint draws itself: outline, centre lines and dimension arrows, with the pencil following the line.
 */
const EngineerObject: Draw = ({ t }) => {
  const G: [number, number] = [92, 88];
  const LOOP = 44;
  const s0 = Math.max(0, t - 24);
  const c = s0 % LOOP;
  const push = reach(c, [0, 26], [0, 1]);
  const pull = reach(c, [28, LOOP], [0, 1]);
  const gear = (Math.floor(s0 / LOOP) + push) * 40;
  const spanner = 128 - (push - pull) * 40;
  const draw = (a: number, b: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - ease(t, a, b), opacity: t > a ? 1 : 0 });
  const line = ease(t, 8, 28);
  const pen: [number, number] = [G[0] + Math.cos(line * Math.PI * 2) * 62, G[1] + Math.sin(line * Math.PI * 2) * 62];
  const small = (x: number, y: number, teeth: number, r: number, fill: string, shade: string, at: number, offset: number) => (
    <g transform={`translate(${x} ${y}) scale(${back(t, at, at + 12)}) rotate(${-gear * (16 / teeth) + offset})`}>
      <path d={cogPath(teeth, r)} fill={fill} {...o} strokeWidth={4} />
      <circle r={r * 0.62} fill={shade} {...none} />
      <circle r={r * 0.32} fill={PAPER} {...d} />
      {[0, 120, 240].map((a) => <circle key={a} cy={-r * 0.62} r="2" fill={INK} transform={`rotate(${a})`} />)}
    </g>
  );
  return (
    <>
      <Ground />
      <g transform={`translate(0 ${(1 - back(t, 0, 13)) * -24})`} opacity={ease(t, 0, 5)}>
        <rect x="8" y="8" width="184" height="162" rx="4" fill={BLUE_D} {...o} />
        <rect x="15" y="15" width="170" height="148" fill="none" stroke={BLUE_L} strokeWidth="1.6" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${32 + i * 16} 15 V163`} stroke={BLUE_L} strokeWidth="0.8" opacity="0.4" />)}
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M15 ${32 + i * 17} H185`} stroke={BLUE_L} strokeWidth="0.8" opacity="0.4" />)}
        <circle cx={G[0]} cy={G[1]} r="62" fill="none" stroke={PAPER} strokeWidth="1.8" {...draw(8, 28)} />
        <path d={`M${G[0]} 18 V160 M18 ${G[1]} H170`} stroke={PAPER} strokeWidth="1.3" {...draw(14, 28)} />
        <path d="M32 24 H152 M32 24 l6 -3 M32 24 l6 3 M152 24 l-6 -3 M152 24 l-6 3" fill="none" stroke={PAPER} strokeWidth="1.8" {...draw(20, 34)} />
        <path d="M156 34 h22 M156 41 h15 M156 48 h19" stroke={SKY} strokeWidth="2.6" strokeLinecap="round" {...draw(26, 36)} />
        {[[14, 14], [186, 14], [14, 164], [186, 164]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={RED} {...d} strokeWidth={2} />)}
      </g>
      {line > 0 && line < 0.995 && (
        <g transform={`translate(${pen[0]} ${pen[1]}) rotate(28)`}>
          <path d="M-4 -40 H4 V-10 L0 0 L-4 -10 Z" fill={YELLOW} {...d} strokeWidth={2.6} />
          <path d="M-4 -10 L0 0 L4 -10 Z" fill="#F4D6AE" {...d} strokeWidth={2.2} />
          <path d="M-4 -40 H4 V-35 H-4 Z" fill="#FF8A8F" stroke={INK} strokeWidth="2" />
        </g>
      )}
      {small(159, 125, 10, 25, YELLOW, YELLOW_D, 14, 6)}
      {small(155, 74, 8, 16, RED, RED_D, 18, 14)}
      {/* big gear */}
      <g transform={`translate(${G[0]} ${G[1]}) scale(${back(t, 8, 22)}) rotate(${gear})`}>
        <path d={cogPath(16, 46)} fill={STEEL} {...o} />
        <circle r="37" fill={GREY} {...d} />
        <circle r="37" fill="none" stroke={STEEL_D} strokeWidth="2" strokeDasharray="2 5" />
        {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M-7 -14 L-12 -30 Q0 -37 12 -30 L7 -14 Z" fill={BLUE_D} {...d} strokeWidth={2.4} transform={`rotate(${a})`} />)}
        {[36, 108, 180, 252, 324].map((a) => <circle key={a} cy="-31" r="2.2" fill={INK} transform={`rotate(${a})`} />)}
        <circle r="15" fill={STEEL} {...d} />
      </g>
      <path d={`M${G[0] - 33} ${G[1] - 26} Q${G[0] - 24} ${G[1] - 38} ${G[0] - 11} ${G[1] - 41}`} fill="none" stroke={PAPER} strokeWidth="3.6" strokeLinecap="round" opacity={ease(t, 18, 24) * 0.85} />
      {/* spanner */}
      <g transform={`translate(${G[0]} ${G[1]}) rotate(${spanner})`} opacity={ease(t, 16, 22)}>
        <path d="M16 -7 H82 Q92 -9 92 0 Q92 9 82 7 H16 Z" fill={PAPER_D} {...o} strokeWidth={4} />
        <path d="M18 -17 Q5 -22 -6 -16 L4 -9 V9 L-6 16 Q5 22 18 17 Q26 11 26 0 Q26 -11 18 -17 Z" fill={PAPER_D} {...o} strokeWidth={4} />
        <path d="M30 2.4 H82" stroke={STEEL_D} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M30 -2.6 H76" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="84" cy="0" r="3" fill={BLUE_D} stroke={INK} strokeWidth="1.8" />
      </g>
      <g transform={`translate(${G[0]} ${G[1]}) rotate(${gear})`} opacity={ease(t, 14, 20)}>
        <path d="M0 -12 L10.4 -6 V6 L0 12 L-10.4 6 V-6 Z" fill={RED} {...d} />
        <path d="M0 -12 L10.4 -6 V6 L0 12 Z" fill={RED_D} {...none} />
        <circle r="3.6" fill={INK} />
      </g>
      <g transform={`translate(166 ${184 - (1 - back(t, 26, 38)) * 50}) rotate(${settle(t, 36, 24, 8, 0.5)}) scale(0.92)`} opacity={ease(t, 26, 30)}>
        <Helmet fill={PAPER} shade={PAPER_D} light={SKY} />
      </g>
    </>
  );
};

/**
 * Builder: a wall goes up. Bricks swing down on the crane hook one by one and settle on fresh mortar, the trowel spreads
 * the next bed ahead of them, and when the wall stands the spirit level lands on it and its bubble finds the middle.
 */
const BuilderObject: Draw = ({ t }) => {
  const FIRST = 14;
  const EVERY = 6;
  const bricks: { x: number; y: number; w: number; n: number }[] = [];
  [0, 1, 2, 3].forEach((r) => {
    const slots = r % 2 ? [[44, 18], [63, 38], [102, 38], [141, 38]] : [[44, 38], [83, 38], [122, 38], [161, 18]];
    slots.forEach(([x, w]) => bricks.push({ x, y: 168 - r * 19, w, n: bricks.length }));
  });
  const DONE = FIRST + bricks.length * EVERY;
  const f = Math.min(bricks.length - 1, Math.max(0, (t - FIRST) / EVERY));
  const cur = bricks[Math.floor(f)];
  const next = bricks[Math.min(bricks.length - 1, Math.floor(f) + 1)];
  const go = reach(f % 1, [0.2, 1], [0, 1]);
  const top = 168 - 3 * 19 - 3;
  const isDone = t > DONE + 6;
  const rest = reach(t, [DONE + 4, DONE + 24], [0, 1]);
  const tx = (cur.x + cur.w / 2 + (next.x + next.w / 2 - cur.x - cur.w / 2) * go) * (1 - rest) + 26 * rest;
  const ty = (cur.y - 6 + (next.y - cur.y) * go - Math.sin(go * Math.PI) * 9) * (1 - rest) + 150 * rest;
  const level = back(t, DONE + 12, DONE + 32);
  const bubble = settle(t, DONE + 28, 70, 13, 0.24);
  const hook = Math.sin(t / 9) * 3;
  return (
    <>
      {/* crane jib, rope and hook, carrying the next brick */}
      <g transform={`translate(0 ${(1 - back(t, 0, 13)) * -50})`}>
        <path d="M4 14 H196 M4 24 H196" {...o} strokeWidth={5.4} />
        <path d="M4 14 H196 M4 24 H196" stroke={YELLOW} strokeWidth="2.2" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${8 + i * 16} 24 L${16 + i * 16} 14 L${24 + i * 16} 24`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />)}
        <g transform={`translate(${tx * (1 - rest) + 118 * rest} 0)`}>
          <rect x="-13" y="20" width="26" height="10" rx="3" fill={RED} {...d} />
          <circle cx="-7" cy="31" r="3" fill={INK} />
          <circle cx="7" cy="31" r="3" fill={INK} />
          <g transform={`rotate(${hook} 0 31)`}>
            <path d={`M-3 31 V${50 + Math.sin(go * Math.PI) * 4} M3 31 V${50 + Math.sin(go * Math.PI) * 4}`} stroke={INK} strokeWidth="1.8" />
            <g transform={`translate(0 ${50 + Math.sin(go * Math.PI) * 4})`}>
              <rect x="-6" y="0" width="12" height="9" rx="2" fill={YELLOW} {...d} strokeWidth={2.6} />
              <path d="M0 9 V13 Q8 14 6 20 Q2 26 -5 21" fill="none" {...o} strokeWidth={4} />
              {!isDone && t > 8 && (
                <g transform="translate(0 25)">
                  <path d="M-12 7 L0 -4 L12 7" fill="none" {...d} strokeWidth={2} />
                  <rect x="-15" y="6" width="30" height="13" rx="1.6" fill={BRICK} {...d} />
                  <path d="M-11 9.4 h12" stroke={BRICK_L} strokeWidth="2" strokeLinecap="round" />
                </g>
              )}
            </g>
          </g>
        </g>
      </g>
      <Ground />
      {/* wall */}
      {bricks.map(({ x, y, w, n }) => {
        const at = FIRST + n * EVERY;
        if (t < at) return null;
        const p = back(t, at, at + 10);
        const puff = part(t, at + 6, 13);
        return (
          <g key={n}>
            <path d={`M${x - 0.6} ${y + 16} h${w + 1}`} stroke={PAPER_D} strokeWidth="5.4" opacity={ease(t, at - 2, at + 3)} />
            <g transform={`translate(0 ${(1 - p) * -38}) rotate(${(1 - p) * (n % 2 ? 11 : -11)} ${x + w / 2} ${y})`} opacity={Math.min(1, p * 4)}>
              <rect x={x} y={y - 1} width={w} height="15.4" rx="1.8" fill={n % 5 === 1 ? "#D9694F" : n % 5 === 3 ? "#B94A34" : BRICK} {...d} strokeWidth={3.2} />
              <path d={`M${x + 2.4} ${y + 11.4} h${w - 4.8}`} stroke={BRICK_D} strokeWidth="3.4" />
              <path d={`M${x + 5} ${y + 2.8} h${w * 0.4}`} stroke={BRICK_L} strokeWidth="2.2" strokeLinecap="round" />
              {w > 20 && <path d={`M${x + w * 0.6} ${y + 5.4} h2.6 M${x + w * 0.76} ${y + 7.4} h2 M${x + w * 0.3} ${y + 7.6} h1.6`} stroke={BRICK_D} strokeWidth="1.8" strokeLinecap="round" />}
            </g>
            {puff > 0 && puff < 1 && [-1, 1].map((s) => <circle key={s} cx={x + w / 2 + s * (w / 2 + puff * 9)} cy={y + 12 - puff * 5} r={4 * (1 - puff)} fill={PAPER_D} stroke={INK} strokeWidth="1.3" />)}
          </g>
        );
      })}
      {/* bucket of mortar and the trowel that ends up in it */}
      <g opacity={ease(t, 3, 9)}>
        <path d="M7 156 Q23 132 39 156" fill="none" {...d} />
        <path d="M11 157 Q17 148 23 153 Q30 148 35 157 Z" fill={PAPER_D} {...d} strokeWidth={2.6} />
      </g>
      <g transform={`translate(${tx} ${ty}) rotate(${-16 + Math.sin(t / 2.4) * 5 * (1 - rest) + rest * 74})`} opacity={ease(t, 8, 13)}>
        <path d="M-20 2 L2 -6 L6 4 L-16 8 Z" fill={STEEL} {...d} />
        <path d="M-15 3.4 L0 -2" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
        <path d="M4 -1 L12 -9 L17 -8" fill="none" {...o} strokeWidth={5} />
        <path d="M17 -8 L33 -12" {...o} strokeWidth={11} />
        <path d="M17.6 -8 L32.6 -11.8" stroke={WOOD} strokeWidth="5.4" strokeLinecap="round" />
      </g>
      <g opacity={ease(t, 3, 9)}>
        <path d="M5 157 Q23 164 41 157 L36 184 H10 Z" fill={GREY} {...o} strokeWidth={4} />
        <path d="M31 162 L38.4 160 L34.4 182 H27 Z" fill="#7C8594" {...none} />
        <path d="M11 163 L13.6 178" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* spirit level */}
      {t > DONE + 12 && (
        <g transform={`translate(112 ${top - (1 - level) * 40}) rotate(${(1 - level) * 12 + bubble * 0.1})`} opacity={ease(t, DONE + 12, DONE + 18)}>
          <rect x="-54" y="-19" width="108" height="19" rx="4" fill={YELLOW} {...o} strokeWidth={4} />
          <path d="M-51 -3.4 H51" stroke={YELLOW_D} strokeWidth="3.4" />
          <rect x="-19" y="-15" width="38" height="11" rx="5.5" fill="#CDEBA8" {...d} strokeWidth={2.6} />
          <ellipse cx={bubble * 0.8} cy="-9.8" rx="6" ry="3.6" fill={PAPER} stroke={GREEN_D} strokeWidth="1.6" />
          <path d="M-8 -15 V-4 M8 -15 V-4" stroke={INK} strokeWidth="1.8" />
          {[-38, 38].map((x) => <circle key={x} cx={x} cy="-9.6" r="4.6" fill={PAPER} stroke={INK} strokeWidth="2.2" />)}
        </g>
      )}
    </>
  );
};

/**
 * Driver: a truck comes at us down the road. The cab bounces on its springs, clouds slide over the windscreen, wipers
 * sweep, lane marks run under it, and the headlamps and the horn answer.
 */
const DriverObject: Draw = ({ t }) => {
  const arrive = back(t, 0, 16);
  const bounce = Math.sin(t * 0.55) * 1.1 + Math.sin(t * 0.23) * 1.2;
  const wipe = Math.sin(Math.max(0, t - 26) / 7) ** 2 * 74;
  const flash = beat(t, 40, 70, 24);
  const isLit = flash > 0 && Math.floor(flash * 4) % 2 === 0;
  const cloud = (t * 0.9) % 150;
  return (
    <>
      <path d="M62 150 H138 L196 188 H4 Z" fill="#4A505E" {...o} strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => {
        const p = ((t * 0.035 + i / 4) % 1) ** 2;
        return [-1, 1].map((s) => <path key={`${i}${s}`} d={`M${100 + s * (44 + p * 42)} ${152 + p * 33} l${s * (4 + p * 8)} ${2 + p * 5}`} stroke={PAPER} strokeWidth={1.5 + p * 3.5} strokeLinecap="round" opacity={Math.min(1, p * 8, (1 - p) * 8)} />);
      })}
      <g transform={`translate(100 172) scale(${0.35 + arrive * 0.65}) translate(-100 ${-172 + bounce})`} opacity={Math.min(1, arrive * 3)}>
        <rect x="36" y="6" width="128" height="120" rx="5" fill={PAPER} {...o} />
        <path d="M150 9 H161 V124 H150 Z" fill={PAPER_D} {...none} />
        {[50, 75, 100, 125, 150].map((x, i) => <circle key={x} cx={x} cy="12" r="2.6" fill={Math.floor(t / 6) % 5 === i ? YELLOW : YELLOW_D} stroke={INK} strokeWidth="1.4" />)}
        {[44, 156].map((x) => (
          <g key={x}>
            <rect x={x - 13} y={150 - bounce} width="26" height="30" rx="5" fill={INK} />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M${x - 9} ${153 - bounce + ((i * 7 + t * 1.8) % 26)} h18`} stroke={GREY} strokeWidth="1.8" />)}
          </g>
        ))}
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${100 + s * 76} 62) rotate(${Math.sin(t * 0.6 + s) * 1.6})`}>
            <path d={`M${-s * 16} -14 H0 V14 H${-s * 16}`} fill="none" {...d} />
            <rect x="-7" y="-19" width="14" height="38" rx="4" fill={RED} {...d} />
            <rect x="-3.6" y="-14" width="7.2" height="20" rx="2" fill={SKY} stroke={INK} strokeWidth="1.6" />
            <rect x="-3.6" y="9" width="7.2" height="6" rx="1.6" fill={SKY} stroke={INK} strokeWidth="1.4" />
          </g>
        ))}
        {/* horns on the roof */}
        {[78, 122].map((x) => <path key={x} d={`M${x - 8} 19 V13 L${x + 8} 10 V20 Z`} fill={YELLOW} {...d} strokeWidth={2.4} />)}
        <path d="M46 30 Q47 20 58 20 H142 Q153 20 154 30 L160 104 V148 Q160 156 152 156 H48 Q40 156 40 148 V104 Z" fill={RED} {...o} />
        <path d="M143 23 Q150 23 151 31 L157 104 V148 Q157 153 152 153 H143 Q150 100 143 23 Z" fill={RED_D} {...none} />
        <path d="M54 30 Q55 25.5 60 25.5 H96" fill="none" stroke="#FF8A8F" strokeWidth="3" strokeLinecap="round" />
        {/* windscreen: sky and clouds mirrored in it, a pennant and air freshener inside */}
        <clipPath id="job-screen"><path d="M54 40 Q55 35 60 35 H140 Q145 35 146 40 L150 93 Q150 98 145 98 H55 Q50 98 50 93 Z" /></clipPath>
        <g clipPath="url(#job-screen)">
          <rect x="44" y="30" width="112" height="72" fill="#2E4F8F" />
          <path d="M44 82 L74 58 L92 74 L120 50 L160 84 V102 H44 Z" fill="#3E66B0" />
          {[0, 75].map((k) => (
            <path key={k} d="M-16 6 Q-24 6 -22 -1 Q-20 -6 -13 -5 Q-10 -13 -1 -11 Q8 -15 12 -6 Q20 -7 20 0 Q20 6 13 6 Z" fill={SKY} opacity="0.85" transform={`translate(${30 + ((cloud + k) % 150)} ${52 + (k ? 9 : 0)})`} />
          ))}
          <g transform={`rotate(${Math.sin(t / 7) * 13} 100 34)`}>
            <path d="M100 34 V48" stroke={INK} strokeWidth="1.8" />
            <path d="M100 46 L108 58 H104 L110 68 H90 L96 58 H92 Z" fill={GREEN} {...d} strokeWidth={2} />
          </g>
          <path d="M80 104 A20 20 0 0 1 120 104" fill="none" stroke={INK} strokeWidth="7" transform={`rotate(${Math.sin(t / 13) * 14} 100 104)`} />
          <path d="M58 98 L84 34 H96 L70 98 Z M78 98 L104 34 H108 L82 98 Z" fill={PAPER} opacity="0.3" />
        </g>
        <path d="M54 40 Q55 35 60 35 H140 Q145 35 146 40 L150 93 Q150 98 145 98 H55 Q50 98 50 93 Z" fill="none" {...o} strokeWidth={4} />
        {[72, 118].map((x) => (
          <g key={x} transform={`rotate(${-80 + wipe} ${x} 100)`}>
            <path d={`M${x} 100 V66`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path d={`M${x + 1.6} 86 V58`} stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
          </g>
        ))}
        <rect x="68" y="107" width="64" height="25" rx="4" fill={INK} {...d} />
        {[0, 1, 2].map((i) => <path key={i} d={`M73 ${113 + i * 6.5} H127`} stroke={GREY} strokeWidth="2.6" strokeLinecap="round" />)}
        <path d="M100 109 L107 119.5 L100 130 L93 119.5 Z" fill={YELLOW} {...d} strokeWidth={2.4} />
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${100 + s * 46} 119)`}>
            {isLit && [-40, -14, 14, 40].map((a) => <path key={a} d={`M${s * 15} 0 H${s * 23}`} stroke={YELLOW} strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${a})`} />)}
            <rect x="-10" y="-9" width="20" height="18" rx="5" fill={isLit ? YELLOW_L : PAPER} {...d} />
            <circle r="5" fill={isLit ? PAPER : SKY} stroke={INK} strokeWidth="1.6" />
          </g>
        ))}
        <path d="M36 138 H164 Q168 138 168 143 V155 Q168 161 162 161 H38 Q32 161 32 155 V143 Q32 138 36 138 Z" fill={STEEL} {...o} strokeWidth={4} />
        <path d="M38 156 H162" stroke={GREY} strokeWidth="4" />
        <rect x="80" y="142.5" width="40" height="12" rx="2" fill={PAPER} {...d} strokeWidth={2.4} />
        <rect x="81.4" y="144" width="6" height="9" fill={BLUE} />
        <path d="M92 148.6 h9 M105 148.6 h10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
    </>
  );
};

/**
 * Scientist: a clamp tips a test tube over a flask. The stream falls, the liquid rises, bubbles and turns from blue to
 * green, rings of vapour leave it; beside it the microscope focuses and its slide lights up.
 */
const ScientistObject: Draw = ({ t }) => {
  const START = 26;
  const LOOP = 130;
  const c = t < 12 ? 0 : (t - 12) % LOOP;
  const again = t > 12 + LOOP ? 1 : 0;
  const pour = reach(c, [2, 16, 58, 72], [0, 1, 1, 0]);
  const fill = Math.max(ease(t, START, 72), again);
  const isGreen = Math.max(ease(t, 50, 74), again);
  const level = 170 - fill * 44;
  const slosh = Math.sin(t / 5) * (1.2 + pour);
  const FLASK = "M127 84 V106 L96 158 Q91 172 104 172 H166 Q179 172 174 158 L143 106 V84 Z";
  const flow = part(c, 14, 5) * (1 - part(c, 57, 4));
  const focus = Math.sin(t / 18);
  return (
    <>
      <rect x="4" y="172" width="192" height="13" rx="4" fill={STEEL} {...o} strokeWidth={4} />
      <path d="M9 181 H191" stroke={STEEL_D} strokeWidth="3.4" />
      {/* clamp stand */}
      <g opacity={ease(t, 2, 8)}>
        <path d="M186 170 V14" {...o} strokeWidth={8} />
        <path d="M186 169 V15" stroke={STEEL} strokeWidth="3" />
        <path d="M168 170 H195" {...o} strokeWidth={8} />
        <path d="M186 46 H164" {...o} strokeWidth={7} />
        <path d="M186 46 H165" stroke={GREY} strokeWidth="2.4" />
        <rect x="180" y="40" width="12" height="12" rx="3" fill={RED} {...d} />
      </g>
      {/* flask */}
      <g transform={`translate(0 ${(1 - back(t, 0, 13)) * 40})`} opacity={ease(t, 0, 5)}>
        {[0, 1, 2].map((i) => {
          const p = ((t + i * 18) % 54) / 54;
          return <circle key={i} cx={128 + Math.sin(p * 6 + i) * 6 - p * 12} cy={76 - p * 48} r={3.4 + p * 7} fill="none" stroke={GREEN} strokeWidth="2.8" opacity={Math.sin(p * Math.PI) * isGreen * 0.8} />;
        })}
        <clipPath id="job-flask"><path d={FLASK} /></clipPath>
        <path d={FLASK} fill={PAPER} fillOpacity="0.8" />
        <g clipPath="url(#job-flask)">
          {[BLUE_L, GREEN].map((color, i) => (
            <path key={color} d={`M88 ${level + slosh * 0.5} Q112 ${level - 4 - slosh} 135 ${level} T184 ${level - slosh * 0.5} V176 H88 Z`} fill={color} opacity={i ? isGreen : 1} />
          ))}
          <path d={`M88 ${level + slosh * 0.5} Q112 ${level - 4 - slosh} 135 ${level} T184 ${level - slosh * 0.5}`} fill="none" stroke={PAPER} strokeWidth="2.6" opacity="0.8" />
          <path d="M150 100 L182 160 V176 H156 Q170 160 150 100 Z" fill={INK} opacity="0.14" />
          {Array.from({ length: 12 }, (_, i) => {
            const p = ((t * (1 + (i % 3) * 0.3) + i * 11) % 36) / 36;
            const y = 168 - p * (168 - level);
            const half = 6 + Math.max(0, Math.min(1, (y - 106) / 54)) * 26;
            return <circle key={i} cx={135 + (((i * 17) % 40) - 20) * (half / 30) + Math.sin(p * 9 + i) * 2} cy={y} r={1.8 + (i % 4)} fill={PAPER} fillOpacity="0.85" stroke={INK} strokeWidth="1" opacity={fill > 0.1 ? Math.min(1, (1 - p) * 4, p * 6) : 0} />;
          })}
        </g>
        <path d={FLASK} fill="none" {...o} />
        <path d="M122 84 H148" {...o} strokeWidth={8} />
        <path d="M124 84 H146" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M106 156 L121 130" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${157 + i * 4.6} ${124 + i * 9} h-8`} stroke={INK} strokeWidth="2" strokeLinecap="round" />)}
      </g>
      {/* stream and tube */}
      {flow > 0 && <path d={`M147 53 Q136 50 135 66 V${66 + flow * (level - 64)}`} fill="none" stroke={YELLOW} strokeWidth={4.6 * flow + 0.6} strokeLinecap="round" />}
      <g transform={`translate(163 46) rotate(${-6 - pour * 92})`} opacity={ease(t, 6, 11)}>
        <path d="M-8 -20 V24 Q-8 34 0 34 Q8 34 8 24 V-20" fill={PAPER} fillOpacity="0.85" {...o} strokeWidth={4} />
        <path d={`M-5.8 ${-8 + (pour > 0 || again ? Math.min(1, fill) : 0) * 26} H5.8 V24 Q5.8 31.6 0 31.6 Q-5.8 31.6 -5.8 24 Z`} fill={YELLOW} />
        <path d="M-10 -20 H10" {...o} strokeWidth={5} />
        <path d="M-4 -12 V20" stroke={PAPER} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        <rect x="-11" y="-4" width="22" height="9" rx="3" fill={GREY} {...d} />
      </g>
      {/* microscope */}
      <g transform={`translate(0 ${(1 - back(t, 6, 18)) * -30})`} opacity={ease(t, 6, 11)}>
        <path d="M8 171 V164 Q8 158 15 158 H72 Q79 158 79 164 V171 Z" fill={NAVY} {...o} strokeWidth={4} />
        <path d="M60 160 Q86 132 60 94" fill="none" {...o} strokeWidth={17} />
        <path d="M60 160 Q86 132 60 94" fill="none" stroke={BLUE_L} strokeWidth="8" strokeLinecap="round" />
        <rect x="16" y="134" width="46" height="8" rx="3" fill={GREY} {...d} />
        <rect x="26" y="130.6" width="24" height="4" rx="1" fill={SKY} stroke={INK} strokeWidth="1.6" />
        <circle cx="38" cy="132.4" r="1.8" fill={GREEN} />
        <path d="M33 142 L30 157 H46 L43 142 Z" fill={YELLOW_L} opacity={0.6 + focus * 0.2} />
        <rect x="29" y="152" width="18" height="7" rx="2" fill={YELLOW} {...d} strokeWidth={2.4} />
        <g transform={`rotate(-18 46 106) translate(0 ${focus * 2})`}>
          <rect x="37" y="66" width="18" height="44" rx="3" fill={PAPER} {...o} strokeWidth={4} />
          <path d="M51 69 V107" stroke={PAPER_D} strokeWidth="3.6" />
          <rect x="34.6" y="58" width="22.8" height="10" rx="3" fill={INK} {...d} />
          <path d="M40 110 H52 L49.6 124 H42.4 Z" fill={YELLOW} {...d} />
          <path d="M37 84 H55" stroke={RED} strokeWidth="3.4" />
        </g>
        <g transform={`rotate(${focus * 140} 72 136)`}>
          <circle cx="72" cy="136" r="8" fill={RED} {...d} />
          <path d="M72 136 V130" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
};

/**
 * Teacher: chalk writes the three German articles on the board, one after another in their classic colours, then the
 * pointer goes from word to word and each one is underlined in turn. Dust falls; books, an apple and a bell wait.
 */
const TeacherObject: Draw = ({ t }) => {
  const words: [string, string][] = [["der", "#8DB7F5"], ["die", "#FF8A8F"], ["das", MINT]];
  const at = (i: number) => 14 + i * 15;
  const write = (i: number) => reach(t, [at(i), at(i) + 13], [0, 1]);
  const WRITTEN = 62;
  const turn = Math.max(0, t - WRITTEN) / 32;
  const i0 = Math.floor(turn) % 3;
  const k = reach(turn % 1, [0.66, 1], [0, 1]);
  const lineY = (i: number) => 51 + (i % 3) * 32;
  const now = [0, 1, 2].find((i) => write(i) < 1) ?? 2;
  const isWriting = t > 12 && t < WRITTEN - 4;
  const next = now < 2 ? reach(t, [at(now) + 13, at(now) + 15], [0, 1]) : 0;
  const chalk: [number, number] = [50 + write(now) * 56 - next * 56, lineY(now) - 2 + next * 32 + Math.sin(t * 1.1) * 6 * (write(now) > 0 && write(now) < 1 ? 1 : 0)];
  const tip: [number, number] = [118 + Math.sin(t / 6) * 2, lineY(i0) + (lineY(i0 + 1) - lineY(i0)) * k + 4];
  const ring = beat(t, 70, 96, 26);
  return (
    <>
      <Ground />
      <g transform={`translate(0 ${(1 - back(t, 0, 13)) * -30})`} opacity={ease(t, 0, 5)}>
        <path d="M36 140 L26 185 M160 140 L172 185" {...o} strokeWidth={9} />
        <path d="M36 140 L26 185 M160 140 L172 185" stroke={WOOD} strokeWidth="4" />
        <rect x="16" y="8" width="168" height="134" rx="5" fill={WOOD} {...o} />
        <path d="M20 12 H180" stroke={WOOD_L} strokeWidth="2.6" strokeLinecap="round" />
        <rect x="25" y="17" width="150" height="113" rx="2" fill="#1F5B45" {...d} />
        <path d="M34 122 Q66 108 104 122 M112 26 Q140 34 166 26 M140 116 Q152 110 166 116" fill="none" stroke="#2F7A5E" strokeWidth="7" strokeLinecap="round" />
        {words.map(([word, color], i) => {
          const p = write(i);
          const isNow = t >= WRITTEN && i === i0;
          const u = isNow ? ease((turn % 1) * 32, 0, 9) * (1 - k) : 0;
          return (
            <g key={word}>
              <clipPath id={`job-word-${i}`}><rect x="38" y={lineY(i) - 30} width={14 + p * 62} height="42" /></clipPath>
              <text x="50" y={lineY(i) + 8} fontFamily="Barlow Condensed" fontWeight="700" fontSize="39" letterSpacing="2" fill={color} clipPath={`url(#job-word-${i})`} opacity={p > 0 ? 1 : 0}>
                {word}
              </text>
              <path d={`M50 ${lineY(i) + 13} h${54 * u}`} stroke={PAPER} strokeWidth="3" strokeLinecap="round" opacity={u > 0.02 ? 1 : 0} />
              <circle cx="152" cy={lineY(i) - 4} r={(7 + u * 2.4) * back(t, at(i) + 12, at(i) + 20)} fill={color} stroke={PAPER} strokeWidth="2" />
            </g>
          );
        })}
        <path d="M30 136 H170" stroke={WOOD_D} strokeWidth="6" strokeLinecap="round" />
        <rect x="126" y="126" width="26" height="9" rx="2" fill={BLUE} {...d} strokeWidth={2.6} />
        <path d="M128 132.6 H150" stroke={PAPER} strokeWidth="2.4" />
        <path d="M96 132 h11 M112 132 h7" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" />
      </g>
      {/* chalk with its dust */}
      {isWriting && (
        <g transform={`translate(${chalk[0]} ${chalk[1]})`}>
          {[0, 1, 2, 3].map((i) => {
            const p = ((t + i * 4) % 16) / 16;
            return <circle key={i} cx={i * 2.4 - 3} cy={5 + p * 20} r={1.9 * (1 - p)} fill={PAPER} />;
          })}
          <g transform="rotate(38)">
            <rect x="-4.4" y="-26" width="8.8" height="27" rx="3" fill={PAPER} {...d} />
            <path d="M2.4 -24 V-2" stroke={PAPER_D} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>
      )}
      {/* pointer */}
      <g opacity={ease(t, WRITTEN - 4, WRITTEN + 4)}>
        <path d={`M${tip[0]} ${tip[1]} L198 178`} {...o} strokeWidth={7} />
        <path d={`M${tip[0]} ${tip[1]} L198 178`} stroke={WOOD_L} strokeWidth="2.8" strokeLinecap="round" />
        <circle cx={tip[0]} cy={tip[1]} r="4.4" fill={RED} {...d} strokeWidth={2.4} />
      </g>
      {/* books and apple, brass bell */}
      <g transform={`translate(0 ${(1 - back(t, 8, 20)) * -24})`} opacity={ease(t, 8, 12)}>
        {([[46, 58, 175, BLUE, BLUE_D], [50, 50, 165, RED, RED_D], [48, 54, 155, YELLOW, YELLOW_D]] as const).map(([x, w, y, fill, shade]) => (
          <g key={y}>
            <rect x={x} y={y} width={w} height="10" rx="2.4" fill={fill} {...d} />
            <path d={`M${x + 5} ${y + 5} H${x + w - 12}`} stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
            <path d={`M${x + w - 7} ${y + 1.6} v7`} stroke={shade} strokeWidth="3" />
          </g>
        ))}
        <path d="M76 154 Q65 157 63.6 146 Q63.6 136 76 139 Q88.4 136 88.4 146 Q87 157 76 154 Z" fill={GREEN} {...d} />
        <path d="M81 140 Q86 141 86 146 Q85 153 78 152.4 Q84 147 81 140 Z" fill={GREEN_D} {...none} />
        <path d="M76 139 Q76 133 79 130" fill="none" {...d} strokeWidth={2.6} />
        <path d="M78 134 q7 -5 10 0 q-4 5 -10 0 Z" fill={MINT} stroke={INK} strokeWidth="1.6" transform={`rotate(${Math.sin(t / 9) * 8} 78 134)`} />
      </g>
      <g transform={`rotate(${Math.sin(ring * Math.PI * 9) * 13 * (1 - ring) * (ring > 0 ? 1 : 0)} 126 156)`} opacity={ease(t, 12, 17)}>
        <path d="M112 182 Q113 180 114 172 Q114 158 126 158 Q138 158 138 172 Q139 180 140 182 Z" fill={YELLOW} {...o} strokeWidth={4} />
        <path d="M130 160.6 Q136 163 136 172 Q136.4 178 137.6 180 H131 Q134 170 130 160.6 Z" fill={YELLOW_D} {...none} />
        <path d="M122 158 V150 H130 V158" fill={WOOD} {...d} />
        <circle cx="126" cy="183" r="3" fill={INK} />
        {ring > 0 && [-1, 1].map((s) => <path key={s} d={`M${126 + s * 21} 162 q${s * 5} 7 0 14`} fill="none" {...d} strokeWidth={2.6} opacity={1 - ring} />)}
      </g>
    </>
  );
};

/**
 * Warehouse: parcels ride a turning conveyor through a scanning gate. The red beam reads each barcode, the lamp turns
 * green, the parcel leaves with a tick; a small fork-lift robot shuttles a pallet along the shelves behind.
 */
const WarehouseObject: Draw = ({ t }) => {
  const GAP = 78;
  const SCAN = 104;
  const belt = Math.max(0, t - 4) * 1.35;
  const kinds = [
    { w: 44, h: 34, fill: WOOD_L, shade: WOOD },
    { w: 34, h: 42, fill: WOOD, shade: WOOD_D },
    { w: 50, h: 27, fill: "#F0C48F", shade: WOOD },
  ];
  const first = Math.max(0, Math.floor((belt - 180) / GAP));
  const parcels = [0, 1, 2, 3].map((i) => first + i).map((n) => ({ n, x: belt - n * GAP + 10, k: kinds[n % 3] }));
  const near = parcels.reduce((a, b) => (Math.abs(b.x - SCAN) < Math.abs(a.x - SCAN) ? b : a));
  const off = near.x - SCAN;
  const reading = Math.max(0, 1 - Math.abs(off) / 24);
  const lamp = off > 4 && off < 40 ? MINT : Math.abs(off) < 24 ? RED : YELLOW;
  const bot = 100 + Math.sin(t / 32) * 66;
  const fork = reach((t % 64) / 64, [0, 0.4, 0.6, 1], [0, 9, 9, 0]);
  return (
    <>
      <g opacity={ease(t, 0, 8)}>
        {[8, 192].map((x) => <path key={x} d={`M${x} 6 V148`} {...o} strokeWidth={7} />)}
        {[8, 192].map((x) => <path key={x} d={`M${x} 6 V148`} stroke={BLUE_L} strokeWidth="2.6" strokeDasharray="4 5" />)}
        {[38].map((y) => <path key={y} d={`M6 ${y} H194`} {...o} strokeWidth={7} />)}
        <path d="M8 38 H192" stroke={ORANGE} strokeWidth="3" />
        {([[16, 12, 26, 22, 0], [45, 18, 20, 16, 2], [70, 10, 22, 24, 1], [104, 16, 30, 18, 0], [140, 9, 20, 25, 2], [164, 15, 24, 19, 1]] as const).map(([x, y, w, h, k], i) => {
          const p = back(t, 1 + i * 1.6, 12 + i * 1.6);
          return (
            <g key={i} transform={`translate(0 ${(1 - p) * -14})`} opacity={Math.min(1, p * 3)}>
              <rect x={x} y={y} width={w} height={h} rx="1.5" fill={kinds[k].fill} {...d} />
              <path d={`M${x + w - 5} ${y + 2} v${h - 4}`} stroke={kinds[k].shade} strokeWidth="5" />
              <path d={`M${x + w * 0.42} ${y} v${h * 0.4}`} stroke={YELLOW_L} strokeWidth="4" />
            </g>
          );
        })}
        {/* shuttle robot on its rail */}
        <path d="M8 88 H192" {...o} strokeWidth={5} />
        <g transform={`translate(${bot} 0)`}>
          <rect x="-22" y="70" width="44" height="15" rx="4" fill={BLUE} {...d} />
          <path d="M-17 74 h16" stroke={BLUE_L} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="14" cy="77" r="3" fill={t % 16 < 8 ? MINT : GREEN_D} />
          {[-13, 13].map((x) => <g key={x} transform={`translate(${x} 86) rotate(${bot * 12})`}><circle r="4" fill={GREY} {...d} strokeWidth={2.2} /><path d="M-2.4 0 H2.4" stroke={INK} strokeWidth="1.3" /></g>)}
          <g transform={`translate(0 ${-fork})`}>
            <path d="M-18 69 H18" {...o} strokeWidth={5} />
            <rect x="-14" y="49" width="28" height="18" rx="1.6" fill={WOOD_L} {...d} />
            <path d="M9 51 V65" stroke={WOOD} strokeWidth="5" />
            <path d="M-2 49 V57" stroke={YELLOW_L} strokeWidth="5" />
          </g>
        </g>
      </g>
      {/* conveyor */}
      <path d="M22 160 V185 M178 160 V185" {...o} strokeWidth={9} />
      <path d="M22 162 V184 M178 162 V184" stroke={GREY} strokeWidth="3.6" />
      <Ground />
      <rect x="2" y="146" width="196" height="17" rx="8" fill="#3A3F4B" {...o} strokeWidth={4} />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`translate(${14 + i * 21.5} 154.5) rotate(${belt * 9})`}>
          <circle r="6" fill={STEEL} stroke={INK} strokeWidth="2.2" />
          <path d="M-3.6 0 H3.6" stroke={INK} strokeWidth="1.8" />
        </g>
      ))}
      {/* back half of the gate, parcels, front half */}
      <path d="M92 146 V98 H128 V146" fill={NAVY} {...d} opacity="0.9" />
      <clipPath id="job-belt"><rect x="4" y="60" width="192" height="90" /></clipPath>
      <g clipPath="url(#job-belt)">
        {parcels.map(({ n, x, k }) => {
          const done = back(x - SCAN - 26, 0, 14);
          return (
            <g key={n} transform={`translate(${x} ${145 + Math.sin(t * 0.8 + n) * 0.5})`}>
              <rect x={-k.w / 2} y={-k.h} width={k.w} height={k.h} rx="2" fill={k.fill} {...o} strokeWidth={4} />
              <path d={`M${k.w / 2 - 5} ${-k.h + 3} V-3`} stroke={k.shade} strokeWidth="6" />
              <path d={`M-3 ${-k.h} V${-k.h + 9}`} stroke={YELLOW_L} strokeWidth="8" />
              <rect x={-k.w / 2 + 5} y={-k.h + 12} width="22" height="12" rx="1" fill={PAPER} stroke={INK} strokeWidth="1.6" />
              {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-k.w / 2 + 8.4 + i * 3} ${-k.h + 14} v8`} stroke={INK} strokeWidth={i % 2 ? 1.7 : 1} />)}
              {done > 0 && <Tick x={k.w / 2 - 5} y={-k.h + 3} r={10} p={done} draw={ease(x - SCAN - 26, 5, 16)} />}
            </g>
          );
        })}
      </g>
      <path d="M97 104 L85 146 H111 L103 104 Z" fill={RED} opacity={reading * 0.4} />
      <path d={`M86 ${120 + Math.sin(t * 0.7) * 14} H112`} stroke={RED} strokeWidth="2.8" strokeLinecap="round" opacity={reading} />
      <path d="M82 148 V96 Q82 90 88 90 H124 Q130 90 130 96 V148" fill="none" {...o} strokeWidth={13} />
      <path d="M82 148 V96 Q82 90 88 90 H124 Q130 90 130 96 V148" fill="none" stroke={YELLOW} strokeWidth="6.6" />
      <path d="M82 144 V100 M130 144 V100" stroke={INK} strokeWidth="6.6" strokeDasharray="5 7" />
      <rect x="88" y="94" width="24" height="10" rx="3" fill={INK} {...d} />
      <circle cx="106" cy="83" r="6" fill={lamp} {...d} />
      {off > 4 && off < 26 && [-1, 1].map((s) => <path key={s} d={`M${106 + s * 11} 78 q${s * 4} 5 0 10`} fill="none" {...d} strokeWidth={2.4} opacity={1 - (off - 4) / 22} />)}
    </>
  );
};

/**
 * Waiter: a laid table. The silver cloche lifts, the dish under it steams and glints, wine is poured into the glass,
 * the candle flickers and the little desk bell rings.
 */
const WaiterObject: Draw = ({ t }) => {
  const lift = reach(t, [24, 46], [0, 1]);
  const hover = lift * Math.sin(t / 13) * 2;
  const c = t < 54 ? -1 : (t - 54) % 130;
  const tip = c < 0 ? 0 : reach(c, [0, 20, 44, 66], [0, 1, 1, 0]);
  const wine = Math.max(c < 0 ? 0 : reach(c, [16, 46], [0, 1]), t > 184 ? 1 : 0);
  const ring = beat(t, 12, 118, 26);
  const cloth = Math.sin(t / 11) * 1.4;
  return (
    <>
      <Ground />
      {/* table */}
      <path d="M22 142 H178 L172 185 H28 Z" fill={RED} {...o} />
      <path d="M150 144 H176 L170.4 183 H150 Z" fill={RED_D} {...none} />
      {[52, 82, 112, 142].map((x) => <path key={x} d={`M${x} 166 L${x - (100 - x) * 0.05} 183`} stroke={RED_D} strokeWidth="2.6" strokeLinecap="round" />)}
      <path d={`M8 138 H192 L${190 + cloth} 160 L176 155 L160 165 L142 155 L122 166 L100 156 L78 166 L58 155 L40 165 L24 155 L${10 + cloth} 160 Z`} fill={PAPER} {...o} />
      <path d="M16 143 H120" stroke={PAPER_D} strokeWidth="3" strokeLinecap="round" />
      <path d="M30 150 l4 4 l4 -4 M66 150 l4 4 l4 -4 M126 150 l4 4 l4 -4 M160 150 l4 4 l4 -4" fill="none" stroke={RED} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* dish */}
      {lift > 0.3 && <Steam t={t} x={86} y={90} s={1.1} from={36} />}
      <path d="M50 128 Q86 137 122 128 L113 122 H59 Z" fill={PAPER} {...d} />
      <path d="M64 122 Q62 101 86 101 Q110 101 108 122 Z" fill={WOOD} {...o} strokeWidth={4} />
      <path d="M96 103 Q106 107 105.4 120 H97 Q102 112 96 103 Z" fill={WOOD_D} {...none} />
      <path d="M72 113 Q74 105.6 86 105" fill="none" stroke={WOOD_L} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M79 116 q4 -4 8 0 M91 112 q4 -3 7 1" fill="none" stroke={WOOD_D} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M106 121 Q106 108 117 110 Q123 119 112 123 Z M65 122 Q58 109 52 119 Q55 125 65 122 Z" fill={GREEN} {...d} strokeWidth={2.6} />
      <circle cx="116" cy="121" r="4.6" fill={RED} {...d} strokeWidth={2.4} />
      <circle cx="58" cy="122" r="3.8" fill={ORANGE} {...d} strokeWidth={2.4} />
      {/* cloche */}
      <g transform={`translate(${lift * -10} ${-lift * 44 + hover}) rotate(${-lift * 15 + settle(t, 44, 34, 5, 0.4)} 86 118)`}>
        <path d="M46 126 Q46 78 86 78 Q126 78 126 126 Z" fill={STEEL} {...o} />
        <path d="M106 84 Q123 94 123.6 124 H107 Q116 102 106 84 Z" fill={STEEL_D} {...none} />
        <path d="M55 116 Q57 94 76 86" fill="none" stroke={PAPER} strokeWidth="5" strokeLinecap="round" />
        <path d="M43 126 H129" {...o} strokeWidth={7} />
        <path d="M46 126 H126" stroke={PAPER} strokeWidth="2.2" />
        <circle cx="86" cy="72" r="6" fill={YELLOW} {...d} />
        <path d="M80 79 H92" {...d} />
      </g>
      <ellipse cx="86" cy="133" rx="54" ry="6" fill={GREY} {...o} strokeWidth={4} />
      <path d="M44 132 H96" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      <Spark x={34} y={90} r={15} p={beat(t, 48, 46, 20)} />
      <Spark x={122} y={66} r={12} p={beat(t, 64, 46, 20)} color={PAPER} />
      {/* glass, filled by the bottle */}
      <path d="M145 88 H171 Q172 112 158 112 Q144 112 145 88 Z" fill={SKY} fillOpacity="0.6" {...none} />
      <clipPath id="job-glass"><path d="M147 88 H169 Q170 110 158 110 Q146 110 147 88 Z" /></clipPath>
      <path d={`M144 ${111 - wine * 15 + Math.sin(t / 4) * tip} Q151 ${109 - wine * 15 - Math.sin(t / 4) * tip * 1.5} 158 ${111 - wine * 15} T172 ${111 - wine * 15} V114 H144 Z`} fill="#8E1F3A" clipPath="url(#job-glass)" />
      <path d="M145 88 H171 Q172 112 158 112 Q144 112 145 88 Z M158 112 V134 M149 135 H167" fill="none" {...d} />
      <path d="M150 92 Q150 101 153 105" fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      {tip > 0.95 && <path d={`M161 71 Q158 73 158 80 V${108 - wine * 14}`} fill="none" stroke="#8E1F3A" strokeWidth="3" strokeLinecap="round" />}
      <g transform={`translate(${184 - tip * 4} ${126 - tip * 64}) rotate(${-tip * 112})`} opacity={ease(t, 6, 12)}>
        <path d="M-9 10 V-24 Q-9 -32 -3.6 -36 V-54 H3.6 V-36 Q9 -32 9 -24 V10 Z" fill="#2F6B4A" {...o} strokeWidth={4} />
        <path d="M3 -33 Q6.6 -30 6.6 -24 V8 H2.6 Z" fill="#1F4A33" {...none} />
        <rect x="-9" y="-20" width="18" height="17" fill={PAPER} stroke={INK} strokeWidth="2" />
        <path d="M-5 -14 h10 M-5 -9 h6" stroke="#8E1F3A" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="-4.6" y="-56" width="9.2" height="8" rx="1.6" fill="#8E1F3A" {...d} strokeWidth={2.2} />
      </g>
      {/* candle and bell */}
      <rect x="17" y="104" width="12" height="32" rx="2" fill={YELLOW_L} {...d} />
      <path d="M17.6 108 q3 6 0 10" fill="none" stroke={YELLOW} strokeWidth="3" strokeLinecap="round" />
      <path d={`M23 ${84 + Math.sin(t * 0.6) * 1.6} Q${30 + Math.sin(t * 0.5) * 1.4} 96 23 102 Q${16 + Math.sin(t * 0.5) * 1.4} 96 23 ${84 + Math.sin(t * 0.6) * 1.6} Z`} fill={ORANGE} {...d} strokeWidth={2.2} />
      <path d="M23 93 Q26 97 23 101 Q20 97 23 93 Z" fill={YELLOW} />
      <path d="M13 137 H33" {...o} strokeWidth={5} />
      {ring > 0 && [-1, 1].map((s) => <path key={s} d={`M${86 + s * 9} ${64 + s * 0} q${s * 4} -4 ${s * 3} -9`} fill="none" {...d} strokeWidth={2.4} opacity={(1 - ring) * (1 - lift)} />)}
    </>
  );
};

/**
 * Interview: two chairs at a table. The CV slides across, a pen checks its lines one by one, the speech bubbles over the
 * two chairs answer each other, and in the end the contract gets its green tick.
 */
const InterviewObject: Draw = ({ t }) => {
  const cv = reach(t, [14, 34], [0, 1]);
  const LOOP = 132;
  const c = t < 36 ? -1 : (t - 36) % LOOP;
  const done = Math.floor(Math.max(0, t - 36) / LOOP) > 0;
  const check = (i: number) => (done ? 1 : c < 0 ? 0 : reach(c, [10 + i * 16, 18 + i * 16], [0, 1]));
  const yes = c < 0 ? 0 : Math.min(back(c, 76, 88), 1 - reach(c, [114, 128], [0, 1]));
  const say = c < 0 ? 0 : 1 - reach(c, [62, 74], [0, 1]) + reach(c, [122, 132], [0, 1]);
  const local = Math.max(0, c) % 22;
  const isLeft = Math.floor(Math.max(0, c) / 22) % 2 === 0;
  const penRow = Math.min(3, Math.max(0, (c - 10) / 16));
  const pen: [number, number] = c < 0 ? [150, 118] : [84 + (penRow % 1) * 10, 98 + Math.floor(penRow) * 11];
  const bubble = (x: number, dir: 1 | -1, on: boolean, fill: string, shade: string) => {
    const p = on && c >= 0 ? Math.min(back(local, 0, 7), 1 - reach(local, [14, 22], [0, 1])) * say : 0;
    return p > 0.02 ? (
      <g transform={`translate(${x} 34) scale(${p * 1.25})`}>
        <path d={`M-20 -15 H20 Q26 -15 26 -9 V6 Q26 12 20 12 H${dir > 0 ? -4 : 16} L${dir * -15} 23 L${dir > 0 ? -16 : 4} 12 H-20 Q-26 12 -26 6 V-9 Q-26 -15 -20 -15 Z`} fill={fill} {...o} strokeWidth={3.6} />
        <path d="M-18 -10 H-2" stroke={shade} strokeWidth="2.4" strokeLinecap="round" />
        {[0, 1, 2].map((i) => <circle key={i} cx={-11 + i * 11} cy={0 - Math.max(0, Math.sin(t / 2.8 - i)) * 4} r="3.4" fill={PAPER} stroke={INK} strokeWidth="1.5" />)}
      </g>
    ) : null;
  };
  const chair = (x: number, s: 1 | -1, fill: string, shade: string, light: string, at: number) => {
    const p = back(t, at, at + 13);
    const on = c >= 0 && (s > 0) === isLeft ? Math.sin((local / 22) * Math.PI) * say : 0;
    return (
      <g transform={`translate(${x - s * (1 - p) * 40} 0) scale(${s} 1) rotate(${on * 2.4} 0 180)`} opacity={Math.min(1, p * 3)}>
        <path d="M-2 140 V166 M-20 182 L-2 166 L18 182" fill="none" {...o} strokeWidth={7} />
        <path d="M-2 140 V166 M-20 182 L-2 166 L18 182" fill="none" stroke={GREY} strokeWidth="2.6" />
        {[-20, 18].map((k) => <circle key={k} cx={k} cy="182" r="4" fill={INK} />)}
        <path d="M-26 128 Q-30 96 -24 68 Q-22 60 -14 60 Q-6 60 -7 70 Q-12 98 -8 128 Z" fill={fill} {...o} strokeWidth={4} />
        <path d="M-14 63 Q-9 64 -10 70 Q-15 98 -11 126 H-17 Q-20 96 -14 63 Z" fill={shade} {...none} />
        <path d="M-23 76 Q-26 96 -24 114" fill="none" stroke={light} strokeWidth="3" strokeLinecap="round" />
        <path d="M-26 128 H20 Q27 128 27 134 Q27 141 20 141 H-20 Q-27 141 -26 128 Z" fill={fill} {...o} strokeWidth={4} />
        <path d="M-22 137 H22" stroke={shade} strokeWidth="4" strokeLinecap="round" />
        <path d="M-10 112 H12 V126" fill="none" {...o} strokeWidth={6} />
      </g>
    );
  };
  return (
    <>
      <Ground />
      {chair(34, 1, BLUE, BLUE_D, BLUE_L, 0)}
      {chair(166, -1, RED, RED_D, "#FF8A8F", 4)}
      {/* table with papers standing towards us */}
      <path d="M100 150 V178 M78 183 H122" {...o} strokeWidth={9} />
      <path d="M100 150 V178 M80 183 H120" stroke={GREY} strokeWidth="3.6" />
      <path d="M46 138 H154 Q160 138 160 144 Q160 151 154 151 H46 Q40 151 40 144 Q40 138 46 138 Z" fill={WOOD} {...o} />
      <path d="M46 147.4 H154" stroke={WOOD_D} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M50 141.6 H108" stroke={WOOD_L} strokeWidth="2.2" strokeLinecap="round" />
      <g transform={`translate(${(1 - cv) * -40} ${Math.sin(cv * Math.PI) * -8}) rotate(${(1 - cv) * -20 + Math.sin(t / 17) * 0.8} 100 136)`} opacity={ease(t, 10, 15)}>
        <path d="M72 64 H128 V138 H72 Z" fill={PAPER_D} {...d} transform="translate(5 -3) rotate(3 100 136)" />
        <path d="M70 66 H118 L130 78 V138 H70 Z" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M118 66 V78 H130 Z" fill={PAPER_D} {...d} strokeWidth={2.4} />
        <rect x="77" y="73" width="16" height="17" rx="2" fill={SKY} {...d} strokeWidth={2.2} />
        <path d="M81.4 86 L85 77 L88.6 86 M82.8 83 h4.6" fill="none" stroke={BLUE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M98 78 h14 M98 85 h20" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => {
          const p = check(i);
          return (
            <g key={i}>
              <rect x="77" y={95 + i * 10.4} width="7.4" height="7.4" rx="1.6" fill={p > 0.5 ? GREEN : PAPER} stroke={INK} strokeWidth="1.7" />
              <path d={`M78.8 ${98.8 + i * 10.4} l1.6 1.8 l2.8 -3.6`} fill="none" stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity={p > 0.5 ? 1 : 0} />
              <path d={`M90 ${98.8 + i * 10.4} h${[31, 24, 29, 19][i]}`} stroke={p > 0.5 ? INK : GREY} strokeWidth="3" strokeLinecap="round" />
            </g>
          );
        })}
      </g>
      {/* pen */}
      <g transform={`translate(${pen[0]} ${pen[1]}) rotate(34)`} opacity={ease(t, 30, 36) * (1 - ease(Math.max(0, c), 72, 80) + ease(Math.max(0, c), 126, 132)) * (done ? 0 : 1)}>
        <path d="M-3.6 -36 H3.6 V-9 L0 0 L-3.6 -9 Z" fill={YELLOW} {...d} strokeWidth={2.6} />
        <path d="M-3.6 -9 L0 0 L3.6 -9 Z" fill={STEEL} {...d} strokeWidth={2} />
        <path d="M3.6 -34 h4 v13" fill="none" {...d} strokeWidth={2.2} />
      </g>
      {/* water glasses */}
      {[52, 148].map((x, i) => (
        <g key={x} opacity={ease(t, 8 + i * 3, 13 + i * 3)}>
          <path d={`M${x - 6} 120 H${x + 6} L${x + 4.6} 138 H${x - 4.6} Z`} fill={SKY} fillOpacity="0.7" {...d} strokeWidth={2.8} />
          <path d={`M${x - 5} ${126 + Math.sin(t / 8 + i) * 0.7} H${x + 5} L${x + 4} 136.6 H${x - 4} Z`} fill={BLUE_L} />
        </g>
      ))}
      {bubble(48, 1, isLeft, BLUE, BLUE_L)}
      {bubble(152, -1, !isLeft, YELLOW, YELLOW_L)}
      {yes > 0.02 && (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M0 -30 V${-36 - Math.sin(t / 6 + i) * 1.8}`} stroke={YELLOW} strokeWidth="4.6" strokeLinecap="round" transform={`translate(100 36) rotate(${i * 45}) scale(${yes})`} />)}
          <Tick x={100} y={36} r={23} p={yes} draw={ease(c, 82, 94)} />
        </>
      )}
    </>
  );
};

/**
 * Users (team, colleagues, employers): three staff cards drop on their lanyards, swing out and come to rest one after
 * another; each belongs to a different job, its lines write themselves and the ticks light up.
 */
const UsersObject: Draw = ({ t }) => {
  const icons = [
    <g key="code"><path d="M-9 -7 L-16 0 L-9 7 M9 -7 L16 0 L9 7 M3 -10 L-3 10" fill="none" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" /></g>,
    <g key="cross"><path d="M-5 -14 H5 V-5 H14 V5 H5 V14 H-5 V5 H-14 V-5 H-5 Z" fill={PAPER} {...d} strokeWidth={2.4} /></g>,
    <g key="tool"><path d="M-12 12 L3 -3" stroke={INK} strokeWidth="9" strokeLinecap="round" /><path d="M-12 12 L3 -3" stroke={PAPER} strokeWidth="4.6" strokeLinecap="round" /><path d="M2 -14 Q12 -17 15 -8 L9 -3 L4 -4 L3 -9 Z M2 -14 Q-3 -5 5 0 Q12 1 15 -8" fill={PAPER} {...d} strokeWidth={2.4} /></g>,
  ];
  const cards: [number, number, number, string, string, string, number][] = [
    [41, 82, 1, BLUE, BLUE_D, BLUE_L, 6],
    [159, 82, 1, YELLOW, YELLOW_D, YELLOW_L, 11],
    [100, 92, 1.12, GREEN, GREEN_D, MINT, 1],
  ];
  return (
    <>
      <path d="M8 6 H192" {...o} strokeWidth={9} />
      <path d="M10 6 H190" stroke={WOOD} strokeWidth="4" strokeLinecap="round" />
      {cards.map(([x, y, s, fill, shade, light, at], i) => {
        const p = back(t, at, at + 15);
        const swing = settle(t, at + 6, 70, 24 * (i === 1 ? -1 : 1), 0.17) + Math.sin(t / 19 + i * 2) * 2;
        const tick = back(t, 44 + i * 9, 54 + i * 9);
        return (
          <g key={x} transform={`rotate(${swing} ${x} 6)`} opacity={Math.min(1, p * 3)}>
            <g transform={`translate(0 ${(1 - p) * -90})`}>
              {/* lanyard and clip */}
              <path d={`M${x - 8} 6 L${x} ${y - 14} L${x + 8} 6`} fill="none" {...o} strokeWidth={8} />
              <path d={`M${x - 8} 6 L${x} ${y - 14} L${x + 8} 6`} fill="none" stroke={fill} strokeWidth="3.8" />
              <rect x={x - 5} y={y - 18} width="10" height="13" rx="2.6" fill={STEEL} {...d} strokeWidth={2.6} />
              <g transform={`translate(${x} ${y}) scale(${s}) rotate(${-swing * 0.35})`}>
                <rect x="-31" y="-6" width="62" height="88" rx="7" fill={PAPER} {...o} />
                <path d="M22 -3.4 H24 Q28.4 -3.4 28.4 1 V75 Q28.4 79.4 24 79.4 H22 Z" fill={PAPER_D} {...none} />
                <path d="M-28.4 6 V1 Q-28.4 -3.4 -24 -3.4 H24 Q28.4 -3.4 28.4 1 V6 Z" fill={fill} {...none} />
                <rect x="-9" y="-2" width="18" height="4.6" rx="2.3" fill={INK} />
                <rect x="-20" y="12" width="40" height="36" rx="6" fill={fill} {...d} />
                <path d="M12 14 H15 Q18.4 14 18.4 18 V42 Q18.4 46 15 46 H8 Q15 34 12 14 Z" fill={shade} {...none} />
                <path d="M-16 20 Q-16 16 -12 16 H-4" fill="none" stroke={light} strokeWidth="2.4" strokeLinecap="round" />
                <g transform="translate(0 30)">{icons[i]}</g>
                <path d={`M-20 57 h${34 * ease(t, at + 16, at + 26)}`} stroke={INK} strokeWidth="4.4" strokeLinecap="round" opacity={t > at + 16 ? 1 : 0} />
                <path d={`M-20 66 h${24 * ease(t, at + 21, at + 31)}`} stroke={GREY} strokeWidth="3.6" strokeLinecap="round" opacity={t > at + 21 ? 1 : 0} />
                <path d="M-20 74 h3 M-14 74 h1.6 M-9.6 74 h4 M-3 74 h1.6 M1.4 74 h3" stroke={INK} strokeWidth="4" />
                <Tick x={i === 0 ? -22 : 22} y={71} r={12} p={tick} draw={ease(t, 48 + i * 9, 58 + i * 9)} />
              </g>
            </g>
          </g>
        );
      })}
    </>
  );
};

export const JOB_OBJECTS: Record<string, Draw> = {
  developer: DeveloperObject,
  nurse: NurseObject,
  chef: ChefObject,
  electrician: ElectricianObject,
  engineer: EngineerObject,
  builder: BuilderObject,
  driver: DriverObject,
  scientist: ScientistObject,
  teacher: TeacherObject,
  warehouse: WarehouseObject,
  waiter: WaiterObject,
  interview: InterviewObject,
  users: UsersObject,
};
