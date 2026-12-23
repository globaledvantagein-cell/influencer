import { EASE } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, back, beat, d, ease, none, o, pose, settle } from "./objectStyle";

/**
 * The six objects our videos use most: check, euro, shield, chat, cross, briefcase. Each one plays a small story
 * in four beats: it assembles, winds up, does the thing it means, then stays alive with quiet secondary motion.
 */
const WOOD = "#C98B52";
const WOOD_D = "#9C6334";
const WOOD_L = "#E8B47E";
const LEATHER = "#A65E33";
const LEATHER_D = "#7E421F";
const LEATHER_L = "#CC8453";

/**
 * Check: a form on a clipboard gets approved. Its rows tick themselves off, a wooden hand stamp swings in, lifts
 * to wind up, slams down (the wood squashes, the board jolts, ink flecks fly), peels off to reveal the green
 * seal, and parks beside the board, rocking to rest. After that the paper corner lifts and the seal gleams.
 */
const CheckObject: Draw = ({ t }) => {
  const HIT = 25;
  const x = pose(t, [8, 18, 30, 36, 47], [168, 80, 80, 86, 165]);
  const y = pose(t, [8, 18, 22, HIT, 29, 36, 47], [52, 112, 98, 146, 146, 92, 183]);
  const size = pose(t, [30, 47], [1.26, 0.9]);
  const tilt = pose(t, [8, 18, 22, HIT, 30, 36, 42, 47], [26, -3, -9, 0, 0, -8, 12, 0]) + settle(t, 47, 26, 7, 0.55);
  const squash = pose(t, [HIT - 1, HIT + 1, 29, 33, 37], [1, 0.86, 0.92, 1.06, 1]);
  const jolt = pose(t, [HIT - 1, HIT + 1, HIT + 7], [0, 5, 0]);
  const isInked = t >= HIT;
  const tick = ease(t, 30, 42);
  const swell = 1 + pose(t, [30, 36, 44], [0, 0.07, 0]);
  const gleam = beat(t, 52, 80, 22);
  const curl = 9 + Math.sin(t / 13) * 3;
  const edge = Array.from({ length: 20 }, (_, i) => {
    const at = (k: number, r: number) => `${(Math.cos((k / 20) * Math.PI * 2) * r).toFixed(1)} ${(Math.sin((k / 20) * Math.PI * 2) * r).toFixed(1)}`;
    return `${i === 0 ? `M${at(0, 43)}` : ""} Q${at(i + 0.5, 50)} ${at(i + 1, 43)}`;
  }).join(" ");
  return (
    <>
      <path d="M4 186 H196" {...o} />
      <g transform={`translate(0 ${jolt}) rotate(${-jolt * 0.35} 80 186)`}>
        {/* clipboard: board, its lit edge and shaded side */}
        <rect x="12" y="20" width="136" height="164" rx="11" fill={WOOD} {...o} />
        <path d="M136 23 Q145 23 145 32 V172 Q145 181 136 181 Z" fill={WOOD_D} {...none} />
        <path d="M18 34 V168" stroke={WOOD_L} strokeWidth="3.5" strokeLinecap="round" />
        {/* second sheet, then the form with a corner that keeps lifting */}
        <rect x="26" y="36" width="112" height="140" rx="3" fill={PAPER_D} {...d} />
        <path d={`M23 33 H134 V${172 - curl} L${134 - curl} 172 H23 Z`} fill={PAPER} {...d} />
        <path d={`M134 ${172 - curl} L${134 - curl} 172 L${133 - curl * 1.05} ${171 - curl * 1.05} Z`} fill={PAPER_D} {...d} strokeWidth={2} />
        {/* clip */}
        <path d="M52 34 V24 Q52 18 58 18 H66 Q68 8 80 8 Q92 8 94 18 H102 Q108 18 108 24 V34 Z" fill={GREY} {...o} strokeWidth={4} />
        <path d="M57 29 H103" stroke={PAPER} strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        <circle cx="80" cy="17" r="3.6" fill={WOOD} {...d} strokeWidth={2.5} />
        {/* three rows, ticked off one after another */}
        {[0, 1, 2].map((i) => {
          const row = ease(t, 2 + i * 3, 10 + i * 3);
          const done = ease(t, 8 + i * 4, 14 + i * 4);
          return (
            <g key={i} transform={`translate(0 ${i * 13})`}>
              <rect x="33" y="43" width="9" height="9" rx="2" fill={done > 0 ? GREEN : PAPER} {...d} strokeWidth={2} />
              <path d="M35 47.5 l2.2 2.4 l3.6 -4.6" fill="none" stroke={PAPER} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - done} opacity={done > 0 ? 1 : 0} />
              <path d={`M49 47.5 h${[70, 52, 62][i] * row}`} stroke={i === 0 ? INK : GREY} strokeWidth="4" strokeLinecap="round" opacity={row > 0 ? 1 : 0} />
            </g>
          );
        })}
        {/* the seal the stamp leaves behind */}
        {isInked && (
          <g transform={`translate(80 125) rotate(-9) scale(${swell})`}>
            <path d={`${edge} Z`} fill={GREEN} {...o} strokeWidth={4} />
            <circle r="37" fill={GREEN_D} {...none} />
            <circle r="37" fill="none" stroke={PAPER} strokeWidth="1.8" />
            <circle r="32.5" fill="none" stroke={PAPER} strokeWidth="2.2" strokeDasharray="0.1 5" strokeLinecap="round" />
            <circle r="28" fill={GREEN} {...none} />
            <path d="M-23 -10 A25 25 0 0 1 -6 -24" fill="none" stroke="#7ED6A3" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M-17 2 L-5 14 L19 -15" fill="none" stroke={INK} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} opacity={tick > 0 ? 1 : 0} />
            <path d="M-17 2 L-5 14 L19 -15" fill="none" stroke={PAPER} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} opacity={tick > 0 ? 1 : 0} />
            <clipPath id="core-seal">
              <circle r="42" />
            </clipPath>
            {gleam > 0 && <path d={`M${-70 + gleam * 140} -50 h13 l-26 100 h-13 Z`} fill={PAPER} opacity="0.45" clipPath="url(#core-seal)" />}
          </g>
        )}
      </g>
      {/* ink flecks and impact lines thrown out by the hit */}
      {t >= HIT && t < HIT + 16 &&
        Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2 + 0.2;
          const p = ease(t, HIT, HIT + 15);
          const r = 50 + p * (22 + (i % 3) * 9);
          return i % 2 ? (
            <circle key={i} cx={80 + Math.cos(a) * r} cy={125 + Math.sin(a) * r * 0.8 + p * p * 10} r={(6.5 - (i % 3) * 1.4) * (1 - p) + 0.5} fill={GREEN_D} />
          ) : (
            <path key={i} d={`M${80 + Math.cos(a) * (r - 6 * (1 - p))} ${125 + Math.sin(a) * (r - 6 * (1 - p)) * 0.8} L${80 + Math.cos(a) * r} ${125 + Math.sin(a) * r * 0.8}`} {...d} opacity={1 - p} />
          );
        })}
      {/* the hand stamp: rubber, wood block with a brass band, turned neck, ball grip */}
      <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size * (2 - squash)} ${size * squash})`} opacity={ease(t, 7, 12)}>
        <rect x="-24" y="-8" width="48" height="8" rx="2" fill={GREEN_D} {...o} strokeWidth={4} />
        <path d="M-28 -9 V-24 Q-28 -29 -23 -29 H23 Q28 -29 28 -24 V-9 Z" fill={WOOD} {...o} strokeWidth={4} />
        <path d="M14 -27 H22 Q26 -27 26 -23 V-11 H14 Z" fill={WOOD_D} {...none} />
        <path d="M-22 -14 q10 -4 20 0 M-20 -20 q7 -3 14 0" fill="none" stroke={WOOD_D} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-9 -30 Q-4 -42 -8 -54 H8 Q4 -42 9 -30 Z" fill={WOOD} {...o} strokeWidth={4} />
        <path d="M1 -31 Q2 -42 2 -53 H6.5 Q3 -42 7 -31 Z" fill={WOOD_D} {...none} />
        <rect x="-12" y="-34" width="24" height="7" rx="2" fill={YELLOW} {...d} />
        <ellipse cx="0" cy="-64" rx="17" ry="15" fill={RED} {...o} strokeWidth={4} />
        <path d="M5 -77 Q15 -73 15 -64 Q15 -55 5 -51 Q11 -64 5 -77 Z" fill={RED_D} {...none} />
        <path d="M-10 -67 Q-8 -73 -2 -74" fill="none" stroke="#FF8A8F" strokeWidth="3.6" strokeLinecap="round" />
      </g>
    </>
  );
};

/**
 * Euro: two banknotes fan up, two coin stacks clink together coin by coin, then a big two-metal coin drops in,
 * makes the stacks jump, spins on its edge (ribbed rim, both faces) and slows until the € faces us. It keeps
 * rocking a little so the rim always shows, a glint crosses it and small sparks twinkle.
 */
const COPPER = "#D07F4A";
const COPPER_D = "#A0562A";
const EuroObject: Draw = ({ t }) => {
  const LAND = 24;
  const jump = (i: number) => Math.sin(Math.min(1, Math.max(0, (t - LAND - i * 0.5) / 9)) * Math.PI) * (2 + i * 2.2);
  const stack = (cx: number, count: number, start: number, seed: number) =>
    Array.from({ length: count }, (_, i) => {
      const p = back(t, start + i * 3, start + 9 + i * 3);
      const x = cx + Math.sin(i * 2.3 + seed) * 2.5;
      const y = 169 - i * 11 - (1 - p) * 90 - jump(i);
      const isCopper = (i + seed) % 3 === 1;
      return (
        <g key={i} opacity={Math.min(1, p * 4)}>
          <path d={`M${x - 29} ${y} v11 a29 9 0 0 0 58 0 v-11 Z`} fill={isCopper ? COPPER_D : YELLOW_D} {...o} strokeWidth={4} />
          {[-24, -18, -11, -4, 4, 11, 18, 24].map((k) => (
            <path key={k} d={`M${x + k} ${y + 2 + Math.sqrt(1 - (k / 29) ** 2) * 9} v6.5`} stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
          ))}
          <ellipse cx={x} cy={y} rx="29" ry="9" fill={isCopper ? COPPER : YELLOW} {...o} strokeWidth={4} />
          <ellipse cx={x} cy={y} rx="20" ry="5.6" fill={isCopper ? COPPER : PAPER_D} stroke={isCopper ? COPPER_D : YELLOW_D} strokeWidth="2" />
          <path d={`M${x - 22} ${y - 2} q6 -4 16 -4.6`} fill="none" stroke={isCopper ? "#F0B48C" : YELLOW_L} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    });
  const note = (start: number, angle: number, dx: number, fill: string, shade: string, light: string) => {
    const p = back(t, start, start + 14);
    return (
      <g transform={`translate(${100 + dx * p} ${120 - 58 * p}) rotate(${angle * p + Math.sin(t / 15 + dx) * 1.6})`} opacity={Math.min(1, p * 3)}>
        <rect x="-58" y="-31" width="116" height="62" rx="5" fill={fill} {...o} strokeWidth={4} />
        <path d="M34 -29 H52 Q56 -29 56 -25 V25 Q56 29 52 29 H34 Z" fill={shade} {...none} />
        <rect x="-52" y="-25" width="104" height="50" rx="2" fill="none" stroke={light} strokeWidth="1.8" />
        {/* arch, the window every euro note carries, and fine wave lines */}
        <path d="M-10 21 V-3 Q-10 -17 4 -17 Q18 -17 18 -3 V21 M-4 21 V-2 Q-4 -11 4 -11 Q12 -11 12 -2 V21" fill="none" stroke={shade} strokeWidth="3" />
        <path d="M-14 21 H22" stroke={shade} strokeWidth="3" strokeLinecap="round" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M-48 ${2 + i * 5} q8 -5 16 0 t16 0`} fill="none" stroke={light} strokeWidth="1.5" />
        ))}
        <rect x="38" y="-29" width="8" height="58" fill={YELLOW_L} stroke={INK} strokeWidth="1.6" />
        {[-20, -8, 4, 16].map((k) => (
          <path key={k} d={`M42 ${k - 3} l2.6 3 l-2.6 3 l-2.6 -3 Z`} fill={YELLOW_D} />
        ))}
        <path d="M-30 -19 a6.5 6.5 0 1 0 0 11 M-45 -15.4 h11 M-45 -11.6 h10" fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  };
  const R = 53;
  const drop = pose(t, [15, LAND], [-84, 0], EASE.in) - Math.sin(Math.min(1, Math.max(0, (t - LAND) / 9)) * Math.PI) * 13;
  const turn = pose(t, [15, LAND, 58], [Math.PI * 5, Math.PI * 4, 0], EASE.out) + Math.sin(t / 17) * 0.3 * ease(t, 52, 70);
  const wide = Math.cos(turn);
  const isFront = wide >= 0;
  const sx = Math.max(0.03, Math.abs(wide));
  const rim = 7.5 * Math.abs(Math.sin(turn)) + 1.5; // half of the coin's thickness as we see it
  const side = Math.sin(turn) * wide >= 0 ? 1 : -1;
  const glint = beat(t, 62, 74, 20);
  const star = (r: number) => Array.from({ length: 10 }, (_, i) => `${(Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.42 : r)).toFixed(2)},${(-Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.42 : r)).toFixed(2)}`).join(" ");
  return (
    <>
      {note(2, -17, -24, "#8DB7F5", BLUE, SKY)}
      {note(5, 13, 27, "#8FD3A8", GREEN_D, "#D5F0DF")}
      <path d="M4 186 H196" {...o} />
      {stack(37, 6, 6, 0)}
      {stack(165, 4, 10, 1)}
      {/* dust kicked out where the coin lands */}
      {[-1, 1].map((s) =>
        [0, 1, 2].map((i) => {
          const p = ease(t, LAND, LAND + 16);
          return t >= LAND && p < 1 ? <circle key={`${s}${i}`} cx={101 + s * (26 + p * (18 + i * 13))} cy={180 - p * i * 6} r={(8 - i * 1.6) * (1 - p * 0.7)} fill={PAPER} {...d} opacity={1 - p} /> : null;
        }),
      )}
      <g transform={`translate(101 ${184 - R + drop}) rotate(${settle(t, LAND, 34, 5, 0.45)})`} opacity={ease(t, 15, 18)}>
        {/* rim: far face, the ribbed edge between the faces, near face */}
        <ellipse cx={-side * rim} rx={R * sx} ry={R} fill={YELLOW_D} {...o} />
        <rect x={-rim} y={-R} width={rim * 2} height={R * 2} fill={YELLOW_D} {...none} />
        <path d={`M${-rim} ${-R} H${rim} M${-rim} ${R} H${rim}`} {...o} />
        {sx < 0.75 &&
          Array.from({ length: 19 }, (_, i) => {
            const a = -Math.PI / 2 + ((i + 0.5) / 19) * Math.PI;
            const ex = -side * Math.cos(a) * R * sx;
            const ey = Math.sin(a) * R;
            return Math.floor(i / 3) % 2 === 0 ? <path key={i} d={`M${ex - rim * 0.8} ${ey} h${rim * 1.6}`} stroke={INK} strokeWidth="1.8" opacity="0.6" /> : null;
          })}
        <g transform={`translate(${side * rim} 0) scale(${sx} 1)`}>
          <circle r={R} fill={YELLOW} {...o} vectorEffect="non-scaling-stroke" />
          <path d={`M0 ${-R + 3} A${R - 3} ${R - 3} 0 0 1 0 ${R - 3} A${R + 8} ${R + 8} 0 0 0 0 ${-R + 3} Z`} fill={YELLOW_D} {...none} opacity="0.55" />
          <circle r={R - 5} fill="none" stroke={YELLOW_D} strokeWidth="2" />
          {/* twelve stars round the gold ring */}
          {Array.from({ length: 12 }, (_, i) => (
            <polygon key={i} points={star(4.4)} fill={INK} transform={`translate(${Math.sin((i / 12) * Math.PI * 2) * 42.5} ${-Math.cos((i / 12) * Math.PI * 2) * 42.5})`} />
          ))}
          <circle r="35" fill={PAPER_D} {...o} strokeWidth={3.5} />
          <path d="M8 -32 A33 33 0 0 1 8 32 A44 44 0 0 0 8 -32 Z" fill="#B9C2D2" {...none} />
          <path d="M-27 -10 Q-22 -25 -7 -29" fill="none" stroke={PAPER} strokeWidth="4.5" strokeLinecap="round" />
          {isFront ? (
            <path d="M17 -15 A20 20 0 1 0 17 15 M-24 -5.5 H7 M-24 5.5 H4" fill="none" stroke={INK} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <>
              {[-15, -9, -3, 3, 9, 15].map((k) => (
                <path key={k} d={`M${k} -24 V24`} stroke={GREY} strokeWidth="2.4" strokeLinecap="round" />
              ))}
              <polygon points={star(17)} fill={YELLOW} {...d} />
            </>
          )}
          <clipPath id="core-coin">
            <circle r={R - 3} />
          </clipPath>
          {glint > 0 && <path d={`M${-90 + glint * 190} -60 h15 l-32 120 h-15 Z`} fill={PAPER} opacity="0.6" clipPath="url(#core-coin)" />}
        </g>
      </g>
      {/* twinkles, one after another */}
      {[
        [146, 84, 0],
        [28, 88, 24],
        [168, 122, 48],
      ].map(([x, y, at]) => {
        const p = Math.sin(beat(t, 58 + at, 72, 20) * Math.PI);
        return p > 0.02 ? <path key={x} d="M0 -11 Q1.6 -1.6 11 0 Q1.6 1.6 0 11 Q-1.6 1.6 -11 0 Q-1.6 -1.6 0 -11 Z" fill={PAPER} {...d} strokeWidth={2.4} transform={`translate(${x} ${y}) rotate(${p * 40}) scale(${p})`} /> : null;
      })}
    </>
  );
};

/**
 * Shield: two steel halves slam together, a gold rim closes over the seam, rivets pop in and a round boss screws
 * itself on with the tick. Laurel grows up both sides leaf by leaf. Then it does its job: spiked balls fly in
 * from alternating sides, hit it, and bounce off while a ripple runs over the field and the shield recoils.
 */
const SHIELD_RIM = "M100 12 Q126 30 163 32 V92 Q163 147 100 181 Q37 147 37 92 V32 Q74 30 100 12 Z";
const SHIELD_FIELD = "M100 29 Q125 44 149 46 V92 Q149 136 100 164 Q51 136 51 92 V46 Q75 44 100 29 Z";
const ShieldObject: Draw = ({ t }) => {
  const SHUT = 14;
  const gap = pose(t, [2, 9, SHUT], [24, 32, 0], EASE.in);
  const rim = ease(t, SHUT + 1, 30);
  const boss = back(t, 24, 38);
  const tick = ease(t, 35, 46);
  const FIRST = 50;
  const EVERY = 62;
  const HIT = 11;
  const round = Math.max(0, Math.floor((t - FIRST) / EVERY));
  const s = round % 2 ? -1 : 1; // the side this ball comes from
  const u = t < FIRST ? -1 : (t - FIRST) % EVERY;
  const hx = 100 + s * 46;
  const hy = 58;
  const recoil = u >= HIT ? settle(u, HIT, 24, 5, 0.6) * -s : 0;
  const out = Math.max(0, u - HIT);
  const ball = u < 0 ? null : u < HIT ? { x: hx + s * (62 - (u / HIT) * 54), y: hy - 40 + (u / HIT) * 34 } : { x: hx + s * (8 + out * 2.6), y: hy - 6 - out * 3.1 + out * out * 0.27 };
  const clash = t >= SHUT && t < SHUT + 12 ? ease(t, SHUT, SHUT + 12) : 0;
  const gleam = beat(t, 86, 124, 24);
  return (
    <>
      {/* laurel: a stem and nine leaf pairs a side, each leaf rustling on its own */}
      {[-1, 1].map((m) => (
        <g key={m} transform={`translate(100 100) scale(${m} 1)`}>
          <path d="M8 87 A84 87 0 0 0 76 -37" fill="none" stroke={GREEN_D} strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(t, 18, 44)} opacity={t > 18 ? 1 : 0} />
          {Array.from({ length: 9 }, (_, i) => {
            const a = 1.36 - i * 0.215;
            const p = back(t, 20 + i * 2.6, 29 + i * 2.6);
            const x = Math.cos(a) * 84;
            const y = Math.sin(a) * 87;
            const sway = Math.sin(t / 9 + i * 0.7) * 4;
            return [-1, 1].map((k) => (
              <g key={`${i}${k}`} transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + k * 40 + sway}) scale(${p * (1 - i * 0.035)})`}>
                <path d="M0 0 Q-7 -9 0 -20 Q7 -9 0 0 Z" fill={k < 0 ? GREEN : GREEN_D} {...d} strokeWidth={2.4} />
                <path d="M0 -3 V-13" stroke={k < 0 ? "#7ED6A3" : GREEN} strokeWidth="1.4" strokeLinecap="round" />
              </g>
            ));
          })}
        </g>
      ))}
      <g transform={`translate(${recoil * 0.9} 0) rotate(${recoil} 100 170)`}>
        {/* the two halves */}
        {[-1, 1].map((m) => (
          <g key={m} transform={`translate(${m * gap} 0) rotate(${m * gap * 0.12} 100 170)`}>
            <clipPath id={`core-half-${m}`}>
              <rect x={m < 0 ? 0 : 100} y="0" width="100" height="200" />
            </clipPath>
            <g clipPath={`url(#core-half-${m})`}>
              <path d={SHIELD_RIM} fill={m < 0 ? PAPER_D : GREY} {...o} />
              <path d={SHIELD_FIELD} fill={m < 0 ? BLUE : BLUE_D} {...o} strokeWidth={4} />
              {/* forged pattern: chevrons down the field */}
              {[0, 1, 2, 3, 4].map((i) => (
                <path key={i} d={`M${100 + m * 3} ${66 + i * 22} L${100 + m * 45} ${50 + i * 22}`} stroke={m < 0 ? BLUE_L : BLUE} strokeWidth="2.4" strokeLinecap="round" opacity={i > 3 ? 0 : 0.75} />
              ))}
            </g>
            <path d="M100 14 V179" {...o} strokeWidth={4} opacity={gap > 0.5 ? 1 : 0} />
          </g>
        ))}
        {/* gold rim running round over the seam, then its rivets */}
        <path d={SHIELD_RIM} fill="none" stroke={INK} strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={rim < 1 ? 1 : undefined} strokeDashoffset={1 - rim} opacity={rim > 0 ? 1 : 0} />
        <path d={SHIELD_RIM} fill="none" stroke={YELLOW} strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={rim < 1 ? 1 : undefined} strokeDashoffset={1 - rim} opacity={rim > 0 ? 1 : 0} />
        {[
          [44, 39],
          [156, 39],
          [44, 92],
          [156, 92],
          [66, 146],
          [134, 146],
        ].map(([x, y], i) => {
          const p = back(t, 24 + i * 2, 31 + i * 2);
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${p})`}>
              <circle r="5" fill={YELLOW} {...d} strokeWidth={2.4} />
              <path d="M-2.4 -2.4 L2.4 2.4" stroke={INK} strokeWidth="1.6" transform={`rotate(${(1 - p) * 300 + i * 50})`} />
            </g>
          );
        })}
        <clipPath id="core-field">
          <path d={SHIELD_FIELD} />
        </clipPath>
        <g clipPath="url(#core-field)">
          {/* the blow running across the field in rings */}
          {u >= HIT &&
            [0, 5, 10].map((lag) => {
              const p = ease(u, HIT + lag, HIT + lag + 20);
              return p > 0 && p < 1 ? <circle key={lag} cx={hx} cy={hy} r={6 + p * 92} fill="none" stroke={PAPER} strokeWidth={6 * (1 - p) + 0.6} opacity={0.75 * (1 - p)} /> : null;
            })}
          {gleam > 0 && <path d={`M${-10 + gleam * 190} 0 h18 l-48 200 h-18 Z`} fill={PAPER} opacity="0.3" />}
        </g>
        {/* the boss, screwed on */}
        <g transform={`translate(100 93) scale(${boss})`}>
          <g transform={`rotate(${(1 - boss) * -260})`}>
            <circle r="37" fill={YELLOW} {...o} strokeWidth={4} />
            <path d="M6 -34.5 A35 35 0 0 1 6 34.5 A46 46 0 0 0 6 -34.5 Z" fill={YELLOW_D} {...none} />
            {Array.from({ length: 24 }, (_, i) => (
              <path key={i} d="M0 -35 V-31.5" stroke={INK} strokeWidth="1.8" transform={`rotate(${i * 15})`} opacity="0.7" />
            ))}
          </g>
          <circle r="28" fill={PAPER} {...o} strokeWidth={3.5} />
          <path d="M6 -26 A26 26 0 0 1 6 26 A36 36 0 0 0 6 -26 Z" fill={PAPER_D} {...none} />
          <path d="M-14 1 L-4 12 L15 -11" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} opacity={tick > 0 ? 1 : 0} />
          <path d="M-14 1 L-4 12 L15 -11" fill="none" stroke={GREEN} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} opacity={tick > 0 ? 1 : 0} />
        </g>
      </g>
      {/* sparks along the seam when the halves meet */}
      {clash > 0 &&
        [22, 50, 80, 112, 144, 172].map((y, i) =>
          [-1, 1].map((m) => <path key={`${y}${m}`} d={`M${100 + m * (6 + clash * 22)} ${y + (i - 2.5) * clash * 5} l${m * 13 * (1 - clash)} ${(i - 2.5) * 2}`} stroke={YELLOW} strokeWidth="5" strokeLinecap="round" opacity={1 - clash} />),
        )}
      {/* the attack */}
      {ball && u < 34 && (
        <g transform={`translate(${ball.x} ${ball.y}) rotate(${u * 17 * -s})`} opacity={Math.min(1, u / 4) * (1 - ease(u, 24, 34))}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path key={i} d="M-4 -7 L0 -15 L4 -7 Z" fill={INK} {...d} strokeWidth={2} transform={`rotate(${i * 45})`} />
          ))}
          <circle r="9" fill={RED} {...d} />
          <path d="M-5 -2 Q-4 -5 -1 -5.5" fill="none" stroke="#FF8A8F" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {u >= HIT &&
        u < HIT + 10 &&
        [-70, -35, 0, 35, 70].map((a) => {
          const p = ease(u, HIT, HIT + 10);
          return <path key={a} d={`M${8 + p * 12} 0 H${17 + p * 15}`} {...d} strokeWidth={3.5} opacity={1 - p} transform={`translate(${hx} ${hy}) scale(${s} 1) rotate(${a - 25})`} />;
        })}
    </>
  );
};

/**
 * Chat: a question gets its answer. A suitcase badge pops in and asks: three dots type and turn into a message with a
 * "?". The office badge types back and the reply lands with a tick, two read marks and a heart that floats up.
 */
const ChatObject: Draw = ({ t }) => {
  /** The two sides of the talk are badges, not faces: a suitcase for who asks, an office for who answers. */
  const badge = (x: number, y: number, at: number, fill: string, shade: string, from: number, to: number, icon: React.ReactNode) => {
    const isTalking = t > from && t < to;
    const hop = isTalking ? Math.abs(Math.sin((t - from) / 3.2)) * 2.6 : 0;
    return (
      <g transform={`translate(${x} ${y}) scale(${back(t, at, at + 11)}) rotate(${Math.sin(t / 13 + x) * 3})`}>
        {isTalking && <circle r={25 + ((t - from) % 14) * 0.7} fill="none" stroke={fill} strokeWidth="3" opacity={1 - ((t - from) % 14) / 14} />}
        <circle r="25" fill={fill} {...o} strokeWidth={4} />
        <path d="M9 -21 A23 23 0 0 1 9 21 A30 30 0 0 0 9 -21 Z" fill={shade} {...none} />
        <g transform={`translate(0 ${-hop})`}>{icon}</g>
        <circle cx="18" cy="17" r="5.5" fill={GREEN} {...d} strokeWidth={2.4} />
      </g>
    );
  };
  /** Three typing dots between `from` and `to`; they shrink away as the text comes in. */
  const dots = (cx: number, cy: number, from: number, to: number, color: string) =>
    [0, 1, 2].map((i) => {
      const p = back(t, from + i * 2, from + 6 + i * 2) * (1 - ease(t, to - 2 + i, to + 4 + i));
      return <circle key={i} cx={cx + (i - 1) * 21} cy={cy - Math.max(0, Math.sin((t - from) / 2.6 - i * 0.95)) * 8} r={6.8 * p} fill={color} {...d} strokeWidth={p > 0.1 ? 2.4 : 0} />;
    });
  const line = (x: number, y: number, len: number, at: number, color: string, w = 6) => {
    const p = ease(t, at, at + 9);
    return p > 0 ? <path d={`M${x} ${y} h${len * p}`} stroke={color} strokeWidth={w} strokeLinecap="round" /> : null;
  };
  const a = back(t, 6, 17);
  const b = back(t, 36, 47);
  const badgeA = back(t, 27, 36);
  const badgeB = back(t, 56, 65);
  const heart = back(t, 72, 82);
  const thump = 1 + Math.max(0, Math.sin(t / 5)) ** 6 * 0.14;
  const rise = beat(t, 84, 64, 34);
  const heartPath = "M0 8 C-14 -1 -8 -11 0 -4.5 C8 -11 14 -1 0 8 Z";
  return (
    <>
      {/* the question */}
      <g transform={`translate(44 78) scale(${a}) rotate(${(1 - a) * -16 + Math.sin(t / 19) * 0.7}) translate(-44 -78)`}>
        <path d="M66 10 H178 Q193 10 193 25 V67 Q193 82 178 82 H70 Q56 90 42 88 Q51 80 51 68 V25 Q51 10 66 10 Z" fill={BLUE_D} {...none} transform="translate(3 5)" />
        <path d="M66 10 H178 Q193 10 193 25 V67 Q193 82 178 82 H70 Q56 90 42 88 Q51 80 51 68 V25 Q51 10 66 10 Z" fill={BLUE} {...o} />
        <path d="M66 19 H128" stroke={BLUE_L} strokeWidth="4" strokeLinecap="round" />
        {dots(122, 49, 9, 26, PAPER)}
        {line(104, 38, 72, 28, PAPER)}
        {line(104, 51, 54, 31, PAPER)}
        {line(104, 64, 64, 34, BLUE_L)}
        <g transform={`translate(78 50) scale(${badgeA}) rotate(${(1 - badgeA) * -90 + Math.sin(t / 8) * 6})`}>
          <circle r="17" fill={YELLOW} {...d} />
          <path d="M-5.5 -4 Q-5.5 -10.5 0.5 -10.5 Q6.5 -10.5 6.5 -5 Q6.5 -1.5 3 0 Q0.5 1 0.5 4" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="0.5" cy="9.6" r="2.4" fill={INK} />
        </g>
      </g>
      {/* the answer */}
      <g transform={`translate(158 172) scale(${b}) rotate(${(1 - b) * 16 - Math.sin(t / 17) * 0.7}) translate(-158 -172)`}>
        <path d="M22 104 H134 Q149 104 149 119 V160 Q149 172 158 180 Q144 182 131 175 H22 Q7 175 7 160 V119 Q7 104 22 104 Z" fill={YELLOW_D} {...none} transform="translate(3 5)" />
        <path d="M22 104 H134 Q149 104 149 119 V160 Q149 172 158 180 Q144 182 131 175 H22 Q7 175 7 160 V119 Q7 104 22 104 Z" fill={YELLOW} {...o} />
        <path d="M22 113 H84" stroke={YELLOW_L} strokeWidth="4" strokeLinecap="round" />
        {dots(78, 141, 42, 55, PAPER)}
        {line(60, 131, 72, 57, INK)}
        {line(60, 144, 56, 60, INK)}
        {line(60, 157, 36, 63, YELLOW_D)}
        <g transform={`translate(34 142) scale(${badgeB}) rotate(${(1 - badgeB) * 90})`}>
          <circle r="17" fill={GREEN} {...d} />
          <path d="M-7.5 0.5 L-2 6.5 L8.5 -6" fill="none" stroke={PAPER} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(t, 61, 69)} />
        </g>
        {/* read marks */}
        {[0, 7].map((k, i) => (
          <path key={k} d={`M${118 + k} 163 l4 4.5 l8 -9.5`} fill="none" stroke={BLUE_D} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(t, 68 + i * 4, 74 + i * 4)} opacity={t > 68 + i * 4 ? 1 : 0} />
        ))}
      </g>
      {badge(26, 98, 0, RED, RED_D, 4, 28, (
        <>
          <path d="M-5 -9 V-13 Q-5 -15 -3 -15 H3 Q5 -15 5 -13 V-9" fill="none" {...d} />
          <rect x="-13" y="-9" width="26" height="20" rx="3.4" fill={PAPER} {...d} />
          <path d="M-7 -9 V11 M7 -9 V11" stroke={INK} strokeWidth="2.4" />
          <path d="M-3 -4 h6" stroke={BLUE} strokeWidth="2.6" strokeLinecap="round" />
        </>
      ))}
      {badge(173, 158, 28, BLUE, BLUE_D, 36, 58, (
        <>
          <path d="M-12 12 V-13 H4 V12 Z M4 12 V-4 H13 V12 Z" fill={PAPER} {...d} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-8.6 + (i % 2) * 6} y={-9 + Math.floor(i / 2) * 7} width="3.4" height="4" fill={(i + Math.floor(t / 14)) % 3 ? YELLOW : BLUE_D} />
          ))}
          <path d="M-6.4 12 V6 H-1.6 V12 M7 0 h3 M7 5 h3" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </>
      ))}
      {/* reaction on the answer, and one that floats away now and then */}
      <g transform={`translate(141 103) scale(${heart * thump})`}>
        <circle r="13" fill={PAPER} {...d} />
        <path d={heartPath} fill={RED} {...none} />
      </g>
      {rise > 0 && <path d={heartPath} fill={RED} {...d} strokeWidth={2} opacity={Math.min(1, (1 - rise) * 2)} transform={`translate(${146 + rise * 36} ${102 - Math.sin(rise * Math.PI) * 9 + rise * 6}) rotate(${Math.sin(rise * 8) * 14}) scale(${1 - rise * 0.35})`} />}
    </>
  );
};

/**
 * Cross: the way is shut. A stop sign swings up on its pole, a level-crossing barrier drops across it, bounces
 * and rattles its hanging skirt, two warning lamps flash in turn and the ✕ is struck on in two hard strokes
 * that shake the sign and chip it. Afterwards the lamps keep flashing and the ✕ gives a firm pulse.
 */
const CrossObject: Draw = ({ t }) => {
  const up = back(t, 2, 14);
  const strike = (at: number) => pose(t, [at, at + 5], [0, 1], EASE.in);
  const A = 21; // first stroke lands
  const B = 29; // second stroke lands
  const shake = settle(t, A, 10, 5, 1.9) + settle(t, B, 26, 9, 1.1);
  const DOWN = 47;
  const fall = pose(t, [30, 35, DOWN], [-90, -96, 0], EASE.in);
  const bounce = t < DOWN ? 0 : -Math.abs(Math.sin((t - DOWN) * 0.36)) * 9 * Math.max(0, 1 - (t - DOWN) / 26) ** 2;
  const arm = fall + bounce;
  const isLeft = Math.floor(t / 9) % 2 === 0;
  const areLampsOn = t > 12;
  const press = beat(t, 74, 58, 14);
  const pulse = 1 + Math.sin(press * Math.PI) * 0.08;
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => `${(Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r).toFixed(1)},${(Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r).toFixed(1)}`).join(" ");
  const lamp = (x: number, isOn: boolean) => (
    <g transform={`translate(${x} 14)`}>
      {isOn && [-60, -30, 0, 30, 60].map((a) => <path key={a} d="M0 -17 V-23" stroke={RED} strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${a})`} />)}
      <circle r="12.5" fill={INK} {...o} strokeWidth={4} />
      <circle r="8.5" fill={isOn ? "#FF4B52" : "#5C1216"} {...none} />
      <path d="M-4.5 -2 Q-3.5 -5 -0.5 -5.4" fill="none" stroke={isOn ? PAPER : "#8E2A30"} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-12 -3 Q-11 -13 0 -13 Q11 -13 12 -3" fill="none" {...o} strokeWidth={5} />
    </g>
  );
  const LEN = 158;
  return (
    <>
      <path d="M4 186 H196" {...o} />
      {/* pole with reflective bands, on a bolted foot */}
      <rect x="94" y="100" width="12" height="80" fill={PAPER_D} {...o} strokeWidth={4} />
      <path d="M103 102 V178" stroke={GREY} strokeWidth="3.4" />
      <path d="M80 185 V180 Q80 174 87 174 H113 Q120 174 120 180 V185 Z" fill={GREY} {...o} strokeWidth={4} />
      {[87, 113].map((x) => (
        <circle key={x} cx={x} cy="180" r="1.9" fill={INK} />
      ))}
      <g transform={`rotate(${(1 - up) * 74 + shake} 100 178)`} opacity={Math.min(1, up * 3)}>
        {/* lamp bracket and the two lamps */}
        <path d="M44 16 H156" {...o} strokeWidth={8} />
        <path d="M44 16 H156" stroke={GREY} strokeWidth="3" />
        {lamp(40, areLampsOn && isLeft)}
        {lamp(160, areLampsOn && !isLeft)}
        <g transform={`translate(100 74) scale(${pulse})`}>
          <polygon points={oct(59)} fill={PAPER} {...o} />
          <polygon points={oct(51)} fill={RED} stroke={RED_D} strokeWidth="2" strokeLinejoin="round" />
          <path d="M19.5 -47 L47 -19.5 V19.5 L19.5 47 H8 Q36 0 8 -47 Z" fill={RED_D} {...none} opacity="0.75" />
          <path d="M-42 -14 V-17 L-17 -42 H-6" fill="none" stroke="#FF8A8F" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* bolts in the corners of the plate */}
          {[45, 135, 225, 315].map((a) => (
            <g key={a} transform={`rotate(${a}) translate(47 0)`}>
              <circle r="3" fill={PAPER_D} stroke={INK} strokeWidth="1.8" />
              <path d="M-1.6 0 H1.6" stroke={INK} strokeWidth="1.3" />
            </g>
          ))}
          {/* the ✕, struck on: each stroke has its own ink edge */}
          {[
            [A - 5, "M-23 -23 L23 23"],
            [B - 5, "M23 -23 L-23 23"],
          ].map(([at, path]) => {
            const p = strike(at as number);
            return p > 0 ? <path key={at} d={path as string} stroke={INK} strokeWidth="22" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} /> : null;
          })}
          {[
            [A - 5, "M-23 -23 L23 23"],
            [B - 5, "M23 -23 L-23 23"],
          ].map(([at, path]) => {
            const p = strike(at as number);
            return p > 0 ? <path key={at} d={path as string} stroke={PAPER} strokeWidth="14" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} /> : null;
          })}
        </g>
      </g>
      {/* chips knocked off by the two strokes */}
      {[
        [A, 1],
        [B, -1],
      ].map(([at, m]) =>
        t >= at && t < at + 18
          ? [0, 1, 2, 3, 4].map((i) => {
              const p = (t - at) / 18;
              return <path key={`${at}${i}`} d="M-5 -3 L4 -5 L5 4 L-2 5 Z" fill={i % 2 ? RED : PAPER} {...d} strokeWidth={2.2} opacity={1 - p * p} transform={`translate(${100 + m * (30 + p * (24 + i * 11))} ${100 - p * (46 - i * 9) + p * p * 76}) rotate(${p * 320 + i * 60}) scale(${1 - i * 0.1})`} />;
            })
          : null,
      )}
      {/* rest post for the arm */}
      <g transform={`translate(0 ${(1 - ease(t, 12, 24)) * 52})`} opacity={ease(t, 12, 18)}>
        <path d="M180 185 V158 M172 150 V156 Q172 160 180 160 Q188 160 188 156 V150" fill="none" {...o} strokeWidth={7} />
        <path d="M180 183 V161" stroke={GREY} strokeWidth="2.4" />
      </g>
      {/* the barrier arm with its hanging skirt and end lamp */}
      <g transform={`translate(22 148) rotate(${arm})`} opacity={ease(t, 12, 18)}>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d="M0 4 V19" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity={Math.max(0, 1 + arm / 40)} transform={`translate(${30 + i * 13.5} 0) rotate(${-arm + settle(t, DOWN - 4 + i * 0.6, 44, 26, 0.5)})`} />
        ))}
        <path d="M-22 -9 H-2 V9 H-22 Q-26 9 -26 5 V-5 Q-26 -9 -22 -9 Z" fill={GREY} {...o} strokeWidth={4} />
        <rect x="0" y="-7" width={LEN} height="14" rx="3" fill={PAPER} {...o} strokeWidth={4} />
        <clipPath id="core-arm">
          <rect x="1.5" y="-5.5" width={LEN - 3} height="11" rx="2" />
        </clipPath>
        <g clipPath="url(#core-arm)">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${12 + i * 27} 8 l7 -16 h13 l-7 16 Z`} fill={RED} />
          ))}
          <path d={`M0 4.5 H${LEN}`} stroke={INK} strokeWidth="3" opacity="0.16" />
        </g>
        <circle cx={LEN - 6} cy="-11" r="5" fill={areLampsOn && !isLeft ? "#FF4B52" : "#5C1216"} {...d} strokeWidth={2.6} />
      </g>
      {/* motor box with hazard stripes, in front of the hinge */}
      <g transform={`translate(0 ${(1 - ease(t, 10, 20)) * 40})`} opacity={ease(t, 10, 15)}>
        <rect x="8" y="136" width="29" height="49" rx="4" fill={YELLOW} {...o} strokeWidth={4} />
        <path d="M29 138 H33 Q35 138 35 140 V183 H29 Z" fill={YELLOW_D} {...none} />
        <path d="M10 170 l8 -8 h7 l-15 15 Z M14 183 l20 -20 v7 l-13 13 Z" fill={INK} {...none} />
        <circle cx="22" cy="148" r="6" fill={PAPER_D} {...d} />
        <path d="M22 144.5 V151.5 M18.5 148 H25.5" stroke={INK} strokeWidth="1.8" transform={`rotate(${arm * 2} 22 148)`} />
      </g>
    </>
  );
};

/**
 * Briefcase: a leather work bag. The two buckles unlatch, the flap swings up and over, and the papers of a job
 * rise out one after another: a folder, a CV with its photo and a contract whose seal gets its tick. A pencil
 * follows, the key tag swings on its ring, and everything keeps breathing in the bag.
 */
const BriefcaseObject: Draw = ({ t }) => {
  const thud = settle(t, 4, 16, 0.05, 0.6);
  const latch = (i: number) => back(t, 13 + i * 4, 20 + i * 4);
  const flap = pose(t, [20, 24, 38], [1, 1.05, -0.8], EASE.inOut) + settle(t, 38, 22, 0.07, 0.5);
  const isOpen = flap < 0;
  const rise = (at: number) => back(t, at, at + 15);
  const bob = (seed: number) => Math.sin(t / 13 + seed) * 1.5;
  const tag = settle(t, 4, 50, 26, 0.24) + settle(t, 38, 40, 16, 0.26) + Math.sin(t / 14) * 5;
  const tick = ease(t, 58, 67);
  const seal = back(t, 52, 60);
  const gleam = beat(t, 74, 82, 18);
  const flapShape = "M17 0 H183 V34 Q183 50 166 51 H118 Q112 60 100 60 Q88 60 82 51 H34 Q17 50 17 34 Z";
  const strap = (x: number, i: number) => {
    const open = latch(i);
    return (
      <g key={x}>
        <rect x={x - 9} y="2" width="18" height="50" fill={LEATHER_D} {...d} />
        <path d={`M${x - 5.5} 4 V50 M${x + 5.5} 4 V50`} stroke={LEATHER_L} strokeWidth="1.4" strokeDasharray="3 3" />
        <g transform={`translate(${x} 46) scale(1 ${1 - open * 0.45})`}>
          <rect x="-12" y="-9" width="24" height="24" rx="4" fill={YELLOW} {...d} />
          <rect x="4" y="-7" width="6" height="20" rx="2" fill={YELLOW_D} {...none} />
          <rect x="-5" y="-2" width="10" height="9" rx="2" fill={INK} />
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(100 184) scale(${1 + thud} ${1 - thud}) translate(-100 -184)`}>
      <path d="M4 186 H196" {...o} />
      {/* handle: padded grip on two rings */}
      <g transform={`rotate(${settle(t, 4, 26, 7, 0.5)} 100 84)`}>
        <path d="M66 86 V68 Q66 54 80 54 H120 Q134 54 134 68 V86" fill="none" {...o} strokeWidth={13} />
        <path d="M66 86 V68 Q66 54 80 54 H120 Q134 54 134 68 V86" fill="none" stroke={LEATHER} strokeWidth="6" />
        <path d="M82 52.6 H118" stroke={LEATHER_L} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* open flap standing up behind the papers: we see its lining */}
      {isOpen && (
        <g transform={`translate(0 88) scale(1 ${flap})`}>
          <path d={flapShape} fill={LEATHER_D} {...o} />
          <path d="M26 6 H174 V33 Q174 42 164 43 H114 Q108 51 100 51 Q92 51 86 43 H36 Q26 42 26 33 Z" fill={YELLOW_L} {...d} />
          {[40, 58, 76, 94, 112, 130, 148, 164].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 16 : 30} r="2.2" fill={YELLOW_D} />
          ))}
        </g>
      )}
      {/* dark mouth of the bag */}
      <path d="M22 86 H178 V104 H22 Z" fill={INK} {...o} />
      {/* folder */}
      <g transform={`translate(${148 + bob(2) * 0.4} ${150 - rise(34) * 58 + bob(2)}) rotate(${11 * rise(34)})`} opacity={t > 33 ? 1 : 0}>
        <path d="M-32 -44 H-10 L-4 -36 H32 V44 H-32 Z" fill={BLUE_D} {...o} strokeWidth={4} />
        <path d="M-24 -40 H26 V10 H-24 Z" fill={PAPER} {...d} strokeWidth={2.4} transform="rotate(4)" />
        <path d="M-32 -26 H32 V44 H-32 Z" fill={BLUE} {...o} strokeWidth={4} />
        <path d="M-26 -19 H6" stroke={BLUE_L} strokeWidth="3.4" strokeLinecap="round" />
      </g>
      {/* CV with photo */}
      <g transform={`translate(${54 - bob(0) * 0.4} ${156 - rise(39) * 74 + bob(0)}) rotate(${-10 * rise(39)})`} opacity={t > 38 ? 1 : 0}>
        <rect x="-32" y="-46" width="64" height="92" rx="3" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M23 -44 H28 Q30 -44 30 -42 V44 H23 Z" fill={PAPER_D} {...none} />
        <rect x="-25" y="-38" width="21" height="24" rx="2" fill={SKY} {...d} strokeWidth={2.4} />
        <circle cx="-14.5" cy="-29" r="4.6" fill={BLUE} />
        <path d="M-23 -15 Q-14.5 -27 -6 -15 Z" fill={BLUE} />
        {[0, 1, 2, 3, 4].map((i) => {
          const p = ease(t, 48 + i * 2, 55 + i * 2);
          return p > 0 ? <path key={i} d={i < 2 ? `M3 ${-32 + i * 10} h${[17, 12][i] * p}` : `M-23 ${-5 + (i - 2) * 9} h${[42, 34, 40][i - 2] * p}`} stroke={i === 0 ? INK : GREY} strokeWidth="4" strokeLinecap="round" /> : null;
        })}
      </g>
      {/* contract with its seal */}
      <g transform={`translate(${102 + bob(4) * 0.3} ${156 - rise(44) * 88 + bob(4)}) rotate(${2 * rise(44)})`} opacity={t > 43 ? 1 : 0}>
        <path d="M-34 -48 H20 L34 -34 V50 H-34 Z" fill={PAPER} {...o} strokeWidth={4} />
        <path d="M20 -48 V-34 H34 Z" fill={PAPER_D} {...d} />
        <path d="M-25 -37 H8" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d="M-25 -26 H14 M-25 -17 H4 M-25 -8 H-6" stroke={GREY} strokeWidth="3.6" strokeLinecap="round" />
        <g transform={`translate(15 -6) scale(${seal})`}>
          <path d="M-7 9 L-9 24 L-1 18 L6 25 L7 9 Z" fill={RED} {...d} strokeWidth={2.4} />
          <circle r="13.5" fill={GREEN} {...d} />
          <circle r="10" fill="none" stroke={PAPER} strokeWidth="1.2" strokeDasharray="0.1 3" strokeLinecap="round" />
          <path d="M-5.5 0.5 L-1.5 4.8 L6.5 -4.4" fill="none" stroke={PAPER} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} opacity={tick > 0 ? 1 : 0} />
        </g>
      </g>
      {/* pencil */}
      <g transform={`translate(${26 + bob(5) * 0.3} ${150 - rise(49) * 62}) rotate(${-24 * rise(49)})`} opacity={t > 48 ? 1 : 0}>
        <path d="M-5 40 V-22 L0 -34 L5 -22 V40 Z" fill={YELLOW} {...d} />
        <path d="M-5 -22 L0 -34 L5 -22 Z" fill="#F4D6AE" {...d} />
        <path d="M-1.6 -30 L0 -34 L1.6 -30 Z" fill={INK} />
        <path d="M1.6 -21 V38" stroke={YELLOW_D} strokeWidth="3" />
      </g>
      {/* body: front panel, pocket, stitching, shade, metal feet */}
      <path d="M12 98 Q12 90 20 90 H180 Q188 90 188 98 V170 Q188 184 174 184 H26 Q12 184 12 170 Z" fill={LEATHER} {...o} />
      <path d="M170 92.5 H180 Q185.5 92.5 185.5 98 V170 Q185.5 181.5 174 181.5 H160 Q172 176 171 160 Z" fill={LEATHER_D} {...none} />
      <path d="M20 98 H180 V168 Q180 176 172 176 H28 Q20 176 20 168 Z" fill="none" stroke={LEATHER_L} strokeWidth="2" strokeDasharray="4.5 4" />
      <path d="M46 176 V148 Q46 140 54 140 H146 Q154 140 154 148 V176" fill="none" {...d} />
      <path d="M52 176 V150 Q52 146 56 146 H144 Q148 146 148 150 V176" fill="none" stroke={LEATHER_D} strokeWidth="2" strokeDasharray="4 3.5" />
      {/* catches the buckles close into */}
      {[56, 144].map((x) => (
        <g key={x}>
          <rect x={x - 10} y="126" width="20" height="13" rx="3" fill={GREY} {...d} />
          <path d={`M${x - 4} 132.5 h8`} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}
      {/* closed flap, with straps and buckles, swinging up */}
      {!isOpen && (
        <g transform={`translate(0 88) scale(1 ${Math.max(0.02, flap)})`}>
          <path d={flapShape} fill={LEATHER} {...o} />
          <path d="M160 2 H181 V34 Q181 48 166 49 H150 Q161 40 160 2 Z" fill={LEATHER_D} {...none} />
          <path d="M26 7 H110" stroke={LEATHER_L} strokeWidth="4" strokeLinecap="round" />
          <path d="M23 12 V33 Q23 44 35 45 H85 Q91 54 100 54 Q109 54 115 45 H165 Q177 44 177 33 V12" fill="none" stroke={LEATHER_L} strokeWidth="1.8" strokeDasharray="4.5 4" />
          {strap(56, 0)}
          {strap(144, 1)}
        </g>
      )}
      {/* key tag on its ring */}
      <g transform={`rotate(${tag} 170 96)`}>
        <circle cx="170" cy="99" r="5" fill="none" {...d} />
        <path d="M170 103 V112" {...d} />
        <path d="M161 118 L170 110 L179 118 V142 Q179 145 176 145 H164 Q161 145 161 142 Z" fill={RED} {...d} />
        <circle cx="170" cy="117.5" r="1.9" fill={PAPER} />
        <path d="M166 126 V138 M170 126 V138 M174 126 V138" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <clipPath id="core-bag">
        <path d="M14 98 Q14 92 20 92 H180 Q186 92 186 98 V170 Q186 182 174 182 H26 Q14 182 14 170 Z" />
      </clipPath>
      {gleam > 0 && <path d={`M${-30 + gleam * 240} 86 h14 l-30 102 h-14 Z`} fill={PAPER} opacity="0.22" clipPath="url(#core-bag)" />}
    </g>
  );
};

export const CORE_OBJECTS: Record<string, Draw> = {
  check: CheckObject,
  euro: EuroObject,
  shield: ShieldObject,
  chat: ChatObject,
  cross: CrossObject,
  briefcase: BriefcaseObject,
};
